import type { Metadata } from "next";
import "./globals.css";
import { ErpProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Shree Sai ERP — Waterproofing & Enterprises",
  description:
    "Unified ERP demo for Shree Sai Waterproofing & Shree Sai Enterprises — Windows, Android & Web with GST Billing, Estimate/PO/Work Order, GSTIN Auto-Verify, Labour Self-Service Login, Paytm Payouts, Cheque Digital Sign & Microsoft 365 Backup.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-[#f4f6fb] text-slate-900 font-sans">
        <ErpProvider>{children}</ErpProvider>
      </body>
    </html>
  );
}
