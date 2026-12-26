import { ChevronRight } from "lucide-react";
import {
  money,
  type ConsoleRun,
  type Provenance,
  type TraceEvent,
} from "./console-types";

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
            className={e.call ? "model-event" : (EVENT_TONES[e.kind] ?? "")}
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
                {e.kind === "approval" && provenance && (
                  <p>In this recording, a test script gave this answer.</p>
                )}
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
        <div className="nothing">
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
