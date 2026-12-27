import { expect, test, type Page } from "@playwright/test";

const TITLE = "Catch the print problem before it prints";
const CASE = /low resolution/i;
const ADDRESS = "low-resolution";

/** Test machines draw 3D in software, which the page would normally refuse. */
const allowSoftware3d = (page: Page) =>
  page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      options?: object,
    ) {
      return real.call(this, kind, {
        ...options,
        failIfMajorPerformanceCaveat: false,
      });
    } as typeof real;
  });

const WEAK_COMPUTER_FRAME_MS = 650;
/** From now on the page draws like a weak computer: about three frames in two seconds. */
async function drawSlowly(page: Page) {
  await page.evaluate((wait) => {
    const soon = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (frame) =>
      window.setTimeout(() => soon(frame), wait);
  }, WEAK_COMPUTER_FRAME_MS);
}

/** Whether the scene still changes when nobody touches it. */
async function movesByItself(page: Page, canvas: string) {
  const look = () =>
    page.locator(canvas).screenshot({ animations: "disabled" });
  const before = await look();
  await page.waitForTimeout(700);
  return !before.equals(await look());
}

test("the front page tells one recorded inspection, offline", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route("**/api/**", (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  const story = page.locator(".story");
  await expect(story).toContainText("150 dots wide");
  await expect(story.locator(".figure")).toContainText("50");
  await expect(story.locator(".found li")).toHaveCount(6);
  await expect(story).toContainText("4 model calls and 14.1 seconds");
  await expect(story).toContainText("a test script gave the answer");
  await expect(page.locator(".inspections li")).toHaveCount(6);
  await expect(
    page.getByRole("link", { name: "Two page proof" }),
  ).toContainText("Needs a prepress specialist");
  expect(calls).toEqual([]);
});

test("without 3D graphics the whole story is told in pictures", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  const beats = page.locator(".story.flat .beat");
  await expect(beats).toHaveCount(5);
  for (const beat of await beats.all()) {
    await beat.scrollIntoViewIfNeeded();
    await expect(beat.getByRole("heading")).toBeVisible();
    await expect(beat.locator(".word > i").first()).toHaveCSS(
      "transform",
      "none",
    );
    await expect
      .poll(() =>
        beat
          .locator("img")
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await expect(page.locator(".story canvas")).toHaveCount(0);
});

test("scrolling moves the 3D story on, and leaving the page ends it", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "The others have no 3D graphics here.");
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await allowSoftware3d(page);
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/");
  await expect(page.locator(".story.scene canvas")).toHaveCount(1, {
    timeout: 30_000,
  });
  await expect(page.locator(".beat.start")).toHaveClass(/ on/);
  await page.evaluate(() => {
    const story = document.querySelector<HTMLElement>(".story")!;
    scrollTo(0, story.offsetHeight - innerHeight);
  });
  await expect(page.locator(".beat.decide")).toHaveClass(/ on/);
  await expect(page.locator(".beat.start")).not.toHaveClass(/ on/);
  await page.getByRole("link", { name: "Watch a real run" }).focus();
  await expect(page.locator(".beat.start")).toHaveClass(/ on/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#run\/low-resolution$/);
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a case on the front page opens its own recording", async ({ page }) => {
  await page.goto("/");
  await page.locator(".inspections").getByRole("link", { name: CASE }).click();
  await expect(page).toHaveURL(new RegExp(`#run/${ADDRESS}$`));
  await expect(
    page.locator(".scenarios").getByRole("button", { name: CASE }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
});

test("a shared address opens that recording, and an unknown one the front page", async ({
  page,
}) => {
  await page.goto(`/#run/${ADDRESS}`);
  await expect(
    page.locator(".scenarios").getByRole("button", { name: CASE }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/#nothing-here");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
});

for (const width of [320, 390, 768, 1440])
  test(`every page fits a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const view of ["home", "run", "system", "brief"]) {
      await page.goto(`/#${view}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    }
  });

/** Letters come out a little wider on some computers, and a stand-in font shows first. */
const SPARE_ROOM = 0.1;
for (const width of [320, 390])
  test(`the big score keeps room to spare on a ${width}px screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const view of ["home", "brief"]) {
      await page.goto(`/#${view}`);
      const score = page.locator(".score-count");
      await expect(score.locator(".roll")).toBeAttached();
      const spare = await score.evaluate(async (node) => {
        await document.fonts.ready;
        const box = node.parentElement!.getBoundingClientRect();
        const number = node.querySelector(".roll")!.getBoundingClientRect();
        return (box.right - number.right) / box.width;
      });
      expect(spare, view).toBeGreaterThanOrEqual(SPARE_ROOM);
    }
  });

test("when the 3D scene cannot load, the pictures never stick out sideways", async ({
  page,
}) => {
  await allowSoftware3d(page);
  await page.route("**/fonts/**", (route) => route.abort());
  await page.addInitScript(() => {
    const look = () => {
      const root = document.documentElement;
      const over = root ? root.scrollWidth - innerWidth : 0;
      if (over > Number(sessionStorage.getItem("over")))
        sessionStorage.setItem("over", String(over));
      requestAnimationFrame(look);
    };
    look();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".story.flat")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1000);
  const over = await page.evaluate(() => sessionStorage.getItem("over"));
  expect(Number(over)).toBe(0);
});

test("on a phone the menu sits at the bottom of the screen, clear of the header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = await page.locator(".views").boundingBox();
  if (!menu) throw new Error("The menu is not on the page.");
  expect(menu.y).toBeGreaterThan(700);
  expect(menu.y + menu.height).toBeLessThanOrEqual(844);
});

test("the tab highlight stays on its tab when the page changes size", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Run view", exact: true }).click();
  const tabs = page.getByRole("tablist", { name: "Execution mode" });
  await tabs.getByRole("tab").nth(1).click();
  const drift = () =>
    tabs.evaluate((row) => {
      const tab = row.querySelector<HTMLElement>('[aria-selected="true"]')!;
      const style = getComputedStyle(row);
      return (
        Math.abs(parseFloat(style.getPropertyValue("--x")) - tab.offsetLeft) +
        Math.abs(parseFloat(style.getPropertyValue("--w")) - tab.offsetWidth)
      );
    });
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(drift).toBeLessThan(2);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(drift).toBeLessThan(2);
});

