export type RoleId =
  | "owner"
  | "branch_manager"
  | "cashier"
  | "accountant"
  | "ca"
  | "storekeeper"
  | "salesman"
  | "hr";

export type Language = "en" | "mr" | "hi";

export type ModuleId =
  | "dashboard"
  | "billing"
  | "quotations"
  | "challans"
  | "purchase_sales"
  | "inventory"
  | "accounting"
  | "payroll"
  | "cheque"
  | "reports"
  | "pos"
  | "parties"
  | "online_store"
  | "admin_hub";

export type PermissionLevel = "none" | "view" | "create" | "edit" | "full";

export interface Branch {
  id: string;
  name: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  address: string;
  phone: string;
  prefix: string;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: RoleId;
  branchId: string; // "all" for owner/ca/accountant
  title: string;
  avatarInitials: string;
  phone: string;
}

export interface Party {
  id: string;
  name: string;
  type: "CUSTOMER" | "SUPPLIER" | "BOTH";
  gstin: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  stateCode: string;
  address: string;
  openingBalance: number; // + receivable, - payable
  creditLimit: number;
  assignedSalesmanId?: string;
  branchId: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  nameMr: string;
  nameHi: string;
  category: string;
  hsn: string;
  unit: string;
  costPrice: number;
  salePrice: number;
  gstRate: 0 | 5 | 12 | 18 | 28;
  stock: Record<string, number>; // branchId -> qty
  minStock: number;
}

export type DocType =
  | "INVOICE"
  | "POS_BILL"
  | "QUOTATION"
  | "CHALLAN"
  | "PURCHASE";

export type DocStatus =
  | "PAID"
  | "PARTIAL"
  | "UNPAID"
  | "OPEN"
  | "ACCEPTED"
  | "CONVERTED"
  | "DISPATCHED"
  | "DELIVERED"
  | "CANCEL_REQUESTED"
  | "CANCELLED";

export interface DocItem {
  productId: string;
  name: string;
  hsn: string;
  unit: string;
  qty: number;
  rate: number;
  discountPct: number;
  gstRate: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  lineTotal: number;
}

export interface ErpDocument {
  id: string;
  docNumber: string;
  docType: DocType;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  branchId: string;
  partyId: string;
  partyName: string;
  partyGstin: string;
  partyStateCode: string;
  isGst: boolean;
  isInterState: boolean;
  items: DocItem[];
  subtotal: number;
  discountTotal: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  paymentMode?: "CASH" | "UPI" | "BANK" | "CARD" | "CREDIT";
  status: DocStatus;
  notes?: string;
  vehicleNo?: string;
  transporter?: string;
  sourceDocId?: string;
  irn?: string;
  ewayBillNo?: string;
  createdByRole: RoleId;
  createdByName: string;
  assignedSalesmanId?: string;
  pendingSync?: boolean;
}

export interface PaymentRecord {
  id: string;
  date: string;
  branchId: string;
  partyId: string;
  partyName: string;
  direction: "IN" | "OUT";
  mode: "CASH" | "UPI" | "BANK" | "CHEQUE";
  accountId: string;
  amount: number;
  reference: string;
  notes?: string;
  docId?: string;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  branchId: string;
  category: string;
  description: string;
  mode: "CASH" | "UPI" | "BANK";
  accountId: string;
  amount: number;
  type: "EXPENSE" | "INCOME";
  createdByName: string;
}

export interface BankAccount {
  id: string;
  name: string;
  type: "CASH" | "BANK";
  accountNo: string;
  ifsc?: string;
  bankName?: string;
  balance: number;
  branchId: string;
}

export type AttendanceStatus = "P" | "A" | "H" | "L"; // Present, Absent, Half-day, Leave

export interface Employee {
  id: string;
  code: string;
  name: string;
  roleTitle: string;
  branchId: string;
  phone: string;
  wageType: "MONTHLY" | "DAILY";
  baseRate: number; // monthly salary or daily wage
  otRatePerHour: number;
  advanceTaken: number;
  attendance: Record<string, AttendanceStatus>; // YYYY-MM-DD -> status
  overtimeHours: Record<string, number>; // YYYY-MM-DD -> hours
}

export type BankTemplateId = "HDFC" | "SBI" | "ICICI";

export interface ChequeRecord {
  id: string;
  chequeNo: string;
  bankTemplate: BankTemplateId;
  date: string; // YYYY-MM-DD
  payeeName: string;
  amount: number;
  accountPayee: boolean;
  status: "PRINTED" | "CLEARED" | "BOUNCED" | "CANCELLED";
  notes?: string;
  dateX: number; // mm offset
  dateY: number;
  payeeX: number;
  payeeY: number;
  amountX: number;
  amountY: number;
  wordsX: number;
  wordsY: number;
}

export interface OnlineOrder {
  id: string;
  orderNo: string;
  date: string;
  customerName: string;
  phone: string;
  city: string;
  branchId: string;
  items: { productId: string; name: string; qty: number; rate: number }[];
  total: number;
  paymentStatus: "PAID_UPI" | "COD";
  status: "NEW" | "CONFIRMED" | "PACKED" | "DELIVERED" | "CONVERTED";
  convertedDocId?: string;
}

export interface ApprovalRequest {
  id: string;
  date: string;
  type: "CANCEL_INVOICE" | "BACKDATE_ENTRY" | "HIGH_DISCOUNT";
  docId: string;
  docNumber: string;
  amount: number;
  requestedBy: string;
  requestedByRole: RoleId;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userName: string;
  role: RoleId;
  action: string;
  details: string;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  sizeLabel: string;
  recordCount: number;
  type: "AUTO" | "MANUAL";
  location: string;
}

export interface ErpState {
  branches: Branch[];
  users: DemoUser[];
  parties: Party[];
  products: Product[];
  documents: ErpDocument[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  accounts: BankAccount[];
  employees: Employee[];
  cheques: ChequeRecord[];
  onlineOrders: OnlineOrder[];
  approvals: ApprovalRequest[];
  auditLogs: AuditLog[];
  backups: BackupSnapshot[];
  seqCounter: number;
}
