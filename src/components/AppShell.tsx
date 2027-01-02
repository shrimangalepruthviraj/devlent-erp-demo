"use client";

import React, { useState } from "react";
import {
  BarChart3,
  BookOpenCheck,
  Building2,
  ChevronDown,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  ReceiptIndianRupee,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  Users,
  Wallet,
  WalletCards,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLE_ORDER, ROLES, hasModuleAccess } from "@/lib/rbac";
import { MODULE_LABELS, UI_TEXT } from "@/lib/i18n";
import { Language, ModuleId } from "@/lib/types";

interface NavItem {
  id: ModuleId;
  num?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CORE_NAV: NavItem[] = [
  { id: "dashboard", num: "01", icon: LayoutDashboard },
  { id: "billing", num: "02", icon: ReceiptIndianRupee },
  { id: "quotations", num: "03", icon: FileCheck2 },
  { id: "work_orders", num: "04", icon: ClipboardList },
  { id: "challans", num: "05", icon: Truck },
  { id: "purchase_sales", num: "06", icon: ShoppingCart },
  { id: "inventory", num: "07", icon: Package },
  { id: "accounting", num: "08", icon: Wallet },
  { id: "payroll", num: "09", icon: Users },
  { id: "my_salary", icon: WalletCards },
  { id: "cheque", num: "10", icon: BookOpenCheck },
  { id: "reports", num: "11", icon: BarChart3 },
];

const EXTRA_NAV: NavItem[] = [
  { id: "pos", icon: Zap },
  { id: "parties", icon: FileSpreadsheet },
  { id: "online_store", icon: Store },
  { id: "admin_hub", icon: ShieldCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    currentUser,
    activeModule,
    activeBranchId,
    activeCompanyId,
    language,
    isOffline,
    pendingSyncCount,
    toast,
    setActiveModule,
    setActiveBranchId,
    setActiveCompanyId,
    setLanguage,
    toggleOffline,
    syncNow,
    switchRole,
    logout,
    resetDemo,
  } = useErp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) return null;
  const roleMeta = ROLES[currentUser.role];
  const pendingApprovals = state.approvals.filter((a) => a.status === "PENDING").length;

