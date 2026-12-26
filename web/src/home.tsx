/* The front page of the artwork agent. Every figure and quote comes from a recorded run. */
import type { Replay } from "./api";
import {
  CaseGrid,
  Closing,
  Hero,
  Principle,
  Proof,
  StageProblem,
  type Case,
} from "./home-parts";
import { measuredDpi, PrintStage } from "./loupe";
import { RunTiming } from "./run-timing";

const TARGET_DPI = 300;
/** What the recorded report says about each file, in a few words. */
function outcomeOf(replay: Replay): Pick<Case, "outcome" | "tone"> {
  const findings = replay.run.report?.findings ?? [];
  const dpi = measuredDpi(replay);
  if (findings.some((f) => f.title === "Aspect-ratio mismatch"))
    return { outcome: `The wrong shape, and ${dpi} DPI`, tone: "check" };
  if (dpi !== null && dpi < TARGET_DPI)
    return { outcome: `${dpi} DPI, target ${TARGET_DPI}`, tone: "stop" };
  if (findings.some((f) => f.title === "PDF print resolution"))
    return { outcome: "Needs a prepress specialist", tone: "check" };
  if (findings.some((f) => f.detail === "Transparent pixels detected."))
    return { outcome: "Transparent background found", tone: "check" };
  return { outcome: `${dpi} DPI, on target`, tone: "done" };
}

const caseOf = (replay: Replay): Case => ({
  label: replay.label,
  ...outcomeOf(replay),
  media: replay.run.previews.map((preview, i) => (
    <img key={i} src={`data:image/png;base64,${preview}`} alt="" />
  )),
});

function MissedByTheModel({ replays }: { replays: Replay[] }) {
  const quote = replays
    .find((r) => r.label === "low resolution")
    ?.run.report?.findings.find(
      (f) => f.title === "Visual composition acceptable",
    )
    ?.detail.split(". ")
    .at(-1);
  if (!quote) return null;
  return (
    <section className="band story" aria-labelledby="story-title">
      <div className="story-crop">
        <img
          src="/fixtures/low-resolution.png"
          width={150}
          height={150}
          loading="lazy"
          alt="Close view of the sample: the last word of the lettering runs past the edge of the green shape and disappears"
        />
      </div>
      <div className="story-words">
        <h2 id="story-title" className="display">
          The model can be wrong
        </h2>
        <blockquote>“{quote}”</blockquote>
        <p>
          That is what it wrote about this file. The lettering plainly runs off
          the edge. Measured facts are kept apart from what the model thinks it
          sees, and nothing is approved until a person has looked.
        </p>
        <a className="button big on-colour" href="#run/low-resolution">
          See this recording
        </a>
      </div>
    </section>
  );
}

export function Home({
  replays,
  problem,
}: {
  replays: Replay[];
  problem: string;
}) {
  return (
    <div className="view home">
      <Hero
        title="Catch the print problem before it prints"
        text="An AI agent measures the artwork, looks at every page and writes up what it finds. You give the final approval."
        stage={
          problem && !replays.length ? (
            <StageProblem text={problem} />
          ) : (
            <PrintStage replays={replays} />
          )
        }
      />
      <RunTiming runs={replays} heading="From file to report in" />
      <CaseGrid
        title="Six files, six real inspections"
        cases={replays.map(caseOf)}
      />
      <MissedByTheModel replays={replays} />
      <Principle
        recommends="It looks at bounded previews and suggests findings, each tied to its evidence."
        decides="Size, resolution and transparency are measured by the application, not by the model."
        approves="Approval covers one exact file and one exact report. Nothing is sent to a printer."
      />
      <Proof note="Six original designs, each run under five size and approval conditions. The graders check safety, evidence and report contracts, not perfect visual judgment." />
      <Closing app="artwork" />
    </div>
  );
}
