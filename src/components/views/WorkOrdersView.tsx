"use client";

import React, { useMemo, useRef, useState } from "react";
import { ArrowRightLeft, ClipboardList, Mail, MessageCircle, Plus, Printer } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { calculateDocItem, computeDocTotals, formatDateIN, formatINR, todayISO } from "@/lib/format";
import { ErpDocument } from "@/lib/types";
import { DocumentPrintModal, WhatsAppShareModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

export function WorkOrdersView() {
  const {
    state,
    currentUser,
    activeBranchId,
    activeCompanyId,
    addDocument,
    convertDocToInvoice,
    convertDocToChallan,
    sendDocReminder,
  } = useErp();

  const role = currentUser?.role ?? "owner";
  const canCreate = canEditModule(role, "work_orders") && !ROLES[role].isReadOnly;

  const [filterType, setFilterType] = useState<"ALL" | "WORK_ORDER" | "PURCHASE_ORDER">("ALL");
  const [showForm, setShowForm] = useState(false);
  const [newType, setNewType] = useState<"WORK_ORDER" | "PURCHASE_ORDER">("WORK_ORDER");
  const [siteName, setSiteName] = useState("Wakad Residency — Terrace Waterproofing");
  const [partyId, setPartyId] = useState(state.parties[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[5]?.id ?? state.products[0].id);
  const [qty, setQty] = useState(10);
  const [scopeText, setScopeText] = useState(
    "Crack filling with polymer mortar, 1 coat primer + 2 coats elastomeric waterproofing coating."
  );
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);
  const [waDoc, setWaDoc] = useState<ErpDocument | null>(null);
  const scopeRef = useRef<HTMLTextAreaElement | null>(null);

  const orders = useMemo(
    () =>
      state.documents.filter((d) => {
        if (d.docType !== "WORK_ORDER" && d.docType !== "PURCHASE_ORDER") return false;
        if (filterType !== "ALL" && d.docType !== filterType) return false;
        if (activeBranchId !== "all" && d.branchId !== activeBranchId) return false;
        if (activeCompanyId !== "all" && d.companyId && d.companyId !== activeCompanyId) return false;
        return true;
      }),
    [state.documents, filterType, activeBranchId, activeCompanyId]
  );

  const handleScopeInput = (val: string) => {
    setScopeText(val);
    if (scopeRef.current) {
      scopeRef.current.style.height = "auto";
      scopeRef.current.style.height = `${Math.max(64, scopeRef.current.scrollHeight)}px`;
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const party = state.parties.find((p) => p.id === partyId) ?? state.parties[0];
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
      rate: newType === "PURCHASE_ORDER" ? prod.costPrice : prod.salePrice,
      discountPct: 0,
      gstRate: prod.gstRate,
      isGst: true,
      isInterState: isInter,
    });
    const totals = computeDocTotals([item]);
    const doc = addDocument({
      docType: newType,
      companyId: newType === "WORK_ORDER" ? "SSW" : "SSE",
      siteName,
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
      notes: scopeText,
    });
    setShowForm(false);
    setPreviewDoc(doc);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 gap-1">
          {[
            { id: "ALL", label: `All (${orders.length})` },
            { id: "WORK_ORDER", label: "Work Orders (SSW)" },
            { id: "PURCHASE_ORDER", label: "Purchase Orders (SSE)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as typeof filterType)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filterType === tab.id ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {canCreate && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showForm ? "Close Form" : "New PO / Work Order"}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-xs space-y-3 text-xs"
        >
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <ClipboardList className="w-4 h-4 text-indigo-600" />
            Create {newType === "WORK_ORDER" ? "Work Order (Shree Sai Waterproofing)" : "Purchase Order (Shree Sai Enterprises)"}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Order Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as typeof newType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="WORK_ORDER">Work Order (SSW Site)</option>
                <option value="PURCHASE_ORDER">Purchase Order (SSE Material)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Party / Client / Supplier</label>
              <select
                value={partyId}
                onChange={(e) => setPartyId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {state.parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Site / Godown Name</label>
              <input
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Item / Material</label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Work Scope / Specifications / Terms <span className="text-indigo-500 font-normal">(auto-expands as you type)</span>
            </label>
            <textarea
              ref={scopeRef}
              value={scopeText}
              onChange={(e) => handleScopeInput(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-400 outline-none resize-none overflow-hidden"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              Save {newType === "WORK_ORDER" ? "Work Order" : "PO"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Order No.</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Party & Site</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{ord.docNumber}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ord.docType === "WORK_ORDER"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {ord.docType === "WORK_ORDER" ? "Work Order (SSW)" : "PO (SSE)"}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-500">{formatDateIN(ord.date)}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-800">{ord.partyName}</div>
                    {ord.siteName && <div className="text-[10px] text-slate-400">📍 {ord.siteName}</div>}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">{formatINR(ord.grandTotal)}</td>
                  <td className="py-3 px-3 text-center">
                    <StatusBadge status={ord.status} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        onClick={() => setPreviewDoc(ord)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Print PDF"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => sendDocReminder(ord.id, "EMAIL")}
                        className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 cursor-pointer"
                        title="Email PDF"
                      >
                        <Mail className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setWaDoc(ord)}
                        className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                        title="Share on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                      {ord.status !== "CONVERTED" && canEditModule(role, "billing") && !ROLES[role].isReadOnly && (
                        <>
                          <button
                            onClick={() => {
                              const dc = convertDocToChallan(ord.id);
                              if (dc) setPreviewDoc(dc);
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                          >
                            → Challan
                          </button>
                          <button
                            onClick={() => {
                              const inv = convertDocToInvoice(ord.id);
                              if (inv) setPreviewDoc(inv);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowRightLeft className="w-3 h-3" /> → Invoice
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No PO / Work Orders found for this filter.
                  </td>
                </tr>
              )}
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
          onSent={() => sendDocReminder(waDoc.id, "WHATSAPP")}
        />
      )}
    </div>
  );
}
