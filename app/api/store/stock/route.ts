import { NextResponse } from "next/server";
import { readState } from "@/lib/store";

export async function GET(request: Request) {
  const sku = new URL(request.url).searchParams.get("sku");
  const merchant = readState().merchants[0];
  const product = merchant.products.find((p) => p.sku === sku) || merchant.products[0];
  return NextResponse.json({
    sku: product.sku,
    claimedStock: product.claimedStock,
    liveStock: product.liveStock,
    livePricePaise: product.livePricePaise,
    claimedPricePaise: product.claimedPricePaise,
    gstin: merchant.gstin,
  });
}
