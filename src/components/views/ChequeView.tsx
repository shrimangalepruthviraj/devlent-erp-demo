"use client";

import React, { useState } from "react";
import { Printer, Save, SlidersHorizontal } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { formatDateIN, formatINR, numberToIndianWords, todayISO } from "@/lib/format";
import { BankTemplateId } from "@/lib/types";
import { StatusBadge } from "./DashboardView";

const BANK_STYLE: Record<BankTemplateId, { bg: string; accent: string; title: string; ifsc: string }> = {
  HDFC: {
    bg: "from-sky-50 via-white to-blue-50",
    accent: "text-blue-900 border-blue-200",
    title: "HDFC BANK",
    ifsc: "HDFC0001234 · PIMPRI PUNE",
  },
  SBI: {
    bg: "from-cyan-50 via-white to-indigo-50",
    accent: "text-sky-900 border-sky-200",
    title: "STATE BANK OF INDIA",
    ifsc: "SBIN0004567 · THANE WEST",
  },
  ICICI: {
    bg: "from-orange-50 via-white to-amber-50",
    accent: "text-orange-900 border-orange-200",
    title: "ICICI BANK",
    ifsc: "ICIC0000912 · KOLHAPUR",
  },
};

export function ChequeView() {
  const { state, currentUser, activeCompanyId, addCheque, updateChequeStatus } = useErp();
  const role = currentUser?.role ?? "owner";
  const canEdit = canEditModule(role, "cheque") && !ROLES[role].isReadOnly;

  const [bankTemplate, setBankTemplate] = useState<BankTemplateId>("HDFC");
  const [chequeNo, setChequeNo] = useState("004822");
  const [date, setDate] = useState(todayISO());
  const [payeeName, setPayeeName] = useState("Asian Paints Authorized Depot");
  const [amount, setAmount] = useState(125450);
  const [accountPayee, setAccountPayee] = useState(true);
  const [includeDigitalSign, setIncludeDigitalSign] = useState(true);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const firmLabel =
    activeCompanyId === "SSE" ? "SHREE SAI ENTERPRISES" : "SHREE SAI WATERPROOFING";

  const style = BANK_STYLE[bankTemplate];
  const formattedDateBoxes = date
    ? `${date.slice(8, 10)}${date.slice(5, 7)}${date.slice(0, 4)}`.split("")
    : "DDMMYYYY".split("");

  const words = numberToIndianWords(amount);

  const handleSave = () => {
    addCheque({
      chequeNo,
      bankTemplate,
      date,
      payeeName,
      amount,
      accountPayee,
      status: "PRINTED",
      dateX: 152 + offsetX,
      dateY: 8 + offsetY,
      payeeX: 24 + offsetX,
      payeeY: 22 + offsetY,
      amountX: 156 + offsetX,
      amountY: 42 + offsetY,
      wordsX: 28 + offsetX,
      wordsY: 32 + offsetY,
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Form & Calibration Controls */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Cheque Writer & Calibration</h3>

          <div className="grid grid-cols-3 gap-1.5">
            {(["HDFC", "SBI", "ICICI"] as BankTemplateId[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBankTemplate(b)}
                className={`py-2 rounded-xl font-bold border transition cursor-pointer ${
                  bankTemplate === b
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Cheque No.</label>
              <input
                value={chequeNo}
                onChange={(e) => setChequeNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Cheque Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Payee Name</label>
            <input
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Amount (₹)</label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-sm"
            />
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accountPayee}
                  onChange={(e) => setAccountPayee(e.target.checked)}
                  className="accent-indigo-600"
                />
                A/C Payee Only Stamp
              </label>
              <label className="inline-flex items-center gap-1.5 text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="accent-indigo-600"
                />
                Alignment Grid
              </label>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold text-indigo-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDigitalSign}
                onChange={(e) => setIncludeDigitalSign(e.target.checked)}
                className="accent-indigo-600"
              />
              Show Digital Signature on Cheque Preview
            </label>
            <p className="text-[10px] leading-snug text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              <strong>Bank Note (CTS-2010):</strong> Digital signature prints cleanly for internal copies/vouchers. Most Indian banks require wet-ink signature on physical cheques unless authorized by bank mandate.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-700">
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" /> Printer Offset Calibration (mm)
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Horizontal Shift (X)</span>
                <span>{offsetX} px</span>
              </div>
              <input
                type="range"
                min={-15}
                max={15}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Vertical Shift (Y)</span>
                <span>{offsetY} px</span>
              </div>
              <input
                type="range"
                min={-10}
                max={10}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {canEdit && (
              <button
                type="button"
                onClick={handleSave}
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Log
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className={`py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                canEdit ? "" : "col-span-2"
              }`}
            >
              <Printer className="w-3.5 h-3.5" /> Print Cheque
            </button>
          </div>
        </div>

        {/* Live Visual Cheque Leaf Preview */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-center">
          <div className="text-xs font-bold text-slate-500 mb-3 flex items-center justify-between">
            <span>Live Cheque Leaf Preview (CTS-2010 Format)</span>
            <span className="font-mono text-[11px] text-slate-400">Cheque #{chequeNo}</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div
              className={`print-area relative min-w-[650px] h-[290px] rounded-xl border-2 bg-gradient-to-br p-5 shadow-md overflow-hidden ${style.bg} ${style.accent}`}
              style={
                showGrid
                  ? {
                      backgroundImage:
                        "linear-gradient(to right, rgba(99,102,241,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.12) 1px, transparent 1px)",
                      backgroundSize: "20px 20px",
                    }
                  : undefined
              }
            >
              {/* A/C Payee Diagonal Stamp */}
              {accountPayee && (
                <div className="absolute top-6 left-4 -rotate-35 border-y-2 border-slate-800 px-3 py-0.5 text-[10px] font-bold tracking-widest text-slate-900">
                  A/C PAYEE ONLY
                </div>
              )}

              {/* Bank Header */}
              <div className="flex justify-between items-start pl-14">
                <div>
                  <div className="text-base font-extrabold tracking-wide">{style.title}</div>
                  <div className="text-[10px] opacity-75 font-mono">{style.ifsc}</div>
                </div>
                <div
                  className="flex items-center gap-0.5 transition-transform"
                  style={{ transform: `translate(${offsetX}px, ${offsetY}px)` }}
                >
                  {formattedDateBoxes.map((ch, idx) => (
                    <span
                      key={idx}
                      className="w-6 h-7 border border-slate-400 bg-white/80 flex items-center justify-center font-mono font-bold text-sm text-slate-900"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>

              {/* Payee Line */}
              <div
                className="mt-8 flex items-end gap-2 transition-transform"
                style={{ transform: `translate(${offsetX}px, ${offsetY}px)` }}
              >
                <span className="text-[11px] font-semibold opacity-70 w-10">Pay</span>
                <div className="flex-1 border-b border-slate-400 pb-0.5 font-bold text-sm text-slate-900 tracking-wide">
                  ** {payeeName || "____________________"} **
                </div>
                <span className="text-[10px] opacity-60">or Bearer</span>
              </div>

              {/* Words + Amount Box */}
              <div
                className="mt-5 flex items-start gap-4 transition-transform"
                style={{ transform: `translate(${offsetX}px, ${offsetY}px)` }}
              >
                <div className="flex-1 space-y-2">
                  <div className="flex items-end gap-2">
                    <span className="text-[11px] font-semibold opacity-70 w-14">Rupees</span>
                    <div className="flex-1 border-b border-slate-400 pb-0.5 font-semibold text-xs text-slate-900 leading-snug">
                      {words}
                    </div>
                  </div>
                  <div className="pl-16 border-b border-slate-300 h-4 text-[10px] text-slate-400">
                    (Indian Numbering Format — Auto-converted)
                  </div>
                </div>
                <div className="w-44 h-12 border-2 border-slate-700 bg-white/90 rounded flex items-center px-3 font-mono font-extrabold text-base text-slate-900 shadow-inner">
                  ₹ {amount.toLocaleString("en-IN")}/-
                </div>
              </div>

              {/* Account No & Sign */}
              <div className="mt-7 flex items-end justify-between">
                <div className="bg-white/70 border border-slate-300 px-3 py-1.5 rounded text-xs font-mono">
                  A/c No. <strong className="tracking-wider">50200048192831</strong>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold text-slate-700 mb-0.5">
                    For {firmLabel}
                  </div>
                  <div className="h-9 flex items-center justify-end">
                    {includeDigitalSign && (
                      <svg viewBox="0 0 160 44" className="w-32 h-9 text-indigo-900" fill="none">
                        <path
                          d="M10 34 C22 10, 32 8, 28 32 C34 22, 46 14, 48 29 C54 16, 62 20, 68 28 C76 18, 92 14, 96 26 C108 18, 128 16, 150 22"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <path d="M22 38 L138 33" stroke="currentColor" strokeWidth="1" opacity="0.5" />
                      </svg>
                    )}
                  </div>
                  <div className="border-t border-slate-500 pt-0.5 text-[10px] text-slate-500">
                    Authorized Signatory {includeDigitalSign ? "(Digital)" : ""}
                  </div>
                </div>
              </div>

              {/* MICR Band */}
              <div className="mt-4 pt-2 border-t border-dashed border-slate-300 text-center font-mono text-xs tracking-[0.25em] text-slate-500">
                ⑈{chequeNo}⑈ 411240012⑆ 004819⑈ 29
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cheque Register */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
          Issued Cheque Register
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 text-left text-slate-400 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Cheque #</th>
                <th className="py-2.5 px-3">Bank</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Payee</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody>
              {state.cheques.map((c) => (
                <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{c.chequeNo}</td>
                  <td className="py-2.5 px-3 text-slate-600 font-semibold">{c.bankTemplate}</td>
                  <td className="py-2.5 px-3 text-slate-500">{formatDateIN(c.date)}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{c.payeeName}</td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatINR(c.amount)}</td>
                  <td className="py-2.5 px-3 text-center">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {canEdit && c.status === "PRINTED" && (
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => updateChequeStatus(c.id, "CLEARED")}
                          className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px] hover:bg-emerald-100 cursor-pointer"
                        >
                          Cleared
                        </button>
                        <button
                          onClick={() => updateChequeStatus(c.id, "BOUNCED")}
                          className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold text-[10px] hover:bg-rose-100 cursor-pointer"
                        >
                          Bounce
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
