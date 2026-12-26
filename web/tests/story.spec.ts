import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Replay } from "../src/api";
import { decisionOf } from "../src/decision";
import {
  BEATS,
  BEAT_NAMES,
  findingsShown,
  restNear,
  storyOf,
} from "../src/story";

const recording = (file: string, label: string): Replay => ({
  ...JSON.parse(readFileSync(`public/replays/${file}.json`, "utf8")),
  label,
});
const lowResolution = recording("low-resolution", "low resolution");

test("the story takes its figures from the recording", () => {
  const story = storyOf([lowResolution])!;
  expect(story.dpi).toBe(50);
  expect(story.pixels).toBe(150);
  expect(story.inches).toBe(3);
  expect(story.calls).toBe(4);
  expect(story.seconds).toBeCloseTo(14.1, 1);
  expect(story.file).toBe("0cdf03ccd653");
  expect(story.day).toBe("13 Sept 2026");
  expect(story.findings).toHaveLength(6);
  expect(story.findings.filter((f) => f.byApp)).toHaveLength(3);
  expect(
    lowResolution.run.report!.findings.map((f) => f.detail).join(),
  ).toContain(story.mistaken);
});

test("there is no story without its recording or its measurement", () => {
  expect(storyOf([])).toBeNull();
  const unmeasured = {
    ...lowResolution,
    run: { ...lowResolution.run, report: null },
  };
  expect(storyOf([unmeasured])).toBeNull();
});

test("a recording that nobody decided is not shown as approved", () => {
  const waiting = {
    ...lowResolution,
    run: {
      ...lowResolution.run,
      events: lowResolution.run.events.filter((e) => e.kind !== "approval"),
    },
  };
  expect(storyOf([waiting])!.decision).toBeNull();
});

test("a rejection is never read as an approval", () => {
  const at = "2026-09-13T14:24:20Z";
  const event = { kind: "approval", title: "Proof rejected", detail: "", at };
  expect(decisionOf([event])).toEqual({ word: "Rejected", at });
  expect(decisionOf([])).toBeNull();
});

test("the parts of the story follow each other without overlapping", () => {
  BEAT_NAMES.slice(1).forEach((name, i) => {
    expect(BEATS[name].from).toBeGreaterThan(BEATS[BEAT_NAMES[i]!].to);
  });
});

test("less movement goes straight to the nearest settled part", () => {
  expect(restNear(0)).toBe(BEATS.start.rest);
  expect(restNear(0.13)).toBe(BEATS.start.rest);
  expect(restNear(0.19)).toBe(BEATS.measure.rest);
  expect(restNear(0.5)).toBe(BEATS.findings.rest);
  expect(restNear(1)).toBe(BEATS.decide.rest);
});

test("the findings appear one after another", () => {
  expect(findingsShown(0.3, 6)).toBe(0);
  expect(findingsShown(BEATS.findings.from + 0.01, 6)).toBe(1);
  expect(findingsShown(BEATS.findings.rest, 6)).toBe(6);
});
