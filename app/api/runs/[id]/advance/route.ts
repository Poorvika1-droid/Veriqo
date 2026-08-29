import { NextResponse } from "next/server";
import { advanceRun } from "@/lib/pipeline";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    let run = await advanceRun(id, request);
    while (run.status === "running") {
      run = await advanceRun(id, request);
    }
    return NextResponse.json(run);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Advance failed" },
      { status: 400 },
    );
  }
}
