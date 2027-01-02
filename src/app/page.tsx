"use client";

import React from "react";
import { useErp } from "@/lib/store";
import { LoginScreen } from "@/components/LoginScreen";
import { AppShell } from "@/components/AppShell";
import { DashboardView } from "@/components/views/DashboardView";
import { BillingView } from "@/components/views/BillingView";
import { QuotationsView } from "@/components/views/QuotationsView";
import { WorkOrdersView } from "@/components/views/WorkOrdersView";
import { ChallansView } from "@/components/views/ChallansView";
import { PurchaseSalesView } from "@/components/views/PurchaseSalesView";
import { InventoryView } from "@/components/views/InventoryView";
import { AccountingView } from "@/components/views/AccountingView";
import { PayrollView } from "@/components/views/PayrollView";
import { LabourPortalView } from "@/components/views/LabourPortalView";
import { ChequeView } from "@/components/views/ChequeView";
import { ReportsView } from "@/components/views/ReportsView";
import {
  AdminHubView,
  OnlineStoreView,
  PartiesView,
  PosView,
} from "@/components/views/ExtrasViews";

export default function HomePage() {
  const { currentUser, activeModule } = useErp();

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <AppShell>
      {activeModule === "dashboard" && <DashboardView />}
      {activeModule === "billing" && <BillingView />}
      {activeModule === "quotations" && <QuotationsView />}
      {activeModule === "work_orders" && <WorkOrdersView />}
      {activeModule === "challans" && <ChallansView />}
      {activeModule === "purchase_sales" && <PurchaseSalesView />}
      {activeModule === "inventory" && <InventoryView />}
      {activeModule === "accounting" && <AccountingView />}
      {activeModule === "payroll" && <PayrollView />}
      {activeModule === "my_salary" && <LabourPortalView />}
      {activeModule === "cheque" && <ChequeView />}
      {activeModule === "reports" && <ReportsView />}
      {activeModule === "pos" && <PosView />}
      {activeModule === "parties" && <PartiesView />}
      {activeModule === "online_store" && <OnlineStoreView />}
      {activeModule === "admin_hub" && <AdminHubView />}
    </AppShell>
  );
}
