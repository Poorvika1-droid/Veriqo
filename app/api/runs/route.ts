import { NextResponse } from "next/server";
import { createRun } from "@/lib/pipeline";
import { readState } from "@/lib/store";

export async function GET() {
  const state = readState();
  return NextResponse.json({ runs: state.runs });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { intent?: string };
  const run = createRun(body.intent || "");
  return NextResponse.json(run);
}
