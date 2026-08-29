"use client";

import { useState } from "react";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

type Phase = "idle" | "creating" | "opening" | "verifying" | "done" | "error";

const PHASE_LABELS: Record<Phase, string> = {
  idle:      "Complete Razorpay payment",
  creating:  "Creating order…",
  opening:   "Opening Razorpay…",
  verifying: "Verifying signature…",
  done:      "Payment verified ✓",
  error:     "Try again",
};

async function safeJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Server error (${res.status}): ${text.slice(0, 200)}`);
  }
}

export function PayButton({ runId }: { runId: string }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");

  async function pay() {
    setPhase("creating");
    setError("");
    try {
      // ── Step 1: create / retrieve the order ───────────────
      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId }),
      });
      const created = await safeJson<{
        error?: string;
        order?: { mode: string; amountPaise: number; razorpayOrderId: string };
        keyId?: string;
        merchantName?: string;
        productName?: string;
      }>(orderRes);

      if (created.error) throw new Error(created.error);
      if (!created.order) throw new Error(`Unexpected response from order API: ${JSON.stringify(created)}`);

      // ── Step 2a: demo ledger ───────────────────────────────
      if (created.order.mode === "demo" || !created.keyId) {
        setPhase("verifying");
        const captureRes = await fetch("/api/razorpay/demo-capture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ runId }),
        });
        const captured = await safeJson<{ ok?: boolean; error?: string }>(captureRes);
        if (!captured.ok) throw new Error(captured.error ?? "Demo capture failed");
        setPhase("done");
        await new Promise(r => setTimeout(r, 600));
        window.location.reload();
        return;
      }

      // ── Step 2b: live Razorpay checkout ───────────────────
      setPhase("opening");
      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay({
          key:         created.keyId,
          amount:      created.order!.amountPaise,
          currency:    "INR",
          name:        "Veriqo",
          description: `${created.merchantName} · ${created.productName}`,
          order_id:    created.order!.razorpayOrderId,
          theme:       { color: "#0b0c0a" },
          modal: {
            ondismiss: () => { setPhase("idle"); resolve(); },
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              setPhase("verifying");
              const verifyRes = await fetch("/api/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ runId, ...response }),
              });
              const verify = await safeJson<{ ok?: boolean; error?: string }>(verifyRes);
              if (!verify.ok) throw new Error(verify.error ?? "Verification failed");
              setPhase("done");
              await new Promise(r => setTimeout(r, 600));
              window.location.reload();
              resolve();
            } catch (err) {
              reject(err);
            }
          },
        });
        rzp.open();
      });

    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setPhase("error");
    }
  }

  const busy = phase === "creating" || phase === "opening" || phase === "verifying";
  const done = phase === "done";

  return (
    <div className="space-y-3">
      <button
        onClick={pay}
        disabled={busy || done}
        className={`btn w-full ${done ? "btn-ghost" : "btn-primary"}`}
      >
        {busy && (
          <span className="spin inline-block h-3.5 w-3.5 rounded-full border-2 border-[var(--ink)] border-t-transparent" />
        )}
        {done && <span style={{ color: "var(--ok)" }}>✓</span>}
        {PHASE_LABELS[phase]}
      </button>

      {error && (
        <p className="mono text-[11px] text-[var(--rust)] break-words">{error}</p>
      )}

      <p className="text-[11px] text-[var(--mute-2)]">
        Without Razorpay keys, payment runs on the Veriqo demo ledger.
        Add keys to <span className="mono">.env.local</span> for live checkout.
      </p>
    </div>
  );
}
