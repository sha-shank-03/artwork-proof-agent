/* What follows the story on the front page. */
import { useEffect, useRef, type ReactNode } from "react";
import { SITES } from "./console-types";
import { EvaluationScore } from "./evaluation";
import { Act, plain, Rise } from "./rise";
import { sentence, slug } from "./route";

const WHO: [who: string, what: string][] = [
  [
    "The model suggests",
    "It looks at small previews and writes findings, each tied to its evidence.",
  ],
  [
    "Code measures",
    "Size, resolution and transparency are worked out by the application, never by the model.",
  ],
  [
    "A person approves",
    "One yes covers one exact file and one exact report. Nothing is sent to a printer.",
  ],
];

/** Its words rise when it comes into view. */
function Section({
  name,
  title,
  children,
}: {
  name: string;
  title: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }) => {
            target.classList.add("in");
            seen.unobserve(target);
          });
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    box.current
      .querySelectorAll("h2, .rows > *, .fade, .photo")
      .forEach((node) => seen.observe(node));
    return () => seen.disconnect();
  }, []);
  return (
    <section className={`part ${name}`} ref={box} aria-label={plain(title)}>
      <h2 aria-label={plain(title)}>
        <Rise text={title} />
      </h2>
      {children}
    </section>
  );
}

export type Case = { label: string; outcome: string; pictures: string[] };
/** Every recording, each one a way into the run view. */
export function Inspections({ cases }: { cases: Case[] }) {
  return (
    <Section name="inspections" title="Six files, | six real inspections">
      <ul className="rows">
        {cases.map((item) => (
          <li key={item.label}>
            <a href={`#run/${slug(item.label)}`}>
              <span className="prints" aria-hidden="true">
                {item.pictures.map((picture) => (
                  <img key={picture.slice(-40)} src={picture} alt="" />
                ))}
              </span>
              <b>{sentence(item.label)}</b>
              <span>{item.outcome}</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function WhoDoesWhat() {
  return (
    <Section name="who" title="Who does what">
      <div className="split">
        <div>
          <ul className="rows">
            {WHO.map(([who, what]) => (
              <li key={who}>
                <b>{who}</b>
                <span>{what}</span>
              </li>
            ))}
          </ul>
          <div className="fade">
            <Act href="#system">Open the system map</Act>
          </div>
        </div>
        <div className="photo">
          <img
            src="/scene/measure.webp"
            alt="A brass magnifier over the recorded artwork, with its square dots plainly visible"
            loading="lazy"
          />
        </div>
      </div>
    </Section>
  );
}

export function Proof() {
  return (
    <Section name="proof" title="Tested with | real model runs">
      <div className="proof-body fade">
        <EvaluationScore />
        <div>
          <p>
            Six original designs, each run under five size and approval
            conditions. The graders check safety, evidence and the report’s
            shape, not perfect visual judgment.
          </p>
          <p>
            These synthetic results are not a production success-rate claim.
          </p>
          <Act href="#brief">Read the reviewer brief</Act>
        </div>
      </div>
    </Section>
  );
}

export function Closing() {
  const { artwork, commerce } = SITES;
  return (
    <section className="closing" aria-labelledby="closing-title">
      <img src="/scene/decide.webp" alt="" loading="lazy" />
      <div>
        <h2 id="closing-title">Step through a run yourself</h2>
        <p>
          Every recording is a real model run, played back from saved files.
          Playing one makes no model call, payment or print order.
        </p>
        <Act href="#run">Open the recordings</Act>
        <ul>
          <li>
            <a href={artwork.source} target="_blank" rel="noopener noreferrer">
              Read the code on GitHub
            </a>
          </li>
          <li>
            <a href={commerce.url}>{commerce.name}</a>
          </li>
        </ul>
      </div>
    </section>
  );
}

export function Footer({ line }: { line: string }) {
  return (
    <footer className="footer">
      <span>
        Independent portfolio by Shashank. Not affiliated with Sticker Mule.
      </span>
      <span>{line}</span>
    </footer>
  );
}

/** Shown while the recordings load, and when they can't be. */
export function StoryProblem({ text }: { text: string }) {
  return (
    <section className="story-problem">
      <h1 tabIndex={-1}>Catch the print problem before it prints</h1>
      {text && <p role="alert">{text}</p>}
    </section>
  );
}
