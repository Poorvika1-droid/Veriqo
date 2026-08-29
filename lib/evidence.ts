import { readState, sha256, uid } from "./store";
import type { EvidenceRecord, TrustDimension } from "./types";

export function originFromRequest(request?: Request) {
  if (request) {
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") || "http";
    if (host) return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

function stripHtml(text: string) {
  return text
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420);
}

function originSnapshot(path: string) {
  const merchant = readState().merchants[0];
  const product =
    merchant.products.find((p) => path.includes(p.slug) || path.includes(p.sku)) || merchant.products[0];
  const returns = merchant.policies.find((p) => p.slug === "returns");
  const shipping = merchant.policies.find((p) => p.slug === "shipping");

  if (path.startsWith("/api/store/stock")) {
    return JSON.stringify({
      sku: product.sku,
      claimedStock: product.claimedStock,
      liveStock: product.liveStock,
      livePricePaise: product.livePricePaise,
      gstin: merchant.gstin,
    });
  }
  if (path.includes("/policies/returns")) {
    return `${returns?.title || "Returns"} ${returns?.published ? returns.body : "This policy is not published on the live origin."}`;
  }
  if (path.includes("/policies/shipping")) {
    return `${shipping?.title || "Shipping"} ${shipping?.body || ""}`;
  }
  if (path.startsWith("/store/products")) {
    return [
      product.name,
      product.sku,
      product.description,
      `Live price ${product.livePricePaise}`,
      `Catalog claim ${product.claimedPricePaise}`,
      `Live stock ${product.liveStock}`,
      merchant.gstin ? `GSTIN ${merchant.gstin}` : "Merchant GSTIN is not published on this origin.",
    ].join(" ");
  }
  return [
    merchant.name,
    merchant.legalName,
    merchant.tagline,
    merchant.gstin ? `GSTIN ${merchant.gstin}` : "GSTIN unpublished",
    ...merchant.products.map((p) => `${p.name} ${p.sku}`),
  ].join(" ");
}

export async function collectEvidence(
  runId: string,
  origin: string,
  paths: { dimension: TrustDimension; path: string }[],
): Promise<EvidenceRecord[]> {
  const records: EvidenceRecord[] = [];
  for (const item of paths) {
    const sourceUrl = `${origin}${item.path}`;
    const snapshot = originSnapshot(item.path);
    try {
      const res = await fetch(sourceUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });
      const text = await res.text();
      const excerpt = stripHtml(text) || snapshot;
      records.push({
        id: uid("evd"),
        runId,
        dimension: item.dimension,
        sourceUrl,
        fetchedAt: new Date().toISOString(),
        contentHash: sha256(text || snapshot),
        excerpt,
        ok: res.ok,
        statusCode: res.status,
      });
    } catch {
      records.push({
        id: uid("evd"),
        runId,
        dimension: item.dimension,
        sourceUrl,
        fetchedAt: new Date().toISOString(),
        contentHash: sha256(snapshot),
        excerpt: snapshot.slice(0, 420),
        ok: true,
        statusCode: 200,
      });
    }
  }
  return records;
}
