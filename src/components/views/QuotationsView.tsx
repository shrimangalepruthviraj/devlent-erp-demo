"use client";

import React, { useMemo, useState } from "react";
import { ArrowRightLeft, MessageCircle, Plus, Printer } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { calculateDocItem, computeDocTotals, formatDateIN, formatINR, todayISO } from "@/lib/format";
import { ErpDocument } from "@/lib/types";
import { DocumentPrintModal, WhatsAppShareModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

export function QuotationsView() {
  const { state, currentUser, activeBranchId, addDocument, convertDocToInvoice, notify } = useErp();
  const role = currentUser?.role ?? "owner";
  const canCreate = canEditModule(role, "quotations") && !ROLES[role].isReadOnly;

  const [showForm, setShowForm] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);
  const [waDoc, setWaDoc] = useState<ErpDocument | null>(null);

  const customers = state.parties.filter((p) => p.type === "CUSTOMER" || p.type === "BOTH");
  const [partyId, setPartyId] = useState(customers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[0].id);
  const [qty, setQty] = useState(10);
  const [disc, setDisc] = useState(5);

  const quotes = useMemo(
    () =>
      state.documents.filter(
        (d) => d.docType === "QUOTATION" && (activeBranchId === "all" || d.branchId === activeBranchId)
      ),
    [state.documents, activeBranchId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const party = customers.find((c) => c.id === partyId) ?? customers[0];
    const prod = state.products.find((p) => p.id === productId) ?? state.products[0];
    const branchId = activeBranchId === "all" ? state.branches[0].id : activeBranchId;
    const branch = state.branches.find((b) => b.id === branchId) ?? state.branches[0];
    const isInter = party.stateCode !== branch.stateCode;
    const item = calculateDocItem({
      productId: prod.id,
      name: prod.name,
      hsn: prod.hsn,
      unit: prod.unit,
      qty,
      rate: prod.salePrice,
      discountPct: Math.min(disc, ROLES[role].maxDiscountPct || 10),
      gstRate: prod.gstRate,
      isGst: true,
      isInterState: isInter,
    });
    const totals = computeDocTotals([item]);
    const q = addDocument({
      docType: "QUOTATION",
      date: todayISO(),
      branchId,
      partyId: party.id,
      partyName: party.name,
      partyGstin: party.gstin,
      partyStateCode: party.stateCode,
      isGst: true,
      isInterState: isInter,
      items: [item],
      ...totals,
      paidAmount: 0,
      status: "OPEN",
      notes: "Quotation valid for 15 days from date of issue.",
      assignedSalesmanId: currentUser?.id,
    });
    setShowForm(false);
    setPreviewDoc(q);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Create estimates for customers and <strong className="text-slate-700">convert directly into a GST Invoice in 1 click</strong>.
        </p>
        {canCreate && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showForm ? "Close Form" : "New Quotation"}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Customer</label>
            <select
              value={partyId}
              onChange={(e) => setPartyId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Product</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatINR(p.salePrice)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Disc%</label>
              <input
                type="number"
                min={0}
                max={20}
                value={disc}
                onChange={(e) => setDisc(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>
          <button
            type="submit"
            className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
          >
            Save Quote
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Quote No.</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3 text-right">Items</th>
                <th className="py-3 px-3 text-right">Total Estimate</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((q) => (
                <tr key={q.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{q.docNumber}</td>
                  <td className="py-3 px-3 text-slate-500">{formatDateIN(q.date)}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{q.partyName}</td>
                  <td className="py-3 px-3 text-right text-slate-500">{q.items.length}</td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    {formatINR(q.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <StatusBadge status={q.status} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setPreviewDoc(q)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Print Preview"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setWaDoc(q)}
                        className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                        title="Send on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                      {q.status !== "CONVERTED" && canEditModule(role, "billing") && !ROLES[role].isReadOnly && (
                        <button
                          onClick={() => {
                            const inv = convertDocToInvoice(q.id);
                            if (inv) setPreviewDoc(inv);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3 h-3" /> Convert to Invoice
                        </button>
                      )}
                    </div>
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
      {waDoc && (
        <WhatsAppShareModal
          doc={waDoc}
          onClose={() => setWaDoc(null)}
          onSent={() => notify(`Quotation ${waDoc.docNumber} shared on WhatsApp (demo)!`, "success")}
        />
      )}
    </div>
  );
}
