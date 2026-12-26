"use client";

import React, { useMemo, useState } from "react";
import { Download, Plus, Printer } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import {
  calculateDocItem,
  computeDocTotals,
  exportToCsv,
  formatDateIN,
  formatINR,
  todayISO,
} from "@/lib/format";
import { ErpDocument } from "@/lib/types";
import { DocumentPrintModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

export function PurchaseSalesView() {
  const { state, currentUser, activeBranchId, addDocument, notify } = useErp();
  const role = currentUser?.role ?? "owner";
  const roleMeta = ROLES[role];
  const canAddPurchase = canEditModule(role, "purchase_sales") && !roleMeta.isReadOnly;

  const [filter, setFilter] = useState<"ALL" | "SALES" | "PURCHASE">(
    role === "storekeeper" ? "PURCHASE" : "ALL"
  );
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);

  const suppliers = state.parties.filter((p) => p.type === "SUPPLIER" || p.type === "BOTH");
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[0].id);
  const [qty, setQty] = useState(15);

  const rows = useMemo(() => {
    return state.documents.filter((d) => {
      if (activeBranchId !== "all" && d.branchId !== activeBranchId) return false;
      if (filter === "SALES") return d.docType === "INVOICE" || d.docType === "POS_BILL";
      if (filter === "PURCHASE") return d.docType === "PURCHASE";
      return d.docType === "INVOICE" || d.docType === "POS_BILL" || d.docType === "PURCHASE";
    });
  }, [state.documents, activeBranchId, filter]);

  const salesTotal = rows
    .filter((d) => d.docType === "INVOICE" || d.docType === "POS_BILL")
    .reduce((s, d) => s + d.grandTotal, 0);
  const purchaseTotal = rows
    .filter((d) => d.docType === "PURCHASE")
    .reduce((s, d) => s + d.grandTotal, 0);

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === supplierId) ?? suppliers[0];
    const prod = state.products.find((p) => p.id === productId) ?? state.products[0];
    const branchId = activeBranchId === "all" ? state.branches[0].id : activeBranchId;
    const item = calculateDocItem({
      productId: prod.id,
      name: prod.name,
      hsn: prod.hsn,
      unit: prod.unit,
      qty,
      rate: prod.costPrice,
      discountPct: 0,
      gstRate: prod.gstRate,
      isGst: true,
      isInterState: false,
    });
    const totals = computeDocTotals([item]);
    addDocument({
      docType: "PURCHASE",
      date: todayISO(),
      branchId,
      partyId: sup.id,
      partyName: sup.name,
      partyGstin: sup.gstin,
      partyStateCode: sup.stateCode,
      isGst: true,
      isInterState: false,
      items: [item],
      ...totals,
      paidAmount: 0,
      paymentMode: "CREDIT",
      status: "UNPAID",
      notes: "Stock automatically added to selected branch inventory.",
    });
    setShowPurchaseForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Total Sales Register</div>
          <div className="text-xl font-bold text-indigo-700 mt-0.5">{formatINR(salesTotal)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Total Purchase Register</div>
          <div className="text-xl font-bold text-sky-700 mt-0.5">
            {roleMeta.canViewCost || role === "storekeeper" ? formatINR(purchaseTotal) : "Restricted"}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Net Trade Margin (Sales - Purchase)</div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">
            {roleMeta.canViewProfit ? formatINR(salesTotal - purchaseTotal) : "Hidden for Role"}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-white p-1 rounded-xl border border-slate-200">
          {(["ALL", "SALES", "PURCHASE"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === t ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t === "ALL" ? "All" : t === "SALES" ? "Sales" : "Purchases"}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              exportToCsv(
                "devlent_purchase_sales_register.csv",
                rows.map((r) => ({
                  DocNo: r.docNumber,
                  Type: r.docType,
                  Date: r.date,
                  Party: r.partyName,
                  GSTIN: r.partyGstin,
                  Taxable: r.taxableTotal,
                  CGST: r.cgstTotal,
                  SGST: r.sgstTotal,
                  IGST: r.igstTotal,
                  GrandTotal: r.grandTotal,
                  Status: r.status,
                }))
              );
              notify("Register downloaded as CSV (opens directly in Excel)!", "success");
            }}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel/CSV
          </button>
          {canAddPurchase && (
            <button
              onClick={() => setShowPurchaseForm(!showPurchaseForm)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Purchase Bill
            </button>
          )}
        </div>
      </div>

      {showPurchaseForm && (
        <form
          onSubmit={handleAddPurchase}
          className="bg-white rounded-2xl border border-sky-200 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Supplier</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Product (Stock +Qty)</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Purchase Qty</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
          >
            Record Purchase & Stock In
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Voucher No.</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Party</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">View</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{r.docNumber}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.docType === "PURCHASE"
                          ? "bg-sky-100 text-sky-700"
                          : "bg-indigo-100 text-indigo-700"
                      }`}
                    >
                      {r.docType.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-500">{formatDateIN(r.date)}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{r.partyName}</td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    {formatINR(r.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setPreviewDoc(r)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {previewDoc && (
        <DocumentPrintModal
          doc={previewDoc}
          branch={state.branches.find((b) => b.id === previewDoc.branchId) ?? state.branches[0]}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
}
