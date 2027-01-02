"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  AdvanceRecord,
  AttendanceStatus,
  ChequeRecord,
  CompanyId,
  DemoUser,
  ErpDocument,
  ErpState,
  ExpenseRecord,
  Language,
  ModuleId,
  PaymentRecord,
  Product,
  RoleId,
} from "./types";
import { createSeedState } from "./seed";
import { ROLES, getDefaultModuleForRole, hasModuleAccess } from "./rbac";
import { generateUid, todayISO } from "./format";

const STORAGE_KEY = "shree_sai_erp_demo_state_v2";

interface ErpContextValue {
  state: ErpState;
  currentUser: DemoUser | null;
  activeModule: ModuleId;
  activeBranchId: string; // "all" or branch id
  activeCompanyId: "all" | CompanyId; // "all" | "SSW" | "SSE"
  language: Language;
  isOffline: boolean;
  pendingSyncCount: number;
  toast: { id: number; message: string; tone: "success" | "info" | "warn" } | null;
  setActiveModule: (m: ModuleId) => void;
  setActiveBranchId: (id: string) => void;
  setActiveCompanyId: (id: "all" | CompanyId) => void;
  setLanguage: (lang: Language) => void;
  toggleOffline: () => void;
  syncNow: () => void;
  loginByRole: (role: RoleId) => void;
  loginByEmail: (email: string, password: string) => boolean;
  logout: () => void;
  switchRole: (role: RoleId) => void;
  notify: (message: string, tone?: "success" | "info" | "warn") => void;
  resetDemo: () => void;
  // Data mutations
  addDocument: (doc: Omit<ErpDocument, "id" | "docNumber" | "createdByRole" | "createdByName" | "pendingSync">) => ErpDocument;
  convertDocToInvoice: (sourceDocId: string) => ErpDocument | null;
  convertDocToWorkOrder: (sourceDocId: string, docType?: "WORK_ORDER" | "PURCHASE_ORDER") => ErpDocument | null;
  convertDocToChallan: (sourceDocId: string) => ErpDocument | null;
  sendDocReminder: (docId: string, channel: "EMAIL" | "WHATSAPP" | "WHATSAPP_REMINDER") => void;
  generateEInvoice: (docId: string) => void;
  requestCancelInvoice: (docId: string, reason: string) => void;
  cancelInvoiceDirectly: (docId: string) => void;
  resolveApproval: (approvalId: string, decision: "APPROVED" | "REJECTED") => void;
  addProduct: (p: Omit<Product, "id">) => void;
  adjustStock: (productId: string, branchId: string, delta: number, reason: string) => void;
  addExpense: (exp: Omit<ExpenseRecord, "id" | "createdByName">) => void;
  addPayment: (pay: Omit<PaymentRecord, "id">) => void;
  setAttendance: (empId: string, date: string, status: AttendanceStatus) => void;
  markAllPresentToday: (date: string) => void;
  setOvertime: (empId: string, date: string, hours: number) => void;
  updateAdvance: (empId: string, amount: number) => void;
  addLabourAdvance: (empId: string, entry: Omit<AdvanceRecord, "id" | "utrNo">) => void;
  payLabourSalaryPaytm: (empId: string, netAmount: number) => void;
  addCheque: (chq: Omit<ChequeRecord, "id">) => void;
  updateChequeStatus: (chequeId: string, status: ChequeRecord["status"]) => void;
  convertOrderToInvoice: (orderId: string) => ErpDocument | null;
  triggerBackup: () => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const [initialState, setInitialState] = useState<ErpState | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ErpState;
        if (parsed && Array.isArray(parsed.documents) && Array.isArray(parsed.users)) {
          setInitialState(parsed);
          return;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
    setInitialState(createSeedState());
  }, []);

  if (!initialState) {
    return (
      <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 mx-auto animate-pulse" />
          <div className="text-sm font-bold text-slate-700">Loading Shree Sai ERP...</div>
        </div>
      </div>
    );
  }

  return <ErpInnerProvider initialState={initialState}>{children}</ErpInnerProvider>;
}

