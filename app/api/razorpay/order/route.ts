import { NextResponse } from "next/server";
import { createPaymentOrder } from "@/lib/razorpay";

export async function POST(request: Request) {
  const body = (await request.json()) as { runId?: string };
  if (!body.runId) return NextResponse.json({ error: "runId required" }, { status: 400 });
  try {
    const payload = await createPaymentOrder(body.runId);
    // Verify the order was actually persisted before returning
    if (!payload.order?.id) {
      return NextResponse.json({ error: "Order was not persisted" }, { status: 500 });
    }
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[order] createPaymentOrder failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Order failed" },
      { status: 400 },
    );
  }
}
