"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Download, PlusCircle, Printer, Send, Users, X } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { exportToCsv, formatDateIN, formatINR, todayISO } from "@/lib/format";
import { AttendanceStatus, Employee } from "@/lib/types";

function getLastNDays(n: number): { iso: string; label: string }[] {
  const arr: { iso: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    arr.push({ iso, label });
  }
  return arr;
}

export function PayrollView() {
  const {
    state,
    currentUser,
    activeBranchId,
    setAttendance,
    markAllPresentToday,
    setOvertime,
    addLabourAdvance,
    payLabourSalaryPaytm,
    notify,
  } = useErp();
  const role = currentUser?.role ?? "owner";
  const canEdit = canEditModule(role, "payroll") && !ROLES[role].isReadOnly;

  const [slipEmp, setSlipEmp] = useState<Employee | null>(null);
  const [advEmp, setAdvEmp] = useState<Employee | null>(null);
  const [advAmount, setAdvAmount] = useState(500);
  const [advMode, setAdvMode] = useState<"CASH" | "UPI" | "PAYTM">("PAYTM");
  const [advNote, setAdvNote] = useState("Daily site expense advance");

  const days = useMemo(() => getLastNDays(7), []);
  const todayIso = days[days.length - 1].iso;

  const employees = useMemo(
    () =>
      state.employees.filter(
        (e) => activeBranchId === "all" || e.branchId === activeBranchId
      ),
    [state.employees, activeBranchId]
  );

  const calcPayroll = (emp: Employee) => {
    const vals = Object.values(emp.attendance);
    const presentDays = vals.filter((v) => v === "P").length;
    const halfDays = vals.filter((v) => v === "H").length;
    const leaves = vals.filter((v) => v === "L").length;
    const paidUnits = presentDays + halfDays * 0.5 + leaves;
    const otHours = Object.values(emp.overtimeHours).reduce((s, h) => s + h, 0);
    const baseEarned =
      emp.wageType === "DAILY"
        ? Math.round(paidUnits * emp.baseRate)
        : Math.round((emp.baseRate / 26) * Math.min(26, paidUnits + 16));
    const otPay = Math.round(otHours * emp.otRatePerHour);
    const netPayable = Math.max(0, baseEarned + otPay - emp.advanceTaken);
    return { presentDays, halfDays, otHours, baseEarned, otPay, netPayable };
  };

  const totalNet = employees.reduce((s, e) => s + calcPayroll(e).netPayable, 0);

  const cycleStatus = (curr: AttendanceStatus | undefined): AttendanceStatus => {
    if (curr === "P") return "H";
    if (curr === "H") return "A";
    if (curr === "A") return "L";
    return "P";
  };

  const badgeCls = (s: AttendanceStatus | undefined) =>
    s === "P"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : s === "H"
      ? "bg-amber-100 text-amber-800 border-amber-200"
      : s === "A"
      ? "bg-rose-100 text-rose-700 border-rose-200"
      : "bg-sky-100 text-sky-700 border-sky-200";

  const handleAddAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!advEmp || advAmount <= 0) return;
    addLabourAdvance(advEmp.id, {
      date: todayISO(),
      amount: advAmount,
      mode: advMode,
      note: advNote,
    });
    setAdvEmp(null);
    setAdvAmount(500);
    setAdvNote("Daily site expense advance");
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-600" /> Total Labour / Staff
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">{employees.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs text-slate-500">Attendance Legend</div>
          <div className="flex flex-wrap gap-1.5 mt-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">P = Present</span>
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">H = Half-Day</span>
            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700">A = Absent</span>
            <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-700">L = Leave</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Net Payable (Paytm Payouts Ready)</div>
            <div className="text-xl font-bold text-emerald-700 mt-1">{formatINR(totalNet)}</div>
          </div>
          <button
            onClick={() => {
              exportToCsv(
                "shree_sai_salary_sheet.csv",
                employees.map((e) => {
                  const p = calcPayroll(e);
                  return {
                    Code: e.code,
                    Name: e.name,
                    Site: e.siteName ?? "",
                    WageType: e.wageType,
                    Present: p.presentDays,
                    HalfDays: p.halfDays,
                    OvertimeHrs: p.otHours,
                    BaseEarned: p.baseEarned,
                    OTPay: p.otPay,
                    Advance: e.advanceTaken,
                    NetPayable: p.netPayable,
                  };
                })
              );
              notify("Salary sheet exported as CSV!", "success");
            }}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            title="Export Salary Sheet"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Attendance Grid + Daily Advance + Paytm Payout */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">
            Daily Attendance, Advance & Paytm Salary Payout{" "}
            {canEdit && <span className="text-xs font-normal text-slate-500">(Click P/H/A/L badge to toggle)</span>}
          </h3>
          {canEdit && (
            <button
              onClick={() => markAllPresentToday(todayIso)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark All Present (Today)
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 text-slate-500">
              <tr>
                <th className="py-3 px-4 text-left">Worker / Site</th>
                {days.map((d) => (
                  <th key={d.iso} className="py-3 px-1.5 text-center font-medium">
                    {d.label}
                  </th>
                ))}
                <th className="py-3 px-2 text-center">OT</th>
                <th className="py-3 px-3 text-right">Daily Advance</th>
                <th className="py-3 px-3 text-right">Net Payable</th>
                <th className="py-3 px-4 text-right">Pay / Slip</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const p = calcPayroll(emp);
                return (
                  <tr key={emp.id} className="border-b border-slate-50 hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{emp.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {emp.roleTitle} · {emp.wageType === "DAILY" ? `${formatINR(emp.baseRate)}/day` : `${formatINR(emp.baseRate)}/mo`}
                      </div>
                      {emp.siteName && (
                        <div className="text-[10px] text-indigo-600 font-medium">📍 {emp.siteName}</div>
                      )}
                    </td>
                    {days.map((d) => {
                      const st = emp.attendance[d.iso] ?? "P";
                      return (
                        <td key={d.iso} className="py-3 px-1 text-center">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => setAttendance(emp.id, d.iso, cycleStatus(st))}
                            className={`w-7 h-7 rounded-lg border text-[11px] font-bold transition ${
                              canEdit ? "cursor-pointer hover:scale-105" : "opacity-80"
                            } ${badgeCls(st)}`}
                          >
                            {st}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={12}
                        disabled={!canEdit}
                        value={emp.overtimeHours[todayIso] ?? 0}
                        onChange={(e) => setOvertime(emp.id, todayIso, Number(e.target.value))}
                        className="w-11 text-center py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="font-bold text-rose-600">{formatINR(emp.advanceTaken)}</div>
                      {canEdit && (
                        <button
                          onClick={() => setAdvEmp(emp)}
                          className="mt-1 px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <PlusCircle className="w-2.5 h-2.5" /> Add Advance
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {formatINR(p.netPayable)}
                      {emp.lastPayoutStatus === "PAID" && (
                        <div className="text-[9px] font-bold text-emerald-600 font-mono">
                          ✓ PAID · {emp.lastPayoutUtr}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {canEdit && emp.lastPayoutStatus !== "PAID" && (
                          <button
                            onClick={() => payLabourSalaryPaytm(emp.id, p.netPayable)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="Transfer Salary via Paytm Payouts API (Demo)"
                          >
                            <Send className="w-3 h-3" /> Pay Paytm
                          </button>
                        )}
                        <button
                          onClick={() => setSlipEmp(emp)}
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                          title="View Salary Slip"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Daily Advance Modal */}
      {advEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddAdvance}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden text-xs"
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
              <span className="text-sm font-bold text-slate-900">
                Add Daily Advance — {advEmp.name}
              </span>
              <button type="button" onClick={() => setAdvEmp(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min={50}
                    step={50}
                    value={advAmount}
                    onChange={(e) => setAdvAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Payment Mode</label>
                  <select
                    value={advMode}
                    onChange={(e) => setAdvMode(e.target.value as typeof advMode)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    <option value="PAYTM">Paytm Payout (Instant UPI/IMPS)</option>
                    <option value="UPI">UPI Direct</option>
                    <option value="CASH">Cash at Site</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Note / Reason</label>
                <input
                  value={advNote}
                  onChange={(e) => setAdvNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
              {(advEmp.advances ?? []).length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Recent Advances</div>
                  {(advEmp.advances ?? []).slice(0, 3).map((a) => (
                    <div key={a.id} className="flex justify-between text-[11px] text-slate-600">
                      <span>{formatDateIN(a.date)} · {a.mode} · {a.note}</span>
                      <span className="font-bold text-rose-600">{formatINR(a.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdvEmp(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Save Advance {advMode === "PAYTM" ? "& Pay" : ""}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Payslip Modal */}
      {slipEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
              <span className="text-sm font-bold text-slate-800">Salary Slip Preview</span>
              <button onClick={() => setSlipEmp(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="print-area p-6 text-xs space-y-4">
              <div className="text-center border-b border-slate-200 pb-3">
                <div className="font-bold text-base text-indigo-700">SHREE SAI WATERPROOFING</div>
                <div className="text-slate-500">Labour Wage & Salary Payslip</div>
              </div>
              <div className="flex justify-between">
                <div>
                  <div className="font-bold text-slate-900">{slipEmp.name}</div>
                  <div className="text-slate-500">{slipEmp.roleTitle} · {slipEmp.code}</div>
                </div>
                <div className="text-right text-slate-500">
                  <div>Type: {slipEmp.wageType}</div>
                  <div>Rate: {formatINR(slipEmp.baseRate)}</div>
                </div>
              </div>
              {(() => {
                const p = calcPayroll(slipEmp);
                return (
                  <div className="bg-slate-50 rounded-xl p-4 space-y-2 border border-slate-200">
                    <div className="flex justify-between">
                      <span>Base Earnings ({p.presentDays}P, {p.halfDays}H)</span>
                      <span className="font-semibold">{formatINR(p.baseEarned)}</span>
                    </div>
                    <div className="flex justify-between text-indigo-700">
                      <span>Overtime Pay ({p.otHours} hrs)</span>
                      <span className="font-semibold">+ {formatINR(p.otPay)}</span>
                    </div>
                    <div className="flex justify-between text-rose-600">
                      <span>Less: Daily Advances</span>
                      <span className="font-semibold">- {formatINR(slipEmp.advanceTaken)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-emerald-700 pt-2 border-t border-slate-300">
                      <span>Net Payable</span>
                      <span>{formatINR(p.netPayable)}</span>
                    </div>
                  </div>
                );
              })()}
              <button
                onClick={() => window.print()}
                className="no-print w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Payslip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