function ErpInnerProvider({
  initialState,
  children,
}: {
  initialState: ErpState;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<ErpState>(initialState);
  const [currentUser, setCurrentUser] = useState<DemoUser | null>(null);
  const [activeModule, setActiveModuleState] = useState<ModuleId>("dashboard");
  const [activeBranchId, setActiveBranchId] = useState<string>("all");
  const [activeCompanyId, setActiveCompanyId] = useState<"all" | CompanyId>("all");
  const [language, setLanguage] = useState<Language>("en");
  const [isOffline, setIsOffline] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string; tone: "success" | "info" | "warn" } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const notify = useCallback((message: string, tone: "success" | "info" | "warn" = "success") => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3200);
  }, []);

  const appendAudit = useCallback(
    (prev: ErpState, action: string, details: string, overrideUser?: DemoUser | null): ErpState["auditLogs"] => {
      const actor = overrideUser ?? currentUser;
      if (!actor) return prev.auditLogs;
      return [
        {
          id: generateUid("log"),
          timestamp: new Date().toLocaleString("en-IN"),
          userName: actor.name,
          role: actor.role,
          action,
          details,
        },
        ...prev.auditLogs,
      ].slice(0, 60);
    },
    [currentUser]
  );

  const loginByRole = useCallback(
    (role: RoleId) => {
      const found = state.users.find((u) => u.role === role);
      if (!found) return;
      setCurrentUser(found);
      setActiveBranchId(ROLES[role].canSwitchBranch ? "all" : found.branchId);
      setActiveModuleState(getDefaultModuleForRole(role));
      notify(`Logged in as ${ROLES[role].shortName} (${found.name})`, "info");
    },
    [state.users, notify]
  );

  const loginByEmail = useCallback(
    (email: string, password: string) => {
      const clean = email.trim().toLowerCase();
      const found = state.users.find(
        (u) => u.email.toLowerCase() === clean && u.password === password
      );
      if (!found) return false;
      setCurrentUser(found);
      setActiveBranchId(ROLES[found.role].canSwitchBranch ? "all" : found.branchId);
      setActiveModuleState(getDefaultModuleForRole(found.role));
      notify(`Welcome back, ${found.name}!`, "success");
      return true;
    },
    [state.users, notify]
  );

  const switchRole = useCallback(
    (role: RoleId) => {
      const found = state.users.find((u) => u.role === role);
      if (!found) return;
      setCurrentUser(found);
      setActiveBranchId(ROLES[role].canSwitchBranch ? "all" : found.branchId);
      setActiveModuleState((curr) =>
        hasModuleAccess(role, curr) ? curr : getDefaultModuleForRole(role)
      );
      notify(`Switched to ${ROLES[role].shortName} view`, "info");
    },
    [state.users, notify]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    notify("Signed out safely", "info");
  }, [notify]);

  const setActiveModule = useCallback(
    (m: ModuleId) => {
      if (currentUser && !hasModuleAccess(currentUser.role, m)) {
        notify("Your current role does not have permission for this module.", "warn");
        return;
      }
      setActiveModuleState(m);
    },
    [currentUser, notify]
  );

  const toggleOffline = useCallback(() => {
    setIsOffline((prev) => {
      const next = !prev;
      notify(
        next
          ? "Offline Windows Mode simulated — new bills will queue locally."
          : "Back Online — ready to sync queued records.",
        next ? "warn" : "info"
      );
      return next;
    });
  }, [notify]);

  const pendingSyncCount = useMemo(
    () => state.documents.filter((d) => d.pendingSync).length,
    [state.documents]
  );

  const syncNow = useCallback(() => {
    if (isOffline) {
      setIsOffline(false);
    }
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => (d.pendingSync ? { ...d, pendingSync: false } : d)),
      auditLogs: appendAudit(prev, "SYNC_COMPLETED", `Synced ${prev.documents.filter((d) => d.pendingSync).length} offline record(s) to cloud`),
    }));
    notify("All offline records synced to Cloud PostgreSQL!", "success");
  }, [isOffline, appendAudit, notify]);

  const resetDemo = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
    localStorage.removeItem(STORAGE_KEY);
    if (currentUser) {
      const matched = fresh.users.find((u) => u.role === currentUser.role) ?? fresh.users[0];
      setCurrentUser(matched);
    }
    setIsOffline(false);
    notify("Demo data reset to fresh defaults!", "info");
  }, [currentUser, notify]);

  const addDocument = useCallback(
    (input: Omit<ErpDocument, "id" | "docNumber" | "createdByRole" | "createdByName" | "pendingSync">): ErpDocument => {
      const br = state.branches.find((b) => b.id === input.branchId) ?? state.branches[0];
      const nextSeq = state.seqCounter + 1;
      const companyPrefix = input.companyId ?? (activeCompanyId === "all" ? "SSW" : activeCompanyId);
      const prefixMap: Record<ErpDocument["docType"], string> = {
        INVOICE: `${companyPrefix}/INV/26-27/${br.prefix}-0${nextSeq}`,
        POS_BILL: `${companyPrefix}/POS/26-27/${br.prefix}-0${nextSeq}`,
        QUOTATION: `${companyPrefix}/EST/26-27/0${nextSeq}`,
        WORK_ORDER: `SSW/WO/26-27/0${nextSeq}`,
        PURCHASE_ORDER: `SSE/PO/26-27/0${nextSeq}`,
        CHALLAN: `${companyPrefix}/DC/26-27/${br.prefix}-0${nextSeq}`,
        PURCHASE: `${companyPrefix}/PUR/26-27/${br.prefix}-0${nextSeq}`,
      };
      const newDoc: ErpDocument = {
        ...input,
        companyId: companyPrefix,
        id: generateUid("doc"),
        docNumber: prefixMap[input.docType],
        createdByRole: currentUser?.role ?? "owner",
        createdByName: currentUser?.name ?? "Demo User",
        pendingSync: isOffline,
      };

      setState((prev) => {
        const updatedProducts = prev.products.map((prod) => {
          const matchedLine = newDoc.items.find((l) => l.productId === prod.id);
          if (!matchedLine) return prod;
          if (
            newDoc.docType === "QUOTATION" ||
            newDoc.docType === "WORK_ORDER" ||
            newDoc.docType === "PURCHASE_ORDER"
          ) {
            return prod;
          }
          const currentQty = prod.stock[newDoc.branchId] ?? 0;
          const delta = newDoc.docType === "PURCHASE" ? matchedLine.qty : -matchedLine.qty;
          return {
            ...prod,
            stock: { ...prod.stock, [newDoc.branchId]: Math.max(0, currentQty + delta) },
          };
        });

        return {
          ...prev,
          seqCounter: nextSeq,
          products: updatedProducts,
          documents: [newDoc, ...prev.documents],
          auditLogs: appendAudit(
            prev,
            `${newDoc.docType}_CREATED`,
            `${newDoc.docNumber} — ${newDoc.partyName} (₹${newDoc.grandTotal.toLocaleString("en-IN")})${isOffline ? " [OFFLINE QUEUE]" : ""}`
          ),
        };
      });

      notify(
        `${newDoc.docNumber} created${isOffline ? " (queued offline for sync)" : ""}!`,
        isOffline ? "warn" : "success"
      );
      return newDoc;
    },
    [state.branches, state.seqCounter, currentUser, isOffline, appendAudit, notify]
  );

  const convertDocToInvoice = useCallback(
    (sourceDocId: string): ErpDocument | null => {
      const src = state.documents.find((d) => d.id === sourceDocId);
      if (
        !src ||
        (src.docType !== "QUOTATION" &&
          src.docType !== "CHALLAN" &&
          src.docType !== "WORK_ORDER" &&
          src.docType !== "PURCHASE_ORDER")
      ) {
        return null;
      }
      const inv = addDocument({
        docType: "INVOICE",
        date: todayISO(),
        branchId: src.branchId,
        companyId: src.companyId,
        siteName: src.siteName,
        partyId: src.partyId,
        partyName: src.partyName,
        partyGstin: src.partyGstin,
        partyStateCode: src.partyStateCode,
        isGst: true,
        isInterState: src.isInterState,
        items: src.items,
        subtotal: src.subtotal,
        discountTotal: src.discountTotal,
        taxableTotal: src.taxableTotal,
        cgstTotal: src.cgstTotal,
        sgstTotal: src.sgstTotal,
        igstTotal: src.igstTotal,
        roundOff: src.roundOff,
        grandTotal: src.grandTotal,
        paidAmount: 0,
        paymentMode: "CREDIT",
        status: "UNPAID",
        sourceDocId: src.id,
        notes: `Converted from ${src.docNumber}${src.notes ? ` · ${src.notes}` : ""}`,
        assignedSalesmanId: src.assignedSalesmanId,
      });
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === sourceDocId ? { ...d, status: "CONVERTED" } : d
        ),
      }));
      return inv;
    },
    [state.documents, addDocument]
  );

  const convertDocToWorkOrder = useCallback(
    (sourceDocId: string, docType: "WORK_ORDER" | "PURCHASE_ORDER" = "WORK_ORDER"): ErpDocument | null => {
      const src = state.documents.find((d) => d.id === sourceDocId);
      if (!src) return null;
      const wo = addDocument({
        docType,
        date: todayISO(),
        branchId: src.branchId,
        companyId: docType === "WORK_ORDER" ? "SSW" : "SSE",
        siteName: src.siteName,
        partyId: src.partyId,
        partyName: src.partyName,
        partyGstin: src.partyGstin,
        partyStateCode: src.partyStateCode,
        isGst: src.isGst,
        isInterState: src.isInterState,
        items: src.items,
        subtotal: src.subtotal,
        discountTotal: src.discountTotal,
        taxableTotal: src.taxableTotal,
        cgstTotal: src.cgstTotal,
        sgstTotal: src.sgstTotal,
        igstTotal: src.igstTotal,
        roundOff: src.roundOff,
        grandTotal: src.grandTotal,
        paidAmount: 0,
        status: "OPEN",
        sourceDocId: src.id,
        notes: `${docType === "WORK_ORDER" ? "Work Order" : "PO"} from ${src.docNumber}${src.notes ? ` · ${src.notes}` : ""}`,
        assignedSalesmanId: src.assignedSalesmanId,
      });
      return wo;
    },
    [state.documents, addDocument]
  );

  const convertDocToChallan = useCallback(
    (sourceDocId: string): ErpDocument | null => {
      const src = state.documents.find((d) => d.id === sourceDocId);
      if (!src) return null;
      return addDocument({
        docType: "CHALLAN",
        date: todayISO(),
        branchId: src.branchId,
        companyId: src.companyId ?? "SSE",
        siteName: src.siteName,
        partyId: src.partyId,
        partyName: src.partyName,
        partyGstin: src.partyGstin,
        partyStateCode: src.partyStateCode,
        isGst: false,
        isInterState: src.isInterState,
        items: src.items,
        subtotal: src.subtotal,
        discountTotal: src.discountTotal,
        taxableTotal: src.taxableTotal,
        cgstTotal: 0,
        sgstTotal: 0,
        igstTotal: 0,
        roundOff: 0,
        grandTotal: Math.round(src.taxableTotal),
        paidAmount: 0,
        status: "DISPATCHED",
        sourceDocId: src.id,
        vehicleNo: "MH-14-GH-4821",
        transporter: "Shree Sai Own Tempo",
        notes: `Delivery Challan from ${src.docNumber}`,
      });
    },
    [state.documents, addDocument]
  );

  const sendDocReminder = useCallback(
    (docId: string, channel: "EMAIL" | "WHATSAPP" | "WHATSAPP_REMINDER") => {
      const doc = state.documents.find((d) => d.id === docId);
      if (!doc) return;
      setState((prev) => ({
        ...prev,
        reminderLogs: [
          {
            id: generateUid("rem"),
            date: new Date().toLocaleString("en-IN"),
            docNumber: doc.docNumber,
            partyName: doc.partyName,
            channel,
            amount: doc.grandTotal,
          },
          ...(prev.reminderLogs ?? []),
        ].slice(0, 30),
        auditLogs: appendAudit(
          prev,
          `REMINDER_${channel}`,
          `Sent ${channel.replace("_", " ")} for ${doc.docNumber} to ${doc.partyName}`
        ),
      }));
      const msg =
        channel === "EMAIL"
          ? `Estimate/Invoice ${doc.docNumber} sent via Email PDF (demo)!`
          : channel === "WHATSAPP_REMINDER"
          ? `Payment reminder + Paytm link sent on WhatsApp to ${doc.partyName}!`
          : `${doc.docNumber} PDF shared on WhatsApp (demo)!`;
      notify(msg, "success");
    },
    [state.documents, appendAudit, notify]
  );

  const generateEInvoice = useCallback(
    (docId: string) => {
      const fakeIrn = Array.from({ length: 32 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join("");
      const fakeEway = "27" + Math.floor(1000000000 + Math.random() * 8999999999).toString();
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, irn: fakeIrn, ewayBillNo: fakeEway } : d
        ),
        auditLogs: appendAudit(prev, "EINVOICE_GENERATED", `IRN & E-Way Bill ${fakeEway} generated`),
      }));
      notify("E-Invoice IRN & E-Way Bill generated (sandbox preview)!", "success");
    },
    [appendAudit, notify]
  );

  const requestCancelInvoice = useCallback(
    (docId: string, reason: string) => {
      const doc = state.documents.find((d) => d.id === docId);
      if (!doc || !currentUser) return;
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, status: "CANCEL_REQUESTED" } : d
        ),
        approvals: [
          {
            id: generateUid("apr"),
            date: todayISO(),
            type: "CANCEL_INVOICE",
            docId: doc.id,
            docNumber: doc.docNumber,
            amount: doc.grandTotal,
            requestedBy: currentUser.name,
            requestedByRole: currentUser.role,
            reason: reason || "Requested cancellation",
            status: "PENDING",
          },
          ...prev.approvals,
        ],
        auditLogs: appendAudit(prev, "CANCEL_REQUEST", `Requested cancel for ${doc.docNumber}`),
      }));
      notify(`Cancel request sent to Owner for ${doc.docNumber}`, "warn");
    },
    [state.documents, currentUser, appendAudit, notify]
  );

  const cancelInvoiceDirectly = useCallback(
    (docId: string) => {
      const doc = state.documents.find((d) => d.id === docId);
      if (!doc) return;
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, status: "CANCELLED" } : d
        ),
        auditLogs: appendAudit(prev, "INVOICE_CANCELLED", `Cancelled ${doc.docNumber}`),
      }));
      notify(`${doc.docNumber} cancelled`, "warn");
    },
    [state.documents, appendAudit, notify]
  );

  const resolveApproval = useCallback(
    (approvalId: string, decision: "APPROVED" | "REJECTED") => {
      const apr = state.approvals.find((a) => a.id === approvalId);
      if (!apr) return;
      setState((prev) => ({
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === approvalId ? { ...a, status: decision } : a
        ),
        documents: prev.documents.map((d) => {
          if (d.id !== apr.docId) return d;
          return {
            ...d,
            status: decision === "APPROVED" ? "CANCELLED" : d.paidAmount >= d.grandTotal ? "PAID" : "UNPAID",
          };
        }),
        auditLogs: appendAudit(
          prev,
          `APPROVAL_${decision}`,
          `${decision} cancel request for ${apr.docNumber}`
        ),
      }));
      notify(`Request for ${apr.docNumber} ${decision.toLowerCase()}`, "success");
    },
    [state.approvals, appendAudit, notify]
  );

  const addProduct = useCallback(
    (p: Omit<Product, "id">) => {
      const np: Product = { ...p, id: generateUid("prod") };
      setState((prev) => ({
        ...prev,
        products: [np, ...prev.products],
        auditLogs: appendAudit(prev, "PRODUCT_ADDED", `Added ${np.name} (${np.sku})`),
      }));
      notify(`${np.name} added to inventory!`, "success");
    },
    [appendAudit, notify]
  );

  const adjustStock = useCallback(
    (productId: string, branchId: string, delta: number, reason: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id !== productId
            ? p
            : {
                ...p,
                stock: { ...p.stock, [branchId]: Math.max(0, (p.stock[branchId] ?? 0) + delta) },
              }
        ),
        auditLogs: appendAudit(
          prev,
          "STOCK_ADJUSTED",
          `${delta >= 0 ? "+" : ""}${delta} qty (${reason || "Manual adjustment"})`
        ),
      }));
      notify(`Stock updated (${delta >= 0 ? "+" : ""}${delta})`, "success");
    },
    [appendAudit, notify]
  );

  const addExpense = useCallback(
    (exp: Omit<ExpenseRecord, "id" | "createdByName">) => {
      const rec: ExpenseRecord = {
        ...exp,
        id: generateUid("exp"),
        createdByName: currentUser?.name ?? "User",
      };
      setState((prev) => ({
        ...prev,
        expenses: [rec, ...prev.expenses],
        accounts: prev.accounts.map((a) =>
          a.id !== rec.accountId
            ? a
            : { ...a, balance: a.balance + (rec.type === "INCOME" ? rec.amount : -rec.amount) }
        ),
        auditLogs: appendAudit(
          prev,
          rec.type === "INCOME" ? "INCOME_ADDED" : "EXPENSE_ADDED",
          `${rec.category}: ₹${rec.amount.toLocaleString("en-IN")}`
        ),
      }));
      notify(`${rec.type === "INCOME" ? "Income" : "Expense"} recorded!`, "success");
    },
    [currentUser, appendAudit, notify]
  );

  const addPayment = useCallback(
    (pay: Omit<PaymentRecord, "id">) => {
      const rec: PaymentRecord = { ...pay, id: generateUid("pay") };
      setState((prev) => ({
        ...prev,
        payments: [rec, ...prev.payments],
        accounts: prev.accounts.map((a) =>
          a.id !== rec.accountId
            ? a
            : { ...a, balance: a.balance + (rec.direction === "IN" ? rec.amount : -rec.amount) }
        ),
        documents: rec.docId
          ? prev.documents.map((d) => {
              if (d.id !== rec.docId) return d;
              const newPaid = Math.min(d.grandTotal, d.paidAmount + rec.amount);
              return {
                ...d,
                paidAmount: newPaid,
                status: newPaid >= d.grandTotal ? "PAID" : "PARTIAL",
              };
            })
          : prev.documents,
        auditLogs: appendAudit(
          prev,
          `PAYMENT_${rec.direction}`,
          `${rec.partyName} — ₹${rec.amount.toLocaleString("en-IN")} (${rec.mode})`
        ),
      }));
      notify(`Payment ${rec.direction === "IN" ? "received from" : "paid to"} ${rec.partyName}`, "success");
    },
    [appendAudit, notify]
  );

  const setAttendance = useCallback(
    (empId: string, date: string, status: AttendanceStatus) => {
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id !== empId ? e : { ...e, attendance: { ...e.attendance, [date]: status } }
        ),
      }));
    },
    []
  );

  const setOvertime = useCallback((empId: string, date: string, hours: number) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id !== empId
          ? e
          : { ...e, overtimeHours: { ...e.overtimeHours, [date]: Math.max(0, hours) } }
      ),
    }));
  }, []);

  const updateAdvance = useCallback(
    (empId: string, amount: number) => {
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id !== empId ? e : { ...e, advanceTaken: Math.max(0, amount) }
        ),
        auditLogs: appendAudit(prev, "SALARY_ADVANCE", `Updated advance to ₹${amount}`),
      }));
      notify("Salary advance updated", "success");
    },
    [appendAudit, notify]
  );

  const markAllPresentToday = useCallback(
    (date: string) => {
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) => ({
          ...e,
          attendance: { ...e.attendance, [date]: "P" },
        })),
        auditLogs: appendAudit(prev, "ATTENDANCE_BULK", `Marked all workers Present for ${date}`),
      }));
      notify("All workers marked Present for today!", "success");
    },
    [appendAudit, notify]
  );

  const addLabourAdvance = useCallback(
    (empId: string, entry: Omit<AdvanceRecord, "id" | "utrNo">) => {
      const emp = state.employees.find((e) => e.id === empId);
      if (!emp || entry.amount <= 0) return;
      const utrNo =
        entry.mode === "PAYTM" || entry.mode === "UPI"
          ? `PTM${Math.floor(100000000 + Math.random() * 899999999)}`
          : undefined;
      const newAdv: AdvanceRecord = {
        ...entry,
        id: generateUid("adv"),
        utrNo,
      };
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id !== empId
            ? e
            : {
                ...e,
                advanceTaken: e.advanceTaken + entry.amount,
                advances: [newAdv, ...(e.advances ?? [])],
              }
        ),
        auditLogs: appendAudit(
          prev,
          "DAILY_ADVANCE_ADDED",
          `${emp.name} — ₹${entry.amount.toLocaleString("en-IN")} (${entry.mode}${utrNo ? ` · ${utrNo}` : ""})`
        ),
      }));
      notify(
        entry.mode === "PAYTM"
          ? `Advance ₹${entry.amount} paid to ${emp.name} via Paytm Payouts (${utrNo})!`
          : `Daily advance ₹${entry.amount} added for ${emp.name}!`,
        "success"
      );
    },
    [state.employees, appendAudit, notify]
  );

  const payLabourSalaryPaytm = useCallback(
    (empId: string, netAmount: number) => {
      const emp = state.employees.find((e) => e.id === empId);
      if (!emp || netAmount <= 0) return;
      const utr = `PTMPAY${Math.floor(10000000 + Math.random() * 89999999)}`;
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id !== empId
            ? e
            : {
                ...e,
                lastPayoutStatus: "PAID",
                lastPayoutUtr: utr,
                salaryHistory: [
                  {
                    id: generateUid("sal"),
                    month: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
                    presentDays: Object.values(e.attendance).filter((v) => v === "P").length,
                    otHours: Object.values(e.overtimeHours).reduce((s, h) => s + h, 0),
                    grossPay: netAmount + e.advanceTaken,
                    advancesDeducted: e.advanceTaken,
                    netPaid: netAmount,
                    paidDate: todayISO(),
                    mode: "PAYTM",
                    utrNo: utr,
                  },
                  ...(e.salaryHistory ?? []),
                ],
              }
        ),
        auditLogs: appendAudit(
          prev,
          "PAYTM_SALARY_PAYOUT",
          `Paid ₹${netAmount.toLocaleString("en-IN")} to ${emp.name} via Paytm Payouts (UTR: ${utr})`
        ),
      }));
      notify(`Salary ₹${netAmount.toLocaleString("en-IN")} sent via Paytm Payouts! UTR: ${utr}`, "success");
    },
    [state.employees, appendAudit, notify]
  );

  const addCheque = useCallback(
    (chq: Omit<ChequeRecord, "id">) => {
      const rec: ChequeRecord = { ...chq, id: generateUid("chq") };
      setState((prev) => ({
        ...prev,
        cheques: [rec, ...prev.cheques],
        auditLogs: appendAudit(
          prev,
          "CHEQUE_PRINTED",
          `Cheque #${rec.chequeNo} (${rec.bankTemplate}) — ${rec.payeeName} ₹${rec.amount.toLocaleString("en-IN")}`
        ),
      }));
      notify(`Cheque #${rec.chequeNo} saved to register!`, "success");
    },
    [appendAudit, notify]
  );

  const updateChequeStatus = useCallback(
    (chequeId: string, status: ChequeRecord["status"]) => {
      setState((prev) => ({
        ...prev,
        cheques: prev.cheques.map((c) => (c.id === chequeId ? { ...c, status } : c)),
      }));
      notify(`Cheque marked as ${status}`, "info");
    },
    [notify]
  );

  const convertOrderToInvoice = useCallback(
    (orderId: string): ErpDocument | null => {
      const ord = state.onlineOrders.find((o) => o.id === orderId);
      if (!ord) return null;
      const party = state.parties.find((p) => p.type === "CUSTOMER") ?? state.parties[0];
      const items = ord.items.map((it) => {
        const prod = state.products.find((p) => p.id === it.productId);
        const gstRate = prod?.gstRate ?? 18;
        const taxable = it.qty * it.rate;
        const tax = Math.round(((taxable * gstRate) / 100) * 100) / 100;
        const cgst = Math.round((tax / 2) * 100) / 100;
        const sgst = Math.round((tax - cgst) * 100) / 100;
        return {
          productId: it.productId,
          name: it.name,
          hsn: prod?.hsn ?? "8544",
          unit: prod?.unit ?? "Pcs",
          qty: it.qty,
          rate: it.rate,
          discountPct: 0,
          gstRate,
          taxableValue: taxable,
          cgst,
          sgst,
          igst: 0,
          lineTotal: taxable + tax,
        };
      });
      const taxableTotal = items.reduce((s, i) => s + i.taxableValue, 0);
      const cgstTotal = items.reduce((s, i) => s + i.cgst, 0);
      const sgstTotal = items.reduce((s, i) => s + i.sgst, 0);
      const exact = taxableTotal + cgstTotal + sgstTotal;
      const grand = Math.round(exact);
      const inv = addDocument({
        docType: "INVOICE",
        date: todayISO(),
        branchId: ord.branchId,
        partyId: party.id,
        partyName: ord.customerName,
        partyGstin: "",
        partyStateCode: "27",
        isGst: true,
        isInterState: false,
        items,
        subtotal: taxableTotal,
        discountTotal: 0,
        taxableTotal,
        cgstTotal,
        sgstTotal,
        igstTotal: 0,
        roundOff: Math.round((grand - exact) * 100) / 100,
        grandTotal: grand,
        paidAmount: ord.paymentStatus === "PAID_UPI" ? grand : 0,
        paymentMode: ord.paymentStatus === "PAID_UPI" ? "UPI" : "CREDIT",
        status: ord.paymentStatus === "PAID_UPI" ? "PAID" : "UNPAID",
        notes: `Online Order ${ord.orderNo}`,
      });
      setState((prev) => ({
        ...prev,
        onlineOrders: prev.onlineOrders.map((o) =>
          o.id === orderId ? { ...o, status: "CONVERTED", convertedDocId: inv.id } : o
        ),
      }));
      return inv;
    },
    [state.onlineOrders, state.parties, state.products, addDocument]
  );

  const triggerBackup = useCallback(() => {
    const nowStr = new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const count =
      state.documents.length +
      state.products.length +
      state.parties.length +
      state.employees.length +
      state.expenses.length;
    setState((prev) => ({
      ...prev,
      backups: [
        {
          id: generateUid("bkp"),
          createdAt: nowStr,
          sizeLabel: `${(13.5 + Math.random() * 2).toFixed(1)} MB`,
          recordCount: count,
          type: "MANUAL",
          location: "Microsoft 365 OneDrive + PostgreSQL S3",
        },
        ...prev.backups,
      ],
      auditLogs: appendAudit(prev, "CLOUD_BACKUP", `Manual encrypted snapshot synced to MS 365 OneDrive (${count} records)`),
    }));
    notify("Backup synced to Microsoft 365 OneDrive + Cloud DB (demo)!", "success");
  }, [state.documents.length, state.products.length, state.parties.length, state.employees.length, state.expenses.length, appendAudit, notify]);

  return (
    <ErpContext.Provider
      value={{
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
        loginByRole,
        loginByEmail,
        logout,
        switchRole,
        notify,
        resetDemo,
        addDocument,
        convertDocToInvoice,
        convertDocToWorkOrder,
        convertDocToChallan,
        sendDocReminder,
        generateEInvoice,
        requestCancelInvoice,
        cancelInvoiceDirectly,
        resolveApproval,
        addProduct,
        adjustStock,
        addExpense,
        addPayment,
        setAttendance,
        markAllPresentToday,
        setOvertime,
        updateAdvance,
        addLabourAdvance,
        payLabourSalaryPaytm,
        addCheque,
        updateChequeStatus,
        convertOrderToInvoice,
        triggerBackup,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
}

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error("useErp must be used inside ErpProvider");
  return ctx;
}