  const renderNavSection = (title: string, items: NavItem[]) => {
    const visible = items.filter((item) => hasModuleAccess(currentUser.role, item.id));
    if (!visible.length) return null;
    return (
      <div className="mb-5">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {title}
        </div>
        <div className="space-y-0.5">
          {visible.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveModule(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-slate-400"}`} />
                <span className="flex-1 text-left truncate">{MODULE_LABELS[item.id][language]}</span>
                {item.id === "admin_hub" && pendingApprovals > 0 && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      active ? "bg-white text-indigo-700" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {pendingApprovals}
                  </span>
                )}
                {item.num && item.id !== "admin_hub" && (
                  <span
                    className={`text-[10px] font-mono ${
                      active ? "text-indigo-200" : "text-slate-300"
                    }`}
                  >
                    {item.num}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm shadow-indigo-200">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 leading-tight">
              {UI_TEXT.appName[language]}
            </div>
            <div className="text-[10px] text-slate-400 font-medium">Waterproofing &amp; Enterprises</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {renderNavSection(UI_TEXT.coreModules[language], CORE_NAV)}
        {renderNavSection(UI_TEXT.additionalModules[language], EXTRA_NAV)}
      </div>

      <div className="p-3 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2.5 mb-2.5">
          <div
            className={`w-9 h-9 rounded-full bg-gradient-to-br ${roleMeta.accentBg} text-white text-xs font-bold flex items-center justify-center shrink-0`}
          >
            {currentUser.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-800 truncate">{currentUser.name}</div>
            <div className="text-[10px] font-medium text-slate-500 truncate">{roleMeta.shortName}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={resetDemo}
            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-600 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> {UI_TEXT.resetDemo[language]}
          </button>
          <button
            onClick={logout}
            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 cursor-pointer"
          >
            <LogOut className="w-3 h-3" /> {UI_TEXT.logout[language]}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f6fb]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base lg:text-lg font-bold text-slate-900 truncate">
                {MODULE_LABELS[activeModule][language]}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Firm / Sister Company Switcher */}
            {currentUser.role !== "labour" && (
              <div className="relative">
                <select
                  value={activeCompanyId}
                  onChange={(e) => setActiveCompanyId(e.target.value as "all" | "SSW" | "SSE")}
                  aria-label="Company Switcher"
                  className="appearance-none pl-3 pr-7 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-blue-900 hover:bg-blue-100 outline-none cursor-pointer"
                >
                  <option value="all">Both Firms (SSW + SSE)</option>
                  <option value="SSW">Shree Sai Waterproofing</option>
                  <option value="SSE">Shree Sai Enterprises</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-blue-600 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
              </div>
            )}

            {/* Branch Selector */}
            {roleMeta.canSwitchBranch ? (
              <div className="relative">
                <select
                  value={activeBranchId}
                  onChange={(e) => setActiveBranchId(e.target.value)}
                  className="appearance-none pl-3 pr-7 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-white focus:border-indigo-400 outline-none cursor-pointer"
                >
                  <option value="all">{UI_TEXT.allBranches[language]}</option>
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.city} Branch
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
              </div>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[11px] font-semibold text-slate-600">
                <Lock className="w-3 h-3" />
                {state.branches.find((b) => b.id === activeBranchId)?.city ?? "Pune"} Only
              </span>
            )}

            {/* Offline / Sync Toggle */}
            <button
              type="button"
              onClick={pendingSyncCount > 0 ? syncNow : toggleOffline}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                isOffline
                  ? "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                  : pendingSyncCount > 0
                  ? "bg-indigo-50 border-indigo-300 text-indigo-700 hover:bg-indigo-100"
                  : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
              }`}
              title="Simulate Windows Offline Billing & Auto Sync"
            >
              {isOffline ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : pendingSyncCount > 0 ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wifi className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {isOffline
                  ? `${UI_TEXT.offline[language]}${pendingSyncCount ? ` (${pendingSyncCount})` : ""}`
                  : pendingSyncCount > 0
                  ? `${UI_TEXT.syncNow[language]} (${pendingSyncCount})`
                  : UI_TEXT.online[language]}
              </span>
            </button>

            {/* Language Switcher */}
            <div className="hidden sm:flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <Globe className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
              {(["en", "mr", "hi"] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-lg transition cursor-pointer ${
                    language === lang
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {lang === "en" ? "EN" : lang === "mr" ? "म" : "हिं"}
                </button>
              ))}
            </div>

            {/* Demo Quick Role Switcher */}
            <div className="relative">
              <select
                value={currentUser.role}
                onChange={(e) => switchRole(e.target.value as typeof currentUser.role)}
                aria-label="Quick Role Switcher"
                className="appearance-none pl-3 pr-7 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-bold text-indigo-800 hover:bg-indigo-100 outline-none cursor-pointer"
              >
                {ROLE_ORDER.map((r) => (
                  <option key={r} value={r}>
                    {UI_TEXT.switchRole[language]}: {ROLES[r].shortName}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-indigo-600 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </header>

        {/* Role Explainer Banner (Instant clarity for clients!) */}
        <div className="no-print px-4 lg:px-6 pt-3">
          <div
            className={`rounded-xl border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
              roleMeta.isReadOnly
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : currentUser.role === "owner"
                ? "bg-indigo-50/70 border-indigo-200 text-indigo-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${roleMeta.badgeColor}`}
              >
                {roleMeta.shortName}
              </span>
              <span className="font-medium">
                {roleMeta.isReadOnly ? UI_TEXT.readOnlyNotice[language] : roleMeta.restrictedNote}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 hidden md:inline">
              Primary: {roleMeta.primaryPlatform}
            </span>
          </div>
        </div>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
              toast.tone === "warn"
                ? "bg-amber-900 text-amber-50 border-amber-700"
                : toast.tone === "info"
                ? "bg-slate-900 text-white border-slate-700"
                : "bg-emerald-700 text-white border-emerald-600"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
