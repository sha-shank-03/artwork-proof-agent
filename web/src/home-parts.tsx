/* The sections both front pages share. What is different about each agent is in its own home.tsx. */
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { SITES, type AppKind } from "./console-types";
import { EvaluationScore } from "./evaluation";
import { sentence, slug } from "./route";

export function Hero({
  title,
  text,
  stage,
}: {
  title: string;
  text: string;
  stage: ReactNode;
}) {
  return (
    <section className="hero">
      <div className="hero-words">
        <h1 tabIndex={-1}>{title}</h1>
        <p>{text}</p>
        <div className="hero-actions">
          <a className="button big on-colour" href="#run">
            <Play size={18} aria-hidden="true" />
            Watch a real run
          </a>
          <a className="button big on-colour ghost" href="#system">
            See how it’s built
          </a>
        </div>
      </div>
      <div className="hero-stage">{stage}</div>
    </section>
  );
}

export type Case = {
  label: string;
  outcome: string;
  tone: "stop" | "check" | "done" | "";
  media: ReactNode;
};
/** Every recording, each one a way into the run view. */
export function CaseGrid({ title, cases }: { title: string; cases: Case[] }) {
  if (!cases.length) return null;
  return (
    <section className="band" aria-labelledby="cases-title">
      <h2 id="cases-title" className="display">
        {title}
      </h2>
      <ul className="cases">
        {cases.map((item) => (
          <li key={item.label}>
            <a href={`#run/${slug(item.label)}`}>
              <div className="case-media">{item.media}</div>
              <div className="case-words">
                <h3>{sentence(item.label)}</h3>
                <p className={item.tone}>{item.outcome}</p>
              </div>
              <ArrowRight className="case-go" size={22} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Principle({
  recommends,
  decides,
  approves,
}: {
  recommends: string;
  decides: string;
  approves: string;
}) {
  const lines = [
    ["The model recommends.", recommends],
    ["Code decides.", decides],
    ["A person approves.", approves],
  ] as const;
  return (
    <section className="band principle" aria-labelledby="principle-title">
      <h2 id="principle-title" className="sr-only">
        Who does what
      </h2>
      <dl>
        {lines.map(([line, detail]) => (
          <div key={line}>
            <dt>{line}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <a className="button big primary" href="#system">
        Open the system map
      </a>
    </section>
  );
}

export function Proof({ note }: { note: string }) {
  return (
    <section className="band proof" aria-labelledby="proof-title">
      <div>
        <h2 id="proof-title" className="display">
          Tested with real model runs
        </h2>
        <p>{note}</p>
        <p>These synthetic results are not a production success-rate claim.</p>
        <a href="#brief">Read the reviewer brief</a>
      </div>
      <EvaluationScore />
    </section>
  );
}

export function Closing({ app }: { app: AppKind }) {
  const sibling = SITES[app === "artwork" ? "commerce" : "artwork"];
  return (
    <section className="closing" aria-labelledby="closing-title">
      <h2 id="closing-title">Step through a run yourself</h2>
      <p>
        Every recording is a real model run, played back from saved files.
        Playing one makes no model call, payment or print order.
      </p>
      <div className="hero-actions">
        <a className="button big on-colour" href="#run">
          <Play size={18} aria-hidden="true" />
          Open the recordings
        </a>
        <a
          className="button big on-colour ghost"
          href={SITES[app].source}
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the code on GitHub
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
        <a className="button big on-colour ghost" href={sibling.url}>
          {sibling.name}
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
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

/** Shown in the hero when the recordings can't be loaded. */
export function StageProblem({ text }: { text: string }) {
  return (
    <p className="stage-problem" role="alert">
      {text}
    </p>
  );
}
