"use client";

import { useEffect, useState } from "react";
import type { AuditEvent } from "@/lib/types";

const ACTORS = ["all", "buyer", "verifier", "optimizer", "razorpay", "system", "merchant"];
const STAGES = ["all", "discover", "verify", "journey", "optimize", "approve", "pay", "fulfill"];

const ACTOR_COLORS: Record<string, string> = {
  buyer:     "var(--lime)",
  verifier:  "var(--ok)",
  optimizer: "var(--amber)",
  merchant:  "var(--blue)",
  razorpay:  "var(--ok)",
  system:    "var(--mute)",
};

const ACTOR_ICONS: Record<string, string> = {
  buyer:     "B",
  verifier:  "V",
  optimizer: "O",
  merchant:  "M",
  razorpay:  "R",
  system:    "S",
};

export default function AuditPage() {
  const [events, setEvents]       = useState<AuditEvent[]>([]);
  const [actor, setActor]         = useState("all");
  const [stage, setStage]         = useState("all");
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/network", { cache: "no-store" });
        const data = await res.json() as { audit: AuditEvent[] };
        setEvents(data.audit);
      } finally {
        setLoading(false);
      }
    }
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  const filtered = events.filter(e => {
    if (actor !== "all" && e.actor !== actor) return false;
    if (stage !== "all" && e.stage !== stage) return false;
    if (search && !e.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // Group by runId for visual separation
  const grouped: { runId: string; events: AuditEvent[] }[] = [];
  for (const ev of filtered) {
    const last = grouped[grouped.length - 1];
    if (last && last.runId === ev.runId) {
      last.events.push(ev);
    } else {
      grouped.push({ runId: ev.runId, events: [ev] });
    }
  }

  return (
    <div className="space-y-10 fade-in">
      <div>
        <p className="label text-[var(--lime)]">Immutable feed</p>
        <h1 className="serif mt-3 text-5xl">Audit trail</h1>
        <p className="mt-3 text-sm text-[var(--mute)]">
          Every action by every actor, in order. Append-only.
        </p>
      </div>

      {/* ── Filters ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-4 items-end">
        {/* Search */}
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search messages…"
            className="w-full bg-[var(--ink-2)] border border-[var(--line)] rounded px-3 py-2 text-sm outline-none focus:border-[var(--lime)] transition-colors placeholder:text-[var(--mute-2)]"
          />
        </div>

        {/* Actor filter */}
        <div className="flex flex-wrap gap-1.5">
          {ACTORS.map(a => (
            <button
              key={a}
              onClick={() => setActor(a)}
              className={`mono rounded px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] transition-colors border ${
                actor === a
                  ? "border-[var(--lime)] text-[var(--lime)] bg-[rgba(207,240,96,0.08)]"
                  : "border-[var(--line)] text-[var(--mute)] hover:text-[var(--paper)]"
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        {/* Stage filter */}
        <div className="flex flex-wrap gap-1.5">
          {STAGES.map(s => (
            <button
              key={s}
              onClick={() => setStage(s)}
              className={`mono rounded px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] transition-colors border ${
                stage === s
                  ? "border-[var(--lime)] text-[var(--lime)] bg-[rgba(207,240,96,0.08)]"
                  : "border-[var(--line)] text-[var(--mute)] hover:text-[var(--paper)]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <p className="mono text-[10px] text-[var(--mute)] ml-auto">
          {filtered.length} / {events.length} events
        </p>
      </div>

      {/* ── Timeline ────────────────────────────────────────── */}
      {loading ? (
        <div className="space-y-4">
          {[1,2,3,4,5].map(n => (
            <div key={n} className="skeleton h-14 rounded" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-[var(--mute)]">
            {events.length === 0
              ? "No events yet. Start a buyer run."
              : "No events match the current filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(group => (
            <div key={group.runId}>
              <p className="mono text-[10px] uppercase tracking-[0.2em] text-[var(--mute-2)] mb-3 pl-5">
                Run: {group.runId}
              </p>
              <ol>
                {group.events.map((ev, i) => (
                  <li
                    key={ev.id}
                    className={`relative pl-5 pb-4 last:pb-0 fade-in ${
                      i < group.events.length - 1 ? "audit-line" : ""
                    }`}
                    style={{ animationDelay: `${i * 20}ms` }}
                  >
                    {/* Actor dot */}
                    <span
                      className="absolute left-0 top-1 h-3.5 w-3.5 rounded-full flex items-center justify-center font-bold"
                      style={{
                        background: `${ACTOR_COLORS[ev.actor] ?? "var(--mute)"}20`,
                        color: ACTOR_COLORS[ev.actor] ?? "var(--mute)",
                        fontSize: 7,
                      }}
                    >
                      {ACTOR_ICONS[ev.actor] ?? "?"}
                    </span>

                    <div className="card p-3 hover:bg-[var(--ink-2)] transition-colors">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className="mono text-[9px] uppercase tracking-[0.16em]"
                          style={{ color: ACTOR_COLORS[ev.actor] ?? "var(--mute)" }}
                        >
                          {ev.actor}
                        </span>
                        <span className="mono text-[9px] text-[var(--mute-2)]">·</span>
                        <span className="mono text-[9px] uppercase tracking-[0.14em] text-[var(--mute)]">
                          {ev.stage}
                        </span>
                        <span className="mono text-[9px] text-[var(--mute-2)]">·</span>
                        <time className="mono text-[9px] text-[var(--mute-2)]">
                          {new Date(ev.at).toLocaleTimeString()}
                        </time>
                      </div>
                      <p className="text-sm leading-relaxed">{ev.message}</p>
                      {ev.data && Object.keys(ev.data).length > 0 && (
                        <pre className="mt-2 text-[10px] text-[var(--mute)] overflow-x-auto leading-relaxed">
                          {JSON.stringify(ev.data, null, 2)}
                        </pre>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
