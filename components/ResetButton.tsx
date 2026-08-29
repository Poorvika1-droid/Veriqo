"use client";

import { useState } from "react";

export function ResetButton() {
  const [busy, setBusy]   = useState(false);
  const [done, setDone]   = useState(false);

  async function reset() {
    if (!confirm("Reset all runs, orders, and audit events? The demo merchant will be re-seeded.")) return;
    setBusy(true);
    try {
      await fetch("/api/reset", { method: "POST" });
      setDone(true);
      setTimeout(() => {
        setDone(false);
        window.location.href = "/";
      }, 800);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={reset}
      disabled={busy}
      className="mono text-[9px] uppercase tracking-[0.18em] text-[var(--mute-2)] hover:text-[var(--rust)] transition-colors disabled:opacity-50"
    >
      {done ? "Reset ✓" : busy ? "Resetting…" : "Reset demo"}
    </button>
  );
}
