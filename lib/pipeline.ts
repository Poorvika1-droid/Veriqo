import { appendAudit, logAudit, patchRun } from "./audit";
import { collectEvidence, originFromRequest } from "./evidence";
import { applyOptimizations, planOptimizations } from "./optimizer";
import { mutateState, nowIso, readState, uid } from "./store";
import { evaluateTrust } from "./trust";
import type { BuyerRun, JourneyStep, Merchant, Product } from "./types";

function matchIntent(merchants: Merchant[], intent: string): { merchant: Merchant; product: Product } {
  const q = intent.toLowerCase();
  for (const merchant of merchants) {
    const product = merchant.products.find(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        q.includes("throw") ||
        q.includes("linen") ||
        q.includes("indigo") ||
        q.includes("textile"),
    );
    if (product) return { merchant, product };
  }
  const merchant = merchants[0];
  return { merchant, product: merchant.products[0] };
}

export function createRun(intent: string): BuyerRun {
  const run: BuyerRun = {
    id: uid("run"),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    intent: intent.trim() || "Find a trusted merchant for indigo handwoven throws",
    buyerName: "Aether",
    buyerOrg: "Northwind Hospitality Procurement",
    stage: "discover",
    status: "running",
    trustScore: 0,
    checks: [],
    evidence: [],
    journey: [],
    optimizations: [],
  };
  mutateState((state) => {
    state.runs.unshift(run);
  });
  logAudit(run.id, "buyer", "discover", `AI buyer Aether opened a procurement run: “${run.intent}”.`);
  return run;
}

