import { NextResponse } from "next/server";
import { appendAudit } from "@/lib/audit";
import { mutateState, nowIso } from "@/lib/store";
import { verifyWebhookSignature } from "@/lib/razorpay";

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const payload = JSON.parse(raw) as {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };
  const paymentId = payload.payload?.payment?.entity?.id;
  const orderId = payload.payload?.payment?.entity?.order_id;

  mutateState((state) => {
    const order = state.orders.find((o) => o.razorpayOrderId === orderId);
    if (!order) return;
    if (payload.event === "payment.captured") {
      order.status = "verified";
      order.razorpayPaymentId = paymentId;
      order.verifiedAt = nowIso();
      const run = state.runs.find((r) => r.id === order.runId);
      if (run) {
        run.status = "complete";
        run.stage = "fulfill";
        run.updatedAt = nowIso();
      }
      appendAudit(state, order.runId, "razorpay", "pay", `Webhook ${payload.event} for ${orderId}.`);
    }
  });

  return NextResponse.json({ ok: true });
}
