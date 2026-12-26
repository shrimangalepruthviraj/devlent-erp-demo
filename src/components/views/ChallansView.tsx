"use client";

import React, { useMemo, useState } from "react";
import { ArrowRightLeft, Plus, Printer, Truck } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { calculateDocItem, computeDocTotals, formatDateIN, formatINR, todayISO } from "@/lib/format";
import { ErpDocument } from "@/lib/types";
import { DocumentPrintModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

export function ChallansView() {
  const { state, currentUser, activeBranchId, addDocument, convertDocToInvoice } = useErp();
  const role = currentUser?.role ?? "owner";
  const canCreate = canEditModule(role, "challans") && !ROLES[role].isReadOnly;

  const [showForm, setShowForm] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);

  const customers = state.parties.filter((p) => p.type === "CUSTOMER" || p.type === "BOTH");
  const [partyId, setPartyId] = useState(customers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[4].id);
  const [qty, setQty] = useState(20);
  const [vehicleNo, setVehicleNo] = useState("MH-14-AB-7742");
  const [transporter, setTransporter] = useState("Own Delivery Tempo");

  const challans = useMemo(
    () =>
      state.documents.filter(
        (d) => d.docType === "CHALLAN" && (activeBranchId === "all" || d.branchId === activeBranchId)
      ),
    [state.documents, activeBranchId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const party = customers.find((c) => c.id === partyId) ?? customers[0];
    const prod = state.products.find((p) => p.id === productId) ?? state.products[0];
    const branchId = activeBranchId === "all" ? state.branches[0].id : activeBranchId;
    const item = calculateDocItem({
      productId: prod.id,
      name: prod.name,
      hsn: prod.hsn,
      unit: prod.unit,
      qty,
      rate: prod.salePrice,
      discountPct: 0,
      gstRate: prod.gstRate,
      isGst: false,
      isInterState: false,
    });
    const totals = computeDocTotals([item]);
    const ch = addDocument({
      docType: "CHALLAN",
      date: todayISO(),
      branchId,
      partyId: party.id,
      partyName: party.name,
      partyGstin: party.gstin,
      partyStateCode: party.stateCode,
      isGst: false,
      isInterState: false,
      items: [item],
      ...totals,
      paidAmount: 0,
      status: "DISPATCHED",
      vehicleNo,
      transporter,
      notes: "Goods dispatched for site delivery. Stock deducted automatically.",
    });
    setShowForm(false);
    setPreviewDoc(ch);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Track dispatched material with vehicle & transporter details. Auto-deducts stock and converts to GST Invoice in 1 click.
        </p>
        {canCreate && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showForm ? "Close" : "New Delivery Challan"}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs"
        >
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Customer</label>
            <select
              value={partyId}
              onChange={(e) => setPartyId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Material</label>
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
            <label className="block font-semibold text-slate-600 mb-1">Qty</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Vehicle No.</label>
            <input
              type="text"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block font-semibold text-slate-600 mb-1">Transporter / Driver</label>
            <input
              type="text"
              value={transporter}
              onChange={(e) => setTransporter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
          >
            Generate Challan
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Challan No.</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Vehicle / Transporter</th>
                <th className="py-3 px-3 text-right">Est. Value</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {challans.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{c.docNumber}</td>
                  <td className="py-3 px-3 text-slate-500">{formatDateIN(c.date)}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{c.partyName}</td>
                  <td className="py-3 px-3 text-slate-600">
                    <div className="inline-flex items-center gap-1 font-semibold">
                      <Truck className="w-3 h-3 text-indigo-500" /> {c.vehicleNo || "-"}
                    </div>
                    <div className="text-[10px] text-slate-400">{c.transporter || "-"}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    {formatINR(c.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setPreviewDoc(c)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {c.status !== "CONVERTED" && canEditModule(role, "billing") && !ROLES[role].isReadOnly && (
                        <button
                          onClick={() => {
                            const inv = convertDocToInvoice(c.id);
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
    </div>
  );
}
