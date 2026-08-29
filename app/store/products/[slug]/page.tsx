import { notFound } from "next/navigation";
import { readState } from "@/lib/store";

function rupees(p: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(p / 100);
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug }   = await params;
  const merchant   = readState().merchants[0];
  const product    = merchant.products.find(p => p.slug === slug);
  if (!product) notFound();

  const priceDrift = product.claimedPricePaise !== product.livePricePaise;
  const stockDrift = product.claimedStock !== product.liveStock;
  const noGstin    = !merchant.gstin;

  return (
    <article className="grid gap-12 md:grid-cols-2">
      {/* Image */}
      <div
        className={`min-h-[380px] rounded-sm ${
          product.imageHint === "indigo" ? "bg-[#1d3a5f]" : "bg-[#d9c3a1]"
        } relative`}
      >
        {/* AI evidence marker */}
        <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded bg-[#241c12]/80 px-2.5 py-1.5 backdrop-blur-sm">
          <span className="h-1.5 w-1.5 live-dot rounded-full"
                style={{ background: priceDrift || stockDrift || noGstin ? "#c07030" : "#4a8030" }} />
          <span className="text-[10px] uppercase tracking-[0.16em]"
                style={{ color: priceDrift || stockDrift || noGstin ? "#f0b060" : "#90d070" }}>
            {priceDrift || stockDrift || noGstin ? "Trust blockers" : "AI verified"}
          </span>
        </div>
      </div>

      {/* Details */}
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a5a2a]">
          {product.category} · {product.sku}
        </p>
        <h1 className="serif mt-3 text-[clamp(2rem,4vw,3rem)] leading-tight text-[#241c12]">
          {product.name}
        </h1>
        <p className="mt-4 text-[#5c4c3a] leading-relaxed">{product.description}</p>

        {/* Live price */}
        <div className="mt-8">
          <p className="serif text-4xl text-[#241c12]">{rupees(product.livePricePaise)}</p>
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: priceDrift ? "#c07030" : "#4a8030" }} />
              <span className="text-[#5c4c3a]">Live price (what you pay): </span>
              <span className="font-medium">{rupees(product.livePricePaise)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className={`h-1.5 w-1.5 rounded-full ${priceDrift ? "bg-[#c07030]" : "bg-[#8a8370]"}`} />
              <span className="text-[#6b5844]">Catalog claim: </span>
              <span className={priceDrift ? "text-[#c07030] font-medium" : "text-[#6b5844]"}>
                {rupees(product.claimedPricePaise)}
              </span>
              {priceDrift && (
                <span className="text-[10px] text-[#c07030] bg-[#fdf0e0] px-1.5 py-0.5 rounded">
                  drift detected
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stock */}
        <div className="mt-6">
          <div className="flex items-center gap-2 text-sm">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: product.liveStock > 0 ? "#4a8030" : "#c07030" }} />
            <span className="text-[#5c4c3a]">Live inventory: </span>
            <span className="font-medium">{product.liveStock} units</span>
          </div>
          {stockDrift && (
            <div className="flex items-center gap-2 text-sm mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c07030]" />
              <span className="text-[#6b5844]">Catalog claims: </span>
              <span className="text-[#c07030]">{product.claimedStock} units — overstatement</span>
            </div>
          )}
        </div>

        {/* Identity */}
        <div className="mt-6 text-sm">
          {noGstin ? (
            <div className="flex items-start gap-2 rounded border border-[#c07030]/25 bg-[#fdf0e0] p-3">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#c07030]" />
              <p className="text-[#7a4820]">
                Merchant GSTIN not published on this origin.
                Autonomous buyers cannot bind liability without it.
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[#5c4c3a]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4a8030]" />
              Sold by {merchant.legalName}. GSTIN {merchant.gstin}.
            </div>
          )}
        </div>

        {/* Trust summary */}
        <div className="mt-8 rounded border border-[#2a2118]/12 bg-[#fff6e8]/60 p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8a5a2a] mb-3">
            AI trust checks — this product
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Price integrity",  !priceDrift],
              ["Stock fidelity",   !stockDrift],
              ["Merchant identity", !noGstin],
              ["PDP reachability",  true],
            ].map(([label, ok]) => (
              <div key={label as string} className="flex items-center gap-2 text-xs">
                <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                      style={{ background: ok ? "#4a8030" : "#c07030" }} />
                <span className={ok ? "text-[#3a5020]" : "text-[#7a4820]"}>{label as string}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
