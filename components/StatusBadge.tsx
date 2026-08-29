import type { CheckStatus } from "@/lib/types";

type Status = CheckStatus | "running" | "blocked" | "complete" | "failed" | "awaiting_approval" | "awaiting_payment";

const CONFIG: Record<string, { dot: string; pill: string; label: string }> = {
  pass:              { dot: "var(--ok)",    pill: "pill-pass",    label: "Pass" },
  fail:              { dot: "var(--rust)",  pill: "pill-fail",    label: "Fail" },
  warn:              { dot: "var(--amber)", pill: "pill-warn",    label: "Warn" },
  pending:           { dot: "var(--mute)",  pill: "pill-pending", label: "Pending" },
  running:           { dot: "var(--lime)",  pill: "pill-running", label: "Running" },
  blocked:           { dot: "var(--rust)",  pill: "pill-blocked", label: "Blocked" },
  complete:          { dot: "var(--ok)",    pill: "pill-complete",label: "Complete" },
  failed:            { dot: "var(--rust)",  pill: "pill-fail",    label: "Failed" },
  awaiting_approval: { dot: "var(--amber)", pill: "pill-warn",    label: "Approval" },
  awaiting_payment:  { dot: "var(--lime)",  pill: "pill-running", label: "Payment" },
};

function get(status: string) {
  return CONFIG[status] ?? CONFIG["pending"];
}

export function StatusDot({ status, pulse }: { status: Status; pulse?: boolean }) {
  const cfg = get(status);
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full flex-shrink-0 ${pulse ? "live-dot" : ""}`}
      style={{ background: cfg.dot }}
    />
  );
}

export function StatusPill({ status }: { status: Status }) {
  const cfg = get(status);
  return <span className={`pill ${cfg.pill}`}>{cfg.label}</span>;
}

export function StatusIcon({ status, size = 16 }: { status: Status; size?: number }) {
  const icons: Record<string, string> = {
    pass:    "✓",
    fail:    "✕",
    warn:    "!",
    pending: "·",
    running: "↻",
    blocked: "✕",
    complete:"✓",
    failed:  "✕",
    awaiting_approval: "?",
    awaiting_payment:  "₹",
  };
  const cfg = get(status);
  return (
    <span
      className="mono flex-shrink-0 font-medium leading-none"
      style={{ color: cfg.dot, fontSize: size }}
    >
      {icons[status] ?? "·"}
    </span>
  );
}
