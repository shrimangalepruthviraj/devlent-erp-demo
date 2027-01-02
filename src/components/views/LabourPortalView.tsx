"use client";

import React from "react";
import { CalendarCheck2, CheckCircle2, IndianRupee, Receipt, Wallet } from "lucide-react";
import { useErp } from "@/lib/store";
import { formatDateIN, formatINR } from "@/lib/format";

export function LabourPortalView() {
  const { state, language } = useErp();
  // Demo links Labour Login to EMP-01 (Mahesh Pawar)
  const emp = state.employees[0];
  if (!emp) return null;

  const vals = Object.values(emp.attendance);
  const presentDays = vals.filter((v) => v === "P").length;
  const halfDays = vals.filter((v) => v === "H").length;
  const absentDays = vals.filter((v) => v === "A").length;
  const otHours = Object.values(emp.overtimeHours).reduce((s, h) => s + h, 0);
  const grossEarned =
    emp.wageType === "DAILY"
      ? Math.round((presentDays + halfDays * 0.5) * emp.baseRate + otHours * emp.otRatePerHour)
      : Math.round(emp.baseRate + otHours * emp.otRatePerHour);
  const netBalance = Math.max(0, grossEarned - emp.advanceTaken);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Worker Hero Card */}
      <div className="bg-gradient-to-br from-orange-600 via-amber-600 to-orange-700 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-orange-100 uppercase tracking-wide">
              {language === "mr" ? "कामगार सेल्फ-सर्व्हिस लॉगिन" : "Labour Self-Service Portal"} · {emp.code}
            </div>
            <h2 className="text-2xl font-bold mt-1">{emp.name}</h2>
            <p className="text-xs text-orange-100 mt-0.5">
              {emp.roleTitle} · 📍 {emp.siteName ?? "Pune Site"} ·{" "}
              {emp.wageType === "DAILY" ? `${formatINR(emp.baseRate)}/day` : `${formatINR(emp.baseRate)}/mo`}
            </p>
          </div>
          <div className="bg-white/15 border border-white/25 rounded-2xl px-4 py-3 text-right">
            <div className="text-[11px] text-orange-100">
              {language === "mr" ? "येणे असलेला पगार (अंदाजे)" : "Pending Payable Balance"}
            </div>
            <div className="text-2xl font-extrabold">{formatINR(netBalance)}</div>
            {emp.lastPayoutStatus === "PAID" && (
              <div className="text-[10px] font-bold text-emerald-200 mt-0.5 flex items-center justify-end gap-1">
                <CheckCircle2 className="w-3 h-3" /> Paid · {emp.lastPayoutUtr}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Personal Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-600" />
            {language === "mr" ? "हजर दिवस" : "Present Days"}
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {presentDays} <span className="text-xs font-normal text-slate-400">({halfDays} half · {absentDays} abs)</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-indigo-600" />
            {language === "mr" ? "एकूण कमाई" : "Earned + OT"}
          </div>
          <div className="text-xl font-bold text-indigo-700 mt-1">
            {formatINR(grossEarned)} <span className="text-xs font-normal text-slate-400">({otHours}h OT)</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-rose-600" />
            {language === "mr" ? "घेतलेली उचल" : "Advance Taken"}
          </div>
          <div className="text-xl font-bold text-rose-600 mt-1">{formatINR(emp.advanceTaken)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Receipt className="w-3.5 h-3.5 text-amber-600" />
            {language === "mr" ? "पेमेंट खाते" : "Payout Account"}
          </div>
          <div className="text-sm font-bold text-slate-800 mt-1.5 font-mono">
            {emp.upiId ?? `A/c ••••${emp.bankLast4 ?? "4829"}`}
          </div>
        </div>
      </div>

      {/* Daily Advances Taken */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
          {language === "mr" ? "घेतलेली दैनिक उचल (Daily Advances Taken)" : "Daily Advances Taken (Current Cycle)"}
        </div>
        <div className="divide-y divide-slate-100">
          {(emp.advances ?? []).map((adv) => (
            <div key={adv.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-slate-900">{adv.note || "Daily Advance"}</div>
                <div className="text-[11px] text-slate-500">
                  {formatDateIN(adv.date)} · Mode: <strong>{adv.mode}</strong>
                  {adv.utrNo && <span className="font-mono text-indigo-600"> · UTR: {adv.utrNo}</span>}
                </div>
              </div>
              <div className="text-sm font-extrabold text-rose-600">- {formatINR(adv.amount)}</div>
            </div>
          ))}
          {(emp.advances ?? []).length === 0 && (
            <div className="px-5 py-6 text-center text-xs text-slate-400">No advances taken this cycle.</div>
          )}
        </div>
      </div>

      {/* Previous Salary Records */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
          {language === "mr" ? "मागील पगार नोंदी (Previous Salary Records)" : "Previous Salary Records"}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 text-left text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Month</th>
                <th className="py-2.5 px-3 text-center">Present / OT</th>
                <th className="py-2.5 px-3 text-right">Gross</th>
                <th className="py-2.5 px-3 text-right">Advance Cut</th>
                <th className="py-2.5 px-3 text-right">Net Paid</th>
                <th className="py-2.5 px-4 text-right">Mode / UTR</th>
              </tr>
            </thead>
            <tbody>
              {(emp.salaryHistory ?? []).map((sal) => (
                <tr key={sal.id} className="border-b border-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{sal.month}</td>
                  <td className="py-3 px-3 text-center text-slate-600">{sal.presentDays}d · {sal.otHours}h</td>
                  <td className="py-3 px-3 text-right">{formatINR(sal.grossPay)}</td>
                  <td className="py-3 px-3 text-right text-rose-600">- {formatINR(sal.advancesDeducted)}</td>
                  <td className="py-3 px-3 text-right font-extrabold text-emerald-700">{formatINR(sal.netPaid)}</td>
                  <td className="py-3 px-4 text-right">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      {sal.mode}
                    </span>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">{sal.utrNo}</div>
                  </td>
                </tr>
              ))}
              {(emp.salaryHistory ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">No previous payouts recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-400">
        🔒 Strict Self-Service View — Other workers&apos; salaries, billing, GST & company accounts are hidden.
      </div>
    </div>
  );
}
