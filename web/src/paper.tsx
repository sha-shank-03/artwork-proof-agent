/* Sheets and stamps, shared by both agent consoles. The colour of a sheet always comes with a mark that says the same. */
export type SheetKind = "stop" | "check" | "clean" | "done" | "empty";
const marks: Record<SheetKind, string> = {
  stop: "M8 7.5v5M8 15.6v.1",
  check: "M6 9.2a2 2 0 1 1 2.7 1.9c-.5.2-.7.6-.7 1.2M8 15.6v.1",
  clean: "",
  done: "M5 11.6l2.2 2.3 3.9-4.6",
  empty: "",
};

/** The state at this point of the run, so a list never gives away an ending before it is played. */
export const sheetFor = (state: string): SheetKind =>
  state === "completed"
    ? "done"
    : state.startsWith("awaiting")
      ? "check"
      : ["failed", "cancelled"].includes(state)
        ? "stop"
        : "clean";

export function Sheet({ kind }: { kind: SheetKind }) {
  return (
    <svg className={"sheet " + kind} viewBox="0 0 16 20" aria-hidden="true">
      <path className="page" d="M1 1h10l4 4v14H1z" />
      <path className="fold" d="M11 1v4h4z" />
      <path className="mark" d={marks[kind]} />
    </svg>
  );
}

type Decision = { word: "Approved" | "Rejected"; at: string };
/** Read from the recorded approval event, never inferred from a finished run. */
export function decisionOf(
  events: { kind: string; title: string; detail: string; at: string }[],
): Decision | null {
  const event = events.filter((e) => e.kind === "approval").at(-1);
  if (!event) return null;
  const words = `${event.title} ${event.detail}`.toLowerCase();
  if (words.includes("reject")) return { word: "Rejected", at: event.at };
  return words.includes("approve") ? { word: "Approved", at: event.at } : null;
}

export function Stamp({
  decision,
  fresh,
}: {
  decision: Decision | null;
  fresh: boolean;
}) {
  if (!decision) return null;
  return (
    <div
      className={
        "stamp" +
        (decision.word === "Rejected" ? " no" : "") +
        (fresh ? " fresh" : "")
      }
    >
      <strong>{decision.word}</strong>
      <span>
        By the reviewer,{" "}
        {new Date(decision.at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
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
