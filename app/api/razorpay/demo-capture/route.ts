import { NextResponse } from "next/server";
import { markPaid } from "@/lib/razorpay";
import { readState } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json()) as { runId?: string };
  if (!body.runId) return NextResponse.json({ error: "runId required" }, { status: 400 });
  const order = readState().orders.find((o) => o.runId === body.runId);
  if (!order) return NextResponse.json({ error: "Create an order first" }, { status: 400 });
  if (order.mode !== "demo") {
    return NextResponse.json({ error: "Demo capture only works without Razorpay keys" }, { status: 400 });
  }
  try {
    const verified = markPaid({
      runId: body.runId,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: `pay_demo_${Date.now()}`,
      razorpaySignature: "demo_signature",
    });
    return NextResponse.json({ ok: true, order: verified });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Demo capture failed" },
      { status: 400 },
    );
  }
}
