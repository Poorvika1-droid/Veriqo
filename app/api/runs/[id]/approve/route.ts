import { NextResponse } from "next/server";
import { approveRun } from "@/lib/pipeline";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const run = approveRun(id);
    return NextResponse.json(run);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Approve failed" },
      { status: 400 },
    );
  }
}
