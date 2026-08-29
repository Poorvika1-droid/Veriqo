import { NextResponse } from "next/server";
import { getRun } from "@/lib/audit";
import { readState } from "@/lib/store";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = getRun(id);
  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const state = readState();
  const merchant = state.merchants.find((m) => m.id === run.merchantId);
  const product = merchant?.products.find((p) => p.sku === run.sku);
  const order = state.orders.find((o) => o.id === run.orderId);
  const audit = state.audit.filter((e) => e.runId === id);
  return NextResponse.json({ run, merchant, product, order, audit });
}
