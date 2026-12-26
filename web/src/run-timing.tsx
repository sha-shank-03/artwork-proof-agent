/* Where the time went in one recorded run. Every bar and dot is a recorded event. */
import { useState } from "react";
import { money, type ConsoleRun, type TraceEvent } from "./console-types";
import { RollingNumber } from "./motion";
import { sentence } from "./route";

export type TimedRun = { label: string; run: ConsoleRun };
type Bar = { key: string; left: number; width: number; title: string };
type Timing = {
  total: number;
  toAnswer: number;
  calls: Bar[];
  tools: Bar[];
  people: Bar[];
};
const TICKS = 4;
const at = (event: TraceEvent) => new Date(event.at).getTime();
const seconds = (ms: number) => (ms / 1000).toFixed(1);
const readable = (name: string) => name.replaceAll("_", " ");

export function timingOf(events: TraceEvent[]): Timing | null {
  const [first] = events,
    last = events.at(-1);
  if (!first || !last || at(last) <= at(first)) return null;
  const start = at(first),
    total = at(last) - start;
  const share = (ms: number) => (ms / total) * 100;
  const approval = events.findIndex((e) => e.kind === "approval");
  // Timed up to where the wait for a person began, or to the end when there was none.
  const answered = approval > 0 ? events[approval - 1] : last;
  const point = (e: TraceEvent): Bar => ({
    key: String(e.seq),
    left: share(at(e) - start),
    width: 0,
    title: `${readable(e.title)}, at ${seconds(at(e) - start)} s`,
  });
  const calls = events.flatMap((e) => {
    const ms = e.call?.phase === "completed" ? e.call.durationMs : null;
    if (ms == null) return [];
    return [
      {
        key: String(e.seq),
        left: share(Math.max(at(e) - start - ms, 0)),
        width: share(ms),
        title: `Model call, ${seconds(ms)} s`,
      },
    ];
  });
  return {
    total,
    toAnswer: at(answered) - start,
    calls,
    tools: events.filter((e) => ["tool", "mcp"].includes(e.kind)).map(point),
    people: events.filter((e) => e.kind === "approval").map(point),
  };
}

function Lane({
  name,
  tone,
  bars,
  none = "None",
}: {
  name: string;
  tone: string;
  bars: Bar[];
  none?: string;
}) {
  return (
    <div className={`lane ${tone}`}>
      <span className="lane-name">{name}</span>
      <div className="lane-track">
        {bars.map((bar, i) => (
          <i
            key={bar.key}
            title={bar.title}
            style={{
              left: `${bar.left}%`,
              width: bar.width ? `${bar.width}%` : undefined,
              animationDelay: `${i * 60}ms`,
            }}
          />
        ))}
        {!bars.length && <em>{none}</em>}
      </div>
    </div>
  );
}

export function RunTiming({
  runs,
  heading,
}: {
  runs: TimedRun[];
  heading: string;
}) {
  const [chosen, setChosen] = useState(0);
  const current = runs[chosen];
  const timing = current && timingOf(current.run.events);
  if (!current || !timing) return null;
  const { run } = current;
  return (
    <section className="band timing" aria-labelledby="timing-title">
      <h2 id="timing-title" className="display">
        {heading}{" "}
        <span className="figure">
          <RollingNumber text={seconds(timing.toAnswer)} /> seconds
        </span>
      </h2>
      <div className="timing-card">
        <div className="timing-cases" role="group" aria-label="Recordings">
          {runs.map((item, i) => (
            <button
              key={item.run.id}
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
            >
              {sentence(item.label)}
            </button>
          ))}
        </div>
        <div className="timing-chart" key={run.id}>
          <Lane name="Model" tone="model" bars={timing.calls} />
          <Lane name="Tools" tone="tools" bars={timing.tools} />
          <Lane
            name="Person"
            tone="person"
            bars={timing.people}
            none="No approval asked for"
          />
          <div className="axis" aria-hidden="true">
            {Array.from({ length: TICKS + 1 }, (_, i) => (
              <span key={i}>{seconds((timing.total / TICKS) * i)} s</span>
            ))}
          </div>
          <p className="timing-note">
            {timing.calls.length} model{" "}
            {timing.calls.length === 1 ? "call" : "calls"},{" "}
            {timing.tools.length} tool{" "}
            {timing.tools.length === 1 ? "step" : "steps"} and an estimated{" "}
            {money(run.usedMicros)} of model use in the whole run.
            {timing.people.length > 0 &&
              " The headline stops where the wait for a person’s approval began."}
          </p>
        </div>
      </div>
    </section>
  );
}
