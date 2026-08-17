"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trash2, Plus, Calculator, Loader2 } from "lucide-react";
import { getCustomers, getProducts, createInvoice } from "@/app/actions/erp";

interface InvoiceItemRow {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number; // GST rate
  stockQty: number; // For validation
  unit: string;
}

export default function NewInvoicePage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [customerId, setCustomerId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [generalDiscount, setGeneralDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [notes, setNotes] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");

  const [items, setItems] = useState<InvoiceItemRow[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Fetch active branch and initial data
  useEffect(() => {
    async function loadData() {
      try {
        const [custs, prods] = await Promise.all([getCustomers(), getProducts()]);
        setCustomers(custs);
        setProducts(prods);

        // Load active branch ID
        const savedBranchId = localStorage.getItem("erp_active_branch_id");
        if (savedBranchId) {
          setActiveBranchId(savedBranchId);
        } else {
          // If no branch, redirect to dashboard settings
          alert("Please select a branch first in the dashboard header.");
          router.push("/dashboard");
        }
      } catch (err) {
        console.error("New invoice data load failed", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [router]);

  // Handle adding an item row
  const handleAddItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        productId: "",
        productName: "",
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        tax: 18, // 18% standard GST
        stockQty: 0,
        unit: "pcs",
      },
    ]);
  };

  // Handle row content update
  const handleRowChange = (index: number, field: keyof InvoiceItemRow, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      const row = { ...updated[index] };

      if (field === "productId") {
        const prodId = value as string;
        const prod = products.find((p) => p.id === prodId);
        if (prod) {
          row.productId = prodId;
          row.productName = prod.name;
          row.unitPrice = prod.sellingPrice;
          row.stockQty = prod.quantity;
          row.unit = prod.unit;
          row.tax = prod.tax || 18;
        }
      } else if (field === "quantity") {
        const qty = Number(value);
        row.quantity = qty;
        if (qty > row.stockQty) {
          alert(`Warning: Requested quantity (${qty}) exceeds remaining stock (${row.stockQty}).`);
        }
      } else if (field === "unitPrice") {
        row.unitPrice = Number(value);
      } else if (field === "discount") {
        row.discount = Number(value);
      } else if (field === "tax") {
        row.tax = Number(value);
      }

      updated[index] = row;
      return updated;
    });
  };

  // Delete row
  const handleDeleteRow = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Calculations
  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  };

  const calculateTax = () => {
    return items.reduce((sum, item) => {
      const rowSub = item.quantity * item.unitPrice;
      const taxable = rowSub - item.discount;
      return sum + taxable * (item.tax / 100);
    }, 0);
  };

  const calculateGrandTotal = () => {
    const sub = calculateSubtotal();
    const tax = calculateTax();
    return sub + tax - generalDiscount;
  };

  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      alert("Please select a customer.");
      return;
    }
    if (items.length === 0) {
      alert("Please add at least one invoice item.");
      return;
    }

    // Basic validation check for empty product selects or stock levels
    for (const item of items) {
      if (!item.productId) {
        alert("Please specify product for all invoice item rows.");
        return;
      }
      if (item.quantity > item.stockQty) {
        alert(`Cannot complete invoice. '${item.productName}' has insufficient stock. remaining: ${item.stockQty}`);
        return;
      }
    }

    setSubmitLoading(true);
    try {
      await createInvoice({
        customerId,
        date: new Date(date),
        dueDate: new Date(dueDate),
        discount: generalDiscount,
        paymentMethod,
        notes,
        branchId: activeBranchId,
        items: items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          tax: item.tax,
        })),
        amountPaid,
      });

      alert("Invoice created successfully!");
      router.refresh();
      router.push("/dashboard/billing");
    } catch (err: any) {
      alert(err.message || "Failed to create invoice.");
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-xs text-slate-400">
        <Loader2 className="animate-spin mr-2 text-indigo-500" /> Preparing creator panel...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/billing"
          className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 bg-white text-slate-600 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Sales Invoice</h1>
          <p className="text-slate-500 text-xs mt-1">Bill products and adjust inventory stock</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
        {/* Main Details and Items list */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Billing Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="customer" className="block font-semibold text-slate-600">Select Customer</label>
                <select
                  id="customer"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-500"
                  required
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.companyName ? `(${c.companyName})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="invoice-date" className="block font-semibold text-slate-600">Invoice Date</label>
                <input
                  id="invoice-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="due-date" className="block font-semibold text-slate-600">Due Date</label>
                <input
                  id="due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
            </div>
          </section>

          {/* Items selection grid */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-slate-700">Invoice Line Items</h3>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-semibold"
              >
                <Plus size={14} />
                <span>Add Item</span>
              </button>
            </div>

            {items.length === 0 ? (
              <div className="h-40 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-1.5">
                <span>No items added. Click 'Add Item' to start building.</span>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="flex flex-col sm:flex-row gap-3 items-end bg-slate-50 p-4 border border-slate-100 rounded-xl relative"
                  >
                    <div className="flex-1 min-w-[200px] w-full">
                      <label className="block font-semibold text-slate-600">Product</label>
                      <select
                        value={item.productId}
                        onChange={(e) => handleRowChange(index, "productId", e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-500"
                        required
                      >
                        <option value="">-- Choose Product --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku}) — Stock: {p.quantity} {p.unit}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="w-full sm:w-20">
                      <label className="block font-semibold text-slate-600">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleRowChange(index, "quantity", e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>

                    <div className="w-full sm:w-28">
                      <label className="block font-semibold text-slate-600">Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) => handleRowChange(index, "unitPrice", e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>

                    <div className="w-full sm:w-20">
                      <label className="block font-semibold text-slate-600">Disc (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={item.discount}
                        onChange={(e) => handleRowChange(index, "discount", e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="w-full sm:w-20">
                      <label className="block font-semibold text-slate-600">GST %</label>
                      <input
                        type="number"
                        min="0"
                        value={item.tax}
                        onChange={(e) => handleRowChange(index, "tax", e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteRow(index)}
                      className="p-2 border border-slate-200 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors self-end"
                      title="Remove Row"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar calculations panel */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1">
              <Calculator size={15} className="text-indigo-600" />
              <span>Calculation Summary</span>
            </h3>

            <div className="space-y-3 pt-2">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal Value:</span>
                <span>{formatRupee(calculateSubtotal())}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax Output (GST):</span>
                <span>{formatRupee(calculateTax())}</span>
              </div>

              <div className="pt-2 border-t">
                <label htmlFor="gen-discount" className="block font-semibold text-slate-600">Flat General Discount (₹)</label>
                <input
                  id="gen-discount"
                  type="number"
                  min="0"
                  value={generalDiscount}
                  onChange={(e) => setGeneralDiscount(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-between font-bold text-slate-900 border-t pt-2 text-sm">
                <span>Grand Total:</span>
                <span>{formatRupee(calculateGrandTotal())}</span>
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Initial Settlement</h3>

            <div className="space-y-4">
              <div>
                <label htmlFor="amount-paid" className="block font-semibold text-slate-600">Amount Paid Now (₹)</label>
                <input
                  id="amount-paid"
                  type="number"
                  min="0"
                  max={calculateGrandTotal()}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              {amountPaid > 0 && (
                <div>
                  <label htmlFor="payment-method" className="block font-semibold text-slate-600">Payment Mode</label>
                  <select
                    id="payment-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="UPI">UPI (GPay / PayTM)</option>
                    <option value="CASH">Cash on Hand</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="CARD">Debit/Credit Card</option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="notes" className="block font-semibold text-slate-600">Customer Terms / Notes</label>
                <textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notes shown on invoice footer..."
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 h-20 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitLoading}
                className="w-full flex justify-center items-center py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md shadow-indigo-150 transition-all disabled:opacity-50"
              >
                {submitLoading ? (
                  <Loader2 className="animate-spin text-white mr-2" size={16} />
                ) : (
                  "Create & Dispatch Invoice"
                )}
              </button>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
