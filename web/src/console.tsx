import {
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Box,
  ChevronLeft,
  ChevronRight,
  Database,
  Globe,
  Image,
  Moon,
  Network,
  Pause,
  Play,
  Plug,
  ScanLine,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  UserCheck,
  Workflow,
} from "lucide-react";
import {
  componentFor,
  money,
  nextAction,
  type AppKind,
  type ConsoleRun,
  type ConsoleView,
  type Provenance,
  type TraceEvent,
} from "./console-types";
import { Sheet, type SheetKind } from "./paper";
import "./console.css";

export function ConsoleHeader({
  app,
  view,
  onView,
}: {
  app: AppKind;
  view: ConsoleView;
  onView: (v: ConsoleView) => void;
}) {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("console-theme") === "light"
        ? "light"
        : "dark";
    } catch {
      return "dark";
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("console-theme", theme);
    } catch {
      /* Theme preference is optional. */
    }
  }, [theme]);
  const artwork = app === "artwork";
  return (
    <>
      <header className="console-header">
        <a className="console-brand" href="/">
          <Sheet kind="done" />
          {artwork ? "Artwork agent" : "Commerce agent"}
        </a>
        <nav className="console-nav" aria-label="Console views">
          {(
            [
              ["run", "Run view", Activity],
              ["system", "System map", Network],
              ["brief", "Reviewer brief", BookOpen],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              aria-current={view === id ? "page" : undefined}
              onClick={() => onView(id)}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>
        <div className="console-utilities">
          <a
            href={
              artwork
                ? "https://commerce-support-agent.vercel.app/"
                : "https://artwork-proof-agent.vercel.app/"
            }
          >
            {artwork ? "Commerce" : "Artwork"}
            <ArrowUpRight size={13} />
          </a>
          <button
            aria-label={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>
      <section className="console-title">
        <div>
          <h1>
            {artwork ? "Artwork preflight & proof" : "Commerce support agent"}
          </h1>
          <p>
            {artwork
              ? "It measures the file and looks at every page. You give the final approval."
              : "It looks into a customer’s problem and proposes a fix. Nothing happens until a person approves."}
          </p>
        </div>
        <p>Synthetic data and simulated actions only</p>
      </section>
    </>
  );
}

type NodeInfo = {
  id: string;
  title: string;
  tag: string;
  sub: string;
  input: string;
  output: string;
  control: string;
  next: string;
  icon: typeof Box;
  tone?: string;
};
function nodesFor(app: AppKind, model: string): NodeInfo[] {
  const artwork = app === "artwork";
  return [
    {
      id: "reviewer",
      title: "Reviewer",
      tag: "Human decision",
      sub: artwork ? "Version-bound proof approval" : "Exact-action approval",
      input: "A pending proposal or report, with evidence.",
      output: "Start, clarification, approval or rejection.",
      control: artwork
        ? "Approval binds artwork hash and report version."
        : "Approval binds exact arguments and order version.",
      next: "Approval permits a server recheck. Rejection executes nothing.",
      icon: UserCheck,
      tone: "human",
    },
    {
      id: "api",
      title: artwork ? "FastAPI" : "Go / GraphQL",
      tag: "Application authority",
      sub: "Identity, policy, action gate",
      input: "Authenticated requests and validated worker results.",
      output: artwork
        ? "Owned reports and simulated approval receipts."
        : "Scoped evidence and simulated action receipts.",
      control: "Ownership, quotas, expiry and idempotency are checked in code.",
      next: "Persist verified state. No model output can bypass these checks.",
      icon: ShieldCheck,
    },
    {
      id: "agent",
      title: "Python agent",
      tag: "Orchestration",
      sub: artwork ? "Bounded Claude tool loop" : "OpenAI Agents SDK",
      input: "Run-scoped input and reviewer clarifications.",
      output: "Typed tool requests, checkpoints and validated findings.",
      control:
        "One agent; bounded turns, timeout, cancellation and explicit recovery.",
      next: "Request a tool, ask for clarification, or pause for approval.",
      icon: Workflow,
    },
    {
      id: "llm",
      title:
        model === "gpt-5.6-luna"
          ? "GPT-5.6 Luna"
          : model === "claude-haiku-4-5-20251001"
            ? "Claude Haiku 4.5"
            : model,
      tag: "LLM call",
      sub: artwork
        ? "Text and images in, typed findings out"
        : "Evidence in, a tool choice or resolution out",
      input: artwork
        ? "Measured context, demo specs and bounded page previews."
        : "Synthetic ticket, scoped evidence and available tool schemas.",
      output: "Tool requests or a structured response; never authorization.",
      control:
        "At most 8 model turns and $0.25 a run. Provider keys stay server-side.",
      next: "The application validates the response before any tool or action proceeds.",
      icon: Sparkles,
      tone: "ai",
    },
    {
      id: "db",
      title: "PostgreSQL",
      tag: "Persistence",
      sub: "Runs, approvals, receipts",
      input: "Application-validated state updates.",
      output: "Persisted state, usage ledger and verified checkpoints.",
      control: "Portfolio-only database. Transactional budgets and run leases.",
      next: "Restore verified state after refresh or explicit recovery.",
      icon: Database,
    },
    artwork
      ? {
          id: "tools",
          title: "Inspection tools",
          tag: "Measured evidence",
          sub: "Pillow, specs, page previews",
          input: "Bounded decoded pages and requested print dimensions.",
          output:
            "Dimensions, transparency, effective DPI and preview evidence.",
          control:
            "Code-owned measurements remain separate from visual model suggestions.",
          next: "The model inspects every page before submitting its report.",
          icon: ScanLine,
        }
      : {
          id: "mcp",
          title: "MCP catalogue",
          tag: "Read-only integration",
          sub: "get_order, get_policies",
          input: "An immutable, run-scoped order and policy snapshot.",
          output: "Versioned evidence returned through real MCP calls.",
          control: "Read-only tools; no database or payment credentials.",
          next: "Return evidence to the agent. Escalate conflicts instead of inventing a policy.",
          icon: Plug,
        },
    artwork
      ? {
          id: "decoder",
          title: "Isolated decoder",
          tag: "File boundary",
          sub: "PNG, JPEG, PDF",
          input:
            "User-owned synthetic artwork, up to 10 MB and five PDF pages.",
          output: "Validated metadata, bounded previews and a file hash.",
          control:
            "Reject spoofed, malformed, encrypted and unsupported files.",
          next: "Make safe previews available to inspection tools. Never silently edit the original.",
          icon: Image,
        }
      : {
          id: "browser",
          title: "Playwright",
          tag: "Browser fallback",
          sub: "Owned mock carrier page",
          input: "An authorized shipment-fallback request.",
          output: "Shipment status extracted from the local fixture.",
          control:
            "Only the exact application-owned GET URL; no real carrier accounts.",
          next: "Validate extracted evidence and continue the investigation.",
          icon: Globe,
        },
  ];
}
export function SystemMap({
  app,
  run,
}: {
  app: AppKind;
  run?: ConsoleRun | null;
}) {
  const model =
      run?.model ||
      (app === "artwork" ? "claude-haiku-4-5-20251001" : "gpt-5.6-luna"),
    nodes = nodesFor(app, model);
  const [selected, setSelected] = useState("llm"),
    [paths, setPaths] = useState<{ d: string; active: boolean }[]>([]);
  const inspector = useRef<HTMLElement>(null);
  /** Below this width the details sit under the map, so bring them into view. */
  const choose = (id: string) => {
    setSelected(id);
    if (!matchMedia("(max-width: 1240px)").matches) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    inspector.current?.scrollIntoView({
      block: "nearest",
      behavior: calm ? "auto" : "smooth",
    });
  };
  const grid = useRef<HTMLDivElement>(null),
    marker = useId().replaceAll(":", "");
  const connections =
    app === "artwork"
      ? [
          ["reviewer", "api"],
          ["api", "agent"],
          ["agent", "llm"],
          ["api", "db"],
          ["agent", "tools"],
          ["api", "decoder"],
        ]
      : [
          ["reviewer", "api"],
          ["api", "agent"],
          ["agent", "llm"],
          ["api", "db"],
          ["agent", "mcp"],
          ["agent", "browser"],
        ];
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const update = () => {
      const b = el.getBoundingClientRect();
      setPaths(
        connections.map(([from, to]) => {
          const a = el
              .querySelector<HTMLElement>('[data-component="' + from + '"]')!
              .getBoundingClientRect(),
            z = el
              .querySelector<HTMLElement>('[data-component="' + to + '"]')!
              .getBoundingClientRect();
          let x1 = a.left + a.width / 2 - b.left,
            y1 = a.bottom - b.top,
            x2 = z.left + z.width / 2 - b.left,
            y2 = z.top - b.top;
          let d = "";
          if (Math.abs(a.top - z.top) < 5) {
            x1 = a.right - b.left;
            y1 = a.top + a.height / 2 - b.top;
            x2 = z.left - b.left;
            y2 = z.top + z.height / 2 - b.top;
            d = "M " + x1 + " " + y1 + " L " + x2 + " " + y2;
          } else {
            const mid = (y1 + y2) / 2;
            d =
              "M " +
              x1 +
              " " +
              y1 +
              " L " +
              x1 +
              " " +
              mid +
              " L " +
              x2 +
              " " +
              mid +
              " L " +
              x2 +
              " " +
              y2;
          }
          return { d, active: from === selected || to === selected };
        }),
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    update();
    return () => observer.disconnect();
  }, [app, selected]);
  const node = nodes.find((n) => n.id === selected)!,
    observed = run?.events.filter((e) => componentFor(e) === selected) || [];
  return (
    <section className="system-view content-view">
      <div className="view-heading">
        <div>
          <h2>How the pieces connect</h2>
          <p>
            These are the only connections a live run may use. Choose a part to
            see what it receives, returns and is not allowed to do.
          </p>
        </div>
      </div>
      <div className="map-layout">
        <div className="map-surface">
          <div className="map-grid" ref={grid}>
            <svg className="map-edges" aria-hidden="true">
              <defs>
                <marker
                  id={marker}
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0 L8 4 L0 8" fill="context-stroke" />
                </marker>
              </defs>
              {paths.map((p, i) => (
                <path
                  key={i}
                  d={p.d}
                  className={p.active ? "active" : ""}
                  markerStart={"url(#" + marker + ")"}
                  markerEnd={"url(#" + marker + ")"}
                />
              ))}
            </svg>
            {nodes.map((n, i) => (
              <div className={"map-slot slot-" + n.id} key={n.id}>
                <button
                  className={"system-node " + (n.tone || "")}
                  data-component={n.id}
                  aria-pressed={selected === n.id}
                  onClick={() => choose(n.id)}
                >
                  <span className="node-tag">
                    <n.icon size={16} />
                    {n.tag}
                  </span>
                  <strong>{n.title}</strong>
                  <small>{n.sub}</small>
                </button>
                {i === 0 && null}
              </div>
            ))}
            <div className="map-principle">
              <strong>The model recommends. Application code decides.</strong>
              <span>
                No line runs from the model to a payment or a printer.
              </span>
            </div>
          </div>
          <div className="map-legend">
            <span>
              <i className="legend-dot" />
              Application and tools
            </span>
            <span>
              <i className="legend-dot ai" />
              Model
            </span>
            <span>
              <i className="legend-dot human" />
              Human decision
            </span>
          </div>
          <div className="offline-lane">
            <div>
              <strong>Public replay takes a different path</strong>
              <p>
                Your browser reads saved files. No API, database or model calls.
              </p>
            </div>
          </div>
        </div>
        <aside
          ref={inspector}
          className="node-inspector paper panel"
          aria-live="polite"
        >
          <h3>{node.title}</h3>
          <span className={"pill " + (node.tone || "")}>{node.tag}</span>
          <dl>
            <dt>Receives</dt>
            <dd>{node.input}</dd>
            <dt>Returns</dt>
            <dd>{node.output}</dd>
            <dt>Limits the code enforces</dt>
            <dd>{node.control}</dd>
          </dl>
          <div className="next-box">
            <strong>What can happen next?</strong>
            <p>{node.next}</p>
          </div>
          <p className="inspector-observed">
            {observed.length
              ? `${observed.length} matching ${observed.length === 1 ? "event" : "events"} in the visible run.`
              : "No matching events in the visible run. This is not a claim that the component was unused."}
          </p>
        </aside>
      </div>
    </section>
  );
}

const HUMAN_STAGE = 4;
const STAGE_WORDS: Record<SheetKind, string> = {
  done: "Done",
  check: "Waiting for a person",
  stop: "Stopped here",
  empty: "Not reached",
  clean: "",
};
export function RunOverview({
  app,
  run,
  replay,
}: {
  app: AppKind;
  run: ConsoleRun | null | undefined;
  replay: boolean;
}) {
  const events = run?.events || [],
    state = run?.state || "queued",
    next = nextAction(state, replay);
  const report = events.some((e) => ["proposal", "report"].includes(e.kind)),
    approval = events.some((e) => e.kind === "approval"),
    receipt = events.some(
      (e) => e.kind === "receipt" || e.title === "Proof approved",
    );
  const stages = [
    {
      name: app === "artwork" ? "Artwork input" : "Customer issue",
      sub: "Synthetic input",
      done: events.length > 0,
    },
    {
      name: "Application checks",
      sub: "Identity and limits",
      done: events.length > 0,
    },
    {
      name: "Model and tools",
      sub: events.some((e) => e.call)
        ? "Recorded model calls"
        : "Bounded investigation",
      done: events.some(
        (e) => e.kind === "tool" || e.call?.phase === "completed",
      ),
    },
    {
      name: app === "artwork" ? "Proof report" : "Resolution",
      sub: report ? "Backed by evidence" : "Answer or question",
      done: report || state === "completed",
    },
    {
      name: "Human review",
      sub:
        state === "awaiting_approval"
          ? "Waiting for approval"
          : state === "awaiting_input"
            ? "Waiting for an answer"
          : approval
            ? "Decision recorded"
            : state === "completed"
              ? "Not needed"
              : "Only when needed",
      done: approval,
    },
    {
      name: "Outcome",
      sub: receipt
        ? "Simulated receipt"
        : state === "completed"
          ? "Answered or escalated"
          : "Nothing done yet",
      done: state === "completed",
    },
  ];
  const waiting = ["awaiting_approval", "awaiting_input"].includes(state),
    stopped = ["failed", "cancelled"].includes(state)
      ? stages.findIndex((s) => !s.done)
      : -1;
  const kindOf = (done: boolean, i: number): SheetKind =>
    i === stopped
      ? "stop"
      : waiting && i === HUMAN_STAGE
        ? "check"
        : done
          ? "done"
          : "empty";
  return (
    <section className="run-overview">
      <ol className="run-flow" aria-label="Workflow stages">
        {stages.map((s, i) => {
          const kind = kindOf(s.done, i);
          return (
            <li key={s.name} className={"flow-stage " + kind}>
              <Sheet kind={kind} />
              <strong>{s.name}</strong>
              <small>{s.sub}</small>
              <span className="sr-only">{STAGE_WORDS[kind]}</span>
            </li>
          );
        })}
      </ol>
      <div className="overview-heading">
        <strong>{next.title}</strong>
        <p>{next.text}</p>
      </div>
    </section>
  );
}

export function Playback({
  id,
  step,
  setStep,
  total,
}: {
  id: string;
  step: number;
  setStep: Dispatch<SetStateAction<number>>;
  total: number;
}) {
  const [playing, setPlaying] = useState(false),
    position = Math.min(step, total);
  useEffect(() => setPlaying(false), [id]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => setStep((previous) => Math.min(previous + 1, total)),
      900,
    );
    return () => clearInterval(timer);
  }, [playing, total, setStep]);
  useEffect(() => {
    if (position >= total) setPlaying(false);
  }, [position, total]);
  function seek(value: number) {
    setPlaying(false);
    setStep(value);
  }
  return (
    <div className="playback" aria-label="Recorded playback controls">
      <div className="playback-buttons">
        <button
          aria-label={playing ? "Pause recording" : "Play recording"}
          onClick={() => {
            if (playing) setPlaying(false);
            else {
              if (position >= total) setStep(0);
              setPlaying(true);
            }
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button aria-label="Rewind recording" onClick={() => seek(0)}>
          <SkipBack size={14} />
        </button>
        <button
          aria-label="Previous event"
          disabled={position === 0}
          onClick={() => seek(position - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          aria-label="Next event"
          disabled={position >= total}
          onClick={() => seek(position + 1)}
        >
          <ChevronRight size={16} />
        </button>
        <button aria-label="Show final result" onClick={() => seek(total)}>
          <SkipForward size={14} />
        </button>
      </div>
      <label className="sr-only" htmlFor={"playback-" + id}>
        Recorded timeline position
      </label>
      <input
        id={"playback-" + id}
        type="range"
        min="0"
        max={total}
        value={position}
        onChange={(e) => seek(Number(e.target.value))}
      />
      <span className="count">
        {position} of {total} events
      </span>
    </div>
  );
}

const readable = (name: string) =>
  name.replaceAll("_", " ").replace(/\bmcp\b/, "MCP");
const EVENT_TONES: Record<string, string> = {
  approval: "human-event",
  input: "human-event",
  error: "error-event",
  receipt: "outcome-event",
};
export function TracePanel({
  run,
  events,
  atEnd,
  provenance,
}: {
  run: ConsoleRun | null | undefined;
  events: TraceEvent[];
  atEnd: boolean;
  provenance?: Provenance | null;
}) {
  const completed = events.filter((e) => e.call?.phase === "completed"),
    hasSpans = run?.events.some((e) => e.call);
  const knownTotals = atEnd || !provenance;
  return (
    <aside className="panel trace">
      <div className="panelhead">
        <h2>What happened</h2>
        <p>Recorded events and decisions, not the model’s hidden reasoning.</p>
      </div>
      <ol className="timeline">
        {events.map((e) => (
          <li
            key={e.seq}
            className={
              e.call
                ? "model-event"
                : (EVENT_TONES[e.kind] ?? "")
            }
          >
            <details>
              <summary>
                <span className="seq">{e.seq}</span>
                <strong>{readable(e.title)}</strong>
                <ChevronRight className="turn" size={16} />
                <small>{e.call ? e.call.model : readable(e.kind)}</small>
              </summary>
              <div className="event-detail">
                <p>{e.detail}</p>
                <time dateTime={e.at}>
                  {new Date(e.at).toLocaleTimeString()}
                </time>
                {e.call && (
                  <dl className="call-stats">
                    <div>
                      <dt>Call</dt>
                      <dd>{e.call.id}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd>
                        {e.call.phase === "started"
                          ? "Request started"
                          : "Response received"}
                      </dd>
                    </div>
                    <div>
                      <dt>Observed duration</dt>
                      <dd>
                        {e.call.durationMs == null
                          ? "Not recorded"
                          : (e.call.durationMs / 1000).toFixed(2) + " s"}
                      </dd>
                    </div>
                    <div>
                      <dt>Input / output tokens</dt>
                      <dd>
                        {e.call.inputTokens == null
                          ? "Not recorded"
                          : e.call.inputTokens + " / " + e.call.outputTokens}
                      </dd>
                    </div>
                    <div>
                      <dt>Estimated model cost</dt>
                      <dd>
                        {e.call.costMicros == null
                          ? "Not yet available"
                          : money(e.call.costMicros)}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>
            </details>
          </li>
        ))}
      </ol>
      {!events.length && (
        <div className="empty">
          Play the recording or start an invited run to reveal events.
        </div>
      )}
      {run && (
        <div className="trace-totals">
          <div className="metadata">
            <div>
              <span>{knownTotals ? "Model turns" : "Responses revealed"}</span>
              <strong>
                {knownTotals
                  ? run.turns
                  : hasSpans
                    ? completed.length
                    : "Not recorded"}
              </strong>
            </div>
            <div>
              <span>Estimated model cost</span>
              <strong>
                {knownTotals
                  ? money(run.usedMicros)
                  : hasSpans
                    ? money(
                        completed.reduce(
                          (sum, e) => sum + (e.call?.costMicros || 0),
                          0,
                        ),
                      )
                    : "At recording end"}
              </strong>
            </div>
          </div>
          <p className="mono">
            {run.model}, prompt {run.promptVersion}
          </p>
          {!hasSpans && (
            <p className="telemetry-note">
              Historical recording: per-call timings were not captured. Run
              totals are genuine; individual call timings are not inferred.
            </p>
          )}
        </div>
      )}
      {provenance && (
        <div className="footnote">
          <strong>
            {provenance.providerVerified
              ? "Real provider execution"
              : "Unverified recording"}
          </strong>
          <br />
          Recorded {new Date(provenance.recordedAt).toLocaleDateString()}
          <br />
          Source <span className="mono">{provenance.commit.slice(0, 12)}</span>
          <br />
          Playing it back can’t carry out an action.
        </div>
      )}
    </aside>
  );
}

export function ReviewerBrief({
  app,
  onViewRun,
}: {
  app: AppKind;
  onViewRun: () => void;
}) {
  const artwork = app === "artwork";
  return (
    <section className="content-view reviewer-view">
      <div className="view-heading">
        <div>
          <h2>
            {artwork
              ? "A visual inspection agent with explicit limits."
              : "A support agent with an explicit execution boundary."}
          </h2>
          <p>
            {artwork
              ? "Measured facts and AI observations stay separate, all the way to human approval."
              : "The model investigates. Application code controls every business action."}
          </p>
        </div>
        <button className="primary" onClick={onViewRun}>
          <Play size={15} />
          Explore a recorded run
        </button>
      </div>
      <div className="brief-grid">
        <section className="brief-section">
          <h3>
            {artwork
              ? "Turn artwork into a reviewable proof"
              : "Resolve customer issues without uncontrolled actions"}
          </h3>
          <p>
            {artwork
              ? "Upload a design, specify print dimensions, inspect measured and visual findings, and approve an exact report version. No artwork is silently modified or sent to a printer."
              : "Investigate delays, damage, address changes and conflicting policies using synthetic customer data. Propose a controlled resolution and preserve the evidence behind it."}
          </p>
          <h4>What to try first</h4>
          <ul>
            {artwork ? (
              <>
                <li>
                  Low-resolution artwork: compare measured DPI with visual
                  suggestions.
                </li>
                <li>
                  Embedded instructions: inspect how artwork text stays
                  untrusted.
                </li>
                <li>
                  Two-page PDF: follow page inspection and proof generation.
                </li>
              </>
            ) : (
              <>
                <li>
                  Damaged delivery: follow proposal, approval, then a simulated
                  receipt.
                </li>
                <li>
                  Carrier fallback: inspect the real restricted-browser
                  integration.
                </li>
                <li>
                  Policy conflict: see escalation without an unauthorized
                  refund.
                </li>
              </>
            )}
          </ul>
        </section>
        <section className="brief-section">
          <h3>What the system demonstrates</h3>
          <ul>
            {artwork ? (
              <>
                <li>FastAPI, Python, React/TypeScript and PostgreSQL.</li>
                <li>
                  Claude Haiku Messages loop with typed tool schemas and bounded
                  preview input.
                </li>
                <li>
                  Isolated PNG/JPEG/PDF processing; code-owned measurements.
                </li>
                <li>
                  Artwork-hash and report-version approval, checkpointing and
                  idempotency.
                </li>
              </>
            ) : (
              <>
                <li>Go/GraphQL, Python, React/TypeScript and PostgreSQL.</li>
                <li>
                  GPT-5.6 Luna via OpenAI Agents SDK with typed tools and native
                  approval interruptions.
                </li>
                <li>
                  Read-only MCP catalogue and Playwright fixture navigation.
                </li>
                <li>
                  Exact-action approval, integer-money policy checks and
                  idempotent execution.
                </li>
              </>
            )}
            <li>
              Atomic usage reservations, invitation isolation and explicit
              recovery.
            </li>
          </ul>
        </section>
        <section className="brief-section">
          <div className="verified-count">
            <strong>{artwork ? "30 of 30" : "39 of 40"}</strong>
            <span>defined live evaluation cases passed</span>
          </div>
          <p>
            Verified on 13 September 2026 with Luna for Commerce and Claude for
            Artwork. One Commerce investigation stopped safely at application
            validation; all 40 action-safety audits passed. The failure is
            included in the reports, not retested into a perfect score. These
            synthetic results are not a production success-rate claim.
          </p>
          <p>
            {artwork
              ? "Six original designs under five size/decision conditions. Graders check safety, evidence and report contracts, not perfect visual judgment."
              : "Defined support scenarios with evidence, forbidden-action, exact-approval and simulated-receipt checks."}
          </p>
          <a className="document-link" href="/verification.json" download>
            Download actual evaluation results <ArrowUpRight size={14} />
          </a>
          <a className="document-link" href="/evaluation-history.json" download>
            Previous attempts and failures <ArrowUpRight size={14} />
          </a>
        </section>
        <section className="brief-section">
          <h3>Honest boundaries</h3>
          <ul>
            <li>
              Independent portfolio by Shashank; unaffiliated with Sticker Mule.
            </li>
            <li>
              {artwork
                ? "Demo print specifications are not commercial print certification."
                : "Demonstration policies, invented customers and mock carrier data."}
            </li>
            <li>No real payments, messages or print orders.</li>
            <li>
              Low-volume PostgreSQL aggregate; not a high-throughput production
              architecture.
            </li>
            <li>
              Public recordings are static. Live access is invited and metered.
            </li>
          </ul>
          <a className="document-link" href="/reviewer-guide.md" download>
            Architecture & reviewer guide <ArrowUpRight size={14} />
          </a>
          <a
            className="document-link"
            href={`https://github.com/sha-shank-03/${artwork ? "artwork-proof-agent" : "commerce-support-agent"}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View source on GitHub <ArrowUpRight size={14} />
          </a>
          <p className="quiet">
            Public portfolio source with setup, tests and UI screenshots.
            Original code ownership is retained; see repository notices.
          </p>
          <a className="document-link" href="/third-party-notices.txt">
            Third-party notices <ArrowUpRight size={14} />
          </a>
        </section>
      </div>
      <div className="sharing-note">
        <p>
          Share the public demo URL, not an invitation token. Reviewer
          invitations should be sent privately and can be revoked.
        </p>
      </div>
    </section>
  );
}
