/* The front page of the artwork agent. Every figure and quote comes from a recorded run. */
import { useMemo } from "react";
import type { Replay } from "./api";
import {
  Closing,
  Inspections,
  Proof,
  StoryProblem,
  WhoDoesWhat,
  type Case,
} from "./home-parts";
import { ScrollStory } from "./scroll-story";
import { measuredDpi, storyOf, TARGET_DPI } from "./story";

/** What the recorded report says about each file, in a few words. */
function outcomeOf(replay: Replay): string {
  const findings = replay.run.report?.findings ?? [];
  const dpi = measuredDpi(replay);
  if (findings.some((f) => f.title === "Aspect-ratio mismatch"))
    return `The wrong shape, and ${dpi} DPI`;
  if (dpi !== null && dpi < TARGET_DPI)
    return `${dpi} DPI, where the target is ${TARGET_DPI}`;
  if (findings.some((f) => f.title === "PDF print resolution"))
    return "Needs a prepress specialist";
  if (findings.some((f) => f.detail === "Transparent pixels detected."))
    return "A transparent background";
  return `${dpi} DPI, on target`;
}

const caseOf = (replay: Replay): Case => ({
  label: replay.label,
  outcome: outcomeOf(replay),
  pictures: replay.run.previews.map((page) => `data:image/png;base64,${page}`),
});

export function Home({
  replays,
  problem,
}: {
  replays: Replay[];
  problem: string;
}) {
  // The scene is built from the story, so the same recordings must give the same story.
  const story = useMemo(() => storyOf(replays), [replays]);
  if (!story)
    return (
      <StoryProblem
        text={
          problem || (replays.length ? "The sample recording is missing." : "")
        }
      />
    );
  return (
    <div className="home">
      <ScrollStory story={story} />
      <Inspections cases={replays.map(caseOf)} />
      <WhoDoesWhat />
      <Proof />
      <Closing />
    </div>
  );
}