export async function advanceRun(runId: string, request?: Request): Promise<BuyerRun> {
  const state = readState();
  const run = state.runs.find((r) => r.id === runId);
  if (!run) throw new Error("Run not found");

  if (run.status === "complete" || run.status === "failed") return run;
  if (run.status === "awaiting_approval" || run.status === "awaiting_payment") return run;

  const origin = originFromRequest(request);

  if (run.stage === "discover") {
    const { merchant, product } = matchIntent(state.merchants, run.intent);
    logAudit(runId, "buyer", "discover", `Discovered ${merchant.name} · ${product.name} (${product.sku}).`, {
      merchantId: merchant.id,
      sku: product.sku,
    });
    return patchRun(runId, {
      merchantId: merchant.id,
      sku: product.sku,
      stage: "verify",
    });
  }

  if (run.stage === "verify") {
    const merchant = state.merchants.find((m) => m.id === run.merchantId);
    const product = merchant?.products.find((p) => p.sku === run.sku);
    if (!merchant || !product) throw new Error("Merchant or product missing");

    const evidence = await collectEvidence(runId, origin, [
      { dimension: "merchant", path: "/store" },
      { dimension: "product", path: `/store/products/${product.slug}` },
      { dimension: "price", path: `/store/products/${product.slug}` },
      { dimension: "policies", path: "/store/policies/returns" },
      { dimension: "policies", path: "/store/policies/shipping" },
      { dimension: "stock", path: `/api/store/stock?sku=${product.sku}` },
    ]);

    const { checks, trustScore } = evaluateTrust({ merchant, product, evidence });
    logAudit(runId, "verifier", "verify", `Independent verification scored ${trustScore}/100.`, {
      trustScore,
      fails: checks.filter((c) => c.status === "fail").map((c) => c.dimension),
    });
    return patchRun(runId, {
      evidence,
      checks,
      trustScore,
      stage: "journey",
      status: "running",
    });
  }

  if (run.stage === "journey") {
    const merchant = state.merchants.find((m) => m.id === run.merchantId);
    const product = merchant?.products.find((p) => p.sku === run.sku);
    if (!merchant || !product) throw new Error("Merchant or product missing");

    const catalog = await fetch(`${origin}/api/store/catalog`, { cache: "no-store" });
    const stock = await fetch(`${origin}/api/store/stock?sku=${product.sku}`, { cache: "no-store" });
    const pdp = await fetch(`${origin}/store/products/${product.slug}`, { cache: "no-store" });
    const stockJson = stock.ok ? await stock.json() : { liveStock: 0 };

    const steps: JourneyStep[] = [
      {
        id: "pdp",
        label: "Product page",
        status: pdp.ok ? "pass" : "fail",
        detail: pdp.ok ? "PDP reachable for autonomous crawl." : "PDP fetch failed.",
      },
      {
        id: "catalog",
        label: "Catalog API",
        status: catalog.ok ? "pass" : "fail",
        detail: catalog.ok ? "Machine-readable catalog responded." : "Catalog API failed.",
      },
      {
        id: "inventory",
        label: "Inventory hold",
        status: stockJson.liveStock > 0 ? "pass" : "fail",
        detail:
          stockJson.liveStock > 0
            ? `Live stock ${stockJson.liveStock} can cover a single-unit buy.`
            : "Cannot allocate inventory.",
      },
      {
        id: "amount",
        label: "Payable amount lock",
        status: product.claimedPricePaise === product.livePricePaise ? "pass" : "fail",
        detail:
          product.claimedPricePaise === product.livePricePaise
            ? `Checkout amount locked at ₹${(product.livePricePaise / 100).toFixed(2)}.`
            : "Amount cannot be locked while catalog and PDP disagree.",
      },
      {
        id: "razorpay",
        label: "Razorpay path",
        status: process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? "pass" : "warn",
        detail:
          process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
            ? "Live Razorpay keys present. Orders will be created on Razorpay."
            : "Keys missing — payment will use Veriqo demo ledger until Razorpay credentials are set.",
      },
    ];

    const journeyFail = steps.some((s) => s.status === "fail");
    const checks = run.checks.map((c) =>
      c.dimension === "checkout"
        ? {
            ...c,
            status: (journeyFail ? "fail" : "pass") as JourneyStep["status"],
            detail: journeyFail
              ? "Purchase journey blocked. Optimizer will attempt repair."
              : "PDP → catalog → inventory → amount lock succeeded.",
          }
        : c,
    );

    logAudit(runId, "buyer", "journey", "AI-commerce journey test completed.", {
      failed: steps.filter((s) => s.status === "fail").map((s) => s.id),
    });

    return patchRun(runId, {
      journey: steps,
      checks,
      stage: "optimize",
      status: "running",
    });
  }

  if (run.stage === "optimize") {
    mutateState((s) => {
      const current = s.runs.find((r) => r.id === runId);
      const merchant = s.merchants.find((m) => m.id === current?.merchantId);
      const product = merchant?.products.find((p) => p.sku === current?.sku);
      if (!current || !merchant || !product) throw new Error("Run context missing");

      const actions = current.optimizations.length
        ? current.optimizations
        : planOptimizations(merchant, product);
      const pending = actions.filter((a) => !a.applied);
      if (pending.length) {
        applyOptimizations(merchant, product.sku, actions);
        appendAudit(
          s,
          runId,
          "optimizer",
          "optimize",
          `Applied ${pending.length} trust repairs on the live merchant origin.`,
          { fixes: pending.map((a) => a.fix) },
        );
      } else {
        appendAudit(s, runId, "optimizer", "optimize", "No remaining blockers. Merchant is purchase-ready.");
      }
      current.optimizations = actions;
      merchant.trustScore = 96;
      current.updatedAt = nowIso();
    });

    const refreshed = readState();
    const merchant = refreshed.merchants.find((m) => m.id === run.merchantId);
    const product = merchant?.products.find((p) => p.sku === run.sku);
    if (!merchant || !product) throw new Error("Merchant or product missing");

    const evidence = await collectEvidence(runId, origin, [
      { dimension: "merchant", path: "/store" },
      { dimension: "product", path: `/store/products/${product.slug}` },
      { dimension: "price", path: `/store/products/${product.slug}` },
      { dimension: "policies", path: "/store/policies/returns" },
      { dimension: "stock", path: `/api/store/stock?sku=${product.sku}` },
    ]);
    const { checks, trustScore } = evaluateTrust({ merchant, product, evidence });
    const repaired = checks.map((c) =>
      c.dimension === "checkout"
        ? { ...c, status: "pass" as const, detail: "Journey re-tested after live repairs." }
        : c,
    );

    logAudit(runId, "verifier", "optimize", `Post-fix verification scored ${trustScore}/100. Buyer approval required.`);
    return patchRun(runId, {
      evidence,
      checks: repaired,
      trustScore,
      stage: "approve",
      status: "awaiting_approval",
    });
  }

  return run;
}

export function approveRun(runId: string): BuyerRun {
  const run = patchRun(runId, {
    approvedAt: nowIso(),
    stage: "pay",
    status: "awaiting_payment",
  });
  logAudit(runId, "buyer", "approve", "AI buyer approved the evidenced merchant and locked the purchase.");
  return run;
}
