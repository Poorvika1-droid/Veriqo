import Link from "next/link";
import { readState } from "@/lib/store";
import { StatusDot, StatusPill } from "@/components/StatusBadge";

export default function RunsPage() {
  const { runs, merchants } = readState();

  return (
    <div className="space-y-10 fade-in">
      <div className="flex items-end justify-between">
        <div>
          <p className="label text-[var(--lime)]">Pipeline</p>
          <h1 className="serif mt-3 text-5xl">Buyer runs</h1>
        </div>
        <Link href="/" className="btn btn-primary text-sm">
          New run →
        </Link>
      </div>

      {runs.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="serif text-2xl text-[var(--mute)]">No runs yet</p>
          <p className="mt-3 text-sm text-[var(--mute)]">
            Dispatch an autonomous buyer to start.
          </p>
          <Link href="/" className="btn btn-primary mt-6 inline-flex">
            Start a buyer run
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {runs.map(run => {
            const merchant = merchants.find(m => m.id === run.merchantId);
            const passCount = run.checks.filter(c => c.status === "pass").length;
            const totalChecks = run.checks.length;

            return (
              <Link
                key={run.id}
                href={`/runs/${run.id}`}
                className="card card-hover flex flex-wrap items-center gap-6 p-5"
              >
                {/* Status dot + meta */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <StatusDot
                    status={run.status}
                    pulse={run.status === "running"}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{run.intent}</p>
                    <p className="mono mt-1 text-[10px] text-[var(--mute)]">
                      {run.id}
                      {merchant && ` · ${merchant.name}`}
                      {run.sku && ` · ${run.sku}`}
                    </p>
                    <p className="mono mt-0.5 text-[10px] text-[var(--mute-2)]">
                      {new Date(run.createdAt).toLocaleString()}
                      {" · "}updated {new Date(run.updatedAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>

                {/* Checks summary */}
                {totalChecks > 0 && (
                  <div className="text-center flex-shrink-0">
                    <p className="mono text-[9px] uppercase tracking-[0.18em] text-[var(--mute)] mb-1">
                      Checks
                    </p>
                    <p className="mono text-sm">
                      <span className="text-[var(--ok)]">{passCount}</span>
                      <span className="text-[var(--mute)]">/{totalChecks}</span>
                    </p>
                  </div>
                )}

                {/* Stage */}
                <div className="text-center flex-shrink-0">
                  <p className="mono text-[9px] uppercase tracking-[0.18em] text-[var(--mute)] mb-1">
                    Stage
                  </p>
                  <p className="mono text-xs uppercase tracking-[0.12em] text-[var(--paper)]">
                    {run.stage}
                  </p>
                </div>

                {/* Status */}
                <StatusPill status={run.status} />

                {/* Trust score */}
                <div className="text-right flex-shrink-0">
                  <p className="mono text-[9px] uppercase tracking-[0.18em] text-[var(--mute)] mb-1">
                    Trust
                  </p>
                  <p
                    className="serif text-2xl tabular-nums"
                    style={{
                      color:
                        run.trustScore >= 80 ? "var(--ok)"
                        : run.trustScore >= 55 ? "var(--amber)"
                        : "var(--rust)",
                    }}
                  >
                    {run.trustScore}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
