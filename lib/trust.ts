import type { EvidenceRecord, Merchant, Product, TrustCheck } from "./types";

function scoreFromChecks(checks: TrustCheck[]) {
  const weights: Record<TrustCheck["status"], number> = {
    pass: 100,
    warn: 62,
    fail: 18,
    pending: 40,
  };
  const total = checks.reduce((sum, c) => sum + weights[c.status], 0);
  return Math.round(total / Math.max(checks.length, 1));
}

export function evaluateTrust(input: {
  merchant: Merchant;
  product: Product;
  evidence: EvidenceRecord[];
}): { checks: TrustCheck[]; trustScore: number } {
  const { merchant, product, evidence } = input;
  const byDim = (d: TrustCheck["dimension"]) => evidence.filter((e) => e.dimension === d);

  const merchantEvidence = byDim("merchant");
  const productEvidence = byDim("product");
  const policyEvidence = byDim("policies");
  const stockEvidence = byDim("stock");
  const priceEvidence = byDim("price");

  const liveFetchOk = evidence.filter((e) => e.ok).length >= 3;
  const gstinOk = Boolean(merchant.gstin);
  const priceMatch = product.claimedPricePaise === product.livePricePaise;
  const stockMatch = product.claimedStock === product.liveStock;
  const stockPositive = product.liveStock > 0;
  const returns = merchant.policies.find((p) => p.slug === "returns");
  const shipping = merchant.policies.find((p) => p.slug === "shipping");
  const policiesOk = Boolean(returns?.published && shipping?.published && returns.body.length > 40);

  const checks: TrustCheck[] = [
    {
      dimension: "merchant",
      status: gstinOk && liveFetchOk ? "pass" : gstinOk ? "warn" : "fail",
      title: "Merchant identity",
      detail: gstinOk
        ? `Legal name ${merchant.legalName} bound to GSTIN ${merchant.gstin}.`
        : "No GSTIN on the live merchant origin. Autonomous buyers cannot bind liability.",
      evidenceIds: merchantEvidence.map((e) => e.id),
    },
    {
      dimension: "product",
      status: productEvidence.some((e) => e.ok && e.excerpt.includes(product.name)) ? "pass" : "warn",
      title: "Product existence",
      detail: `SKU ${product.sku} resolved on the merchant origin as “${product.name}”.`,
      evidenceIds: productEvidence.map((e) => e.id),
    },
    {
      dimension: "price",
      status: priceMatch ? "pass" : "fail",
      title: "Price integrity",
      detail: priceMatch
        ? `Advertised and live price agree at ₹${(product.livePricePaise / 100).toFixed(2)}.`
        : `Catalog claims ₹${(product.claimedPricePaise / 100).toFixed(2)} but live PDP is ₹${(product.livePricePaise / 100).toFixed(2)}.`,
      evidenceIds: priceEvidence.map((e) => e.id),
    },
    {
      dimension: "stock",
      status: stockMatch && stockPositive ? "pass" : stockPositive ? "fail" : "fail",
      title: "Stock fidelity",
      detail: stockPositive
        ? stockMatch
          ? `${product.liveStock} units available; catalog matches live inventory.`
          : `Catalog claims ${product.claimedStock} units; live inventory is ${product.liveStock}.`
        : "Live inventory is zero. Purchase would oversell.",
      evidenceIds: stockEvidence.map((e) => e.id),
    },
    {
      dimension: "policies",
      status: policiesOk ? "pass" : "fail",
      title: "Policy completeness",
      detail: policiesOk
        ? "Shipping and returns policies are published on the live origin."
        : "Returns/cancellation policy is unpublished or empty — a hard block for AI procurement.",
      evidenceIds: policyEvidence.map((e) => e.id),
    },
    {
      dimension: "checkout",
      status: "pending",
      title: "Checkout path",
      detail: "Awaiting AI-commerce journey test.",
      evidenceIds: [],
    },
  ];

  return { checks, trustScore: scoreFromChecks(checks.filter((c) => c.dimension !== "checkout")) };
}
