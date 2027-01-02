"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Mail,
  MessageCircle,
  Plus,
  Printer,
  SearchCheck,
  Truck,
} from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { calculateDocItem, computeDocTotals, formatDateIN, formatINR, todayISO } from "@/lib/format";
import { ErpDocument } from "@/lib/types";
import { DocumentPrintModal, WhatsAppShareModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

const GST_DIRECTORY: Record<string, { legalName: string; address: string; state: string; stateCode: string; status: "ACTIVE" }> = {
  "27AABCS5678F1Z2": {
    legalName: "Sahyadri Infra Builders Pvt Ltd",
    address: "Baner Road, Near Balewadi High Street, Pune 411045",
    state: "Maharashtra",
    stateCode: "27",
    status: "ACTIVE",
  },
  "27ABCPM8899D1Z8": {
    legalName: "Mahalaxmi Electricals & Hardware",
    address: "Rajarampuri 3rd Lane, Kolhapur 416008",
    state: "Maharashtra",
    stateCode: "27",
    status: "ACTIVE",
  },
  "24AABCP4411G1Z4": {
    legalName: "Patel Engineering Works (Inter-State)",
    address: "GIDC Pandesara, Surat 394221",
    state: "Gujarat",
    stateCode: "24",
    status: "ACTIVE",
  },
  "27AAJFG2210K1Z1": {
    legalName: "Shree Ganesh Traders",
    address: "Station Road, Thane West 400601",
    state: "Maharashtra",
    stateCode: "27",
    status: "ACTIVE",
  },
};

export function QuotationsView() {
  const {
    state,
    currentUser,
    activeBranchId,
    activeCompanyId,
    addDocument,
    convertDocToInvoice,
    convertDocToWorkOrder,
    convertDocToChallan,
    sendDocReminder,
    notify,
  } = useErp();

  const role = currentUser?.role ?? "owner";
  const canCreate = canEditModule(role, "quotations") && !ROLES[role].isReadOnly;

  const [showForm, setShowForm] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);
  const [waDoc, setWaDoc] = useState<ErpDocument | null>(null);

  const customers = state.parties.filter((p) => p.type === "CUSTOMER" || p.type === "BOTH");
  const [partyId, setPartyId] = useState(customers[0]?.id ?? "");
  const [gstInput, setGstInput] = useState("");
  const [gstVerified, setGstVerified] = useState<{
    legalName: string;
    address: string;
    state: string;
    stateCode: string;
    status: string;
  } | null>(null);
  const [customPartyName, setCustomPartyName] = useState("");
  const [siteName, setSiteName] = useState("Baner Tower B — Terrace Waterproofing");
  const [productId, setProductId] = useState(state.products[5]?.id ?? state.products[0].id);
  const [qty, setQty] = useState(10);
  const [disc, setDisc] = useState(5);
  const [descriptionText, setDescriptionText] = useState(
    "Crack filling with polymer mortar, 1 coat primer + 2 coats elastomeric waterproofing treatment. Valid for 15 days."
  );

  const textRef = useRef<HTMLTextAreaElement | null>(null);

  const handleAutoResize = (val: string) => {
    setDescriptionText(val);
    if (textRef.current) {
      textRef.current.style.height = "auto";
      textRef.current.style.height = `${Math.max(64, textRef.current.scrollHeight)}px`;
    }
  };

  const handleVerifyGst = (raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);
    setGstInput(clean);
    if (clean.length < 15) {
      setGstVerified(null);
      return;
    }
    const found = GST_DIRECTORY[clean];
    if (found) {
      setGstVerified(found);
      setCustomPartyName(found.legalName);
      const matchedParty = customers.find((c) => c.gstin === clean);
      if (matchedParty) setPartyId(matchedParty.id);
      notify(`GSTIN Verified: ${found.legalName} (${found.state})`, "success");
    } else if (/^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z[A-Z\d]{1}$/.test(clean)) {
      const code = clean.slice(0, 2);
      const stateName = code === "27" ? "Maharashtra" : code === "24" ? "Gujarat" : code === "29" ? "Karnataka" : `State ${code}`;
      const generated = {
        legalName: `Verified GST Client (${clean.slice(2, 7)})`,
        address: `Registered Address, ${stateName} (Demo GSP Lookup)`,
        state: stateName,
        stateCode: code,
        status: "ACTIVE",
      };
      setGstVerified(generated);
      setCustomPartyName(generated.legalName);
      notify(`GSTIN Verified via GSP Sandbox: ${stateName}`, "success");
    } else {
      setGstVerified(null);
      notify("Invalid GSTIN format. Check 15-character code.", "warn");
    }
  };

  const quotes = useMemo(
    () =>
      state.documents.filter((d) => {
        if (d.docType !== "QUOTATION") return false;
        if (activeBranchId !== "all" && d.branchId !== activeBranchId) return false;
        if (activeCompanyId !== "all" && d.companyId && d.companyId !== activeCompanyId) return false;
        return true;
      }),
    [state.documents, activeBranchId, activeCompanyId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const party = customers.find((c) => c.id === partyId) ?? customers[0];
    const prod = state.products.find((p) => p.id === productId) ?? state.products[0];
    const branchId = activeBranchId === "all" ? state.branches[0].id : activeBranchId;
    const branch = state.branches.find((b) => b.id === branchId) ?? state.branches[0];
    const finalStateCode = gstVerified?.stateCode ?? party.stateCode;
    const isInter = finalStateCode !== branch.stateCode;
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
      companyId: activeCompanyId === "all" ? "SSW" : activeCompanyId,
      siteName,
      date: todayISO(),
      branchId,
      partyId: party.id,
      partyName: customPartyName.trim() || party.name,
      partyGstin: gstVerified ? gstInput : party.gstin,
      partyStateCode: finalStateCode,
      isGst: true,
      isInterState: isInter,
      items: [item],
      ...totals,
      paidAmount: 0,
      status: "OPEN",
      notes: descriptionText,
      assignedSalesmanId: currentUser?.id,
    });
    setShowForm(false);
    setPreviewDoc(q);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Paste GSTIN to <strong className="text-slate-700">auto-verify & fill customer details</strong>, type multi-line scopes, send Email/WhatsApp reminders, & convert in 1 click.
        </p>
        {canCreate && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showForm ? "Close Form" : "New Estimate / Quotation"}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-xs space-y-4 text-xs"
        >
          {/* Point #8: Paste GSTIN Auto-Verify */}
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                <SearchCheck className="w-4 h-4 text-indigo-600" />
                Auto-Verify Customer GSTIN & Fetch Details
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="text-slate-500">Try sample:</span>
                {Object.keys(GST_DIRECTORY).slice(0, 3).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleVerifyGst(g)}
                    className="font-mono px-2 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                value={gstInput}
                onChange={(e) => handleVerifyGst(e.target.value)}
                placeholder="Paste 15-digit customer GSTIN (e.g. 27AABCS5678F1Z2)..."
                className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-indigo-200 bg-white font-mono uppercase focus:border-indigo-500 outline-none"
              />
              {gstVerified && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {gstVerified.status} · {gstVerified.state} ({gstVerified.stateCode === "27" ? "CGST+SGST" : "IGST"})
                </div>
              )}
            </div>
            {gstVerified && (
              <div className="text-[11px] text-slate-700 bg-white rounded-lg px-3 py-2 border border-emerald-200">
                <strong>{gstVerified.legalName}</strong> — {gstVerified.address}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Customer</label>
              <select
                value={partyId}
                onChange={(e) => {
                  setPartyId(e.target.value);
                  setCustomPartyName("");
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Site Name / Project</label>
              <input
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Item / Material</label>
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
              Save Estimate
            </button>
          </div>

          {/* Point #10: Auto-Expanding Textarea */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Work Description / Scope / Terms{" "}
              <span className="text-indigo-600 font-normal">(Box auto-increases height as you type!)</span>
            </label>
            <textarea
              ref={textRef}
              value={descriptionText}
              onChange={(e) => handleAutoResize(e.target.value)}
              rows={2}
              placeholder="Type detailed waterproofing scope, measurements (sq.ft), coats, warranty terms..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-400 outline-none resize-none overflow-hidden transition-[height] leading-relaxed"
            />
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Estimate No.</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Customer / Site</th>
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Share / Remind / Convert</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((q) => (
                <tr key={q.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{q.docNumber}</td>
                  <td className="py-3 px-3 text-slate-500">{formatDateIN(q.date)}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-800">{q.partyName}</div>
                    <div className="text-[10px] text-slate-400">
                      {q.partyGstin ? `GSTIN: ${q.partyGstin}` : "Unregistered"}
                      {q.siteName ? ` · 📍 ${q.siteName}` : ""}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    {formatINR(q.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <StatusBadge status={q.status} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1 flex-wrap">
                      <button
                        onClick={() => setPreviewDoc(q)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Print PDF"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => sendDocReminder(q.id, "EMAIL")}
                        className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 cursor-pointer"
                        title="Send Estimate via Email"
                      >
                        <Mail className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setWaDoc(q)}
                        className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                        title="Send on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => sendDocReminder(q.id, "WHATSAPP_REMINDER")}
                        className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        title="Send WhatsApp Payment Reminder + Paytm Link"
                      >
                        <BellRing className="w-3 h-3" /> Remind
                      </button>
                      {q.status !== "CONVERTED" && canEditModule(role, "billing") && !ROLES[role].isReadOnly && (
                        <>
                          <button
                            onClick={() => {
                              const wo = convertDocToWorkOrder(q.id, "WORK_ORDER");
                              if (wo) setPreviewDoc(wo);
                            }}
                            className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            title="Convert to Work Order"
                          >
                            <ClipboardList className="w-3 h-3" /> WO
                          </button>
                          <button
                            onClick={() => {
                              const dc = convertDocToChallan(q.id);
                              if (dc) setPreviewDoc(dc);
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            title="Convert to Delivery Challan"
                          >
                            <Truck className="w-3 h-3" /> DC
                          </button>
                          <button
                            onClick={() => {
                              const inv = convertDocToInvoice(q.id);
                              if (inv) setPreviewDoc(inv);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowRightLeft className="w-3 h-3" /> Sale Bill
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reminder Log Strip */}
      {(state.reminderLogs ?? []).length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs text-xs space-y-2">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5 text-amber-600" /> Recent Mail / WhatsApp Payment Reminders Sent
          </div>
          <div className="flex flex-wrap gap-2">
            {(state.reminderLogs ?? []).slice(0, 5).map((r) => (
              <span
                key={r.id}
                className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
              >
                <strong>{r.docNumber}</strong> · {r.channel.replace("_", " ")} · {formatINR(r.amount)} ·{" "}
                <span className="text-slate-400">{r.date}</span>
              </span>
            ))}
          </div>
        </div>
      )}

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
