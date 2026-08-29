import Link from "next/link";
import { readState } from "@/lib/store";

function rupees(p: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(p / 100);
}

export default function StoreHome() {
  const merchant = readState().merchants[0];

  return (
    <div>
      {/* Hero */}
      <p className="text-xs uppercase tracking-[0.22em] text-[#8a5a2a]">
        Live merchant origin · {merchant.city}
      </p>
      <h1 className="serif mt-4 max-w-2xl text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.95] tracking-tight text-[#241c12]">
        {merchant.tagline}
      </h1>
      <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#5c4c3a]">
        This storefront is the evidence surface autonomous buyers fetch. Prices,
        stock, identity, and policies here are what Veriqo verifies against your
        catalog claims — not a PDF.
      </p>

      {/* Machine-readable note */}
      <div className="mt-6 inline-flex items-center gap-2 rounded border border-[#2a2118]/15 bg-[#fff6e8]/60 px-4 py-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#4a8030]" />
        <p className="text-xs text-[#3a5020]">
          Machine-readable catalog at{" "}
          <code className="font-mono text-[10px] bg-[#2a2118]/08 px-1 py-0.5 rounded">/api/store/catalog</code>
          {" "}and inventory at{" "}
          <code className="font-mono text-[10px] bg-[#2a2118]/08 px-1 py-0.5 rounded">/api/store/stock?sku=…</code>
        </p>
      </div>

      {/* Products */}
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {merchant.products.map(product => {
          const priceDrift = product.claimedPricePaise !== product.livePricePaise;
          const stockDrift = product.claimedStock !== product.liveStock;

          return (
            <Link
              key={product.sku}
              href={`/store/products/${product.slug}`}
              className="group block border border-[#2a2118]/12 bg-[#fff6e8]/60 hover:bg-[#fff6e8] transition-colors rounded"
            >
              {/* Image placeholder */}
              <div
                className={`h-44 rounded-t ${
                  product.imageHint === "indigo" ? "bg-[#1d3a5f]" : "bg-[#d9c3a1]"
                }`}
              />

              <div className="p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#8a5a2a]">
                  {product.category} · {product.sku}
                </p>
                <h2 className="serif mt-2 text-2xl text-[#241c12] group-hover:text-[#3a2010] transition-colors">
                  {product.name}
                </h2>

                {/* Price */}
                <div className="mt-4">
                  <p className="text-xl font-medium text-[#241c12]">
                    {rupees(product.livePricePaise)}
                  </p>
                  {priceDrift && (
                    <p className="mt-0.5 text-xs text-[#c07030] flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-[#c07030]" />
                      Catalog claims {rupees(product.claimedPricePaise)} — price drift detected
                    </p>
                  )}
                </div>

                {/* Stock */}
                <div className="mt-2">
                  <p className="text-sm text-[#5c4c3a]">
                    {product.liveStock} in stock
                  </p>
                  {stockDrift && (
                    <p className="mt-0.5 text-xs text-[#c07030] flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-[#c07030]" />
                      Catalog claims {product.claimedStock} — stock overstatement
                    </p>
                  )}
                </div>

                {/* Trust badges */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {!priceDrift && !stockDrift && (
                    <span className="inline-flex items-center gap-1 rounded border border-[#3a5020]/20 bg-[#e8f5e0] px-2 py-0.5 text-[10px] text-[#3a5020]">
                      ✓ AI-verified
                    </span>
                  )}
                  {priceDrift && (
                    <span className="inline-flex items-center gap-1 rounded border border-[#c07030]/20 bg-[#fdf0e0] px-2 py-0.5 text-[10px] text-[#c07030]">
                      ⚠ Price drift
                    </span>
                  )}
                  {stockDrift && (
                    <span className="inline-flex items-center gap-1 rounded border border-[#c07030]/20 bg-[#fdf0e0] px-2 py-0.5 text-[10px] text-[#c07030]">
                      ⚠ Stock drift
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
