export const PIPELINE_STAGES = [
  "discover",
  "verify",
  "journey",
  "optimize",
  "approve",
  "pay",
  "fulfill",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export type CheckStatus = "pass" | "fail" | "warn" | "pending";

export type TrustDimension =
  | "merchant"
  | "product"
  | "price"
  | "stock"
  | "policies"
  | "checkout";

export type AuditActor = "buyer" | "verifier" | "optimizer" | "merchant" | "razorpay" | "system";

export interface PolicyDoc {
  slug: string;
  title: string;
  body: string;
  published: boolean;
  updatedAt: string;
}

export interface Product {
  sku: string;
  slug: string;
  name: string;
  description: string;
  claimedPricePaise: number;
  livePricePaise: number;
  claimedStock: number;
  liveStock: number;
  currency: "INR";
  category: string;
  imageHint: string;
}

export interface Merchant {
  id: string;
  name: string;
  legalName: string;
  domain: string;
  tagline: string;
  city: string;
  gstin: string | null;
  razorpayAccountLabel: string;
  trustScore: number;
  products: Product[];
  policies: PolicyDoc[];
  blockers: string[];
}

export interface EvidenceRecord {
  id: string;
  runId: string;
  dimension: TrustDimension;
  sourceUrl: string;
  fetchedAt: string;
  contentHash: string;
  excerpt: string;
  ok: boolean;
  statusCode?: number;
}

export interface TrustCheck {
  dimension: TrustDimension;
  status: CheckStatus;
  title: string;
  detail: string;
  evidenceIds: string[];
}

export interface JourneyStep {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface OptimizationAction {
  id: string;
  issue: string;
  fix: string;
  applied: boolean;
  appliedAt?: string;
}

export interface AuditEvent {
  id: string;
  runId: string;
  at: string;
  actor: AuditActor;
  stage: PipelineStage;
  message: string;
  data?: Record<string, unknown>;
}

export interface VerifiedOrder {
  id: string;
  runId: string;
  merchantId: string;
  sku: string;
  amountPaise: number;
  currency: "INR";
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  mode: "live" | "demo";
  status: "created" | "paid" | "verified" | "failed";
  createdAt: string;
  verifiedAt?: string;
}

export interface BuyerRun {
  id: string;
  createdAt: string;
  updatedAt: string;
  intent: string;
  buyerName: string;
  buyerOrg: string;
  stage: PipelineStage;
  status: "running" | "blocked" | "awaiting_approval" | "awaiting_payment" | "complete" | "failed";
  merchantId?: string;
  sku?: string;
  trustScore: number;
  checks: TrustCheck[];
  evidence: EvidenceRecord[];
  journey: JourneyStep[];
  optimizations: OptimizationAction[];
  approvedAt?: string;
  orderId?: string;
}

export interface VeriqoState {
  merchants: Merchant[];
  runs: BuyerRun[];
  orders: VerifiedOrder[];
  audit: AuditEvent[];
}
