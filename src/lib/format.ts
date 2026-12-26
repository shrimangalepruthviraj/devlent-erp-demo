import { DocItem } from "./types";

export function formatINR(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatNumberIN(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-IN").format(Math.round(safe));
}

export function formatDateIN(isoDate: string): string {
  if (!isoDate) return "-";
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateDocItem(params: {
  productId: string;
  name: string;
  hsn: string;
  unit: string;
  qty: number;
  rate: number;
  discountPct: number;
  gstRate: number;
  isGst: boolean;
  isInterState: boolean;
}): DocItem {
  const qty = Math.max(0, Number(params.qty) || 0);
  const rate = Math.max(0, Number(params.rate) || 0);
  const discountPct = Math.min(100, Math.max(0, Number(params.discountPct) || 0));
  const gross = qty * rate;
  const discountAmt = (gross * discountPct) / 100;
  const taxableValue = round2(gross - discountAmt);
  const effectiveGst = params.isGst ? params.gstRate : 0;
  const taxAmt = round2((taxableValue * effectiveGst) / 100);
  const cgst = params.isInterState ? 0 : round2(taxAmt / 2);
  const sgst = params.isInterState ? 0 : round2(taxAmt - cgst);
  const igst = params.isInterState ? taxAmt : 0;
  const lineTotal = round2(taxableValue + cgst + sgst + igst);

  return {
    productId: params.productId,
    name: params.name,
    hsn: params.hsn,
    unit: params.unit,
    qty,
    rate,
    discountPct,
    gstRate: effectiveGst,
    taxableValue,
    cgst,
    sgst,
    igst,
    lineTotal,
  };
}

export function computeDocTotals(items: DocItem[]) {
  const subtotal = round2(items.reduce((s, i) => s + i.qty * i.rate, 0));
  const taxableTotal = round2(items.reduce((s, i) => s + i.taxableValue, 0));
  const discountTotal = round2(subtotal - taxableTotal);
  const cgstTotal = round2(items.reduce((s, i) => s + i.cgst, 0));
  const sgstTotal = round2(items.reduce((s, i) => s + i.sgst, 0));
  const igstTotal = round2(items.reduce((s, i) => s + i.igst, 0));
  const exactTotal = taxableTotal + cgstTotal + sgstTotal + igstTotal;
  const grandTotal = Math.round(exactTotal);
  const roundOff = round2(grandTotal - exactTotal);

  return {
    subtotal,
    discountTotal,
    taxableTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    roundOff,
    grandTotal,
  };
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? " " + ONES[o] : ""}`;
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  let out = "";
  if (h) out += `${ONES[h]} Hundred`;
  if (r) out += `${out ? " " : ""}${twoDigitsToWords(r)}`;
  return out;
}

export function numberToIndianWords(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);

  if (rupees === 0 && paise === 0) return "Zero Rupees Only";

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundred = rupees % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigitsToWords(crore % 100)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred) parts.push(threeDigitsToWords(hundred));

  let result = `${parts.join(" ")} Rupees`;
  if (paise > 0) {
    result += ` and ${twoDigitsToWords(paise)} Paise`;
  }
  return `${result} Only`;
}

export function exportToCsv(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number | boolean | null | undefined) => {
    const str = val == null ? "" : String(val);
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function generateUid(prefix = "id"): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
