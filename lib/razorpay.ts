import crypto from "crypto";
import Razorpay from "razorpay";
import { appendAudit } from "./audit";
import { mutateState, nowIso, readState, uid } from "./store";
import type { VerifiedOrder } from "./types";

export function razorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function publicKeyId() {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || "";
}

function client() {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID as string,
    key_secret: process.env.RAZORPAY_KEY_SECRET as string,
  });
}

export async function createPaymentOrder(runId: string) {
  const snapshot = readState();
  const run = snapshot.runs.find((r) => r.id === runId);
  if (!run) throw new Error("Run not found");
  if (run.status !== "awaiting_payment" && run.status !== "complete")
    throw new Error("Run is not awaiting payment");
  const merchant = snapshot.merchants.find((m) => m.id === run.merchantId);
  const product = merchant?.products.find((p) => p.sku === run.sku);
  if (!merchant || !product) throw new Error("Merchant or product missing");

  // Re-use an existing pending order rather than creating a duplicate on retry
  const existing = snapshot.orders.find(
    (o) => o.runId === runId && o.status === "created",
  );
  if (existing) {
    return {
      order: existing,
      keyId: publicKeyId(),
      productName: product.name,
      merchantName: merchant.name,
    };
  }

  const amount = product.livePricePaise;
  let razorpayOrderId = `order_demo_${uid("rzp")}`;
  let mode: VerifiedOrder["mode"] = "demo";

  if (razorpayConfigured()) {
    try {
      const rzpOrder = await client().orders.create({
        amount,
        currency: "INR",
        receipt: run.id.slice(0, 40),
        notes: {
          veriqo_run:  run.id,
          merchant_id: merchant.id,
          sku:         product.sku,
        },
      });
      if (!rzpOrder?.id) throw new Error("Razorpay returned no order id");
      razorpayOrderId = rzpOrder.id;
      mode = "live";
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Razorpay order creation failed: ${msg}. Check your RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.`);
    }
  }

  return mutateState((state) => {
    const liveRun = state.runs.find((r) => r.id === runId);
    if (!liveRun) throw new Error("Run not found");
    const record: VerifiedOrder = {
      id: uid("ord"),
      runId,
      merchantId: merchant.id,
      sku: product.sku,
      amountPaise: amount,
      currency: "INR",
      razorpayOrderId,
      mode,
      status: "created",
      createdAt: nowIso(),
    };
    state.orders.unshift(record);
    liveRun.orderId = record.id;
    appendAudit(
      state,
      runId,
      "razorpay",
      "pay",
      `Created ${mode} Razorpay order ${razorpayOrderId} for ₹${(amount / 100).toFixed(2)}.`,
    );
    return {
      order: record,
      keyId: publicKeyId(),
      productName: product.name,
      merchantName: merchant.name,
    };
  });
}

export function verifySignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return true;
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function markPaid(input: {
  runId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  if (!verifySignature(input.razorpayOrderId, input.razorpayPaymentId, input.razorpaySignature)) {
    throw new Error("Invalid Razorpay signature");
  }

  return mutateState((state) => {
    const run = state.runs.find((r) => r.id === input.runId);
    const order = state.orders.find(
      (o) =>
        o.runId === input.runId &&
        o.razorpayOrderId === input.razorpayOrderId,
    );
    if (!run || !order) throw new Error("Order not found");

    // Idempotent — if already verified return as-is
    if (order.status === "verified") return order;

    order.razorpayPaymentId = input.razorpayPaymentId;
    order.razorpaySignature = input.razorpaySignature;
    order.status = "verified";
    order.verifiedAt = nowIso();
    run.stage = "fulfill";
    run.status = "complete";
    run.updatedAt = nowIso();
    const merchant = state.merchants.find((m) => m.id === order.merchantId);
    const product = merchant?.products.find((p) => p.sku === order.sku);
    if (product && product.liveStock > 0) {
      product.liveStock -= 1;
      product.claimedStock = product.liveStock;
    }
    appendAudit(state, run.id, "razorpay", "pay", `Payment ${input.razorpayPaymentId} signature verified.`, {
      orderId: order.id,
    });
    appendAudit(
      state,
      run.id,
      "system",
      "fulfill",
      `Verified order ${order.id} committed. Inventory decremented. Audit trail sealed.`,
    );
    return order;
  });
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
