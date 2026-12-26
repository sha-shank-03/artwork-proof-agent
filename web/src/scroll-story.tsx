/* The front page opens on a desk in the sun. Scrolling tells one recorded inspection, step by step. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isCalm } from "./motion";
import { MovementButton, useMovement } from "./movement";
import { Act, plain, Rise } from "./rise";
import type { Daylight } from "./scene/daylight";
import {
  BEATS,
  findingsShown,
  restNear,
  TARGET_DPI,
  type BeatName,
  type Story,
} from "./story";

/** "waiting" until the 3D scene has loaded, "flat" where there is none. */
type Look = "waiting" | "scene" | "flat";

/** Software rendering would be far too slow, so it counts as having no 3D graphics. */
function has3d(): boolean {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    failIfMajorPerformanceCaveat: true,
  });
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

/** Shows the part of the story that belongs to this point of the scroll. */
function show(section: HTMLElement, progress: number, findings: number) {
  section.querySelectorAll<HTMLElement>("[data-beat]").forEach((node) => {
    const { from, to } = BEATS[node.dataset.beat as BeatName];
    node.classList.toggle("on", progress >= from && progress < to);
  });
  const shown = findingsShown(progress, findings);
  section
    .querySelectorAll(".found li")
    .forEach((node, i) => node.classList.toggle("in", i < shown));
  section.style.setProperty("--far", String(progress));
}

const scrolled = (section: HTMLElement) => {
  const box = section.getBoundingClientRect();
  const share = -box.top / Math.max(1, box.height - innerHeight);
  return Math.min(1, Math.max(0, share));
};

function useScene(story: Story, stopped: boolean) {
  const section = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState<Look>(() => (has3d() ? "waiting" : "flat"));
  const [scene, setScene] = useState<Daylight | null>(null);
  const flat = look === "flat";
  useEffect(() => {
    const tall = section.current,
      box = host.current;
    if (flat || !tall || !box) return;
    let gone = false,
      stop = () => {};
    const count = story.findings.length;
    const onScroll = () => show(tall, scrolled(tall), count);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    import("./scene/daylight")
      .then(({ openDaylight }) =>
        openDaylight(box, {
          story,
          section: tall,
          still: isCalm(),
          settle: restNear,
          onProgress: (progress) => show(tall, progress, count),
        }),
      )
      .then((opened) => {
        removeEventListener("scroll", onScroll);
        if (gone) return opened.stop();
        stop = opened.stop;
        setScene(opened);
        setLook("scene");
      })
      // The story is also told in pictures, so nothing is lost without the scene.
      .catch(() => !gone && setLook("flat"));
    return () => {
      gone = true;
      removeEventListener("scroll", onScroll);
      stop();
    };
  }, [story, flat]);
  useEffect(() => scene?.hold(stopped), [scene, stopped]);
  return { section, host, look };
}

/** Brings a part into view when the keyboard reaches a link inside it. */
function showBeat(section: HTMLElement | null, beat: BeatName) {
  if (!section || section.classList.contains("flat")) return;
  const length = section.offsetHeight - innerHeight;
  const { from, to, rest } = BEATS[beat];
  const now = scrolled(section);
  if (now >= from && now < to) return;
  window.scrollTo({ top: section.offsetTop + rest * length });
}

function Beat({
  name,
  title,
  children,
}: {
  name: BeatName;
  title: string;
  children: ReactNode;
}) {
  const Heading = name === "start" ? "h1" : "h2";
  return (
    <div className={`beat ${name}`} data-beat={name}>
      <img src={`/scene/${name}.webp`} alt="" loading="lazy" />
      <div className="beat-words">
        <Heading
          aria-label={plain(title)}
          tabIndex={name === "start" ? -1 : undefined}
        >
          <Rise text={title} />
        </Heading>
        {children}
      </div>
    </div>
  );
}

function Measured({ story }: { story: Story }) {
  return (
    <Beat name="measure" title="First, | it measures">
      <p className="fade">
        This file is {story.pixels} dots wide and would print at {story.inches}{" "}
        inches.
      </p>
      <p className="figure fade">
        <strong>{story.dpi}</strong>
        <span>dots per inch, where the target is {TARGET_DPI}</span>
      </p>
      <div className="gauge fade" aria-hidden="true">
        <i style={{ width: `${(story.dpi / TARGET_DPI) * 100}%` }} />
      </div>
    </Beat>
  );
}

function Findings({ story }: { story: Story }) {
  return (
    <Beat name="findings" title="Then it writes | down what it found">
      <ol className="found">
        {story.findings.map((finding) => (
          <li key={finding.title}>
            <b>{finding.title}</b>
            <span>{finding.byApp ? "Measured" : "The model’s view"}</span>
          </li>
        ))}
      </ol>
      <p className="fade">
        {story.calls} model calls and {story.seconds.toFixed(1)} seconds, from
        upload to report.
      </p>
    </Beat>
  );
}

function Decided({ story }: { story: Story }) {
  return (
    <Beat name="decide" title="And you | decide">
      <p className="fade">
        Approval covers this exact file and this exact report. Nothing is sent
        to a printer.
      </p>
      <p className="fade small">
        {story.decision
          ? "In this recording a test script gave the answer, so the stamp says so."
          : "This recording is still waiting for a person."}
      </p>
    </Beat>
  );
}

export function ScrollStory({ story }: { story: Story }) {
  const movement = useMovement();
  const { section, host, look } = useScene(story, movement.stopped);
  return (
    <section
      className={`story ${look}`}
      ref={section}
      aria-label="One recorded inspection, from file to approval"
      onFocus={({ target }) => {
        const beat = target.closest<HTMLElement>("[data-beat]");
        if (beat) showBeat(section.current, beat.dataset.beat as BeatName);
      }}
    >
      <div className="pin">
        <div className="desk" ref={host} aria-hidden="true" />
        <Beat name="start" title="Catch the print | problem before | it prints">
          <p className="lead fade">
            An AI agent measures the artwork, looks at every page and writes up
            what it finds. You give the final approval.
          </p>
          <div className="ways fade">
            <Act href="#run/low-resolution">Watch a real run</Act>
            <a href="#system">See how it’s built</a>
          </div>
        </Beat>
        <Measured story={story} />
        <Findings story={story} />
        <Beat name="mistake" title="The model | can be wrong">
          <blockquote className="fade">“{story.mistaken}”</blockquote>
          <p className="fade">
            That is what it wrote about this file. Look closer: the last letters
            run off the green and disappear. So its opinions stay apart from the
            measurements, and it can’t approve anything.
          </p>
        </Beat>
        <Decided story={story} />
        {look === "scene" && <MovementButton {...movement} />}
        <div className="far" aria-hidden="true">
          <span>Scroll</span>
          <i />
        </div>
      </div>
    </section>
  );
}
