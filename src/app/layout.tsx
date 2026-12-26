import type { Metadata } from "next";
import "./globals.css";
import { ErpProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Devlent ERP — Business Management & GST Billing Demo",
  description:
    "Interactive multi-role ERP demo by Devlent Technologies featuring GST Billing, Quotations, Delivery Challans, Inventory, Accounting, Payroll, Cheque Printing, Reports & RBAC.",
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
