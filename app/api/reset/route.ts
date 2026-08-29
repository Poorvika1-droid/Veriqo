import { NextResponse } from "next/server";
import { seedState } from "@/lib/seed";
import { writeState } from "@/lib/store";

export async function POST() {
  writeState(seedState());
  return NextResponse.json({ ok: true });
}
