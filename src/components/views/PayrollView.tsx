"use client";

import React, { useMemo, useState } from "react";
import { Download, Printer, Users, X } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { exportToCsv, formatINR } from "@/lib/format";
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
  const { state, currentUser, activeBranchId, setAttendance, setOvertime, updateAdvance, notify } =
    useErp();
  const role = currentUser?.role ?? "owner";
  const canEdit = canEditModule(role, "payroll") && !ROLES[role].isReadOnly;

  const [slipEmp, setSlipEmp] = useState<Employee | null>(null);
  const days = useMemo(() => getLastNDays(7), []);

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
        : Math.round((emp.baseRate / 26) * Math.min(26, paidUnits + 16)); // scaled for 10-day sample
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
            <div className="text-xs text-slate-500">Net Payable Payroll</div>
            <div className="text-xl font-bold text-emerald-700 mt-1">{formatINR(totalNet)}</div>
          </div>
          <button
            onClick={() => {
              exportToCsv(
                "devlent_salary_sheet.csv",
                employees.map((e) => {
                  const p = calcPayroll(e);
                  return {
                    Code: e.code,
                    Name: e.name,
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

      {/* Attendance Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Daily Attendance Grid {canEdit && <span className="text-xs font-normal text-slate-500">(Click P/H/A/L badge to toggle)</span>}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 text-slate-500">
              <tr>
                <th className="py-3 px-4 text-left">Employee</th>
                {days.map((d) => (
                  <th key={d.iso} className="py-3 px-2 text-center font-medium">
                    {d.label}
                  </th>
                ))}
                <th className="py-3 px-2 text-center">OT (Today)</th>
                <th className="py-3 px-3 text-right">Advance ₹</th>
                <th className="py-3 px-3 text-right">Net Payable</th>
                <th className="py-3 px-4 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const todayIso = days[days.length - 1].iso;
                const p = calcPayroll(emp);
                return (
                  <tr key={emp.id} className="border-b border-slate-50 hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{emp.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {emp.roleTitle} · {emp.wageType === "DAILY" ? `${formatINR(emp.baseRate)}/day` : `${formatINR(emp.baseRate)}/mo`}
                      </div>
                    </td>
                    {days.map((d) => {
                      const st = emp.attendance[d.iso] ?? "P";
                      return (
                        <td key={d.iso} className="py-3 px-1.5 text-center">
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
                        className="w-12 text-center py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        disabled={!canEdit}
                        value={emp.advanceTaken}
                        onChange={(e) => updateAdvance(emp.id, Number(e.target.value))}
                        className="w-20 text-right px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                      />
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {formatINR(p.netPayable)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSlipEmp(emp)}
                        className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                        title="View Salary Slip"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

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
                <div className="font-bold text-base text-indigo-700">DEVLENT TRADING CO.</div>
                <div className="text-slate-500">Monthly / Labour Wage Payslip</div>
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
                      <span>Less: Salary Advance</span>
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
