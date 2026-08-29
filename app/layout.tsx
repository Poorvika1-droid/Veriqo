import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { Shell } from "@/components/Shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:       "Veriqo — AI Commerce Trust Network",
  description:
    "Autonomous AI buyers discover, independently verify, test, and pay merchants on Razorpay. Veriqo repairs whatever blocks trust.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="sans antialiased">
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
