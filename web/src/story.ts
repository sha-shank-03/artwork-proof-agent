/* The front page's story. Every figure, finding and quote is read from one recorded run. */
import type { Replay } from "./api";
import { dayOf, decisionOf, type Decision } from "./decision";

export const TARGET_DPI = 300;
/** The recording the front page tells. */
export const STORY_LABEL = "low resolution";
const RESOLUTION = "Effective resolution";
const LAYOUT = "Visual composition acceptable";
const HASH_LETTERS = 12;

export type Finding = { title: string; byApp: boolean };
export type Story = {
  picture: string;
  name: string;
  /** Print size in inches. */
  inches: number;
  /** The width of the file, worked out from the measured resolution. */
  pixels: number;
  dpi: number;
  file: string;
  report: string;
  findings: Finding[];
  /** What the model wrote about lettering that is plainly cut off. */
  mistaken: string;
  decision: Decision | null;
  day: string;
  seconds: number;
  calls: number;
};

/** The resolution the application measured, taken from the recorded report. */
export function measuredDpi(replay: Replay | undefined): number | null {
  const finding = replay?.run.report?.findings.find(
    (f) => f.category === "measured" && f.title === RESOLUTION,
  );
  const value = Number.parseFloat(finding?.detail ?? "");
  return Number.isFinite(value) ? value : null;
}

/** Seconds from the upload to the moment the wait for approval began. */
export function secondsToReport(events: Replay["run"]["events"]): number {
  const [first] = events;
  const approval = events.findIndex((e) => e.kind === "approval");
  const last = events[approval > 0 ? approval - 1 : events.length - 1];
  if (!first || !last) return 0;
  return (Date.parse(last.at) - Date.parse(first.at)) / 1000;
}

/** Null when the recording is missing or lacks something the page would have to make up. */
export function storyOf(replays: Replay[]): Story | null {
  const replay = replays.find((r) => r.label === STORY_LABEL);
  const run = replay?.run;
  const dpi = measuredDpi(replay);
  const [picture] = run?.previews ?? [];
  if (!run?.report || !run.width || !picture || dpi === null) return null;
  const decision = decisionOf(run.events);
  const layout = run.report.findings.find((f) => f.title === LAYOUT);
  return {
    picture: `data:image/png;base64,${picture}`,
    name: run.name,
    inches: run.width,
    pixels: Math.round(dpi * run.width),
    dpi,
    file: run.artworkHash.slice(0, HASH_LETTERS),
    report: run.reportDigest.slice(0, HASH_LETTERS),
    findings: run.report.findings.map((f) => ({
      title: f.title,
      byApp: f.evidence_id.startsWith("measurement:"),
    })),
    mistaken: layout?.detail.split(". ").at(-1) ?? "",
    decision,
    day: decision ? dayOf(decision.at) : "",
    seconds: secondsToReport(run.events),
    calls: run.events.filter((e) => e.call?.phase === "completed").length,
  };
}

/** Where each part of the story shows, as shares of the scroll. `rest` is its settled moment. */
export const BEATS = {
  start: { from: -1, to: 0.12, rest: 0 },
  measure: { from: 0.2, to: 0.38, rest: 0.3 },
  findings: { from: 0.44, to: 0.63, rest: 0.62 },
  mistake: { from: 0.68, to: 0.82, rest: 0.79 },
  decide: { from: 0.86, to: 2, rest: 1 },
} as const;
export type BeatName = keyof typeof BEATS;
export const BEAT_NAMES = Object.keys(BEATS) as BeatName[];

/** The settled moment nearest to where the reader is. Used when the reader prefers less movement. */
export function restNear(progress: number): number {
  const name =
    BEAT_NAMES.filter((n) => progress >= BEATS[n].from).at(-1) ?? "start";
  const next = BEAT_NAMES[BEAT_NAMES.indexOf(name) + 1];
  const between = next && progress > BEATS[name].to;
  const halfway = next ? (BEATS[name].to + BEATS[next].from) / 2 : 1;
  return BEATS[between && progress > halfway ? next : name].rest;
}

/** How many of the findings are on the page at this point. */
export function findingsShown(progress: number, total: number): number {
  const { from, to } = BEATS.findings;
  const whole = (to - from) * 0.7;
  const share = (progress - from) / whole;
  return Math.min(total, Math.max(0, Math.ceil(share * total)));
}
