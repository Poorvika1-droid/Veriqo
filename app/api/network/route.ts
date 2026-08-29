import { NextResponse } from "next/server";
import { readState } from "@/lib/store";

export async function GET() {
  const state = readState();
  return NextResponse.json({
    merchants: state.merchants,
    orders: state.orders,
    audit: state.audit.slice(0, 80),
  });
}
