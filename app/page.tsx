"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const PIPELINE = [
  {
    n: "01",
    stage: "Discover",
    color: "var(--lime)",
    desc: "AI buyer parses intent and resolves merchant + SKU from the trust network.",
  },
  {
    n: "02",
    stage: "Verify",
    color: "var(--lime)",
    desc: "Live fetch of PDP, catalog API, inventory API, and all published policies.",
  },
  {
    n: "03",
    stage: "Journey test",
    color: "var(--amber)",
    desc: "Autonomous checkout simulation: page load → add-to-cart → amount lock.",
  },
  {
    n: "04",
    stage: "Optimize",
    color: "var(--amber)",
    desc: "AI writes live fixes to the merchant origin — GSTIN, price, stock, policy.",
  },
  {
    n: "05",
    stage: "Approve",
    color: "var(--ok)",
    desc: "Buyer reviews post-repair evidence and approves the verified merchant.",
  },
  {
    n: "06",
    stage: "Pay",
    color: "var(--ok)",
    desc: "Razorpay order created, signed, and verified against merchant identity.",
  },
  {
    n: "07",
    stage: "Fulfill",
    color: "var(--ok)",
    desc: "Verified order committed, inventory decremented, audit trail sealed.",
  },
];

const BLOCKERS = [
  "GSTIN not published on merchant origin",
  "Catalog price ₹4,899 ≠ live PDP ₹5,299",
  "Claimed stock 18 overstates live count 4",
  "Returns policy unpublished — AI procurement hard block",
];

const INTENTS = [
  "Find a trusted merchant for indigo handwoven throws",
  "Source vegetable-dyed cotton home textiles from Jaipur",
  "Procure raw silk napkins for hospitality procurement",
];

export default function HomePage() {
  const router = useRouter();
  const [intent, setIntent] = useState(INTENTS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startRun() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent }),
      });
      if (!res.ok) throw new Error("Failed to create run");
      const run = await res.json() as { id: string };
      router.push(`/runs/${run.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-20 fade-in">

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="max-w-3xl pt-4">
        <p className="label text-[var(--lime)]">AI Commerce Trust Network</p>
        <h1 className="serif mt-5 text-[clamp(2.8rem,6vw,4.5rem)] leading-[0.92] tracking-tight">
          Machines should not buy<br />
          from merchants they<br />
          <span className="text-[var(--mute)]">cannot prove.</span>
        </h1>
        <p className="mt-7 max-w-lg text-base leading-relaxed text-[var(--mute)]">
          Veriqo dispatches an autonomous AI buyer that discovers a merchant,
          independently verifies identity, product, price, stock, and policies
          against live evidence, tests the purchase path, repairs whatever blocks
          trust, then settles on Razorpay — with a sealed audit trail.
        </p>
      </section>

      {/* ── Dispatch panel ─────────────────────────────────── */}
      <section className="card p-6 md:p-8">
        <div className="flex items-center gap-3 mb-5">
          <span className="live-dot h-2 w-2 rounded-full bg-[var(--lime)]" />
          <p className="label text-[var(--mute)]">Dispatch Aether — autonomous buyer</p>
        </div>

        <textarea
          value={intent}
          onChange={e => setIntent(e.target.value)}
          rows={2}
          className="w-full resize-none bg-transparent text-lg leading-relaxed outline-none placeholder:text-[var(--mute-2)]"
          placeholder="Describe your procurement intent…"
        />

        {/* Quick-fill intents */}
        <div className="mt-4 flex flex-wrap gap-2">
          {INTENTS.map(s => (
            <button
              key={s}
              onClick={() => setIntent(s)}
              className={`mono rounded border px-3 py-1 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                intent === s
                  ? "border-[var(--lime)] text-[var(--lime)]"
                  : "border-[var(--line)] text-[var(--mute)] hover:text-[var(--paper)]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[var(--mute)] max-w-sm">
            Demo merchant: <span className="text-[var(--paper)]">Lumen &amp; Loom</span> —
            seeded with price drift, stock mismatch, missing GSTIN, and an unpublished returns policy.
          </p>
          <div className="flex items-center gap-3">
            {error && <p className="mono text-xs text-[var(--rust)]">{error}</p>}
            <button
              onClick={startRun}
              disabled={busy || !intent.trim()}
              className="btn btn-primary min-w-[160px]"
            >
              {busy ? (
                <span className="flex items-center gap-2">
                  <span className="spin inline-block h-3.5 w-3.5 rounded-full border-2 border-[var(--ink)] border-t-transparent" />
                  Opening run…
                </span>
              ) : "Start buyer run →"}
            </button>
          </div>
        </div>
      </section>

      {/* ── Pipeline flow ───────────────────────────────────── */}
      <section>
        <p className="label text-[var(--mute)] mb-6">Full pipeline</p>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {PIPELINE.map((step, i) => (
            <li
              key={step.n}
              className="card p-4 relative"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <p className="mono text-[10px]" style={{ color: step.color }}>{step.n}</p>
              <p className="serif mt-3 text-lg leading-tight">{step.stage}</p>
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--mute)]">{step.desc}</p>
              {i < PIPELINE.length - 1 && (
                <span className="absolute -right-1.5 top-1/2 -translate-y-1/2 hidden lg:block mono text-[var(--line)] text-lg">›</span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* ── Live blockers preview ───────────────────────────── */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="card p-6">
          <p className="label text-[var(--mute)] mb-5">Live trust blockers — Lumen &amp; Loom</p>
          <ul className="space-y-3">
            {BLOCKERS.map(b => (
              <li key={b} className="flex items-start gap-3">
                <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--rust)]" />
                <span className="text-sm text-[var(--mute)]">{b}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-[var(--mute-2)]">
            Veriqo optimizer detects and repairs all four before the buyer approves payment.
          </p>
        </div>

        <div className="card p-6">
          <p className="label text-[var(--mute)] mb-5">What the AI verifies</p>
          <ul className="space-y-3">
            {[
              ["Merchant identity",   "GSTIN bound to legal entity name on live origin"],
              ["Product existence",   "SKU resolved and name matched on live PDP"],
              ["Price integrity",     "Catalog claim equals live page price, to the paisa"],
              ["Stock fidelity",      "Claimed inventory matches real-time stock API"],
              ["Policy completeness", "Shipping and returns policies published and substantive"],
              ["Checkout path",       "PDP → catalog → inventory → amount lock tested end-to-end"],
            ].map(([title, detail]) => (
              <li key={title} className="flex items-start gap-3">
                <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--ok)]" />
                <div>
                  <p className="text-sm">{title}</p>
                  <p className="text-xs text-[var(--mute)]">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

    </div>
  );
}
