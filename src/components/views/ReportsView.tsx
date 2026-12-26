"use client";

import React, { useMemo, useState } from "react";
import { Download, Lock } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useErp } from "@/lib/store";
import { ROLES } from "@/lib/rbac";
import { exportToCsv, formatINR } from "@/lib/format";

const PIE_COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899"];

export function ReportsView() {
  const { state, activeBranchId, currentUser, notify } = useErp();
  const role = currentUser?.role ?? "owner";
  const roleMeta = ROLES[role];

  const [tab, setTab] = useState<"GST" | "SALES" | "STOCK" | "PNL">(
    roleMeta.canViewProfit ? "GST" : "SALES"
  );

  const salesDocs = useMemo(
    () =>
      state.documents.filter(
        (d) =>
          (d.docType === "INVOICE" || d.docType === "POS_BILL") &&
          d.status !== "CANCELLED" &&
          (activeBranchId === "all" || d.branchId === activeBranchId)
      ),
    [state.documents, activeBranchId]
  );

  const purchaseDocs = useMemo(
    () =>
      state.documents.filter(
        (d) =>
          d.docType === "PURCHASE" &&
          (activeBranchId === "all" || d.branchId === activeBranchId)
      ),
    [state.documents, activeBranchId]
  );

  const outputCgst = salesDocs.reduce((s, d) => s + d.cgstTotal, 0);
  const outputSgst = salesDocs.reduce((s, d) => s + d.sgstTotal, 0);
  const outputIgst = salesDocs.reduce((s, d) => s + d.igstTotal, 0);
  const inputTax = purchaseDocs.reduce((s, d) => s + d.cgstTotal + d.sgstTotal + d.igstTotal, 0);
  const netGstPayable = Math.max(0, outputCgst + outputSgst + outputIgst - inputTax);

  const totalSales = salesDocs.reduce((s, d) => s + d.taxableTotal, 0);
  const totalPurchase = purchaseDocs.reduce((s, d) => s + d.taxableTotal, 0);
  const totalExp = state.expenses
    .filter((e) => e.type === "EXPENSE" && (activeBranchId === "all" || e.branchId === activeBranchId))
    .reduce((s, e) => s + e.amount, 0);

  const expByCat = useMemo(() => {
    const map: Record<string, number> = {};
    state.expenses
      .filter((e) => e.type === "EXPENSE")
      .forEach((e) => {
        map[e.category] = (map[e.category] ?? 0) + e.amount;
      });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [state.expenses]);

  const handleExport = () => {
    if (tab === "GST") {
      exportToCsv(
        "devlent_gstr1_summary.csv",
        salesDocs.map((d) => ({
          InvoiceNo: d.docNumber,
          Date: d.date,
          Customer: d.partyName,
          GSTIN: d.partyGstin || "URD",
          SupplyType: d.isInterState ? "Inter-State" : "Intra-State",
          TaxableValue: d.taxableTotal,
          CGST: d.cgstTotal,
          SGST: d.sgstTotal,
          IGST: d.igstTotal,
          InvoiceTotal: d.grandTotal,
        }))
      );
    } else if (tab === "STOCK") {
      exportToCsv(
        "devlent_stock_summary.csv",
        state.products.map((p) => {
          const qty =
            activeBranchId === "all"
              ? Object.values(p.stock).reduce((s, q) => s + q, 0)
              : p.stock[activeBranchId] ?? 0;
          return {
            SKU: p.sku,
            Product: p.name,
            HSN: p.hsn,
            StockQty: qty,
            SalePrice: p.salePrice,
            ...(roleMeta.canViewCost ? { CostPrice: p.costPrice, ValueAtCost: qty * p.costPrice } : {}),
          };
        })
      );
    } else {
      exportToCsv(
        "devlent_sales_report.csv",
        salesDocs.map((d) => ({
          InvoiceNo: d.docNumber,
          Date: d.date,
          Party: d.partyName,
          Total: d.grandTotal,
          Paid: d.paidAmount,
          Balance: Math.max(0, d.grandTotal - d.paidAmount),
        }))
      );
    }
    notify(`Downloaded ${tab} report as Excel-ready CSV!`, "success");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap bg-white p-1 rounded-xl border border-slate-200 gap-0.5">
          {[
            { id: "GST", label: "GSTR-1 / 3B" },
            { id: "SALES", label: "Sales Register" },
            { id: "STOCK", label: "Stock Summary" },
            { id: "PNL", label: "Profit & Loss" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === t.id ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          onClick={handleExport}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Excel / CSV
        </button>
      </div>

      {tab === "GST" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-xs text-slate-500">Output CGST + SGST</div>
              <div className="text-xl font-bold text-indigo-700 mt-1">
                {formatINR(outputCgst + outputSgst)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-xs text-slate-500">Output IGST</div>
              <div className="text-xl font-bold text-sky-700 mt-1">{formatINR(outputIgst)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-xs text-slate-500">Input Tax Credit (ITC)</div>
              <div className="text-xl font-bold text-emerald-700 mt-1">{formatINR(inputTax)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs bg-indigo-50/40">
              <div className="text-xs text-indigo-700 font-semibold">Est. Net GST Payable</div>
              <div className="text-xl font-bold text-indigo-900 mt-1">
                {formatINR(netGstPayable)}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-sm font-bold text-slate-800">
              GSTR-1 Sales Invoice Summary (CA Ready)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-slate-100 text-slate-400">
                  <tr>
                    <th className="py-2.5 px-4 text-left">Invoice #</th>
                    <th className="py-2.5 px-3 text-left">GSTIN</th>
                    <th className="py-2.5 px-3 text-right">Taxable</th>
                    <th className="py-2.5 px-3 text-right">CGST</th>
                    <th className="py-2.5 px-3 text-right">SGST</th>
                    <th className="py-2.5 px-3 text-right">IGST</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {salesDocs.map((d) => (
                    <tr key={d.id} className="border-b border-slate-50">
                      <td className="py-2.5 px-4 font-mono font-semibold">{d.docNumber}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">
                        {d.partyGstin || "Unregistered"}
                      </td>
                      <td className="py-2.5 px-3 text-right">{formatINR(d.taxableTotal)}</td>
                      <td className="py-2.5 px-3 text-right">{formatINR(d.cgstTotal)}</td>
                      <td className="py-2.5 px-3 text-right">{formatINR(d.sgstTotal)}</td>
                      <td className="py-2.5 px-3 text-right">{formatINR(d.igstTotal)}</td>
                      <td className="py-2.5 px-4 text-right font-bold">{formatINR(d.grandTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "PNL" &&
        (!roleMeta.canViewProfit ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <Lock className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="font-bold text-slate-800">Profit & Loss Report Restricted</div>
            <div className="text-xs text-slate-500">
              {roleMeta.shortName} cannot view company margin or net profit reports. Switch to Owner, Accountant, or CA.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-sm">
              <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2">
                Profit & Loss Snapshot (Taxable Basis)
              </h3>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Sales Revenue</span>
                <span className="font-bold text-emerald-700">{formatINR(totalSales)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Less: Purchases (COGS)</span>
                <span className="font-semibold text-slate-800">- {formatINR(totalPurchase)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 font-bold">
                <span>Gross Profit</span>
                <span className="text-indigo-700">{formatINR(totalSales - totalPurchase)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Less: Operating Expenses</span>
                <span className="font-semibold text-rose-600">- {formatINR(totalExp)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t-2 border-indigo-200 text-lg font-extrabold">
                <span>Net Profit</span>
                <span
                  className={
                    totalSales - totalPurchase - totalExp >= 0
                      ? "text-emerald-700"
                      : "text-rose-600"
                  }
                >
                  {formatINR(totalSales - totalPurchase - totalExp)}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Expense Breakdown</h3>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expByCat} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                      {expByCat.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {expByCat.map((item, idx) => (
                  <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}

      {(tab === "SALES" || tab === "STOCK") && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            {tab === "SALES" ? (
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 text-left">Invoice #</th>
                    <th className="py-3 px-3 text-left">Customer</th>
                    <th className="py-3 px-3 text-right">Total</th>
                    <th className="py-3 px-3 text-right">Paid</th>
                    <th className="py-3 px-4 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {salesDocs.map((d) => (
                    <tr key={d.id} className="border-b border-slate-100">
                      <td className="py-2.5 px-4 font-mono font-bold">{d.docNumber}</td>
                      <td className="py-2.5 px-3">{d.partyName}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">{formatINR(d.grandTotal)}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700">{formatINR(d.paidAmount)}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-rose-600">
                        {formatINR(Math.max(0, d.grandTotal - d.paidAmount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 text-left">SKU</th>
                    <th className="py-3 px-3 text-left">Product</th>
                    <th className="py-3 px-3 text-right">Stock Qty</th>
                    <th className="py-3 px-3 text-right">Sale Price</th>
                    {roleMeta.canViewCost && <th className="py-3 px-4 text-right">Stock Value (Cost)</th>}
                  </tr>
                </thead>
                <tbody>
                  {state.products.map((p) => {
                    const qty =
                      activeBranchId === "all"
                        ? Object.values(p.stock).reduce((s, q) => s + q, 0)
                        : p.stock[activeBranchId] ?? 0;
                    return (
                      <tr key={p.id} className="border-b border-slate-100">
                        <td className="py-2.5 px-4 font-mono">{p.sku}</td>
                        <td className="py-2.5 px-3 font-medium">{p.name}</td>
                        <td className="py-2.5 px-3 text-right font-bold">{qty} {p.unit}</td>
                        <td className="py-2.5 px-3 text-right">{formatINR(p.salePrice)}</td>
                        {roleMeta.canViewCost && (
                          <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                            {formatINR(qty * p.costPrice)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
