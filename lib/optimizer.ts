import { nowIso, uid } from "./store";
import type { Merchant, OptimizationAction, Product } from "./types";

const RETURNS_BODY = `Returns within 7 days of delivery for unused goods with original packing.
Cancellations accepted until dispatch. Refunds are issued to the original Razorpay payment method within 5–7 working days after inspection.
Damaged-in-transit claims require unboxing photos within 48 hours.`;

export function planOptimizations(merchant: Merchant, product: Product): OptimizationAction[] {
  const actions: OptimizationAction[] = [];
  if (!merchant.gstin) {
    actions.push({
      id: uid("opt"),
      issue: "Merchant identity cannot be independently bound",
      fix: "Publish GSTIN 08AABCL8891Q1Z5 on the live merchant origin",
      applied: false,
    });
  }
  if (product.claimedPricePaise !== product.livePricePaise) {
    actions.push({
      id: uid("opt"),
      issue: "Price drift between catalog claim and live PDP",
      fix: `Reconcile catalog price to live ₹${(product.livePricePaise / 100).toFixed(2)} so AI buyers pay the evidenced amount`,
      applied: false,
    });
  }
  if (product.claimedStock !== product.liveStock) {
    actions.push({
      id: uid("opt"),
      issue: "Stock overstatement vs live inventory API",
      fix: `Set claimed stock to live count ${product.liveStock}`,
      applied: false,
    });
  }
  const returns = merchant.policies.find((p) => p.slug === "returns");
  if (!returns?.published || !returns.body) {
    actions.push({
      id: uid("opt"),
      issue: "Returns policy unpublished",
      fix: "Publish a complete returns & cancellation policy on the live origin",
      applied: false,
    });
  }
  return actions;
}

export function applyOptimizations(merchant: Merchant, sku: string, actions: OptimizationAction[]) {
  const product = merchant.products.find((p) => p.sku === sku);
  if (!product) return actions;
  const stamp = nowIso();

  for (const action of actions) {
    if (action.applied) continue;
    if (action.fix.includes("GSTIN")) {
      merchant.gstin = "08AABCL8891Q1Z5";
    }
    if (action.fix.includes("catalog price")) {
      product.claimedPricePaise = product.livePricePaise;
    }
    if (action.fix.includes("claimed stock")) {
      product.claimedStock = product.liveStock;
    }
    if (action.fix.toLowerCase().includes("returns")) {
      const returns = merchant.policies.find((p) => p.slug === "returns");
      if (returns) {
        returns.published = true;
        returns.body = RETURNS_BODY;
        returns.updatedAt = stamp;
      }
    }
    action.applied = true;
    action.appliedAt = stamp;
  }

  merchant.blockers = [];
  if (!merchant.gstin) merchant.blockers.push("GSTIN missing on merchant identity");
  if (product.claimedPricePaise !== product.livePricePaise) {
    merchant.blockers.push("Catalog price does not match live PDP");
  }
  if (product.claimedStock !== product.liveStock) {
    merchant.blockers.push("Claimed stock overstates live inventory");
  }
  const returns = merchant.policies.find((p) => p.slug === "returns");
  if (!returns?.published) merchant.blockers.push("Returns policy unpublished");

  return actions;
}
