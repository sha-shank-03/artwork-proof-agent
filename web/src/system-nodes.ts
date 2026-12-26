/* The parts of each system and the only connections a live run may use. */
import {
  Database,
  Globe,
  Image,
  Plug,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
} from "lucide-react";
import type { AppKind } from "./console-types";

export type NodeInfo = {
  id: string;
  title: string;
  tag: string;
  sub: string;
  input: string;
  output: string;
  control: string;
  next: string;
  icon: typeof Workflow;
  tone?: string;
};
export function nodesFor(app: AppKind, model: string): NodeInfo[] {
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

export const CONNECTIONS: Record<AppKind, [string, string][]> = {
  artwork: [
    ["reviewer", "api"],
    ["api", "agent"],
    ["agent", "llm"],
    ["api", "db"],
    ["agent", "tools"],
    ["api", "decoder"],
  ],
  commerce: [
    ["reviewer", "api"],
    ["api", "agent"],
    ["agent", "llm"],
    ["api", "db"],
    ["agent", "mcp"],
    ["agent", "browser"],
  ],
};
