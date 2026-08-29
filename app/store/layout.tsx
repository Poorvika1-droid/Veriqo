import type { ReactNode } from "react";
import Link from "next/link";
import { readState } from "@/lib/store";

export default function StoreLayout({ children }: { children: ReactNode }) {
  const merchant = readState().merchants[0];
  const trustReady = merchant.blockers.length === 0;

  return (
    <div className="store-paper min-h-screen">
      {/* ── Store nav ─────────────────────────────────────── */}
      <header className="border-b border-[#2a2118]/12 bg-[#fff8ef]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/store" className="serif text-3xl text-[#241c12] hover:opacity-75 transition-opacity">
            {merchant.name}
          </Link>
          <div className="flex items-center gap-5 text-xs uppercase tracking-[0.18em] text-[#6b5844]">
            <Link href="/store/policies/shipping" className="hover:text-[#241c12] transition-colors">Shipping</Link>
            <Link href="/store/policies/returns"  className="hover:text-[#241c12] transition-colors">Returns</Link>
            <Link href="/store/policies/privacy"  className="hover:text-[#241c12] transition-colors">Privacy</Link>
            <span className="h-4 w-px bg-[#2a2118]/15" />
            <Link href="/" className="font-medium text-[#3a5020] hover:text-[#4a6828] transition-colors">
              Veriqo ↗
            </Link>
          </div>
        </div>
      </header>

      {/* ── AI-readiness banner ────────────────────────────── */}
      <div
        className={`px-6 py-2.5 text-xs text-center ${
          trustReady
            ? "bg-[#e8f5e0] text-[#3a5020]"
            : "bg-[#fdf0e0] text-[#7a4820]"
        }`}
      >
        {trustReady ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4a8030]" />
            <span className="tracking-[0.12em] uppercase font-medium">AI-commerce verified</span>
            <span className="text-[#3a5020]/60 normal-case tracking-normal font-normal">
              — all trust checks passing · Razorpay-ready
            </span>
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c07030]" />
            <span className="tracking-[0.12em] uppercase font-medium">Trust blockers detected</span>
            <span className="text-[#7a4820]/70 normal-case tracking-normal font-normal">
              — {merchant.blockers.length} issue{merchant.blockers.length > 1 ? "s" : ""} preventing autonomous purchase
            </span>
            <Link href="/" className="underline hover:no-underline">Dispatch Veriqo →</Link>
          </span>
        )}
      </div>

      <div className="mx-auto max-w-5xl px-6 py-12">{children}</div>

      <footer className="border-t border-[#2a2118]/12 px-6 py-8 text-center text-xs text-[#8a6844]">
        <p>
          {merchant.legalName} · {merchant.city}
          {merchant.gstin
            ? ` · GSTIN ${merchant.gstin}`
            : " · GSTIN not published — required for AI-commerce"}
        </p>
        <p className="mt-2 text-[#8a6844]/60">
          This storefront is the evidence surface Veriqo fetches and verifies.
        </p>
      </footer>
    </div>
  );
}
