import { useCallback, useEffect, useState } from "react";
import type { ConsoleView } from "./console-types";

export type Route = { view: ConsoleView; item: string };
const VIEWS: ConsoleView[] = ["home", "run", "system", "brief"];

/** "#run/low-resolution" is the run view with that recording open. Anything unknown is the front page. */
export function parseRoute(hash: string): Route {
  const [name = "", item = ""] = hash.replace(/^#/, "").split("/");
  const view = VIEWS.find((v) => v === name) ?? "home";
  return { view, item: view === "run" ? item : "" };
}
export const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const sentence = (label: string) =>
  label.charAt(0).toUpperCase() + label.slice(1);

/** The view lives in the address, so links, the back button and a shared URL all work. */
export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", sync);
    // Catch a navigation between the first render and this subscription.
    sync();
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  /** Notes which recording is open, or none, without adding a step to the browser's history. */
  const noteItem = useCallback((label: string) => {
    const hash = label ? `#run/${slug(label)}` : "#run";
    window.history.replaceState(null, "", hash);
    setRoute(parseRoute(hash));
  }, []);
  return { route, noteItem };
}
