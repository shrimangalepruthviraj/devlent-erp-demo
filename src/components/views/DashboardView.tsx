"use client";

import React, { useMemo } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Package,
  ReceiptIndianRupee,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
  WifiOff,
  Plus,
  FileCheck2,
  BookOpenCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useErp } from "@/lib/store";
import { ROLES, hasModuleAccess } from "@/lib/rbac";
import { formatDateIN, formatINR } from "@/lib/format";

export function DashboardView() {
  const {
    state,
    currentUser,
    activeBranchId,
    pendingSyncCount,
    setActiveModule,
    resolveApproval,
  } = useErp();

  const role = currentUser?.role ?? "owner";
  const roleMeta = ROLES[role];

  const scopedDocs = useMemo(() => {
    return state.documents.filter((d) => {
      if (activeBranchId !== "all" && d.branchId !== activeBranchId) return false;
      if (role === "salesman" && d.assignedSalesmanId !== currentUser?.id) return false;
      return d.status !== "CANCELLED";
    });
  }, [state.documents, activeBranchId, role, currentUser?.id]);

  const totalSales = useMemo(
    () =>
      scopedDocs
        .filter((d) => d.docType === "INVOICE" || d.docType === "POS_BILL")
        .reduce((s, d) => s + d.grandTotal, 0),
    [scopedDocs]
  );

  const totalPurchase = useMemo(
    () =>
      scopedDocs
        .filter((d) => d.docType === "PURCHASE")
        .reduce((s, d) => s + d.grandTotal, 0),
    [scopedDocs]
  );

  const totalExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => (activeBranchId === "all" || e.branchId === activeBranchId) && e.type === "EXPENSE")
        .reduce((s, e) => s + e.amount, 0),
    [state.expenses, activeBranchId]
  );

  const receivables = useMemo(
    () =>
      scopedDocs
        .filter((d) => d.docType === "INVOICE")
        .reduce((s, d) => s + Math.max(0, d.grandTotal - d.paidAmount), 0),
    [scopedDocs]
  );

  const cashBankBalance = useMemo(
    () =>
      state.accounts
        .filter((a) => activeBranchId === "all" || a.branchId === activeBranchId)
        .reduce((s, a) => s + a.balance, 0),
    [state.accounts, activeBranchId]
  );

  const lowStockItems = useMemo(() => {
    return state.products.filter((p) => {
      const qty =
        activeBranchId === "all"
          ? Object.values(p.stock).reduce((s, q) => s + q, 0)
          : p.stock[activeBranchId] ?? 0;
      const threshold = activeBranchId === "all" ? p.minStock * 2 : p.minStock;
      return qty <= threshold;
    });
  }, [state.products, activeBranchId]);

  const totalStockValue = useMemo(() => {
    return state.products.reduce((sum, p) => {
      const qty =
        activeBranchId === "all"
          ? Object.values(p.stock).reduce((s, q) => s + q, 0)
          : p.stock[activeBranchId] ?? 0;
      return sum + qty * p.costPrice;
    }, 0);
  }, [state.products, activeBranchId]);

  const pendingApprovals = state.approvals.filter((a) => a.status === "PENDING");
  const estimatedProfit = Math.max(0, Math.round(totalSales * 0.24 - totalExpenses));

  const chartData = useMemo(() => {
    return [
      { label: "Jul", Sales: 145000, Purchase: 92000, Expense: 24000 },
      { label: "Aug", Sales: 168000, Purchase: 105000, Expense: 28000 },
      { label: "Sep", Sales: 152000, Purchase: 89000, Expense: 22000 },
      { label: "Oct", Sales: 214000, Purchase: 132000, Expense: 31000 },
      { label: "Nov", Sales: 196000, Purchase: 118000, Expense: 29500 },
      {
        label: "Current",
        Sales: Math.max(totalSales, 95000),
        Purchase: Math.max(totalPurchase, 60000),
        Expense: Math.max(totalExpenses, 18000),
      },
    ];
  }, [totalSales, totalPurchase, totalExpenses]);

  const todayPresentCount = state.employees.filter((e) => {
    const vals = Object.values(e.attendance);
    return vals[0] === "P";
  }).length;

  return (
    <div className="space-y-5">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
            Welcome back, {currentUser?.name.split(" ")[0]} 👋
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Live business snapshot for{" "}
            <strong className="text-slate-700">
              {activeBranchId === "all"
                ? "All Branches (Pune · Mumbai · Kolhapur)"
                : state.branches.find((b) => b.id === activeBranchId)?.name}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasModuleAccess(role, "billing") && !roleMeta.isReadOnly && (
            <button
              onClick={() => setActiveModule("billing")}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New GST Invoice
            </button>
          )}
          {hasModuleAccess(role, "quotations") && !roleMeta.isReadOnly && (
            <button
              onClick={() => setActiveModule("quotations")}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-indigo-600" /> Quotation
            </button>
          )}
          {hasModuleAccess(role, "cheque") && !roleMeta.isReadOnly && (
            <button
              onClick={() => setActiveModule("cheque")}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600" /> Print Cheque
            </button>
          )}
        </div>
      </div>

      {/* KPI Grid (Role-Aware!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {role !== "hr" && role !== "storekeeper" && (
          <KpiCard
            title={role === "salesman" ? "My Assigned Sales" : "Total Sales (GST + POS)"}
            value={formatINR(totalSales)}
            sub={`Receivable: ${formatINR(receivables)}`}
            trend="+18.4%"
            icon={ReceiptIndianRupee}
            tone="indigo"
          />
        )}

        {roleMeta.canViewProfit && (
          <KpiCard
            title="Estimated Net Profit"
            value={formatINR(estimatedProfit)}
            sub={`Expenses: ${formatINR(totalExpenses)}`}
            trend="+11.2%"
            icon={TrendingUp}
            tone="emerald"
          />
        )}

        {(role === "owner" || role === "accountant" || role === "ca" || role === "branch_manager") && (
          <KpiCard
            title="Cash & Bank Balance"
            value={formatINR(cashBankBalance)}
            sub={`${state.accounts.length} active accounts`}
            icon={Wallet}
            tone="blue"
          />
        )}

        {role !== "hr" && (
          <KpiCard
            title={roleMeta.canViewCost ? "Stock Value (Cost)" : "Low Stock Alerts"}
            value={roleMeta.canViewCost ? formatINR(totalStockValue) : `${lowStockItems.length} Items`}
            sub={
              roleMeta.canViewCost
                ? `${lowStockItems.length} low-stock alerts`
                : "Need reorder soon"
            }
            icon={Package}
            tone={lowStockItems.length > 0 ? "amber" : "cyan"}
          />
        )}

        {(role === "hr" || role === "owner" || role === "branch_manager") && (
          <KpiCard
            title="Staff Present Today"
            value={`${todayPresentCount} / ${state.employees.length}`}
            sub="Attendance & OT active"
            icon={Users}
            tone="slate"
          />
        )}

        {role === "cashier" && (
          <KpiCard
            title="Shift Bills Created"
            value={`${scopedDocs.filter((d) => d.docType === "POS_BILL" || d.docType === "INVOICE").length}`}
            sub="Purchase cost & profit hidden"
            icon={CheckCircle2}
            tone="emerald"
          />
        )}
      </div>

      {/* Offline Queue Alert (if any) */}
      {pendingSyncCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-amber-900">
            <WifiOff className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <strong>{pendingSyncCount} offline bill(s)</strong> stored in local Windows queue. Click <strong>Sync Now</strong> in the top bar once internet returns.
            </div>
          </div>
        </div>
      )}

      {/* Owner Pending Approvals Highlight */}
      {role === "owner" && pendingApprovals.length > 0 && (
        <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-700">
              <ShieldAlert className="w-4 h-4" /> Pending Owner Approvals ({pendingApprovals.length})
            </div>
            <button
              onClick={() => setActiveModule("admin_hub")}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Open Admin Hub →
            </button>
          </div>
          <div className="space-y-2">
            {pendingApprovals.map((apr) => (
              <div
                key={apr.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-rose-50/60 border border-rose-100 rounded-xl p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{apr.docNumber}</span> ·{" "}
                  <span className="font-semibold text-rose-700">{formatINR(apr.amount)}</span>
                  <div className="text-slate-600 mt-0.5">
                    Requested by <strong>{apr.requestedBy}</strong> ({apr.requestedByRole}): “{apr.reason}”
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => resolveApproval(apr.id, "APPROVED")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    Approve Cancel
                  </button>
                  <button
                    onClick={() => resolveApproval(apr.id, "REJECTED")}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Chart + Side Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {role !== "hr" && role !== "storekeeper" && (
          <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Sales vs Purchase vs Expenses (₹)
                </h3>
                <p className="text-xs text-slate-500">6-month financial trend overview</p>
              </div>
              {!roleMeta.canViewProfit && (
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                  Purchase/Expense figures masked for {roleMeta.shortName}
                </span>
              )}
            </div>
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val))}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="Sales" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  {roleMeta.canViewProfit && (
                    <Bar dataKey="Purchase" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  )}
                  {roleMeta.canViewProfit && (
                    <Bar dataKey="Expense" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Low Stock Alert Card */}
        <div
          className={`${
            role === "hr" || role === "storekeeper" ? "xl:col-span-12" : "xl:col-span-4"
          } bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col`}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              {role === "hr" ? "Recent Labour Summary" : "Low Stock Alerts"}
            </h3>
            <button
              onClick={() => setActiveModule(role === "hr" ? "payroll" : "inventory")}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {role === "hr" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.employees.map((e) => (
                <div key={e.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-bold text-xs text-slate-800">{e.name}</div>
                  <div className="text-[11px] text-slate-500">{e.roleTitle}</div>
                  <div className="mt-2 text-xs font-semibold text-indigo-700">
                    {e.wageType === "MONTHLY" ? `${formatINR(e.baseRate)} / month` : `${formatINR(e.baseRate)} / day`}
                  </div>
                </div>
              ))}
            </div>
          ) : lowStockItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
              All products are above minimum stock levels!
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {lowStockItems.slice(0, 5).map((p) => {
                const qty =
                  activeBranchId === "all"
                    ? Object.values(p.stock).reduce((s, q) => s + q, 0)
                    : p.stock[activeBranchId] ?? 0;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50/60 border border-amber-100 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-500">
                        SKU: {p.sku} · Min: {p.minStock}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold shrink-0">
                      {qty} {p.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      {role !== "hr" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Recent Documents & Transactions</h3>
            <span className="text-xs text-slate-400">{scopedDocs.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-400 font-semibold">
                  <th className="py-2.5 pr-3">Doc No.</th>
                  <th className="py-2.5 pr-3">Type</th>
                  <th className="py-2.5 pr-3">Party</th>
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {scopedDocs.slice(0, 6).map((d) => (
                  <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-slate-800">
                      {d.docNumber}
                      {d.pendingSync && (
                        <span className="ml-1.5 text-[10px] font-sans px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          Offline
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{d.docType.replace("_", " ")}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{d.partyName}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{formatDateIN(d.date)}</td>
                    <td className="py-2.5 pr-3 text-right font-bold text-slate-900">
                      {formatINR(d.grandTotal)}
                    </td>
                    <td className="py-2.5 text-right">
                      <StatusBadge status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  sub,
  trend,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  sub: string;
  trend?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "indigo" | "emerald" | "blue" | "amber" | "cyan" | "slate";
}) {
  const palette: Record<typeof tone, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-sky-50 text-sky-600",
    amber: "bg-amber-50 text-amber-600",
    cyan: "bg-cyan-50 text-cyan-600",
    slate: "bg-slate-100 text-slate-700",
  };
  const isNeg = trend?.startsWith("-");
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:shadow-sm transition">
      <div className="flex items-start justify-between gap-2">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${palette[tone]}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full ${
              isNeg ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {isNeg ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
            {trend}
          </span>
        )}
      </div>
      <div className="mt-3 text-xs font-medium text-slate-500">{title}</div>
      <div className="text-xl font-bold text-slate-900 mt-0.5 tracking-tight">{value}</div>
      <div className="text-[11px] text-slate-400 mt-1">{sub}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "PAID" || status === "DELIVERED" || status === "CLEARED" || status === "CONVERTED"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "PARTIAL" || status === "DISPATCHED" || status === "ACCEPTED" || status === "PRINTED"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : status === "UNPAID" || status === "OPEN" || status === "NEW"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : status === "CANCEL_REQUESTED" || status === "CANCELLED" || status === "BOUNCED"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-slate-100 text-slate-600 border-slate-200";
  return (
    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${cls}`}>
      {status.replace("_", " ")}
    </span>
  );
}
