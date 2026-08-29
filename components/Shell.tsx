"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ResetButton } from "./ResetButton";

const NAV = [
  { href: "/",        label: "Command",     short: "CMD" },
  { href: "/runs",    label: "Runs",        short: "RUN" },
  { href: "/network", label: "Network",     short: "NET" },
  { href: "/store",   label: "Live origin", short: "STR" },
  { href: "/audit",   label: "Audit",       short: "LOG" },
];

interface NetStats { runs: number; orders: number; trustScore: number }

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isStore = path.startsWith("/store");
  const [stats, setStats] = useState<NetStats | null>(null);

  useEffect(() => {
    if (isStore) return;
    let alive = true;

    async function poll() {
      try {
        const res = await fetch("/api/network", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json() as {
          merchants: Array<{ trustScore: number }>;
          orders: unknown[];
          audit: unknown[];
        };
        const runs = await fetch("/api/runs", { cache: "no-store" }).then(r => r.json()) as { runs: unknown[] };
        if (alive) {
          setStats({
            runs:       runs.runs.length,
            orders:     data.orders.length,
            trustScore: data.merchants[0]?.trustScore ?? 0,
          });
        }
      } catch { /* silent */ }
    }

    poll();
    const id = setInterval(poll, 6000);
    return () => { alive = false; clearInterval(id); };
  }, [isStore]);

  if (isStore) return <>{children}</>;

  const score = stats?.trustScore ?? 0;
  const scoreColor =
    score >= 80 ? "var(--ok)" : score >= 55 ? "var(--amber)" : "var(--rust)";

  return (
    <div className="min-h-screen">
      {/* ── Header ─────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[#0b0c0a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">

          {/* Wordmark */}
          <Link href="/" className="flex items-baseline gap-2.5 group">
            <span className="serif text-[22px] tracking-tight transition-colors group-hover:text-[var(--lime)]">
              Veriqo
            </span>
            <span className="mono text-[9px] uppercase tracking-[0.28em] text-[var(--mute)]">
              Trust network
            </span>
          </Link>

          {/* Nav */}
          <nav className="hidden items-center gap-1 sm:flex">
            {NAV.map(l => {
              const active = l.href === "/"
                ? path === "/"
                : path.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`mono rounded px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] transition-colors ${
                    active
                      ? "bg-[var(--line)] text-[var(--lime)]"
                      : "text-[var(--mute)] hover:text-[var(--paper)]"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>

          {/* Live stats bar */}
          <div className="flex items-center gap-5">
            {stats !== null && (
              <>
                <Stat label="Runs"   value={stats.runs}   />
                <Stat label="Orders" value={stats.orders} />
                <div className="flex items-center gap-2">
                  <span className="mono text-[9px] uppercase tracking-[0.2em] text-[var(--mute)]">
                    Trust
                  </span>
                  <span
                    className="mono text-[13px] font-medium tabular-nums"
                    style={{ color: scoreColor }}
                  >
                    {score}
                  </span>
                </div>
              </>
            )}
            {/* Live pulse */}
            <span
              className="live-dot h-1.5 w-1.5 rounded-full"
              style={{ background: scoreColor }}
            />
          </div>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────── */}
      <main className="mx-auto max-w-6xl px-5 py-10">{children}</main>

      {/* ── Footer ─────────────────────────────────────── */}
      <footer className="border-t border-[var(--line)] px-5 py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span className="mono text-[9px] uppercase tracking-[0.22em] text-[var(--mute)]">
            Veriqo · AI Commerce Trust Network
          </span>
          <div className="flex items-center gap-5">
            <span className="mono text-[9px] uppercase tracking-[0.18em] text-[var(--mute-2)]">
              Razorpay · Lumen &amp; Loom
            </span>
            <ResetButton />
          </div>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="mono text-[9px] uppercase tracking-[0.2em] text-[var(--mute)]">{label}</span>
      <span className="mono text-[12px] tabular-nums text-[var(--paper-2)]">{value}</span>
    </div>
  );
}
