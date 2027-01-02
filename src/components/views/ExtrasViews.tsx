"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  CloudUpload,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Zap,
} from "lucide-react";
import { useErp } from "@/lib/store";
import { MODULE_LABELS } from "@/lib/i18n";
import { ROLE_ORDER, ROLES } from "@/lib/rbac";
import {
  calculateDocItem,
  computeDocTotals,
  formatINR,
  todayISO,
} from "@/lib/format";
import { ErpDocument, ModuleId } from "@/lib/types";
import { DocumentPrintModal } from "@/components/InvoicePrintModal";
import { StatusBadge } from "./DashboardView";

/* ===================== POS BILLING ===================== */
export function PosView() {
  const { state, currentUser, activeBranchId, addDocument, notify } = useErp();
  const roleMeta = ROLES[currentUser?.role ?? "owner"];
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<{ productId: string; qty: number }[]>([
    { productId: state.products[1].id, qty: 2 },
  ]);
  const [payMode, setPayMode] = useState<"UPI" | "CASH" | "CARD">("UPI");
  const [discPct, setDiscPct] = useState(0);
  const [receiptDoc, setReceiptDoc] = useState<ErpDocument | null>(null);

  const products = state.products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode.includes(search) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (id: string) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.productId === id);
      if (ex) return prev.map((i) => (i.productId === id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { productId: id, qty: 1 }];
    });
  };

  const items = cart
    .map((c) => {
      const p = state.products.find((pr) => pr.id === c.productId);
      if (!p) return null;
      return calculateDocItem({
        productId: p.id,
        name: p.name,
        hsn: p.hsn,
        unit: p.unit,
        qty: c.qty,
        rate: p.salePrice,
        discountPct: Math.min(discPct, roleMeta.maxDiscountPct),
        gstRate: p.gstRate,
        isGst: true,
        isInterState: false,
      });
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const totals = computeDocTotals(items);

  const checkout = () => {
    if (!items.length) return;
    const walkIn = state.parties.find((p) => p.name.includes("Walk-In")) ?? state.parties[0];
    const brId = activeBranchId === "all" ? state.branches[0].id : activeBranchId;
    const doc = addDocument({
      docType: "POS_BILL",
      date: todayISO(),
      branchId: brId,
      partyId: walkIn.id,
      partyName: walkIn.name,
      partyGstin: "",
      partyStateCode: "27",
      isGst: true,
      isInterState: false,
      items,
      ...totals,
      paidAmount: totals.grandTotal,
      paymentMode: payMode,
      status: "PAID",
    });
    setReceiptDoc(doc);
    setCart([]);
    setDiscPct(0);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Scan barcode or search item name / SKU..."
          className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-sm outline-none focus:border-indigo-500 shadow-xs"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => addToCart(p.id)}
              className="text-left bg-white hover:bg-indigo-50/40 rounded-2xl border border-slate-200 hover:border-indigo-300 p-3.5 shadow-xs transition cursor-pointer"
            >
              <div className="text-[10px] font-mono text-slate-400">{p.sku} · {p.gstRate}% GST</div>
              <div className="text-xs font-bold text-slate-800 mt-1 line-clamp-2 min-h-[32px]">
                {p.name}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm font-extrabold text-indigo-700">{formatINR(p.salePrice)}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">
                  + Add
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-emerald-600" /> Fast POS Cart
          </h3>
          <span className="text-xs text-slate-500">{cart.reduce((s, c) => s + c.qty, 0)} qty</span>
        </div>

        <div className="flex-1 space-y-2 max-h-[280px] overflow-y-auto pr-1">
          {cart.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400">
              Click any product card to add to POS bill.
            </div>
          ) : (
            cart.map((c) => {
              const p = state.products.find((pr) => pr.id === c.productId);
              if (!p) return null;
              return (
                <div
                  key={c.productId}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                    <div className="text-[10px] text-slate-500">{formatINR(p.salePrice)} each</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        setCart((prev) =>
                          prev
                            .map((i) => (i.productId === c.productId ? { ...i, qty: i.qty - 1 } : i))
                            .filter((i) => i.qty > 0)
                        )
                      }
                      className="w-6 h-6 rounded bg-white border border-slate-200 font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-5 text-center font-bold">{c.qty}</span>
                    <button
                      onClick={() => addToCart(c.productId)}
                      className="w-6 h-6 rounded bg-white border border-slate-200 font-bold cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      onClick={() => setCart((prev) => prev.filter((i) => i.productId !== c.productId))}
                      className="p-1 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-600">
              Discount % (Max {roleMeta.maxDiscountPct}%)
            </span>
            <input
              type="number"
              min={0}
              max={roleMeta.maxDiscountPct}
              value={discPct}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v > roleMeta.maxDiscountPct) {
                  notify(`Cashier discount capped at ${roleMeta.maxDiscountPct}%`, "warn");
                }
                setDiscPct(Math.min(roleMeta.maxDiscountPct, Math.max(0, v)));
              }}
              className="w-20 text-right px-2 py-1 rounded-lg border border-slate-200 bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(["UPI", "CASH", "CARD"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setPayMode(m)}
                className={`py-2 rounded-xl font-bold border cursor-pointer ${
                  payMode === m
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="bg-indigo-50/70 rounded-xl p-3 space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Taxable</span>
              <span>{formatINR(totals.taxableTotal, 2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST (CGST+SGST)</span>
              <span>{formatINR(totals.cgstTotal + totals.sgstTotal, 2)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-indigo-900 pt-1 border-t border-indigo-200">
              <span>Payable</span>
              <span>{formatINR(totals.grandTotal)}</span>
            </div>
          </div>

          <button
            onClick={checkout}
            disabled={items.length === 0}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
          >
            Complete Sale & Print 80mm Bill
          </button>
        </div>
      </div>

      {receiptDoc && (
        <DocumentPrintModal
          doc={receiptDoc}
          branch={state.branches.find((b) => b.id === receiptDoc.branchId) ?? state.branches[0]}
          thermal
          onClose={() => setReceiptDoc(null)}
        />
      )}
    </div>
  );
}

/* ===================== PARTY LEDGER & PAYMENTS ===================== */
export function PartiesView() {
  const { state, currentUser, addPayment } = useErp();
  const role = currentUser?.role ?? "owner";
  const isReadOnly = ROLES[role].isReadOnly;

  const [selectedPartyId, setSelectedPartyId] = useState<string>("");
  const [amount, setAmount] = useState(5000);
  const [mode, setMode] = useState<"UPI" | "BANK" | "CASH">("UPI");

  const visibleParties = useMemo(() => {
    return state.parties.filter((p) => {
      if (role === "salesman") return p.assignedSalesmanId === currentUser?.id;
      if (role === "storekeeper") return p.type === "SUPPLIER" || p.type === "BOTH";
      return true;
    });
  }, [state.parties, role, currentUser?.id]);

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const pt = visibleParties.find((p) => p.id === selectedPartyId) ?? visibleParties[0];
    if (!pt || amount <= 0) return;
    addPayment({
      date: todayISO(),
      branchId: pt.branchId,
      partyId: pt.id,
      partyName: pt.name,
      direction: pt.type === "SUPPLIER" ? "OUT" : "IN",
      mode,
      accountId: mode === "CASH" ? "acc_cash" : "acc_hdfc",
      amount,
      reference: `REF-${Math.floor(100000 + Math.random() * 899999)}`,
      notes: "Demo ledger settlement",
    });
    setSelectedPartyId("");
  };

  return (
    <div className="space-y-4">
      {role === "salesman" && (
        <div className="text-xs font-medium bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3.5 py-2">
          Salesman Scope Active: Showing <strong>only your assigned customers</strong>. Other salesmen&apos;s parties are hidden.
        </div>
      )}

      {!isReadOnly && selectedPartyId && (
        <form
          onSubmit={handleRecordPayment}
          className="bg-white rounded-2xl border border-indigo-200 p-4 flex flex-wrap items-end gap-3 text-xs"
        >
          <div className="font-bold text-indigo-800 w-full">
            Record Payment — {visibleParties.find((p) => p.id === selectedPartyId)?.name}
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Amount ₹</label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 w-32"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as typeof mode)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
              <option value="CASH">Cash</option>
            </select>
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
            Save Payment
          </button>
          <button
            type="button"
            onClick={() => setSelectedPartyId("")}
            className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
              <tr>
                <th className="py-3 px-4">Party Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">GSTIN / City</th>
                <th className="py-3 px-3">Phone</th>
                <th className="py-3 px-3 text-right">Ledger Balance</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleParties.map((p) => {
                const paidDelta = state.payments
                  .filter((pay) => pay.partyId === p.id)
                  .reduce((s, pay) => s + (pay.direction === "IN" ? -pay.amount : pay.amount), 0);
                const netBal = p.openingBalance + paidDelta;
                return (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          p.type === "SUPPLIER"
                            ? "bg-sky-100 text-sky-700"
                            : "bg-indigo-100 text-indigo-700"
                        }`}
                      >
                        {p.type}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      <div className="font-mono text-[11px]">{p.gstin || "Unregistered"}</div>
                      <div className="text-[10px]">{p.city}, {p.state}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{p.phone}</td>
                    <td
                      className={`py-3 px-3 text-right font-bold ${
                        netBal > 0 ? "text-emerald-700" : netBal < 0 ? "text-rose-600" : "text-slate-500"
                      }`}
                    >
                      {formatINR(Math.abs(netBal))}{" "}
                      <span className="text-[10px] font-normal">
                        {netBal > 0 ? "To Receive" : netBal < 0 ? "To Pay" : "Settled"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!isReadOnly && (
                        <button
                          onClick={() => setSelectedPartyId(p.id)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-[11px] cursor-pointer"
                        >
                          <Plus className="w-3 h-3 inline" /> {p.type === "SUPPLIER" ? "Pay Out" : "Pay In"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ===================== ONLINE STORE ORDERS ===================== */
export function OnlineStoreView() {
  const { state, currentUser, convertOrderToInvoice } = useErp();
  const isReadOnly = ROLES[currentUser?.role ?? "owner"].isReadOnly;

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-100 mb-1">
            <ShoppingBag className="w-3.5 h-3.5" /> Module #19 · Online Storefront Sync
          </div>
          <h3 className="text-lg font-bold">Incoming Web & WhatsApp Store Orders</h3>
          <p className="text-xs text-indigo-100 mt-0.5">
            Customers browse your live stock catalog and place orders — convert to GST Invoice in 1 click.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/25 text-xs font-bold">
          {state.onlineOrders.length} Active Orders
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.onlineOrders.map((ord) => (
          <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-bold text-indigo-700">{ord.orderNo}</div>
                <div className="font-bold text-sm text-slate-900 mt-0.5">{ord.customerName}</div>
                <div className="text-xs text-slate-500">{ord.city} · {ord.phone}</div>
              </div>
              <StatusBadge status={ord.status} />
            </div>
            <div className="border-t border-slate-100 pt-2.5 space-y-1 text-xs">
              {ord.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-slate-600">
                  <span>{it.name} × {it.qty}</span>
                  <span className="font-semibold">{formatINR(it.qty * it.rate)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 mr-2">
                  {ord.paymentStatus.replace("_", " ")}
                </span>
                <span className="text-base font-extrabold text-slate-900">{formatINR(ord.total)}</span>
              </div>
              {ord.status !== "CONVERTED" && !isReadOnly && (
                <button
                  onClick={() => convertOrderToInvoice(ord.id)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" /> Convert to Invoice
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== ADMIN HUB: RBAC, APPROVALS, BACKUP, AUDIT ===================== */
export function AdminHubView() {
  const { state, language, resolveApproval, triggerBackup } = useErp();
  const [sub, setSub] = useState<"RBAC" | "APPROVALS" | "BACKUP" | "AUDIT">("RBAC");
  const allModules: ModuleId[] = [
    "dashboard",
    "billing",
    "quotations",
    "work_orders",
    "challans",
    "purchase_sales",
    "inventory",
    "accounting",
    "payroll",
    "my_salary",
    "cheque",
    "reports",
    "pos",
    "parties",
    "online_store",
    "admin_hub",
  ];

  const pendingCount = state.approvals.filter((a) => a.status === "PENDING").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap bg-white p-1 rounded-xl border border-slate-200 w-fit gap-1">
        {[
          { id: "RBAC", label: "9-Role Matrix (incl. Labour)" },
          { id: "APPROVALS", label: `Approvals (${pendingCount})` },
          { id: "BACKUP", label: "Microsoft 365 & Cloud Backup" },
          { id: "AUDIT", label: "Audit Logs" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id as typeof sub)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              sub === t.id ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === "RBAC" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-sm font-bold text-slate-800">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            Protected Super Admin + 7 Staff Roles + Labour Self-Service Login
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3 text-left sticky left-0 bg-slate-50">Module</th>
                  {ROLE_ORDER.map((r) => (
                    <th key={r} className="py-2.5 px-2 text-center font-bold whitespace-nowrap">
                      {ROLES[r].shortName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allModules.map((m) => (
                  <tr key={m} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="py-2 px-3 font-semibold text-slate-800 sticky left-0 bg-white">
                      {MODULE_LABELS[m][language]}
                    </td>
                    {ROLE_ORDER.map((r) => {
                      const perm = ROLES[r].permissions[m];
                      const cls =
                        perm === "full"
                          ? "bg-emerald-100 text-emerald-800"
                          : perm === "edit" || perm === "create"
                          ? "bg-indigo-100 text-indigo-700"
                          : perm === "view"
                          ? "bg-amber-50 text-amber-800"
                          : "text-slate-300";
                      return (
                        <td key={r} className="py-2 px-2 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded font-bold uppercase text-[9px] ${cls}`}>
                            {perm === "none" ? "—" : perm}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {sub === "APPROVALS" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Bill Cancellation & Override Queue
          </h3>
          {state.approvals.map((apr) => (
            <div
              key={apr.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="font-mono font-bold text-slate-900">{apr.docNumber}</span> ·{" "}
                <strong>{formatINR(apr.amount)}</strong> ·{" "}
                <StatusBadge status={apr.status} />
                <div className="text-slate-600 mt-1">
                  By {apr.requestedBy} ({apr.requestedByRole}) — “{apr.reason}”
                </div>
              </div>
              {apr.status === "PENDING" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => resolveApproval(apr.id, "APPROVED")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => resolveApproval(apr.id, "REJECTED")}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {sub === "BACKUP" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Microsoft 365 OneDrive &amp; Cloud Backup</h3>
              <p className="text-xs text-slate-500">Live ACID DB runs on PostgreSQL; daily encrypted snapshots, PDF invoices, estimates &amp; payslips auto-archive to Microsoft 365 OneDrive / SharePoint.</p>
            </div>
            <button
              onClick={triggerBackup}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" /> Sync Backup to MS 365 Now
            </button>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
            <div>
              <strong>Microsoft 365 Storage Connected (Demo):</strong> <span className="font-mono text-[11px]">/ShreeSaiERP/Backups/2027/</span> · Auto-syncs Invoices, POs, Estimates, Payslips &amp; Excel Registers
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
              MS Graph API Ready
            </span>
          </div>
          <div className="space-y-2">
            {state.backups.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold text-slate-800">{b.createdAt}</div>
                    <div className="text-[11px] text-slate-500">{b.location} · {b.recordCount} records</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-600">{b.sizeLabel}</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px]">
                    {b.type}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === "AUDIT" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
            Immutable Security Audit Log
          </div>
          <div className="divide-y divide-slate-100">
            {state.auditLogs.map((l) => (
              <div key={l.id} className="px-5 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{l.userName}</span>{" "}
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                    {l.role}
                  </span>{" "}
                  <span className="font-mono text-indigo-700 font-semibold">{l.action}</span>
                  <div className="text-slate-500 mt-0.5">{l.details}</div>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">{l.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
