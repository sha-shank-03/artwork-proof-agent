import type { Story } from "../story";

export type DaylightOptions = {
  story: Story;
  /** The tall section whose scroll drives the scene. */
  section: HTMLElement;
  /** The reader prefers less movement: jump between settled moments. */
  still: boolean;
  settle: (progress: number) => number;
  onProgress: (progress: number) => void;
};
export type Daylight = {
  /** Stops what moves by itself. Scrolling still works. */
  hold: (on: boolean) => void;
  stop: () => void;
};
/** Draws the desk inside `host`. */
export function openDaylight(
  host: HTMLElement,
  options: DaylightOptions,
): Promise<Daylight>;
