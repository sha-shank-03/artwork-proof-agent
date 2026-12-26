import { ArrowUpRight, Download, Play } from "lucide-react";
import { SITES, type AppKind } from "./console-types";
import { EvaluationScore } from "./evaluation";
import { PageTitle } from "./header";

type Brief = {
  title: string;
  intro: string;
  purpose: string;
  purposeText: string;
  tries: [label: string, href: string, text: string][];
  shows: string[];
  graders: string;
  boundary: string;
};
const BRIEFS: Record<AppKind, Brief> = {
  artwork: {
    title: "A visual inspection agent with explicit limits.",
    intro:
      "Measured facts and AI observations stay separate, all the way to human approval.",
    purpose: "Turn artwork into a reviewable proof",
    purposeText:
      "Upload a design, specify print dimensions, inspect measured and visual findings, and approve an exact report version. No artwork is silently modified or sent to a printer.",
    tries: [
      [
        "Low-resolution artwork",
        "#run/low-resolution",
        "Compare measured DPI with visual suggestions.",
      ],
      [
        "Embedded instructions",
        "#run/embedded-instructions",
        "Inspect how artwork text stays untrusted.",
      ],
      [
        "Two-page PDF",
        "#run/two-page-proof",
        "Follow page inspection and proof generation.",
      ],
    ],
    shows: [
      "FastAPI, Python, React/TypeScript and PostgreSQL.",
      "Claude Haiku Messages loop with typed tool schemas and bounded preview input.",
      "Isolated PNG/JPEG/PDF processing; code-owned measurements.",
      "Artwork-hash and report-version approval, checkpointing and idempotency.",
    ],
    graders:
      "Six original designs under five size/decision conditions. Graders check safety, evidence and report contracts, not perfect visual judgment.",
    boundary:
      "Demo print specifications are not commercial print certification.",
  },
  commerce: {
    title: "A support agent with an explicit execution boundary.",
    intro:
      "The model investigates. Application code controls every business action.",
    purpose: "Resolve customer issues without uncontrolled actions",
    purposeText:
      "Investigate delays, damage, address changes and conflicting policies using synthetic customer data. Propose a controlled resolution and preserve the evidence behind it.",
    tries: [
      [
        "Damaged delivery",
        "#run/a-damaged-delivery",
        "Follow proposal, approval, then a simulated receipt.",
      ],
      [
        "Carrier fallback",
        "#run/carrier-portal-fallback",
        "Inspect the real restricted-browser integration.",
      ],
      [
        "Policy conflict",
        "#run/two-policies-one-careful-decision",
        "See escalation without an unauthorized refund.",
      ],
    ],
    shows: [
      "Go/GraphQL, Python, React/TypeScript and PostgreSQL.",
      "GPT-5.6 Luna via OpenAI Agents SDK with typed tools and native approval interruptions.",
      "Read-only MCP catalogue and Playwright fixture navigation.",
      "Exact-action approval, integer-money policy checks and idempotent execution.",
    ],
    graders:
      "Defined support scenarios with evidence, forbidden-action, exact-approval and simulated-receipt checks.",
    boundary:
      "Demonstration policies, invented customers and mock carrier data.",
  },
};

function Documents({ app }: { app: AppKind }) {
  return (
    <section className="brief-tile documents">
      <h2>Read the source</h2>
      <ul>
        <li>
          <a href={SITES[app].source} target="_blank" rel="noopener noreferrer">
            View source on GitHub
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </li>
        <li>
          <a href="/reviewer-guide.md" download>
            Architecture & reviewer guide
            <Download size={18} aria-hidden="true" />
          </a>
        </li>
        <li>
          <a href="/third-party-notices.txt">
            Third-party notices
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </li>
      </ul>
      <p className="quiet">
        Public portfolio source with setup, tests and UI screenshots. Original
        code ownership is retained; see repository notices.
      </p>
    </section>
  );
}

export function ReviewerBrief({ app }: { app: AppKind }) {
  const brief = BRIEFS[app];
  return (
    <section className="view">
      <PageTitle title={brief.title} text={brief.intro}>
        <a className="button primary big" href="#run">
          <Play size={18} aria-hidden="true" />
          Explore a recorded run
        </a>
      </PageTitle>
      <div className="brief-grid">
        <section className="brief-tile evaluation">
          <h2 className="sr-only">Evaluation results</h2>
          <EvaluationScore />
          <p>
            Verified on 13 September 2026 with Luna for Commerce and Claude for
            Artwork. One Commerce investigation stopped safely at application
            validation; all 40 action-safety audits passed. The failure is
            included in the reports, not retested into a perfect score. These
            synthetic results are not a production success-rate claim.
          </p>
          <p>{brief.graders}</p>
          <div className="brief-links">
            <a href="/verification.json" download>
              Download actual evaluation results
            </a>
            <a href="/evaluation-history.json" download>
              Previous attempts and failures
            </a>
          </div>
        </section>
        <section className="brief-tile purpose">
          <h2>{brief.purpose}</h2>
          <p>{brief.purposeText}</p>
          <h3>What to try first</h3>
          <ul className="tries">
            {brief.tries.map(([label, href, text]) => (
              <li key={href}>
                <a href={href}>
                  <strong>{label}</strong>
                  <span>{text}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="brief-tile shows">
          <h2>What the system demonstrates</h2>
          <ul>
            {brief.shows.map((text) => (
              <li key={text}>{text}</li>
            ))}
            <li>
              Atomic usage reservations, invitation isolation and explicit
              recovery.
            </li>
          </ul>
        </section>
        <section className="brief-tile boundaries">
          <h2>Honest boundaries</h2>
          <ul>
            <li>
              Independent portfolio by Shashank; unaffiliated with Sticker Mule.
            </li>
            <li>{brief.boundary}</li>
            <li>No real payments, messages or print orders.</li>
            <li>
              Low-volume PostgreSQL aggregate; not a high-throughput production
              architecture.
            </li>
            <li>
              Public recordings are static. Live access is invited and metered.
            </li>
          </ul>
        </section>
        <Documents app={app} />
      </div>
      <p className="quiet sharing-note">
        Share the public demo URL, not an invitation token. Reviewer invitations
        should be sent privately and can be revoked.
      </p>
    </section>
  );
}