test("going back does not leave the invited view", async ({ page }) => {
  await page.goto(`/#run/${ADDRESS}`);
  const live = page.getByRole("tab", { name: "Invited live access" });
  await live.click();
  await expect(page).toHaveURL(/#run$/);
  await page.getByRole("link", { name: "System map" }).click();
  await page.goBack();
  await expect(live).toHaveAttribute("aria-selected", "true");
});

test("the front page says so when the recordings cannot be loaded", async ({
  page,
}) => {
  await page.route("**/replays/index.json", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("could not be loaded");
});

test("a recorded approval is credited to the test script that made it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/#run/${ADDRESS}`);
  await page.getByRole("button", { name: "Show final result" }).click();
  await expect(page.locator(".decision-badge")).toContainText(
    "By a test script",
  );
});

test("the scene is built once, and its movement can be stopped", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "The others have no 3D graphics here.");
  test.setTimeout(150_000);
  await allowSoftware3d(page);
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/");
  const canvas = page.locator(".story.scene canvas");
  await expect(canvas).toHaveCount(1, { timeout: 30_000 });
  await canvas.evaluate((node) => node.setAttribute("data-first", ""));
  await page.evaluate(() => (location.hash = "#home"));
  await page.waitForTimeout(500);
  await expect(page.locator(".story canvas[data-first]")).toHaveCount(1);
  await drawSlowly(page);
  await page.getByRole("button", { name: "Stop the movement" }).click();
  // It settles first: the click also moved the pointer, which the scene follows.
  await expect
    .poll(() => movesByItself(page, ".story canvas"), { timeout: 30_000 })
    .toBe(false);
  await page.getByRole("button", { name: "Start the movement" }).click();
  await expect
    .poll(() => movesByItself(page, ".story canvas"), { timeout: 60_000 })
    .toBe(true);
});

test("the recorded approval event says who gave the answer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/#run/${ADDRESS}`);
  await page.getByRole("button", { name: "Show final result" }).click();
  const event = page.locator(".timeline li", { hasText: "Proof approved" });
  await event.locator("summary").click();
  await expect(event).toContainText("a test script gave this answer");
});
