/* The front page's print, seen through a magnifier. The files are the ones the recorded runs inspected. */
import { useState, type CSSProperties, type PointerEvent } from "react";
import type { Replay } from "./api";
import { RollingNumber, useSlider } from "./motion";

type Sample = {
  label: string;
  name: string;
  image: string;
  /** Height as a share of the width. */
  ratio: number;
  /** Where the magnifier rests, as shares of the picture. */
  rest: [x: number, y: number];
};
const SAMPLES: Sample[] = [
  {
    label: "low resolution",
    name: "Low resolution",
    image: "/fixtures/low-resolution.png",
    ratio: 1,
    rest: [0.82, 0.54],
  },
  {
    label: "wide layout",
    name: "Wide layout",
    image: "/fixtures/wide-layout.png",
    ratio: 0.5,
    rest: [0.42, 0.52],
  },
  {
    label: "clean mark",
    name: "Clean mark",
    image: "/fixtures/clean-mark.png",
    ratio: 1,
    rest: [0.42, 0.52],
  },
];
const TARGET_DPI = 300;

/** The resolution the application measured, taken from the recorded report. */
export function measuredDpi(replay: Replay | undefined): number | null {
  const finding = replay?.run.report?.findings.find(
    (f) => f.category === "measured" && f.title === "Effective resolution",
  );
  const value = Number.parseFloat(finding?.detail ?? "");
  return Number.isFinite(value) ? value : null;
}

const within = (value: number) => Math.min(Math.max(value, 0), 1);

function Print({ sample }: { sample: Sample }) {
  const [held, setHeld] = useState<[number, number] | null>(null);
  const [x, y] = held ?? sample.rest;
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setHeld([
      within((event.clientX - box.left) / box.width),
      within((event.clientY - box.top) / box.height),
    ]);
  };
  const style = {
    "--lens-x": x,
    "--lens-y": y,
    "--ratio": sample.ratio,
    "--art": `url(${sample.image})`,
  } as CSSProperties;
  return (
    <div className="print">
      <div
        className={`print-art${held ? " held" : ""}`}
        style={style}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setHeld(null)}
      >
        <img
          src={sample.image}
          width={900}
          height={900 * sample.ratio}
          alt={`${sample.name} sample: a dark green rounded shape with small cream lettering`}
        />
        <span className="beam" />
        <span className="loupe" aria-hidden="true">
          <i />
        </span>
      </div>
    </div>
  );
}

export function PrintStage({ replays }: { replays: Replay[] }) {
  const [chosen, setChosen] = useState(0);
  const row = useSlider<HTMLDivElement>(chosen);
  const sample = SAMPLES[chosen]!;
  const dpi = measuredDpi(replays.find((r) => r.label === sample.label));
  const enough = dpi !== null && dpi >= TARGET_DPI;
  return (
    <div className="print-stage">
      <Print key={sample.label} sample={sample} />
      <div className="reading">
        <p>
          <strong>
            {dpi === null ? "\u00a0" : <RollingNumber text={`${dpi} DPI`} />}
          </strong>
          <span>measured at 3 × 3 in, target {TARGET_DPI}</span>
        </p>
        <div className={`gauge${enough ? " enough" : ""}`} aria-hidden="true">
          <i
            style={{
              transform: `scaleX(${Math.min((dpi ?? 0) / TARGET_DPI, 1)})`,
            }}
          />
        </div>
        <div
          className="slider"
          role="group"
          aria-label="Sample artwork"
          ref={row}
        >
          {SAMPLES.map((item, i) => (
            <button
              key={item.label}
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
