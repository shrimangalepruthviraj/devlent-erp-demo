"use client";

import React, { useMemo, useState } from "react";
import {
  FileText,
  MessageCircle,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import {
  calculateDocItem,
  computeDocTotals,
  formatDateIN,
  formatINR,
  numberToIndianWords,
  todayISO,
} from "@/lib/format";
import { ErpDocument } from "@/lib/types";
import { DocumentPrintModal, WhatsAppShareModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

interface DraftLine {
  productId: string;
  qty: number;
  discountPct: number;
}

export function BillingView() {
  const {
    state,
    currentUser,
    activeBranchId,
    addDocument,
    generateEInvoice,
    requestCancelInvoice,
    cancelInvoiceDirectly,
    notify,
  } = useErp();

  const role = currentUser?.role ?? "owner";
  const roleMeta = ROLES[role];
  const canCreate = canEditModule(role, "billing") && !roleMeta.isReadOnly;

  const [tab, setTab] = useState<"list" | "new">("list");
  const [search, setSearch] = useState("");
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);
  const [waDoc, setWaDoc] = useState<ErpDocument | null>(null);

  // Builder state
  const customers = state.parties.filter((p) => p.type === "CUSTOMER" || p.type === "BOTH");
  const [partyId, setPartyId] = useState(customers[0]?.id ?? "");
  const [branchId, setBranchId] = useState(
    activeBranchId === "all" ? state.branches[0].id : activeBranchId
  );
  const [isGst, setIsGst] = useState(true);
  const [paymentMode, setPaymentMode] = useState<ErpDocument["paymentMode"]>("CREDIT");
  const [paidNow, setPaidNow] = useState(0);
  const [notes, setNotes] = useState("Thank you for your business! Subject to Pune jurisdiction.");
  const [lines, setLines] = useState<DraftLine[]>([
    { productId: state.products[0].id, qty: 2, discountPct: 0 },
  ]);

  const selectedParty = customers.find((p) => p.id === partyId) ?? customers[0];
  const selectedBranch = state.branches.find((b) => b.id === branchId) ?? state.branches[0];
  const isInterState = selectedParty ? selectedParty.stateCode !== selectedBranch.stateCode : false;

  const computedItems = useMemo(() => {
    return lines
      .map((ln) => {
        const prod = state.products.find((p) => p.id === ln.productId);
        if (!prod) return null;
        const clampedDisc = Math.min(ln.discountPct, roleMeta.maxDiscountPct);
        return calculateDocItem({
          productId: prod.id,
          name: prod.name,
          hsn: prod.hsn,
          unit: prod.unit,
          qty: ln.qty,
          rate: prod.salePrice,
          discountPct: clampedDisc,
          gstRate: prod.gstRate,
          isGst,
          isInterState,
        });
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [lines, state.products, isGst, isInterState, roleMeta.maxDiscountPct]);

  const totals = useMemo(() => computeDocTotals(computedItems), [computedItems]);

  const invoices = useMemo(() => {
    return state.documents.filter((d) => {
      if (d.docType !== "INVOICE" && d.docType !== "POS_BILL") return false;
      if (activeBranchId !== "all" && d.branchId !== activeBranchId) return false;
      if (
        search &&
        !d.docNumber.toLowerCase().includes(search.toLowerCase()) &&
        !d.partyName.toLowerCase().includes(search.toLowerCase())
      )
        return false;
      return true;
    });
  }, [state.documents, activeBranchId, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty || !computedItems.length) return;
    const paid = paymentMode === "CREDIT" ? Math.min(paidNow, totals.grandTotal) : totals.grandTotal;
    const doc = addDocument({
      docType: "INVOICE",
      date: todayISO(),
      branchId: selectedBranch.id,
      partyId: selectedParty.id,
      partyName: selectedParty.name,
      partyGstin: selectedParty.gstin,
      partyStateCode: selectedParty.stateCode,
      isGst,
      isInterState,
      items: computedItems,
      ...totals,
      paidAmount: paid,
      paymentMode,
      status: paid >= totals.grandTotal ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID",
      notes,
    });
    setTab("list");
    setPreviewDoc(doc);
    setLines([{ productId: state.products[0].id, qty: 1, discountPct: 0 }]);
    setPaidNow(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-white p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setTab("list")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              tab === "list" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            All Invoices ({invoices.length})
          </button>
          {canCreate && (
            <button
              onClick={() => setTab("new")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
                tab === "new" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Create GST Invoice
            </button>
          )}
        </div>

        {tab === "list" && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="w-full sm:w-64 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:border-indigo-500"
          />
        )}
      </div>

      {tab === "list" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-4">Invoice No.</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Tax Type</th>
                  <th className="py-3 px-3 text-right">Tax</th>
                  <th className="py-3 px-3 text-right">Grand Total</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {doc.docNumber}
                      {doc.irn && (
                        <span className="ml-1.5 inline-flex items-center gap-0.5 text-[9px] font-sans font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          <ShieldCheck className="w-2.5 h-2.5" /> IRN
                        </span>
                      )}
                      {doc.pendingSync && (
                        <span className="ml-1.5 text-[9px] font-sans font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                          Offline
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-500">{formatDateIN(doc.date)}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{doc.partyName}</td>
                    <td className="py-3 px-3 text-slate-500">
                      {!doc.isGst ? "Non-GST" : doc.isInterState ? "IGST" : "CGST+SGST"}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600">
                      {formatINR(doc.cgstTotal + doc.sgstTotal + doc.igstTotal)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {formatINR(doc.grandTotal)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <StatusBadge status={doc.status} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          title="Print / PDF Preview"
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setWaDoc(doc)}
                          title="Share on WhatsApp"
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        {!doc.irn && doc.isGst && !roleMeta.isReadOnly && (role === "owner" || role === "accountant") && (
                          <button
                            onClick={() => generateEInvoice(doc.id)}
                            title="Generate E-Invoice IRN & E-Way Bill"
                            className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-[10px] font-bold cursor-pointer"
                          >
                            + E-Inv
                          </button>
                        )}
                        {doc.status !== "CANCELLED" && doc.status !== "CANCEL_REQUESTED" && roleMeta.canRequestCancel && (
                          <button
                            onClick={() => requestCancelInvoice(doc.id, "Cashier cancellation request")}
                            title="Request Owner Approval to Cancel"
                            className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {doc.status !== "CANCELLED" && roleMeta.canDeleteInvoice && (
                          <button
                            onClick={() => cancelInvoiceDirectly(doc.id)}
                            title="Cancel Invoice (Owner)"
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      ) : (
        <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" /> New {isGst ? "GST Tax Invoice" : "Non-GST Bill"}
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGst}
                  onChange={(e) => setIsGst(e.target.checked)}
                  className="accent-indigo-600"
                />
                Apply GST Tax
              </label>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                  isInterState ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {isInterState ? "Inter-State → IGST" : "Intra-State → CGST + SGST"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Customer / Party</label>
              <select
                value={partyId}
                onChange={(e) => setPartyId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white outline-none"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Branch</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={!roleMeta.canSwitchBranch}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none disabled:opacity-70"
              >
                {state.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as ErpDocument["paymentMode"])}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
              >
                <option value="CREDIT">Credit (Pay Later)</option>
                <option value="CASH">Cash (Full Paid)</option>
                <option value="UPI">UPI / QR (Full Paid)</option>
                <option value="BANK">Bank Transfer (Full Paid)</option>
              </select>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Invoice Items</span>
              <span className="text-[11px] text-slate-400">
                Max discount for {roleMeta.shortName}: <strong>{roleMeta.maxDiscountPct}%</strong>
              </span>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="py-2 px-3 text-left">Product</th>
                    <th className="py-2 px-2 text-right w-24">Qty</th>
                    <th className="py-2 px-2 text-right w-24">Disc %</th>
                    <th className="py-2 px-2 text-right">Rate</th>
                    {isGst && <th className="py-2 px-2 text-right">GST</th>}
                    <th className="py-2 px-3 text-right">Line Total</th>
                    <th className="py-2 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((ln, idx) => {
                    const comp = computedItems[idx];
                    return (
                      <tr key={idx} className="border-t border-slate-100">
                        <td className="py-2 px-3">
                          <select
                            value={ln.productId}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, productId: e.target.value } : r))
                              )
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white outline-none"
                          >
                            {state.products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.gstRate}% GST)
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={1}
                            value={ln.qty}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, qty: Math.max(1, Number(e.target.value)) } : r
                                )
                              )
                            }
                            className="w-full text-right px-2 py-1.5 rounded-lg border border-slate-200 outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            max={roleMeta.maxDiscountPct}
                            value={ln.discountPct}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (v > roleMeta.maxDiscountPct) {
                                notify(`Discount capped at ${roleMeta.maxDiscountPct}% for ${roleMeta.shortName}`, "warn");
                              }
                              setLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, discountPct: Math.min(roleMeta.maxDiscountPct, Math.max(0, v)) }
                                    : r
                                )
                              );
                            }}
                            className="w-full text-right px-2 py-1.5 rounded-lg border border-slate-200 outline-none"
                          />
                        </td>
                        <td className="py-2 px-2 text-right font-medium">
                          {comp ? formatINR(comp.rate) : "-"}
                        </td>
                        {isGst && (
                          <td className="py-2 px-2 text-right text-slate-500">
                            {comp ? `${comp.gstRate}%` : "-"}
                          </td>
                        )}
                        <td className="py-2 px-3 text-right font-bold text-slate-900">
                          {comp ? formatINR(comp.lineTotal, 2) : "-"}
                        </td>
                        <td className="py-2 px-2 text-center">
                          {lines.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-rose-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() =>
                setLines((prev) => [...prev, { productId: state.products[1].id, qty: 1, discountPct: 0 }])
              }
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Another Item
            </button>
          </div>

          {/* Totals & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2">
            <div className="md:col-span-7 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Terms / Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                />
              </div>
              {paymentMode === "CREDIT" && (
                <div className="max-w-xs">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Advance Received Now (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={totals.grandTotal}
                    value={paidNow}
                    onChange={(e) => setPaidNow(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                  />
                </div>
              )}
              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-indigo-900">
                <div className="text-[10px] font-bold uppercase text-indigo-500">Amount in Words</div>
                <div className="font-semibold mt-0.5">{numberToIndianWords(totals.grandTotal)}</div>
              </div>
            </div>

            <div className="md:col-span-5 bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatINR(totals.subtotal, 2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>- {formatINR(totals.discountTotal, 2)}</span>
              </div>
              <div className="flex justify-between font-medium pt-1 border-t border-slate-200">
                <span>Taxable Value</span>
                <span>{formatINR(totals.taxableTotal, 2)}</span>
              </div>
              {isGst && !isInterState && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CGST</span>
                    <span>{formatINR(totals.cgstTotal, 2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SGST</span>
                    <span>{formatINR(totals.sgstTotal, 2)}</span>
                  </div>
                </>
              )}
              {isGst && isInterState && (
                <div className="flex justify-between">
                  <span className="text-slate-500">IGST</span>
                  <span>{formatINR(totals.igstTotal, 2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>Round Off</span>
                <span>{totals.roundOff >= 0 ? "+" : ""}{totals.roundOff.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-indigo-800 pt-2 border-t-2 border-indigo-200">
                <span>Grand Total</span>
                <span>{formatINR(totals.grandTotal)}</span>
              </div>
              <button
                type="submit"
                className="w-full mt-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-200 cursor-pointer"
              >
                Save & Preview GST Invoice
              </button>
            </div>
          </div>
        </form>
      )}

      {previewDoc && (
        <DocumentPrintModal
          doc={previewDoc}
          branch={state.branches.find((b) => b.id === previewDoc.branchId) ?? state.branches[0]}
          onClose={() => setPreviewDoc(null)}
          onWhatsApp={() => {
            setWaDoc(previewDoc);
            setPreviewDoc(null);
          }}
        />
      )}
      {waDoc && (
        <WhatsAppShareModal
          doc={waDoc}
          onClose={() => setWaDoc(null)}
          onSent={() => notify(`Invoice ${waDoc.docNumber} shared via WhatsApp (demo)!`, "success")}
        />
      )}
    </div>
  );
}
