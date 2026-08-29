"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PayButton } from "./PayButton";
import { TrustScoreRing } from "./TrustScoreRing";
import { StatusDot, StatusIcon, StatusPill } from "./StatusBadge";
import type {
  AuditEvent,
  BuyerRun,
  Merchant,
  Product,
  VerifiedOrder,
} from "@/lib/types";
import { PIPELINE_STAGES } from "@/lib/types";

type Payload = {
  run: BuyerRun;
  merchant?: Merchant;
  product?: Product;
  order?: VerifiedOrder;
  audit: AuditEvent[];
};

const STAGE_LABELS: Record<(typeof PIPELINE_STAGES)[number], string> = {
  discover: "Discover",
  verify:   "Verify",
  journey:  "Journey",
  optimize: "Optimize",
  approve:  "Approve",
  pay:      "Pay",
  fulfill:  "Fulfilled",
};

const ACTOR_COLORS: Record<string, string> = {
  buyer:     "var(--lime)",
  verifier:  "var(--ok)",
  optimizer: "var(--amber)",
  merchant:  "var(--blue)",
  razorpay:  "var(--ok)",
  system:    "var(--mute)",
};

export function RunWorkspace({ runId }: { runId: string }) {
  const [data, setData]       = useState<Payload | null>(null);
  const [error, setError]     = useState("");
  const [advancing, setAdvancing] = useState(false);
  const advancedRef = useRef(false);
  const prevScore   = useRef(0);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/runs/${runId}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Run not found");
    return res.json() as Promise<Payload>;
  }, [runId]);

  // Initial load + advance
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const d = await refresh();
        if (cancelled) return;
        setData(d);

        // Auto-advance if run is still in progress
        const { run } = d;
        if (
          !advancedRef.current &&
          run.status !== "complete" &&
          run.status !== "failed" &&
          run.status !== "awaiting_approval" &&
          run.status !== "awaiting_payment"
        ) {
          advancedRef.current = true;
          setAdvancing(true);
          const adv = await fetch(`/api/runs/${runId}/advance`, { method: "POST" });
          if (!adv.ok) {
            const body = await adv.json() as { error?: string };
            throw new Error(body.error ?? "Pipeline failed");
          }
          if (!cancelled) {
            const updated = await refresh();
            if (!cancelled) setData(updated);
          }
          setAdvancing(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed");
          setAdvancing(false);
        }
      }
    }

    init();
    return () => { cancelled = true; };
  }, [runId, refresh]);

  // Live poll while run is active
  useEffect(() => {
    if (!data) return;
    const { run } = data;
    if (
      run.status === "complete" ||
      run.status === "failed"
    ) return;

    const id = setInterval(async () => {
      try {
        const d = await refresh();
        setData(d);
      } catch { /* silent */ }
    }, 3500);

    return () => clearInterval(id);
  }, [data, refresh]);

  async function approve() {
    await fetch(`/api/runs/${runId}/approve`, { method: "POST" });
    const d = await refresh();
    setData(d);
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="mono text-[var(--rust)]">{error}</p>
        <button onClick={() => window.location.reload()} className="btn btn-ghost mt-4 text-sm">
          Reload
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-10 fade-in">
        <div className="skeleton h-8 w-64 rounded" />
        <div className="skeleton h-4 w-96 rounded" />
        <div className="grid grid-cols-7 gap-1">
          {PIPELINE_STAGES.map(s => <div key={s} className="skeleton h-16 rounded" />)}
        </div>
        <p className="mono text-sm text-[var(--mute)] text-center animate-pulse">
          Aether is opening the run…
        </p>
      </div>
    );
  }

  const { run, merchant, product, order, audit } = data;
  if (!run) {
    return (
      <div className="card p-8 text-center">
        <p className="mono text-[var(--rust)]">Run data unavailable.</p>
      </div>
    );
  }
  const stageIndex = PIPELINE_STAGES.indexOf(run.stage);
  if (run.trustScore !== prevScore.current) prevScore.current = run.trustScore;

  return (
    <div className="space-y-10 fade-in">

      {/* ── Header ─────────────────────────────────────────── */}
      <section className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-3">
            <StatusDot status={run.status} pulse={run.status === "running"} />
            <p className="mono text-[10px] uppercase tracking-[0.22em] text-[var(--mute)]">
              {run.id}
            </p>
            <StatusPill status={run.status} />
            {advancing && (
              <span className="mono text-[10px] text-[var(--lime)] flex items-center gap-1">
                <span className="spin inline-block h-2.5 w-2.5 rounded-full border-2 border-[var(--lime)] border-t-transparent" />
                Pipeline running
              </span>
            )}
          </div>
          <h1 className="serif text-3xl md:text-4xl leading-tight">{run.intent}</h1>
          <p className="mt-2 text-sm text-[var(--mute)]">
            Buyer <span className="text-[var(--paper)]">{run.buyerName}</span>
            {" · "}{run.buyerOrg}
            {merchant && <> · <span className="text-[var(--paper)]">{merchant.name}</span></>}
            {product && <> · <span className="mono text-[var(--mute-2)]">{product.sku}</span></>}
          </p>
        </div>

        <TrustScoreRing score={run.trustScore} size={100} animate />
      </section>

      {/* ── Pipeline stages ─────────────────────────────────── */}
      <ol className="grid grid-cols-4 gap-px bg-[var(--line)] lg:grid-cols-7 overflow-hidden rounded-lg">
        {PIPELINE_STAGES.map((stage, i) => {
          const past   = i < stageIndex;
          const active = i === stageIndex;
          return (
            <li
              key={stage}
              className={`px-3 py-4 transition-colors ${
                active
                  ? "bg-[var(--ink-3)]"
                  : past
                  ? "bg-[var(--ink-2)]"
                  : "bg-[var(--ink)]"
              } ${active ? "stage-pop" : ""}`}
            >
              <p className="mono text-[9px] text-[var(--mute)]">0{i + 1}</p>
              <p
                className={`mt-2 text-xs leading-tight ${
                  active
                    ? "text-[var(--lime)]"
                    : past
                    ? "text-[var(--ok)]"
                    : "text-[var(--mute-2)]"
                }`}
              >
                {past ? "✓ " : ""}{STAGE_LABELS[stage]}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* ── Left column ─────────────────────────────────── */}
        <div className="space-y-8 lg:col-span-3">

          {/* Trust checks */}
          <section className="card p-6">
            <h2 className="serif text-2xl mb-5">Independent verification</h2>
            {run.checks.length === 0 ? (
              <div className="space-y-3">
                {[1,2,3,4,5,6].map(n => (
                  <div key={n} className="skeleton h-10 w-full rounded" />
                ))}
                <p className="mono text-xs text-[var(--mute)] text-center">
                  Fetching live evidence…
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--line-2)]">
                {run.checks.map(check => (
                  <article key={check.dimension} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="mt-0.5 flex-shrink-0">
                      <StatusIcon status={check.status} size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium">{check.title}</p>
                        <StatusPill status={check.status} />
                      </div>
                      <p className="text-xs text-[var(--mute)] leading-relaxed">{check.detail}</p>
                      {check.evidenceIds.length > 0 && (
                        <p className="mono mt-1 text-[9px] text-[var(--mute-2)]">
                          {check.evidenceIds.length} evidence record{check.evidenceIds.length > 1 ? "s" : ""}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Journey test */}
          {run.journey.length > 0 && (
            <section className="card p-6">
              <h2 className="serif text-2xl mb-5">AI-commerce journey test</h2>
              <div className="space-y-3">
                {run.journey.map(step => (
                  <div key={step.id} className="flex items-start gap-3">
                    <StatusIcon status={step.status} size={13} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm">{step.label}</p>
                        <StatusPill status={step.status} />
                      </div>
                      <p className="text-xs text-[var(--mute)] mt-0.5">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Optimizations */}
          {run.optimizations.length > 0 && (
            <section className="card p-6">
              <h2 className="serif text-2xl mb-5">Merchant optimization</h2>
              <div className="divide-y divide-[var(--line-2)]">
                {run.optimizations.map(opt => (
                  <article key={opt.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      <span
                        className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full"
                        style={{ background: opt.applied ? "var(--ok)" : "var(--amber)" }}
                      />
                      <div>
                        <p className="text-xs text-[var(--mute)] mb-1">{opt.issue}</p>
                        <p className="text-sm">{opt.fix}</p>
                        <p className="mono mt-1.5 text-[9px] uppercase tracking-[0.16em]"
                           style={{ color: opt.applied ? "var(--ok)" : "var(--amber)" }}>
                          {opt.applied
                            ? `Applied · ${opt.appliedAt ? new Date(opt.appliedAt).toLocaleTimeString() : ""}`
                            : "Queued"}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* ── Right column ────────────────────────────────── */}
        <aside className="space-y-8 lg:col-span-2">

          {/* Gate / action panel */}
          <section className="card p-6">
            <h2 className="serif text-2xl mb-2">Gate</h2>
            <p className="text-xs text-[var(--mute)] mb-5">
              {run.status === "running"
                ? "Pipeline is running autonomously."
                : run.status === "awaiting_approval"
                ? "Verification complete. Human approval required before payment."
                : run.status === "awaiting_payment"
                ? "Approved. Razorpay payment ready."
                : run.status === "complete"
                ? "Run complete. Order verified and sealed."
                : run.status === "failed"
                ? "Run failed. Check the audit trail."
                : run.status.replace(/_/g, " ")}
            </p>

            {run.status === "awaiting_approval" && (
              <div className="space-y-4">
                {/* Score recap */}
                <div className="flex items-center gap-4 p-4 rounded-md bg-[var(--ink-3)]">
                  <TrustScoreRing score={run.trustScore} size={64} animate={false} />
                  <div>
                    <p className="text-sm">
                      All {run.checks.filter(c => c.status === "pass").length} of {run.checks.length} checks passing
                    </p>
                    <p className="text-xs text-[var(--mute)] mt-1">
                      {run.optimizations.filter(o => o.applied).length} fixes applied to merchant origin
                    </p>
                  </div>
                </div>
                <button onClick={approve} className="btn btn-primary w-full">
                  AI buyer approves purchase →
                </button>
              </div>
            )}

            {run.status === "awaiting_payment" && (
              <PayButton runId={run.id} />
            )}

            {run.status === "complete" && order && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--ok)]" />
                  <p className="text-sm text-[var(--ok)]">Order verified and sealed</p>
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[var(--mute)]">Order ID</dt>
                    <dd className="mono text-[var(--paper)]">{order.razorpayOrderId}</dd>
                  </div>
                  {order.razorpayPaymentId && (
                    <div className="flex justify-between">
                      <dt className="text-[var(--mute)]">Payment ID</dt>
                      <dd className="mono text-[var(--paper)]">{order.razorpayPaymentId}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[var(--mute)]">Amount</dt>
                    <dd>₹{(order.amountPaise / 100).toFixed(2)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--mute)]">Mode</dt>
                    <dd className="mono">{order.mode}</dd>
                  </div>
                </dl>
                <a
                  href={`/orders/${order.id}`}
                  className="btn btn-ghost w-full text-xs mt-2"
                >
                  View sealed order →
                </a>
              </div>
            )}

            {run.status === "running" && advancing && (
              <div className="space-y-2">
                {["Collecting live evidence", "Evaluating trust checks", "Testing purchase journey"].map((s, i) => (
                  <p
                    key={s}
                    className="mono text-xs text-[var(--mute)] flex items-center gap-2"
                    style={{ animationDelay: `${i * 200}ms` }}
                  >
                    <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-[var(--lime)]" />
                    {s}
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* Merchant context */}
          {merchant && product && (
            <section className="card p-6">
              <h2 className="serif text-xl mb-4">Merchant</h2>
              <dl className="space-y-2 text-xs">
                <Row label="Name"       value={merchant.name} />
                <Row label="Legal"      value={merchant.legalName} />
                <Row label="GSTIN"      value={merchant.gstin ?? "Unpublished"} valueClass={!merchant.gstin ? "text-[var(--rust)]" : ""} />
                <Row label="City"       value={merchant.city} />
                <Row label="SKU"        value={product.sku} mono />
                <Row label="Product"    value={product.name} />
                <Row
                  label="Live price"
                  value={`₹${(product.livePricePaise / 100).toFixed(2)}`}
                />
                {product.claimedPricePaise !== product.livePricePaise && (
                  <Row
                    label="Catalog claim"
                    value={`₹${(product.claimedPricePaise / 100).toFixed(2)}`}
                    valueClass="text-[var(--rust)]"
                  />
                )}
                <Row label="Live stock" value={`${product.liveStock} units`} />
              </dl>
              <a
                href="/store"
                className="mono mt-4 block text-[10px] uppercase tracking-[0.18em] text-[var(--lime)] hover:underline"
              >
                Open live origin →
              </a>
            </section>
          )}

          {/* Live evidence */}
          {run.evidence.length > 0 && (
            <section className="card p-6">
              <h2 className="serif text-xl mb-4">Live evidence</h2>
              <div className="space-y-4">
                {run.evidence.map(ev => (
                  <article key={ev.id}>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                        style={{ background: ev.ok ? "var(--ok)" : "var(--rust)" }}
                      />
                      <p className="mono text-[9px] uppercase tracking-[0.14em] text-[var(--mute)]">
                        {ev.dimension} · {ev.ok ? ev.statusCode : "fail"}
                      </p>
                    </div>
                    <p className="mono text-[10px] text-[var(--lime)] break-all leading-snug">
                      {ev.sourceUrl.replace(/^https?:\/\/[^/]+/, "")}
                    </p>
                    <div className="evidence-excerpt mt-1.5">{ev.excerpt}</div>
                    <p className="mono mt-1 text-[9px] text-[var(--mute-2)]">
                      {ev.contentHash.slice(0, 20)}…
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Audit trail */}
          <section className="card p-6">
            <h2 className="serif text-xl mb-4">Audit trail</h2>
            {audit.length === 0 ? (
              <p className="text-xs text-[var(--mute)]">No events yet.</p>
            ) : (
              <ol className="space-y-0">
                {audit.map((ev, i) => (
                  <li
                    key={ev.id}
                    className="relative pl-5 pb-4 last:pb-0 audit-line last:[&::before]:hidden"
                  >
                    <span
                      className="absolute left-0 top-1 h-3.5 w-3.5 rounded-full flex items-center justify-center text-[8px] font-bold"
                      style={{
                        background: `${ACTOR_COLORS[ev.actor] ?? "var(--mute)"}22`,
                        color: ACTOR_COLORS[ev.actor] ?? "var(--mute)",
                        fontSize: 8,
                      }}
                    >
                      {ev.actor[0].toUpperCase()}
                    </span>
                    <p className="mono text-[9px] text-[var(--mute)] leading-none mb-1">
                      {ev.actor} · {ev.stage} · {new Date(ev.at).toLocaleTimeString()}
                    </p>
                    <p className="text-xs leading-relaxed">{ev.message}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  valueClass = "",
}: {
  label: string;
  value: string;
  mono?: boolean;
  valueClass?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <dt className="text-[var(--mute)] flex-shrink-0">{label}</dt>
      <dd className={`text-right break-all ${mono ? "mono" : ""} ${valueClass}`}>{value}</dd>
    </div>
  );
}
