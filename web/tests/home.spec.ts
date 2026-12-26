import { expect, test } from "@playwright/test";

const TITLE = "Catch the print problem before it prints";
const CASE = /low resolution/i;
const ADDRESS = "low-resolution";

test("the front page shows the recorded measurement of each sample, offline", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route("**/api/**", (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  const reading = page.locator(".reading strong .sr-only");
  await expect(reading).toHaveText("50 DPI");
  await page.getByRole("button", { name: "Wide layout" }).first().click();
  await expect(reading).toHaveText("150 DPI");
  await page.getByRole("button", { name: "Clean mark" }).first().click();
  await expect(reading).toHaveText("300 DPI");
  expect(calls).toEqual([]);
});

test("a case on the front page opens its own recording", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: CASE }).click();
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

test("the look follows the device until the visitor chooses", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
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
  await page.getByRole("link", { name: "Run view" }).click();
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
