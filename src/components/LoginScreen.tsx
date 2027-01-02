"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Monitor,
  ShieldCheck,
  Smartphone,
  WifiOff,
  Globe,
} from "lucide-react";
import { useErp } from "@/lib/store";
import { ROLE_ORDER, ROLES } from "@/lib/rbac";
import { UI_TEXT } from "@/lib/i18n";
import { Language } from "@/lib/types";

export function LoginScreen() {
  const { loginByRole, loginByEmail, language, setLanguage } = useErp();
  const [email, setEmail] = useState("owner@devlent.in");
  const [password, setPassword] = useState("demo123");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = loginByEmail(email, password);
    if (!ok) {
      setError("Invalid demo email or password. Try demo123 or click any role card.");
    } else {
      setError("");
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fb] flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="lg:w-[44%] bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-950 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-blue-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight leading-tight">
                  {UI_TEXT.appName[language]}
                </div>
                <div className="text-xs text-indigo-200/80">
                  Shree Sai Waterproofing &amp; Enterprises
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/10">
              {(["en", "mr", "hi"] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition ${
                    language === lang
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-indigo-100 hover:bg-white/10"
                  }`}
                >
                  {lang === "en" ? "EN" : lang === "mr" ? "मराठी" : "हिंदी"}
                </button>
              ))}
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-medium mb-5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Shree Sai ERP · Windows + Android + Web (Free)
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight mb-4">
            Shree Sai Waterproofing &amp; Enterprises ERP
          </h1>
          <p className="text-indigo-100/80 text-sm lg:text-base leading-relaxed max-w-lg">
            {UI_TEXT.loginSub[language]} 9 live logins — Super Admin, Staff &amp; Labour Self-Service portal with Paytm payouts &amp; Microsoft 365 archive.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {[
              { icon: CheckCircle2, label: "Estimate GSTIN Auto-Verify + Convert" },
              { icon: CheckCircle2, label: "PO / Work Order & Auto-Expand Notes" },
              { icon: CheckCircle2, label: "Daily Advance + Labour Login Portal" },
              { icon: CheckCircle2, label: "Paytm Payouts & WhatsApp Reminders" },
              { icon: CheckCircle2, label: "Cheque Printing + Digital Sign Toggle" },
              { icon: Globe, label: "Microsoft 365 Backup · MR / HI / EN" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-indigo-50"
              >
                <item.icon className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs lg:text-sm font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-indigo-200/80">
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5" /> Windows Desktop (Electron)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5" /> Android App (Capacitor)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="w-3.5 h-3.5" /> Offline Sync + Website Free
          </span>
        </div>
      </div>

      {/* Right Unified Login + 8 Quick Role Cards */}
      <div className="flex-1 p-6 lg:p-10 flex items-center justify-center overflow-y-auto">
        <div className="w-full max-w-2xl space-y-6">
          {/* Standard Login Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 lg:p-7">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {UI_TEXT.loginHeading[language]}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter credentials below (password: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">demo123</code>) or use 1-click login cards.
                </p>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Demo
              </span>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@devlent.in"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm shadow-indigo-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  Sign In <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {error && (
              <p className="mt-3 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
          </div>

          {/* 8 Quick Demo Role Cards */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-sm font-bold text-slate-800">
                {UI_TEXT.quickDemoLogin[language]}
              </h3>
              <span className="text-xs text-slate-500">Click any card to enter immediately</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLE_ORDER.map((roleId) => {
                const role = ROLES[roleId];
                return (
                  <button
                    key={roleId}
                    type="button"
                    onClick={() => {
                      setEmail(role.demoEmail);
                      setPassword(role.demoPassword);
                      loginByRole(roleId);
                    }}
                    className="group text-left bg-white hover:bg-indigo-50/40 rounded-2xl border border-slate-200 hover:border-indigo-300 p-4 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${role.badgeColor}`}
                        >
                          {role.shortName}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition" />
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {role.description}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono">{role.demoEmail}</span>
                      <span>{role.primaryPlatform.split("·")[0].trim()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
