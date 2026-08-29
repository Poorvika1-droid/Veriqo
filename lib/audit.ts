import { mutateState, nowIso, readState, uid } from "./store";
import type { AuditActor, AuditEvent, BuyerRun, PipelineStage } from "./types";

export function appendAudit(
  state: { audit: AuditEvent[] },
  runId: string,
  actor: AuditActor,
  stage: PipelineStage,
  message: string,
  data?: Record<string, unknown>,
): AuditEvent {
  const event: AuditEvent = {
    id: uid("evt"),
    runId,
    at: nowIso(),
    actor,
    stage,
    message,
    data,
  };
  state.audit.unshift(event);
  if (state.audit.length > 400) state.audit.length = 400;
  return event;
}

export function logAudit(
  runId: string,
  actor: AuditActor,
  stage: PipelineStage,
  message: string,
  data?: Record<string, unknown>,
): AuditEvent {
  return mutateState((state) => appendAudit(state, runId, actor, stage, message, data));
}

export function getRun(runId: string): BuyerRun | undefined {
  return readState().runs.find((r) => r.id === runId);
}

export function patchRun(runId: string, patch: Partial<BuyerRun>): BuyerRun {
  return mutateState((state) => {
    const run = state.runs.find((r) => r.id === runId);
    if (!run) throw new Error("Run not found");
    Object.assign(run, patch, { updatedAt: nowIso() });
    return run;
  });
}
