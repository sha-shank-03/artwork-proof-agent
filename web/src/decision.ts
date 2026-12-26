/* Who decided, read from the recorded approval event and never inferred from a finished run. */
export type Decision = { word: "Approved" | "Rejected"; at: string };

export function decisionOf(
  events: { kind: string; title: string; detail: string; at: string }[],
): Decision | null {
  const event = events.filter((e) => e.kind === "approval").at(-1);
  if (!event) return null;
  const words = `${event.title} ${event.detail}`.toLowerCase();
  if (words.includes("reject")) return { word: "Rejected", at: event.at };
  return words.includes("approve") ? { word: "Approved", at: event.at } : null;
}

export const dayOf = (at: string) =>
  new Date(at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
