import { NextResponse } from "next/server";
import { readState } from "@/lib/store";

export async function GET() {
  const merchant = readState().merchants[0];
  return NextResponse.json({
    merchant: {
      id: merchant.id,
      name: merchant.name,
      legalName: merchant.legalName,
      gstin: merchant.gstin,
      city: merchant.city,
    },
    products: merchant.products.map((p) => ({
      sku: p.sku,
      slug: p.slug,
      name: p.name,
      claimedPricePaise: p.claimedPricePaise,
      livePricePaise: p.livePricePaise,
      claimedStock: p.claimedStock,
      liveStock: p.liveStock,
    })),
  });
}
