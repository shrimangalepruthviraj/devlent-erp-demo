"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus, Wallet } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { formatDateIN, formatINR, todayISO } from "@/lib/format";

const EXP_CATEGORIES = [
  "Transport & Freight",
  "Electricity & Utilities",
  "Shop Rent",
  "Staff Tea & Welfare",
  "Office Stationery",
  "Repairs & Maintenance",
  "Scrap / Misc Income",
];

export function AccountingView() {
  const { state, currentUser, activeBranchId, addExpense } = useErp();
  const role = currentUser?.role ?? "owner";
  const canEdit = canEditModule(role, "accounting") && !ROLES[role].isReadOnly;

  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [category, setCategory] = useState(EXP_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState(500);
  const [accountId, setAccountId] = useState(state.accounts[2]?.id ?? state.accounts[0].id);

  const visibleExpenses = useMemo(
    () =>
      state.expenses.filter(
        (e) => activeBranchId === "all" || e.branchId === activeBranchId
      ),
    [state.expenses, activeBranchId]
  );

  const totalExp = visibleExpenses
    .filter((e) => e.type === "EXPENSE")
    .reduce((s, e) => s + e.amount, 0);
  const totalInc = visibleExpenses
    .filter((e) => e.type === "INCOME")
    .reduce((s, e) => s + e.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0) return;
    const acc = state.accounts.find((a) => a.id === accountId) ?? state.accounts[0];
    addExpense({
      date: todayISO(),
      branchId: activeBranchId === "all" ? state.branches[0].id : activeBranchId,
      category,
      description: description.trim(),
      mode: acc.type === "CASH" ? "CASH" : "BANK",
      accountId: acc.id,
      amount,
      type,
    });
    setDescription("");
    setAmount(0);
  };

  return (
    <div className="space-y-5">
      {/* Cash & Bank Balances */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.accounts.map((acc) => (
          <div
            key={acc.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between"
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                {acc.type === "BANK" ? (
                  <Landmark className="w-3.5 h-3.5 text-indigo-600" />
                ) : (
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                )}
                {acc.name}
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1">{formatINR(acc.balance)}</div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                {acc.accountNo} {acc.ifsc ? `· ${acc.ifsc}` : ""}
              </div>
            </div>
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                acc.type === "BANK"
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {acc.type}
            </span>
          </div>
        ))}
      </div>

      {/* Add Daily Expense / Income */}
      {canEdit && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-indigo-600" /> Record Daily Expense / Income
            </h3>
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setType("EXPENSE")}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  type === "EXPENSE" ? "bg-rose-600 text-white" : "text-slate-600"
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setType("INCOME")}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  type === "INCOME" ? "bg-emerald-600 text-white" : "text-slate-600"
                }`}
              >
                Income
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs items-end">
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {EXP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="block font-semibold text-slate-600 mb-1">Description</label>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Fuel for delivery tempo"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Account</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1">Amt ₹</label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <button
              type="submit"
              className="sm:col-span-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              Add Entry
            </button>
          </div>
        </form>
      )}

      {/* Daybook & Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Cash Book & Daily Expense Ledger</h3>
          <div className="flex gap-4 text-xs font-bold">
            <span className="text-emerald-700">Income: {formatINR(totalInc)}</span>
            <span className="text-rose-600">Expenses: {formatINR(totalExp)}</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-100 text-left text-slate-400 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {visibleExpenses.map((ex) => (
                <tr key={ex.id} className="border-b border-slate-50 hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-slate-500">{formatDateIN(ex.date)}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ex.type === "INCOME"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {ex.type === "INCOME" ? (
                        <ArrowDownLeft className="w-3 h-3" />
                      ) : (
                        <ArrowUpRight className="w-3 h-3" />
                      )}
                      {ex.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{ex.category}</td>
                  <td className="py-2.5 px-3 text-slate-600">{ex.description}</td>
                  <td className="py-2.5 px-3 text-slate-500">{ex.mode}</td>
                  <td
                    className={`py-2.5 px-4 text-right font-bold ${
                      ex.type === "INCOME" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {ex.type === "INCOME" ? "+" : "-"} {formatINR(ex.amount)}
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
