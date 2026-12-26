import { useEffect, useId, useRef, useState } from "react";
import { componentFor, type AppKind, type ConsoleRun } from "./console-types";
import { PageTitle } from "./header";
import { isCalm } from "./motion";
import { Pill } from "./status";
import { CONNECTIONS, nodesFor, type NodeInfo } from "./system-nodes";

const SAME_ROW = 5;
const STACKED = "(max-width: 1240px)";
type Edge = { d: string; active: boolean };

/** A line between two parts: straight across a row, or down, along and down between rows. */
function pathBetween(a: DOMRect, z: DOMRect, origin: DOMRect): string {
  if (Math.abs(a.top - z.top) < SAME_ROW) {
    const y = a.top + a.height / 2 - origin.top;
    return `M ${a.right - origin.left} ${y} L ${z.left - origin.left} ${y}`;
  }
  const x1 = a.left + a.width / 2 - origin.left,
    x2 = z.left + z.width / 2 - origin.left,
    y1 = a.bottom - origin.top,
    y2 = z.top - origin.top,
    middle = (y1 + y2) / 2;
  return `M ${x1} ${y1} L ${x1} ${middle} L ${x2} ${middle} L ${x2} ${y2}`;
}

function useEdges(app: AppKind, selected: string) {
  const grid = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  useEffect(() => {
    const box = grid.current;
    if (!box) return;
    const boxOf = (id: string) =>
      box
        .querySelector<HTMLElement>(`[data-component="${id}"]`)!
        .getBoundingClientRect();
    const measure = () => {
      const origin = box.getBoundingClientRect();
      setEdges(
        CONNECTIONS[app].map(([from, to]) => ({
          d: pathBetween(boxOf(from), boxOf(to), origin),
          active: from === selected || to === selected,
        })),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    measure();
    return () => observer.disconnect();
  }, [app, selected]);
  return { grid, edges };
}

function Edges({ edges }: { edges: Edge[] }) {
  const marker = useId().replaceAll(":", "");
  return (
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
      {edges.map((edge, i) => (
        <path
          key={i}
          d={edge.d}
          className={edge.active ? "active" : ""}
          markerStart={`url(#${marker})`}
          markerEnd={`url(#${marker})`}
        />
      ))}
    </svg>
  );
}

function Inspector({ node, observed }: { node: NodeInfo; observed: number }) {
  return (
    <>
      <span className="node-icon">
        <node.icon size={24} aria-hidden="true" />
      </span>
      <h3>{node.title}</h3>
      <Pill tone={node.tone ?? ""}>{node.tag}</Pill>
      <dl>
        <dt>Receives</dt>
        <dd>{node.input}</dd>
        <dt>Returns</dt>
        <dd>{node.output}</dd>
        <dt>Limits the code enforces</dt>
        <dd>{node.control}</dd>
        <dt>What can happen next</dt>
        <dd>{node.next}</dd>
      </dl>
      <p className="quiet">
        {observed
          ? `${observed} matching ${observed === 1 ? "event" : "events"} in the visible run.`
          : "No matching events in the visible run. This is not a claim that the component was unused."}
      </p>
    </>
  );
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
    (app === "artwork" ? "claude-haiku-4-5-20251001" : "gpt-5.6-luna");
  const nodes = nodesFor(app, model);
  const [selected, setSelected] = useState("llm");
  const { grid, edges } = useEdges(app, selected);
  const inspector = useRef<HTMLElement>(null);
  /** Below this width the details sit under the map, so bring them into view. */
  const choose = (id: string) => {
    setSelected(id);
    if (!matchMedia(STACKED).matches) return;
    inspector.current?.scrollIntoView({
      block: "nearest",
      behavior: isCalm() ? "auto" : "smooth",
    });
  };
  const node = nodes.find((n) => n.id === selected)!;
  const observed =
    run?.events.filter((e) => componentFor(e) === selected).length ?? 0;
  return (
    <section className="view">
      <PageTitle
        title="How the pieces connect"
        text="These are the only connections a live run may use. Choose a part to see what it receives, returns and is not allowed to do."
      />
      <div className="map-layout">
        <div className="map-surface">
          <div className="map-grid" ref={grid}>
            <Edges edges={edges} />
            {nodes.map((n) => (
              <div className={`map-slot slot-${n.id}`} key={n.id}>
                <button
                  className={`system-node ${n.tone ?? ""}`}
                  data-component={n.id}
                  aria-pressed={selected === n.id}
                  onClick={() => choose(n.id)}
                >
                  <span className="node-tag">
                    <n.icon size={18} aria-hidden="true" />
                    {n.tag}
                  </span>
                  <strong>{n.title}</strong>
                  <small>{n.sub}</small>
                </button>
              </div>
            ))}
            <p className="map-principle">
              <strong>The model recommends. Application code decides.</strong>
              <span>
                No line runs from the model to a payment or a printer.
              </span>
            </p>
          </div>
          <div className="map-foot">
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
            <p>
              The public recordings take a different path: your browser reads
              saved files. No API, database or model calls.
            </p>
          </div>
        </div>
        <aside
          ref={inspector}
          className="panel node-inspector"
          aria-live="polite"
        >
          <div className="inspector-body" key={selected}>
            <Inspector node={node} observed={observed} />
          </div>
        </aside>
      </div>
    </section>
  );
}
