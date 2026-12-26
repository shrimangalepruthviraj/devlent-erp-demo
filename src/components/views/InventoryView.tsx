"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Barcode, EyeOff, Plus, Printer, X } from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLES, canEditModule } from "@/lib/rbac";
import { formatINR } from "@/lib/format";
import { Product } from "@/lib/types";

export function InventoryView() {
  const { state, currentUser, activeBranchId, language, addProduct, adjustStock } = useErp();
  const role = currentUser?.role ?? "owner";
  const roleMeta = ROLES[role];
  const canEdit = canEditModule(role, "inventory") && !roleMeta.isReadOnly;

  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("ALL");
  const [showAdd, setShowAdd] = useState(false);
  const [barcodeProd, setBarcodeProd] = useState<Product | null>(null);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("NEW-01");
  const [category, setCategory] = useState("Electrical");
  const [hsn, setHsn] = useState("8536");
  const [costPrice, setCostPrice] = useState(400);
  const [salePrice, setSalePrice] = useState(550);
  const [gstRate, setGstRate] = useState<Product["gstRate"]>(18);
  const [initialQty, setInitialQty] = useState(25);

  const categories = ["ALL", ...Array.from(new Set(state.products.map((p) => p.category)))];

  const filtered = useMemo(() => {
    return state.products.filter((p) => {
      if (cat !== "ALL" && p.category !== cat) return false;
      if (
        search &&
        !p.name.toLowerCase().includes(search.toLowerCase()) &&
        !p.sku.toLowerCase().includes(search.toLowerCase()) &&
        !p.barcode.includes(search)
      )
        return false;
      return true;
    });
  }, [state.products, cat, search]);

  const getQty = (p: Product) =>
    activeBranchId === "all"
      ? Object.values(p.stock).reduce((s, q) => s + q, 0)
      : p.stock[activeBranchId] ?? 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const br = activeBranchId === "all" ? state.branches[0].id : activeBranchId;
    addProduct({
      sku: sku.trim().toUpperCase(),
      barcode: "8901234" + Math.floor(100000 + Math.random() * 899999),
      name: name.trim(),
      nameMr: name.trim(),
      nameHi: name.trim(),
      category,
      hsn,
      unit: "Pcs",
      costPrice,
      salePrice,
      gstRate,
      stock: {
        br_pune: br === "br_pune" ? initialQty : 0,
        br_mumbai: br === "br_mumbai" ? initialQty : 0,
        br_kolhapur: br === "br_kolhapur" ? initialQty : 0,
      },
      minStock: 10,
    });
    setName("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      {!roleMeta.canViewCost && (
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2">
          <EyeOff className="w-4 h-4 text-slate-500" />
          Purchase Cost & Margin columns are automatically masked for <strong>{roleMeta.shortName}</strong>.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU or barcode..."
            className="w-60 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:border-indigo-500"
          />
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "ALL" ? "All Categories" : c}
              </option>
            ))}
          </select>
        </div>

        {canEdit && (
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Product
          </button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-indigo-200 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end"
        >
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Product Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Polycab 2.5mm Wire Coil"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">SKU / Code</label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Category</label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">HSN Code</label>
            <input
              value={hsn}
              onChange={(e) => setHsn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Purchase Rate (₹)</label>
            <input
              type="number"
              value={costPrice}
              onChange={(e) => setCostPrice(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Sale Rate (₹)</label>
            <input
              type="number"
              value={salePrice}
              onChange={(e) => setSalePrice(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">GST %</label>
              <select
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value) as Product["gstRate"])}
                className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {[0, 5, 12, 18, 28].map((g) => (
                  <option key={g} value={g}>{g}%</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Open Qty</label>
              <input
                type="number"
                value={initialQty}
                onChange={(e) => setInitialQty(Number(e.target.value))}
                className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>
          <button
            type="submit"
            className="sm:col-span-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
          >
            Save Product to Inventory
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-3">SKU / HSN</th>
                <th className="py-3 px-3">Category</th>
                {roleMeta.canViewCost && <th className="py-3 px-3 text-right">Purchase Cost</th>}
                <th className="py-3 px-3 text-right">Sale Price</th>
                <th className="py-3 px-3 text-right">GST</th>
                <th className="py-3 px-3 text-right">Stock Qty</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const qty = getQty(p);
                const threshold = activeBranchId === "all" ? p.minStock * 2 : p.minStock;
                const isLow = qty <= threshold;
                const displayName = language === "mr" ? p.nameMr : language === "hi" ? p.nameHi : p.name;
                return (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{displayName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{p.barcode}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {p.sku}
                      <div className="text-[10px] text-slate-400">HSN: {p.hsn}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{p.category}</td>
                    {roleMeta.canViewCost && (
                      <td className="py-3 px-3 text-right text-slate-600">
                        {formatINR(p.costPrice)}
                      </td>
                    )}
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {formatINR(p.salePrice)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-500">{p.gstRate}%</td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${
                          isLow
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {isLow && <AlertTriangle className="w-3 h-3" />}
                        {qty} {p.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setBarcodeProd(p)}
                          title="Barcode Label"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          <Barcode className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <>
                            <button
                              onClick={() =>
                                adjustStock(
                                  p.id,
                                  activeBranchId === "all" ? "br_pune" : activeBranchId,
                                  10,
                                  "Quick restock"
                                )
                              }
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10px] cursor-pointer"
                            >
                              +10
                            </button>
                            <button
                              onClick={() =>
                                adjustStock(
                                  p.id,
                                  activeBranchId === "all" ? "br_pune" : activeBranchId,
                                  -1,
                                  "Damage/sample"
                                )
                              }
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] cursor-pointer"
                            >
                              -1
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {barcodeProd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-700">Barcode Label Preview</span>
              <button onClick={() => setBarcodeProd(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 flex flex-col items-center text-center">
              <div className="print-area border border-dashed border-slate-400 rounded-lg p-4 w-full">
                <div className="text-[10px] font-bold uppercase text-slate-500">Devlent Trading Co.</div>
                <div className="text-xs font-bold text-slate-900 mt-1">{barcodeProd.name}</div>
                <div className="my-3 flex justify-center gap-[2px] h-12 items-stretch">
                  {barcodeProd.barcode.split("").map((ch, i) => (
                    <div
                      key={i}
                      className="bg-slate-900"
                      style={{ width: Number(ch) % 2 === 0 ? "3px" : "2px" }}
                    />
                  ))}
                  {barcodeProd.barcode.split("").reverse().map((ch, i) => (
                    <div
                      key={"r" + i}
                      className="bg-slate-900"
                      style={{ width: Number(ch) % 3 === 0 ? "4px" : "2px" }}
                    />
                  ))}
                </div>
                <div className="font-mono text-xs tracking-widest">{barcodeProd.barcode}</div>
                <div className="mt-1.5 text-sm font-bold text-indigo-800">
                  MRP: {formatINR(barcodeProd.salePrice)}
                </div>
              </div>
              <button
                onClick={() => window.print()}
                className="mt-4 w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
