"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Receipt,
  Plus,
  Search,
  Filter,
  DollarSign,
  Printer,
  Ban,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Eye,
  CreditCard,
  Building,
  Mail,
  Phone,
  FileDown,
  Loader2
} from "lucide-react";
import { getInvoices, getCustomers, addInvoicePayment, cancelInvoice } from "@/app/actions/erp";

export default function BillingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("id");

  const [invoices, setInvoices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Modals
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [paymentRef, setPaymentRef] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const printAreaRef = useRef<HTMLDivElement>(null);

  // Load initial invoices and customers
  useEffect(() => {
    async function loadData() {
      try {
        const [invs, custs] = await Promise.all([getInvoices(), getCustomers()]);
        
        // Parse database object dates to clean JSON representations
        const cleanedInvs = invs.map((i: any) => ({
          ...i,
          date: new Date(i.date),
          dueDate: new Date(i.dueDate),
          createdAt: new Date(i.createdAt),
          updatedAt: new Date(i.updatedAt),
          payments: i.payments.map((p: any) => ({ ...p, date: new Date(p.date) })),
        }));
        
        setInvoices(cleanedInvs);
        setCustomers(custs);

        // Auto open invoice if highlighted by search query parameter
        if (highlightId) {
          const match = cleanedInvs.find((i) => i.id === highlightId);
          if (match) setSelectedInvoice(match);
        }
      } catch (err) {
        console.error("Failed to load invoices", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [highlightId]);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const invs = await getInvoices();
      setInvoices(invs.map((i: any) => ({
        ...i,
        date: new Date(i.date),
        dueDate: new Date(i.dueDate),
        payments: i.payments.map((p: any) => ({ ...p, date: new Date(p.date) })),
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Record Payment Action
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    if (paymentAmount <= 0) {
      alert("Payment amount must be greater than zero.");
      return;
    }
    if (paymentAmount > selectedInvoice.balanceDue) {
      alert("Payment cannot exceed the outstanding balance.");
      return;
    }

    setActionLoading(true);
    try {
      await addInvoicePayment(selectedInvoice.id, {
        amount: paymentAmount,
        paymentMethod,
        referenceNo: paymentRef,
      });
      alert("Payment recorded successfully!");
      setShowPaymentModal(false);
      setPaymentAmount(0);
      setPaymentRef("");
      
      // Refresh list
      await handleRefresh();
      // Close invoice detail to prevent stale state
      setSelectedInvoice(null);
    } catch (err: any) {
      alert(err.message || "Failed to record payment.");
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel Invoice Action
  const handleCancelInvoice = async () => {
    if (!selectedInvoice) return;
    if (!confirm(`Are you sure you want to CANCEL Invoice ${selectedInvoice.invoiceNumber}? This will restock all sold products and revert financial balances.`)) return;

    setActionLoading(true);
    try {
      await cancelInvoice(selectedInvoice.id);
      alert("Invoice cancelled successfully!");
      await handleRefresh();
      setSelectedInvoice(null);
    } catch (err: any) {
      alert(err.message || "Failed to cancel invoice.");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Format currency
  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val);
  };

  // Filters application
  const filteredInvoices = invoices.filter((inv) => {
    const matchesStatus = filterStatus === "ALL" || inv.status === filterStatus;
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.customer.companyName && inv.customer.companyName.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Printable Invoice Container (ONLY visible when page is printed) */}
      {selectedInvoice && (
        <div className="print-only hidden print:block print-container font-sans bg-white text-black p-8 max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-start border-b pb-6">
            <div>
              <h1 className="text-xl font-bold text-slate-800 uppercase tracking-wider">SALES INVOICE</h1>
              <p className="text-sm font-semibold text-slate-900 mt-1">{selectedInvoice.invoiceNumber}</p>
              <p className="text-xs text-slate-500 mt-1">
                Date: {selectedInvoice.date.toLocaleDateString()} | Due: {selectedInvoice.dueDate.toLocaleDateString()}
              </p>
            </div>
            <div className="text-right text-xs">
              <h2 className="font-bold text-sm text-slate-800">Apex Solutions Pvt Ltd</h2>
              <p className="text-slate-500 mt-1">Plot 42, Sector 18, Udyog Vihar,</p>
              <p className="text-slate-500">Gurugram, Haryana - 122015</p>
              <p className="text-slate-500">GSTIN: 06AAAAA1111A1Z1</p>
            </div>
          </div>

          {/* Billing Info */}
          <div className="grid grid-cols-2 gap-6 my-6 text-xs border-b pb-6">
            <div>
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Billed To</span>
              <p className="font-bold text-slate-850 mt-1">{selectedInvoice.customer.name}</p>
              {selectedInvoice.customer.companyName && <p className="text-slate-650">{selectedInvoice.customer.companyName}</p>}
              <p className="text-slate-500 mt-1">{selectedInvoice.customer.address || "N/A"}</p>
              <p className="text-slate-500">Phone: {selectedInvoice.customer.phone}</p>
              {selectedInvoice.customer.taxNumber && <p className="text-slate-650 font-semibold">GSTIN: {selectedInvoice.customer.taxNumber}</p>}
            </div>
            <div className="text-right">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment Details</span>
              <p className="font-semibold text-slate-700 mt-1">Method: {selectedInvoice.paymentMethod || "N/A"}</p>
              <p className="text-slate-500">Amount Paid: {formatRupee(selectedInvoice.amountPaid)}</p>
              <p className="font-bold text-slate-800 text-sm mt-1">Balance Due: {formatRupee(selectedInvoice.balanceDue)}</p>
              <span className={`mt-2 inline-block px-3 py-1 rounded text-[10px] font-bold ${
                selectedInvoice.status === "PAID" ? "bg-emerald-50 text-emerald-700" :
                selectedInvoice.status === "PARTIALLY_PAID" ? "bg-indigo-50 text-indigo-700" :
                selectedInvoice.status === "OVERDUE" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
              }`}>
                {selectedInvoice.status}
              </span>
            </div>
          </div>

          {/* Products Table */}
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 font-semibold">
                <th className="p-3">Product / Service Description</th>
                <th className="p-3 text-right">Unit Price</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Disc</th>
                <th className="p-3 text-right">Tax (GST)</th>
                <th className="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {selectedInvoice.items.map((item: any) => (
                <tr key={item.id} className="border-b">
                  <td className="p-3 font-medium text-slate-800">{item.productName}</td>
                  <td className="p-3 text-right">{formatRupee(item.unitPrice)}</td>
                  <td className="p-3 text-center">{item.quantity}</td>
                  <td className="p-3 text-right">{formatRupee(item.discount)}</td>
                  <td className="p-3 text-right">{item.tax}%</td>
                  <td className="p-3 text-right font-medium text-slate-800">{formatRupee(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Summary */}
          <div className="flex justify-end mt-6">
            <div className="w-64 text-xs space-y-1.5 border-t pt-4">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal:</span>
                <span>{formatRupee(selectedInvoice.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax (GST Output):</span>
                <span>{formatRupee(selectedInvoice.tax)}</span>
              </div>
              {selectedInvoice.discount > 0 && (
                <div className="flex justify-between text-rose-600 font-medium">
                  <span>General Discount:</span>
                  <span>-{formatRupee(selectedInvoice.discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-slate-900 border-t pt-2 text-sm">
                <span>Grand Total:</span>
                <span>{formatRupee(selectedInvoice.total)}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 text-[10px] text-slate-400 border-t pt-6 text-center">
            <p>Thank you for your business! This is a system-generated invoice.</p>
            <p className="mt-1 font-semibold">Apex Solutions Pvt Ltd | Gurugram, India</p>
          </div>
        </div>
      )}

      {/* Screen Interface Dashboard Layout */}
      <div className="no-print space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Billing & Invoices</h1>
            <p className="text-slate-500 text-xs mt-1">Manage sales, generate invoices, record settlements, and print receipts</p>
          </div>

          <Link
            href="/dashboard/billing/new"
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
          >
            <Plus size={16} />
            <span>Create Invoice</span>
          </Link>
        </div>

        {/* Filter Toolbar */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by invoice #, customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto overflow-x-auto">
            {["ALL", "PAID", "PARTIALLY_PAID", "UNPAID", "OVERDUE", "CANCELLED", "DRAFT"].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  filterStatus === status
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {status.replace("_", " ")}
              </button>
            ))}
          </div>
        </section>

        {/* Main Invoices Table list */}
        {loading ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
            <Loader2Icon className="animate-spin mr-2 text-indigo-600" /> Loading billing database...
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
            <Receipt size={36} className="text-slate-300" />
            <span>No invoices found.</span>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="p-4">Invoice #</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Billing Date</th>
                    <th className="p-4 text-right">Total Amount</th>
                    <th className="p-4 text-right">Balance Due</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className={`hover:bg-slate-50/50 cursor-pointer ${
                        highlightId === inv.id ? "bg-indigo-50/30" : ""
                      }`}
                      onClick={() => setSelectedInvoice(inv)}
                    >
                      <td className="p-4 font-semibold text-slate-900">{inv.invoiceNumber}</td>
                      <td className="p-4">
                        <span className="block font-medium text-slate-800">{inv.customer.name}</span>
                        {inv.customer.companyName && (
                          <span className="block text-[10px] text-slate-400">{inv.customer.companyName}</span>
                        )}
                      </td>
                      <td className="p-4 text-slate-500">{inv.date.toLocaleDateString()}</td>
                      <td className="p-4 text-right font-medium text-slate-900">{formatRupee(inv.total)}</td>
                      <td className="p-4 text-right font-bold text-slate-800">
                        {inv.balanceDue > 0 ? formatRupee(inv.balanceDue) : "—"}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          inv.status === "PAID" ? "bg-emerald-50 text-emerald-700" :
                          inv.status === "PARTIALLY_PAID" ? "bg-indigo-50 text-indigo-700" :
                          inv.status === "OVERDUE" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="text-slate-400 hover:text-slate-900 p-1 bg-slate-50 hover:bg-slate-100 rounded transition-colors"
                          title="View Invoice Detail"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Invoice Detail Modal / Drawer overlay */}
        {selectedInvoice && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-end z-50 transition-opacity">
            <div className="bg-white w-full max-w-2xl h-screen flex flex-col shadow-2xl relative animate-slide-left">
              {/* Header */}
              <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">{selectedInvoice.invoiceNumber}</h3>
                  <p className="text-[10px] text-slate-400">Detailed Billing Invoice Overview</p>
                </div>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-150 rounded"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Scrollable details Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Branch settings logo */}
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase">
                      Invoice Data
                    </span>
                    <p className="text-xs text-slate-400 mt-1">Logged: {selectedInvoice.date.toLocaleDateString()}</p>
                    <p className="text-xs text-slate-400">Due: {selectedInvoice.dueDate.toLocaleDateString()}</p>
                  </div>
                  <div className="text-right text-xs">
                    <h4 className="font-semibold text-slate-800">Apex Solutions</h4>
                    <p className="text-[10px] text-slate-400">Gurugram, Haryana</p>
                  </div>
                </div>

                {/* Customer CRM section */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Customer Profile</span>
                    <p className="font-bold text-slate-800">{selectedInvoice.customer.name}</p>
                    {selectedInvoice.customer.companyName && <p className="text-slate-500">{selectedInvoice.customer.companyName}</p>}
                    <p className="text-slate-400">{selectedInvoice.customer.phone}</p>
                    {selectedInvoice.customer.taxNumber && <p className="text-indigo-600 font-semibold">GSTIN: {selectedInvoice.customer.taxNumber}</p>}
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 uppercase">Payment Info</span>
                      <p className="font-semibold text-slate-700 mt-1">Total: {formatRupee(selectedInvoice.total)}</p>
                      <p className="text-emerald-600 font-medium">Paid: {formatRupee(selectedInvoice.amountPaid)}</p>
                    </div>
                    <div className="border-t pt-1 mt-1 flex justify-between items-center">
                      <span className="font-bold text-slate-900">Due: {formatRupee(selectedInvoice.balanceDue)}</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        selectedInvoice.status === "PAID" ? "bg-emerald-50 text-emerald-700" :
                        selectedInvoice.status === "PARTIALLY_PAID" ? "bg-indigo-50 text-indigo-700" :
                        selectedInvoice.status === "OVERDUE" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                      }`}>
                        {selectedInvoice.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Items grid */}
                <div className="space-y-2">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Line Items</span>
                  <div className="border border-slate-150 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-150 font-semibold text-slate-600">
                        <tr>
                          <th className="p-3">Product Name</th>
                          <th className="p-3 text-right">Price</th>
                          <th className="p-3 text-center">Qty</th>
                          <th className="p-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedInvoice.items.map((item: any) => (
                          <tr key={item.id}>
                            <td className="p-3 font-medium text-slate-800">{item.productName}</td>
                            <td className="p-3 text-right">{formatRupee(item.unitPrice)}</td>
                            <td className="p-3 text-center">{item.quantity}</td>
                            <td className="p-3 text-right font-medium text-slate-800">{formatRupee(item.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Subtotals block */}
                <div className="flex justify-end">
                  <div className="w-60 text-xs space-y-1.5 pt-2">
                    <div className="flex justify-between text-slate-500">
                      <span>Subtotal:</span>
                      <span>{formatRupee(selectedInvoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>GST Tax (18% Output):</span>
                      <span>{formatRupee(selectedInvoice.tax)}</span>
                    </div>
                    {selectedInvoice.discount > 0 && (
                      <div className="flex justify-between text-rose-600">
                        <span>Discount Reverted:</span>
                        <span>-{formatRupee(selectedInvoice.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-slate-900 border-t pt-2 text-sm">
                      <span>Grand Total:</span>
                      <span>{formatRupee(selectedInvoice.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Payments History log */}
                {selectedInvoice.payments.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-4">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Settlement Logs</span>
                    <div className="space-y-2 text-xs">
                      {selectedInvoice.payments.map((p: any) => (
                        <div key={p.id} className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg flex justify-between items-center">
                          <div>
                            <span className="block font-semibold text-slate-700">₹{p.amount.toLocaleString()}</span>
                            <span className="block text-[10px] text-slate-400">Method: {p.paymentMethod} | {p.date.toLocaleDateString()}</span>
                          </div>
                          {p.referenceNo && <span className="text-[10px] font-mono text-slate-500">{p.referenceNo}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons footer */}
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2 justify-end">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors"
                >
                  <Printer size={14} />
                  <span>Print Receipt</span>
                </button>

                {selectedInvoice.status !== "PAID" && selectedInvoice.status !== "CANCELLED" && (
                  <button
                    onClick={() => {
                      setPaymentAmount(selectedInvoice.balanceDue);
                      setShowPaymentModal(true);
                    }}
                    className="flex items-center gap-1 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                  >
                    <CreditCard size={14} />
                    <span>Record Payment</span>
                  </button>
                )}

                {selectedInvoice.status !== "CANCELLED" && (
                  <button
                    onClick={handleCancelInvoice}
                    disabled={actionLoading}
                    className="flex items-center gap-1 px-3.5 py-2 bg-rose-50 border border-rose-100 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    <Ban size={14} />
                    <span>Cancel Invoice</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Record Payment Dialog Popup */}
        {showPaymentModal && selectedInvoice && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[60]">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-scale-up">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Record Customer Payment</h4>
                <p className="text-slate-400 text-[10px]">Add settlement to Invoice {selectedInvoice.invoiceNumber}</p>
              </div>

              <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600">Outstanding Balance</label>
                  <span className="block text-sm font-bold text-slate-800 mt-1">{formatRupee(selectedInvoice.balanceDue)}</span>
                </div>

                <div>
                  <label htmlFor="amount" className="block font-semibold text-slate-600">Amount Paid (₹)</label>
                  <input
                    id="amount"
                    type="number"
                    value={paymentAmount}
                    max={selectedInvoice.balanceDue}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="method" className="block font-semibold text-slate-600">Payment Mode</label>
                  <select
                    id="method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="UPI">UPI (GPay / PhonePe)</option>
                    <option value="CASH">Cash on Hand</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="CARD">Debit/Credit Card</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ref" className="block font-semibold text-slate-600">Reference No. / TXN ID</label>
                  <input
                    id="ref"
                    type="text"
                    placeholder="e.g. UTR128910 or Cheque #1002"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                  >
                    {actionLoading ? "Saving..." : "Save Payment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Loader2Icon(props: any) {
  return <Loader2 size={16} {...props} />;
}
