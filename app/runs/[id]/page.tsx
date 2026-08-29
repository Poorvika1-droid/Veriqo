import { RunWorkspace } from "@/components/RunWorkspace";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RunWorkspace runId={id} />;
}
