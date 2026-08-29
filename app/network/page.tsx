import Link from "next/link";
import { readState } from "@/lib/store";
import { TrustScoreRing } from "@/components/TrustScoreRing";
import { StatusPill } from "@/components/StatusBadge";

function rupees(p: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(p / 100);
}

export default function NetworkPage() {
  const state    = readState();
  const merchant = state.merchants[0];
  const runs     = state.runs;
  const orders   = state.orders;

  return (
    <div className="space-y-14 fade-in">
      <div>
        <p className="label text-[var(--lime)]">Network</p>
        <h1 className="serif mt-3 text-5xl">Merchants under watch</h1>
      </div>

      {/* ── Merchant card ───────────────────────────────────── */}
      <section className="card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: merchant.trustScore >= 80 ? "var(--ok)" : merchant.trustScore >= 55 ? "var(--amber)" : "var(--rust)" }}
              />
              <p className="mono text-[10px] uppercase tracking-[0.2em] text-[var(--mute)]">
                {merchant.id}
              </p>
            </div>
            <h2 className="serif text-3xl">{merchant.name}</h2>
            <p className="mt-1 text-sm text-[var(--mute)]">
              {merchant.legalName} · {merchant.city}
            </p>
            <p className="mt-1 text-sm">
              GSTIN:{" "}
              {merchant.gstin
                ? <span className="mono text-[var(--ok)]">{merchant.gstin}</span>
                : <span className="text-[var(--rust)]">Unpublished</span>}
            </p>
            <p className="mt-3 text-sm text-[var(--mute)]">{merchant.tagline}</p>
          </div>
          <TrustScoreRing score={merchant.trustScore} size={108} animate={false} />
        </div>

        {/* Blockers */}
        <div className="mt-8">
          <p className="label text-[var(--mute)] mb-4">Trust blockers</p>
          {merchant.blockers.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-[var(--ok)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
              No open trust blockers — merchant is purchase-ready.
            </p>
          ) : (
            <ul className="space-y-2">
              {merchant.blockers.map(b => (
                <li key={b} className="flex items-start gap-3">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--rust)]" />
                  <span className="text-sm text-[var(--mute)]">{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Products */}
        <div className="mt-8 border-t border-[var(--line)] pt-6">
          <p className="label text-[var(--mute)] mb-4">Products</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {merchant.products.map(p => (
              <div key={p.sku} className="rounded border border-[var(--line)] p-4">
                <p className="mono text-[10px] text-[var(--mute)]">{p.sku}</p>
                <p className="mt-1 text-sm font-medium">{p.name}</p>
                <div className="mt-3 flex justify-between text-xs">
                  <span className="text-[var(--mute)]">Live price</span>
                  <span>{rupees(p.livePricePaise)}</span>
                </div>
                {p.claimedPricePaise !== p.livePricePaise && (
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--mute)]">Catalog claim</span>
                    <span className="text-[var(--rust)]">{rupees(p.claimedPricePaise)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-[var(--mute)]">Live stock</span>
                  <span>{p.liveStock} units</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-6 flex gap-4 text-sm">
          <Link href="/store" className="mono text-[10px] uppercase tracking-[0.18em] text-[var(--lime)] hover:underline">
            Open live origin →
          </Link>
          <Link href="/" className="mono text-[10px] uppercase tracking-[0.18em] text-[var(--mute)] hover:text-[var(--paper)]">
            Dispatch buyer
          </Link>
        </div>
      </section>

      {/* ── Runs ────────────────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="serif text-3xl">Buyer runs</h2>
          <Link href="/runs" className="mono text-[10px] uppercase tracking-[0.18em] text-[var(--mute)] hover:text-[var(--lime)]">
            All runs →
          </Link>
        </div>
        {runs.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm text-[var(--mute)]">No runs yet.</p>
            <Link href="/" className="btn btn-primary mt-4 text-sm">Start a buyer run</Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {runs.slice(0, 10).map(run => (
              <Link
                key={run.id}
                href={`/runs/${run.id}`}
                className="flex items-center justify-between py-4 gap-6 hover:bg-[var(--ink-2)] px-3 -mx-3 rounded transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm">{run.intent}</p>
                  <p className="mono mt-1 text-[10px] text-[var(--mute)]">
                    {run.id} · {new Date(run.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <StatusPill status={run.status} />
                  <span className="serif text-2xl tabular-nums">{run.trustScore}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ── Orders ──────────────────────────────────────────── */}
      <section>
        <h2 className="serif text-3xl mb-5">Verified orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-[var(--mute)]">No Razorpay orders yet.</p>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {orders.map(order => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="flex items-center justify-between py-4 px-3 -mx-3 rounded hover:bg-[var(--ink-2)] transition-colors"
              >
                <div>
                  <p className="mono text-sm">{order.razorpayOrderId}</p>
                  <p className="mt-1 text-xs text-[var(--mute)]">
                    {new Date(order.createdAt).toLocaleString()}
                    {order.mode === "demo" && " · demo"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm">{rupees(order.amountPaise)}</p>
                  <p className={`mono text-[10px] mt-1 ${order.status === "verified" ? "text-[var(--ok)]" : "text-[var(--mute)]"}`}>
                    {order.status}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
