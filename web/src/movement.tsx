/* One button that stops what moves by itself. The choice is remembered for the next visit. */
import { useState } from "react";
import { isCalm } from "./motion";

const KEY = "movement";

/** Some browsers refuse to store anything. The button then only counts for this visit. */
function readStopped(): boolean {
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
}
function keepStopped(stopped: boolean) {
  try {
    localStorage.setItem(KEY, stopped ? "off" : "on");
  } catch {
    // Nothing is lost but the memory of it.
  }
}

export function useMovement() {
  const [stopped, setStopped] = useState(readStopped);
  const toggle = () => {
    keepStopped(!stopped);
    setStopped(!stopped);
  };
  return { stopped, toggle };
}

export function MovementButton({
  stopped,
  toggle,
}: ReturnType<typeof useMovement>) {
  if (isCalm()) return null; // Nothing moves by itself then.
  return (
    <button
      type="button"
      className="movement"
      aria-label={stopped ? "Start the movement" : "Stop the movement"}
      onClick={toggle}
    >
      <span className={stopped ? "go" : "wait"} />
    </button>
  );
}
