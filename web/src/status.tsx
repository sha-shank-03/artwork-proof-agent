/* What state something is in, and who decided it. A colour always comes with a mark that says the same. */
import type { ReactNode } from "react";
import { dayOf, type Decision } from "./decision";

export type MarkKind = "stop" | "check" | "done" | "empty";
const MARKS: Record<MarkKind, string> = {
  stop: "M12 7v6M12 16.6v.1",
  check: "M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6M12 16.8v.1",
  done: "M7.6 12.4l3 3 5.8-6.4",
  empty: "",
};

/** The state at this point of the run, so a list never gives away an ending before it is played. */
export const markFor = (state: string): MarkKind =>
  state === "completed"
    ? "done"
    : state.startsWith("awaiting")
      ? "check"
      : ["failed", "cancelled"].includes(state)
        ? "stop"
        : "empty";

export function Mark({ kind }: { kind: MarkKind }) {
  return (
    <svg className={`mark ${kind}`} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" />
      {MARKS[kind] && <path d={MARKS[kind]} />}
    </svg>
  );
}

export function Pill({
  tone,
  children,
}: {
  tone: string;
  children: ReactNode;
}) {
  return <span className={`pill ${tone}`.trim()}>{children}</span>;
}

/** `recorded`: the recordings were approved by the test script that made them, not by a person. */
export function DecisionBadge({
  decision,
  recorded,
}: {
  decision: Decision | null;
  recorded: boolean;
}) {
  if (!decision) return null;
  const by = recorded ? "By a test script" : "By the reviewer";
  return (
    <div
      className={`decision-badge${decision.word === "Rejected" ? " no" : ""}`}
    >
      <strong>{decision.word}</strong>
      <span>
        {by}, {dayOf(decision.at)}
      </span>
    </div>
  );
}

export function cash(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(
      minor / 100,
    );
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`.trim();
  }
}
