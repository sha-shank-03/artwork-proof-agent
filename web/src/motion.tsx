/* Small pieces of movement. All of them go straight to the end when the reader prefers reduced motion. */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export const isCalm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Slides the highlight of a `.slider` to whichever child is chosen. Returns the row's ref. */
export function useSlider<T extends HTMLElement>(chosen: string | number) {
  // Held as state, so a row that appears later is measured and watched too.
  const [row, setRow] = useState<T | null>(null);
  const place = useCallback(() => {
    const item = row?.querySelector<HTMLElement>(
      ':is([aria-current="page"], [aria-selected="true"], [aria-pressed="true"])',
    );
    row?.style.setProperty("--x", `${item?.offsetLeft ?? 0}px`);
    row?.style.setProperty("--w", `${item?.offsetWidth ?? 0}px`);
  }, [row]);
  useLayoutEffect(place, [chosen, place]);
  useEffect(() => {
    if (!row) return;
    // The first placement is instant; only later choices slide.
    const frame = requestAnimationFrame(() => row.classList.add("moving"));
    const observer = new ResizeObserver(place);
    observer.observe(row);
    // The items change width when the font arrives, though the row may not.
    for (const item of row.children) observer.observe(item);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [row, place]);
  return setRow;
}

/** Keeps the chosen item of a sideways-scrolling strip in sight, without moving the page. */
export function useStrip<T extends HTMLElement>(chosen: string | number) {
  const box = useRef<T>(null);
  useEffect(() => {
    const strip = box.current;
    const item = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !item) return;
    const middle = item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2;
    strip.scrollTo({ left: middle, behavior: isCalm() ? "auto" : "smooth" });
  }, [chosen]);
  return box;
}

const DIGITS = Array.from({ length: 10 }, (_, digit) => digit);
/** Text such as "300 DPI" or "$48.00" whose digits roll into place. */
export function RollingNumber({ text }: { text: string }) {
  const characters = [...text];
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="roll" aria-hidden="true">
        {characters.map((character, i) => {
          // Counted from the end, so the units stay the units when a number grows.
          const key = characters.length - i;
          if (!/\d/.test(character))
            return (
              <span key={key}>{character === " " ? "\u00a0" : character}</span>
            );
          return (
            <span className="digit" key={key}>
              <span
                style={{ transform: `translateY(${Number(character) * -10}%)` }}
              >
                {DIGITS.map((digit) => (
                  <i key={digit}>{digit}</i>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
}

/** Counts up through a recording. With reduced motion it starts at the end, and plays only if asked. */
export function usePlayback(total: number, everyMs: number) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!total) return;
    if (isCalm() && !asked) {
      setStep(total);
      setPlaying(false);
      return;
    }
    if (!playing) return;
    const timer = setInterval(
      () => setStep((now) => Math.min(now + 1, total)),
      everyMs,
    );
    return () => clearInterval(timer);
  }, [total, playing, asked, everyMs]);
  const ended = total > 0 && step >= total;
  useEffect(() => {
    if (ended) setPlaying(false);
  }, [ended]);
  const toggle = () => {
    setAsked(true);
    if (ended) setStep(0);
    setPlaying(!playing || ended);
  };
  return { step, playing, ended, toggle };
}
