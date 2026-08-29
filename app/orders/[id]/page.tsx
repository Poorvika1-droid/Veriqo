import { notFound } from "next/navigation";
import Link from "next/link";
import { readState } from "@/lib/store";

const ACTOR_COLORS: Record<string, string> = {
  buyer:     "#cff060",
  verifier:  "#72d094",
  optimizer: "#e8b840",
  merchant:  "#5090e0",
  razorpay:  "#72d094",
  system:    "#8a8370",
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id }    = await params;
  const state     = readState();
  const order     = state.orders.find(o => o.id === id);
  if (!order) notFound();

  const run      = state.runs.find(r => r.id === order.runId);
  const merchant = state.merchants.find(m => m.id === order.merchantId);
  const product  = merchant?.products.find(p => p.sku === order.sku);
  const trail    = state.audit.filter(e => e.runId === order.runId);

  const isVerified = order.status === "verified";

  return (
    <div className="space-y-10 fade-in">
      {/* ── Header ─────────────────────────────────────────── */}
      <div>
        <p className="label text-[var(--lime)]">Verified order</p>
        <h1 className="serif mt-3 text-4xl md:text-5xl break-all">{order.razorpayOrderId}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span
            className={`pill ${isVerified ? "pill-pass" : "pill-pending"}`}
          >
            {order.status}
          </span>
          <span className="pill pill-pending">{order.mode}</span>
          {run && (
            <Link href={`/runs/${run.id}`} className="mono text-[10px] uppercase tracking-[0.16em] text-[var(--mute)] hover:text-[var(--lime)]">
              Run {run.id} →
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* ── Left: order details ──────────────────────────── */}
        <div className="space-y-8 lg:col-span-3">
          <section className="card p-6">
            <h2 className="serif text-2xl mb-5">Order details</h2>
            <dl className="divide-y divide-[var(--line-2)]">
              {[
                ["Order ID",    order.razorpayOrderId,  true],
                ["Payment ID",  order.razorpayPaymentId ?? "—", true],
                ["Amount",      `₹${(order.amountPaise / 100).toFixed(2)}`, false],
                ["Currency",    order.currency, false],
                ["Mode",        order.mode, true],
                ["Status",      order.status, false],
                ["Created",     new Date(order.createdAt).toLocaleString(), false],
                ["Verified",    order.verifiedAt ? new Date(order.verifiedAt).toLocaleString() : "—", false],
              ].map(([label, value, isMono]) => (
                <div key={label as string} className="flex justify-between py-3 gap-4">
                  <dt className="text-xs text-[var(--mute)] flex-shrink-0">{label}</dt>
                  <dd className={`text-sm text-right break-all ${isMono ? "mono" : ""}`}>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Signature proof */}
          {order.razorpaySignature && order.razorpaySignature !== "demo_signature" && (
            <section className="card p-6">
              <h2 className="serif text-xl mb-3">Signature proof</h2>
              <p className="mono break-all text-[10px] text-[var(--ok)] leading-relaxed">
                {order.razorpaySignature}
              </p>
              <p className="mt-3 text-xs text-[var(--mute)]">
                HMAC-SHA256 of <span className="mono">{order.razorpayOrderId}|{order.razorpayPaymentId}</span> verified against Razorpay secret.
              </p>
            </section>
          )}

          {order.mode === "demo" && (
            <section className="card p-5">
              <p className="flex items-center gap-2 text-xs text-[var(--amber)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--amber)]" />
                Demo mode — payment settled on the Veriqo internal ledger. Add Razorpay keys for live orders.
              </p>
            </section>
          )}
        </div>

        {/* ── Right: merchant + trail ──────────────────────── */}
        <aside className="space-y-8 lg:col-span-2">
          {merchant && product && (
            <section className="card p-6">
              <h2 className="serif text-xl mb-4">Merchant & product</h2>
              <dl className="space-y-2 text-xs">
                {[
                  ["Merchant",     merchant.name],
                  ["Legal",        merchant.legalName],
                  ["GSTIN",        merchant.gstin ?? "—"],
                  ["City",         merchant.city],
                  ["Product",      product.name],
                  ["SKU",          product.sku],
                  ["Amount paid",  `₹${(order.amountPaise / 100).toFixed(2)}`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2">
                    <dt className="text-[var(--mute)]">{label}</dt>
                    <dd className="text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Sealed audit trail */}
          <section className="card p-6">
            <h2 className="serif text-xl mb-4">Sealed audit trail</h2>
            {trail.length === 0 ? (
              <p className="text-xs text-[var(--mute)]">No events.</p>
            ) : (
              <ol className="space-y-0">
                {trail.map((ev, i) => (
                  <li
                    key={ev.id}
                    className={`relative pl-5 pb-3 last:pb-0 ${i < trail.length - 1 ? "audit-line" : ""}`}
                  >
                    <span
                      className="absolute left-0 top-1 h-3 w-3 rounded-full flex items-center justify-center font-bold"
                      style={{
                        background: `${ACTOR_COLORS[ev.actor] ?? "#8a8370"}20`,
                        color: ACTOR_COLORS[ev.actor] ?? "#8a8370",
                        fontSize: 7,
                      }}
                    >
                      {ev.actor[0].toUpperCase()}
                    </span>
                    <p className="mono text-[9px] text-[var(--mute)] leading-none mb-0.5">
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
