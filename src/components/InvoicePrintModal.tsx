"use client";

import React from "react";
import { X, Printer, MessageCircle, ShieldCheck, CheckCircle2, FileText } from "lucide-react";
import { Branch, ErpDocument } from "@/lib/types";
import { formatDateIN, formatINR, numberToIndianWords } from "@/lib/format";

interface DocPreviewProps {
  doc: ErpDocument;
  branch: Branch;
  thermal?: boolean;
  onClose: () => void;
  onWhatsApp?: () => void;
}

export function DocumentPrintModal({ doc, branch, thermal, onClose, onWhatsApp }: DocPreviewProps) {
  const titleMap: Record<ErpDocument["docType"], string> = {
    INVOICE: doc.isGst ? "TAX INVOICE (GST)" : "BILL OF SUPPLY",
    POS_BILL: "RETAIL TAX INVOICE (POS)",
    QUOTATION: "ESTIMATE / QUOTATION",
    WORK_ORDER: "WORK ORDER (CONTRACT)",
    PURCHASE_ORDER: "PURCHASE ORDER (PO)",
    CHALLAN: "DELIVERY CHALLAN",
    PURCHASE: "PURCHASE VOUCHER",
  };
  const companyName =
    doc.companyId === "SSW"
      ? "SHREE SAI WATERPROOFING"
      : "SHREE SAI ENTERPRISES";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-200 my-auto">
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-bold text-slate-800">
              {thermal ? "80mm Thermal Receipt Preview" : "A4 Printable Preview"} · {doc.docNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onWhatsApp && (
              <button
                type="button"
                onClick={onWhatsApp}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto bg-slate-100/70 flex justify-center">
          {thermal ? (
            <div className="print-area bg-white w-[320px] p-5 border border-dashed border-slate-400 font-mono text-xs text-slate-900 shadow-sm">
              <div className="text-center border-b border-dashed border-slate-400 pb-3 mb-3">
                <div className="font-bold text-sm">{companyName}</div>
                <div>{branch.name}</div>
                <div className="text-[10px]">GSTIN: {branch.gstin}</div>
                <div className="text-[10px]">{branch.phone}</div>
                <div className="mt-1 font-bold uppercase">{titleMap[doc.docType]}</div>
              </div>
              <div className="space-y-0.5 text-[11px] mb-2">
                <div className="flex justify-between">
                  <span>Bill: {doc.docNumber}</span>
                </div>
                <div>Date: {formatDateIN(doc.date)}</div>
                <div>Party: {doc.partyName}</div>
                <div>Mode: {doc.paymentMode ?? "CASH"}</div>
              </div>
              <div className="border-y border-dashed border-slate-400 py-2 my-2 space-y-1.5">
                {doc.items.map((it, idx) => (
                  <div key={idx}>
                    <div className="font-semibold truncate">{it.name}</div>
                    <div className="flex justify-between text-[11px]">
                      <span>
                        {it.qty} x ₹{it.rate} ({it.gstRate}%)
                      </span>
                      <span>₹{it.lineTotal.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Taxable:</span>
                  <span>{formatINR(doc.taxableTotal, 2)}</span>
                </div>
                {doc.isGst && (
                  <>
                    <div className="flex justify-between">
                      <span>CGST + SGST:</span>
                      <span>{formatINR(doc.cgstTotal + doc.sgstTotal, 2)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between font-bold text-sm pt-1.5 border-t border-dashed border-slate-400">
                  <span>TOTAL:</span>
                  <span>{formatINR(doc.grandTotal)}</span>
                </div>
              </div>
              <div className="text-center mt-4 pt-2 border-t border-dashed border-slate-400 text-[10px]">
                Thank you! Visit Again · Powered by Shree Sai ERP
              </div>
            </div>
          ) : (
            <div className="print-area bg-white w-full p-7 border border-slate-300 shadow-sm text-slate-900">
              <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-4 mb-5">
                <div>
                  <div className="text-xl font-bold text-indigo-700 tracking-tight">
                    {companyName}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{branch.name}</div>
                  <div className="text-xs text-slate-500 max-w-sm">{branch.address}</div>
                  <div className="text-xs font-semibold text-slate-700 mt-1">
                    GSTIN: {branch.gstin} · Phone: {branch.phone}
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold uppercase tracking-wide">
                    {titleMap[doc.docType]}
                  </span>
                  <div className="text-sm font-bold mt-2">{doc.docNumber}</div>
                  <div className="text-xs text-slate-500">Date: {formatDateIN(doc.date)}</div>
                  {doc.irn && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <ShieldCheck className="w-3 h-3" /> E-Invoice IRN Verified
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-5 text-xs bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                    {doc.docType === "PURCHASE" ? "Supplier Details" : "Bill To / Customer"}
                  </div>
                  <div className="font-bold text-sm text-slate-900">{doc.partyName}</div>
                  <div className="text-slate-600 mt-0.5">
                    GSTIN: {doc.partyGstin || "Unregistered"} · State Code: {doc.partyStateCode}
                  </div>
                  <div className="text-slate-500">
                    Supply Type: {doc.isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}
                  </div>
                </div>
                <div className="text-right">
                  {doc.vehicleNo && (
                    <div>
                      <span className="text-slate-400">Vehicle No:</span>{" "}
                      <span className="font-semibold">{doc.vehicleNo}</span>
                    </div>
                  )}
                  {doc.transporter && (
                    <div>
                      <span className="text-slate-400">Transporter:</span>{" "}
                      <span className="font-semibold">{doc.transporter}</span>
                    </div>
                  )}
                  {doc.ewayBillNo && (
                    <div>
                      <span className="text-slate-400">E-Way Bill:</span>{" "}
                      <span className="font-mono font-semibold">{doc.ewayBillNo}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400">Payment Mode:</span>{" "}
                    <span className="font-semibold">{doc.paymentMode ?? "CREDIT"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Status:</span>{" "}
                    <span className="font-bold text-indigo-700">{doc.status}</span>
                  </div>
                </div>
              </div>

              <table className="w-full text-xs border-collapse mb-5">
                <thead>
                  <tr className="bg-slate-900 text-white text-left">
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">Item Description</th>
                    <th className="py-2 px-2">HSN</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 px-2 text-right">Rate</th>
                    <th className="py-2 px-2 text-right">Disc%</th>
                    {doc.isGst && <th className="py-2 px-2 text-right">GST%</th>}
                    <th className="py-2 px-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.items.map((it, idx) => (
                    <tr key={idx} className="border-b border-slate-200">
                      <td className="py-2 px-2.5">{idx + 1}</td>
                      <td className="py-2 px-2.5 font-medium">{it.name}</td>
                      <td className="py-2 px-2 font-mono text-slate-500">{it.hsn}</td>
                      <td className="py-2 px-2 text-right">
                        {it.qty} {it.unit}
                      </td>
                      <td className="py-2 px-2 text-right">{formatINR(it.rate, 2)}</td>
                      <td className="py-2 px-2 text-right">{it.discountPct}%</td>
                      {doc.isGst && <td className="py-2 px-2 text-right">{it.gstRate}%</td>}
                      <td className="py-2 px-2.5 text-right font-semibold">
                        {formatINR(it.lineTotal, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-12 gap-5 items-start">
                <div className="col-span-7 text-xs space-y-3">
                  <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-lg">
                    <div className="text-[10px] font-bold uppercase text-indigo-500 mb-0.5">
                      Amount in Words (Indian Format)
                    </div>
                    <div className="font-semibold text-slate-800">
                      {numberToIndianWords(doc.grandTotal)}
                    </div>
                  </div>
                  {doc.irn && (
                    <div className="p-2.5 border border-slate-200 rounded-lg flex items-center gap-3">
                      <div className="w-12 h-12 rounded bg-slate-900 grid grid-cols-4 gap-0.5 p-1 shrink-0">
                        {Array.from({ length: 16 }).map((_, i) => (
                          <div
                            key={i}
                            className={i % 3 === 0 || i === 5 || i === 10 ? "bg-white" : "bg-slate-800"}
                          />
                        ))}
                      </div>
                      <div className="text-[10px] text-slate-600 break-all">
                        <div className="font-bold text-slate-800">E-Invoice IRN (Sandbox)</div>
                        <div className="font-mono">{doc.irn}</div>
                      </div>
                    </div>
                  )}
                  {doc.notes && (
                    <div className="text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">Terms / Notes:</span> {doc.notes}
                    </div>
                  )}
                </div>

                <div className="col-span-5 text-xs space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal</span>
                    <span>{formatINR(doc.subtotal, 2)}</span>
                  </div>
                  {doc.discountTotal > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>- {formatINR(doc.discountTotal, 2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-medium border-t border-slate-200 pt-1">
                    <span>Taxable Value</span>
                    <span>{formatINR(doc.taxableTotal, 2)}</span>
                  </div>
                  {doc.isGst && !doc.isInterState && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">CGST</span>
                        <span>{formatINR(doc.cgstTotal, 2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">SGST</span>
                        <span>{formatINR(doc.sgstTotal, 2)}</span>
                      </div>
                    </>
                  )}
                  {doc.isGst && doc.isInterState && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">IGST</span>
                      <span>{formatINR(doc.igstTotal, 2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-500">
                    <span>Round Off</span>
                    <span>{doc.roundOff >= 0 ? "+" : ""}{doc.roundOff.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-indigo-800 border-t-2 border-indigo-200 pt-2">
                    <span>Grand Total</span>
                    <span>{formatINR(doc.grandTotal)}</span>
                  </div>
                  {doc.docType === "INVOICE" && (
                    <div className="flex justify-between text-[11px] text-slate-600 pt-1">
                      <span>Paid / Balance Due</span>
                      <span>
                        {formatINR(doc.paidAmount)} /{" "}
                        <strong className="text-rose-600">
                          {formatINR(Math.max(0, doc.grandTotal - doc.paidAmount))}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-200 flex justify-between items-end text-[11px] text-slate-500">
                <div>
                  <div>Bank: HDFC Bank · A/c: 50200048192831 · IFSC: HDFC0001234</div>
                  <div className="text-[10px] mt-0.5">Computer generated document — Powered by Shree Sai ERP</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-800 mb-1">For {companyName}</div>
                  <svg viewBox="0 0 160 40" className="w-28 h-8 text-indigo-900 ml-auto" fill="none">
                    <path
                      d="M10 30 C22 8, 32 6, 28 28 C34 18, 46 12, 48 25 C54 14, 62 18, 68 24 C76 16, 92 12, 96 22 C108 16, 128 14, 150 20"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="border-t border-slate-400 pt-1">Authorized Signatory (Digital)</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function WhatsAppShareModal({
  doc,
  onClose,
  onSent,
}: {
  doc: ErpDocument;
  onClose: () => void;
  onSent: () => void;
}) {
  const companyName =
    doc.companyId === "SSW" ? "Shree Sai Waterproofing" : "Shree Sai Enterprises";
  const balance = Math.max(0, doc.grandTotal - doc.paidAmount);
  const message = `Namaskar ${doc.partyName} 🙏\n\nThank you for your business with *${companyName}*!\n\n📄 Document: *${doc.docNumber}*\n📅 Date: ${formatDateIN(doc.date)}\n💰 Total Amount: *${formatINR(doc.grandTotal)}*\n${balance > 0 ? `⏳ Balance Due: *${formatINR(balance)}*\n` : "✅ Status: *PAID*\n"}\n💳 Pay Online (Paytm/UPI): https://paytm.shreesai.in/pay/${doc.id}\nDownload PDF: https://shreesai-erp.app/inv/${doc.id}\n\n— Sent via Shree Sai ERP`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
        <div className="bg-emerald-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <MessageCircle className="w-4 h-4" /> WhatsApp Invoice Sharing Preview
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 bg-[#efeae2]">
          <div className="bg-white rounded-xl rounded-tl-none p-3.5 shadow-sm text-xs whitespace-pre-line text-slate-800 leading-relaxed">
            {message}
            <div className="text-[10px] text-slate-400 text-right mt-2 inline-flex items-center gap-1 float-right">
              12:30 PM <CheckCircle2 className="w-3 h-3 text-sky-500" />
            </div>
          </div>
        </div>
        <div className="p-4 bg-white border-t border-slate-100 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSent();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Send via WhatsApp API (Demo)
          </button>
        </div>
      </div>
    </div>
  );
}
