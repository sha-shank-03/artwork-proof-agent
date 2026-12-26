import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { nextAction, type AppKind, type ConsoleRun } from "./console-types";
import { Mark, type MarkKind } from "./status";

const EVENT_MS = 900;
const HUMAN_STAGE = 4;
const STAGE_WORDS: Record<MarkKind, string> = {
  done: "Done",
  check: "Waiting for a person",
  stop: "Stopped here",
  empty: "Not reached",
};
export function RunOverview({
  app,
  run,
  replay,
}: {
  app: AppKind;
  run: ConsoleRun | null | undefined;
  replay: boolean;
}) {
  const events = run?.events || [],
    state = run?.state || "queued",
    next = nextAction(state, replay);
  const report = events.some((e) => ["proposal", "report"].includes(e.kind)),
    approval = events.some((e) => e.kind === "approval"),
    receipt = events.some(
      (e) => e.kind === "receipt" || e.title === "Proof approved",
    );
  const stages = [
    {
      name: app === "artwork" ? "Artwork input" : "Customer issue",
      sub: "Synthetic input",
      done: events.length > 0,
    },
    {
      name: "Application checks",
      sub: "Identity and limits",
      done: events.length > 0,
    },
    {
      name: "Model and tools",
      sub: events.some((e) => e.call)
        ? "Recorded model calls"
        : "Bounded investigation",
      done: events.some(
        (e) => e.kind === "tool" || e.call?.phase === "completed",
      ),
    },
    {
      name: app === "artwork" ? "Proof report" : "Resolution",
      sub: report ? "Backed by evidence" : "Answer or question",
      done: report || state === "completed",
    },
    {
      name: "Human review",
      sub:
        state === "awaiting_approval"
          ? "Waiting for approval"
          : state === "awaiting_input"
            ? "Waiting for an answer"
            : approval
              ? "Decision recorded"
              : state === "completed"
                ? "Not needed"
                : "Only when needed",
      done: approval,
    },
    {
      name: "Outcome",
      sub: receipt
        ? "Simulated receipt"
        : state === "completed"
          ? "Answered or escalated"
          : "Nothing done yet",
      done: state === "completed",
    },
  ];
  const waiting = ["awaiting_approval", "awaiting_input"].includes(state),
    stopped = ["failed", "cancelled"].includes(state)
      ? stages.findIndex((s) => !s.done)
      : -1;
  const kindOf = (done: boolean, i: number): MarkKind =>
    i === stopped
      ? "stop"
      : waiting && i === HUMAN_STAGE
        ? "check"
        : done
          ? "done"
          : "empty";
  return (
    <section className="run-overview">
      <ol className="run-flow" aria-label="Workflow stages">
        {stages.map((s, i) => {
          const kind = kindOf(s.done, i);
          return (
            <li key={s.name} className={"flow-stage " + kind}>
              <Mark kind={kind} />
              <strong>{s.name}</strong>
              <small>{s.sub}</small>
              <span className="sr-only">{STAGE_WORDS[kind]}</span>
            </li>
          );
        })}
      </ol>
      <div className="overview-heading">
        <strong>{next.title}</strong>
        <p>{next.text}</p>
      </div>
    </section>
  );
}

export function Playback({
  id,
  step,
  setStep,
  total,
}: {
  id: string;
  step: number;
  setStep: Dispatch<SetStateAction<number>>;
  total: number;
}) {
  const [playing, setPlaying] = useState(false),
    position = Math.min(step, total);
  useEffect(() => setPlaying(false), [id]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => setStep((previous) => Math.min(previous + 1, total)),
      EVENT_MS,
    );
    return () => clearInterval(timer);
  }, [playing, total, setStep]);
  useEffect(() => {
    if (position >= total) setPlaying(false);
  }, [position, total]);
  function seek(value: number) {
    setPlaying(false);
    setStep(value);
  }
  return (
    <div
      className="playback"
      role="group"
      aria-label="Recorded playback controls"
    >
      <div className="playback-buttons">
        <button
          aria-label={playing ? "Pause recording" : "Play recording"}
          onClick={() => {
            if (playing) setPlaying(false);
            else {
              if (position >= total) setStep(0);
              setPlaying(true);
            }
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button aria-label="Rewind recording" onClick={() => seek(0)}>
          <SkipBack size={14} />
        </button>
        <button
          aria-label="Previous event"
          disabled={position === 0}
          onClick={() => seek(position - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          aria-label="Next event"
          disabled={position >= total}
          onClick={() => seek(position + 1)}
        >
          <ChevronRight size={16} />
        </button>
        <button aria-label="Show final result" onClick={() => seek(total)}>
          <SkipForward size={14} />
        </button>
      </div>
      <label className="sr-only" htmlFor={"playback-" + id}>
        Recorded timeline position
      </label>
      <input
        id={"playback-" + id}
        type="range"
        min="0"
        max={total}
        value={position}
        onChange={(e) => seek(Number(e.target.value))}
      />
      <span className="count">
        {position} of {total} events
      </span>
    </div>
  );
}
