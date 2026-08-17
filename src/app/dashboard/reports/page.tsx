"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  Search,
  Printer,
  Download,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowRight,
  Loader2
} from "lucide-react";
import { getInvoices, getPurchases, getExpenses, getProducts } from "@/app/actions/erp";

export default function ReportsPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Date Filters
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
  
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);

  const loadData = async () => {
    setLoading(true);
    try {
      const [invs, purs, exps, prods] = await Promise.all([
        getInvoices(),
        getPurchases(),
        getExpenses(),
        getProducts()
      ]);

      const start = new Date(startDate);
      start.setHours(0,0,0,0);
      const end = new Date(endDate);
      end.setHours(23,59,59,999);

      // Filter local lists by date range
      const cleanInvs = invs
        .map((i: any) => ({ ...i, date: new Date(i.date) }))
        .filter((i) => i.date >= start && i.date <= end && i.status !== "CANCELLED");

      const cleanPurs = purs
        .map((p: any) => ({ ...p, date: new Date(p.date) }))
        .filter((p) => p.date >= start && p.date <= end && p.status !== "CANCELLED");

      const cleanExps = exps
        .map((e: any) => ({ ...e, date: new Date(e.date) }))
        .filter((e) => e.date >= start && e.date <= end);

      setInvoices(cleanInvs);
      setPurchases(cleanPurs);
      setExpenses(cleanExps);
      setProducts(prods);
    } catch (err) {
      console.error("Failed to compile financial reports", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [startDate, endDate]);

  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val);
  };

  // Financial calculations
  const totalSales = invoices.reduce((sum, i) => sum + i.total, 0);
  const totalPurchases = purchases.reduce((sum, p) => sum + p.total, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const grossProfit = totalSales - totalPurchases;
  const netProfit = totalSales - totalPurchases - totalExpenses;

  const stockValuation = products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0);
  const stockQtyTotal = products.reduce((sum, p) => sum + p.quantity, 0);

  // CSV Exporter for Profit & Loss
  const handleExportPL = () => {
    const headers = ["Financial Metrics Summary", "Values (₹)"];
    const rows = [
      headers.join(","),
      `"Report Period","${startDate} to ${endDate}"`,
      `"Total Sales Invoices Billed (A)","${totalSales}"`,
      `"Total Inventory Purchases (B)","${totalPurchases}"`,
      `"Gross Trading Margin (A - B)","${grossProfit}"`,
      `"Total Operating Expenses (C)","${totalExpenses}"`,
      `"Net Operating Profit (A - B - C)","${netProfit}"`,
      `"Live Stock Valuation Asset","${stockValuation}"`
    ];

    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `ERP_Financial_Report_${startDate}_to_${endDate}.csv`);
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header and export buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reports & Business Analytics</h1>
          <p className="text-slate-500 text-xs mt-1">Review trading margin parameters, tax inputs, and operational cost balances</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>

          <button
            onClick={handleExportPL}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-650 hover:bg-indigo-750 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Date Filter Selection row */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 no-print text-xs">
        <h3 className="font-bold text-slate-700">Filter Analysis Range</h3>
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="font-semibold text-slate-500">From Date:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800"
            />
          </div>
          <ArrowRight size={14} className="text-slate-400 hidden sm:block" />
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="font-semibold text-slate-500">To Date:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800"
            />
          </div>
          <button
            onClick={loadData}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold text-slate-700 ml-auto sm:ml-0"
          >
            Apply Dates
          </button>
        </div>
      </section>

      {/* Loading */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Compiling reports data...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profit & Loss Grid sheet */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 print-container print:border-none print:shadow-none">
            <div className="border-b pb-4">
              <h3 className="font-bold text-slate-800 text-sm">Profit & Loss Statement (P&L)</h3>
              <p className="text-[10px] text-slate-400 mt-1">Summary of revenues, procurement costs, and operating expenses</p>
              <p className="text-[10px] text-slate-400 font-semibold">Report Period: {startDate} to {endDate}</p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="font-medium text-slate-700">Gross Sales Revenue (Invoiced)</span>
                <span className="font-bold text-slate-900">{formatRupee(totalSales)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b pl-4 text-slate-500">
                <span>(-) Less: General Sales Discounts</span>
                <span>{formatRupee(invoices.reduce((s, i) => s + i.discount, 0))}</span>
              </div>

              <div className="flex justify-between items-center py-2 border-b mt-2">
                <span className="font-medium text-slate-700">(-) Cost of Goods Sold (Procurement Purchases)</span>
                <span className="font-bold text-slate-900">({formatRupee(totalPurchases)})</span>
              </div>

              <div className="flex justify-between items-center py-2 border-b bg-slate-50/50 px-2 font-semibold">
                <span className="text-slate-850">Gross Trading Profit Margin</span>
                <span className={grossProfit >= 0 ? "text-emerald-700" : "text-rose-700"}>
                  {formatRupee(grossProfit)}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b mt-2">
                <span className="font-medium text-slate-700">(-) Operating Expenditures (OPEX)</span>
                <span className="font-bold text-slate-900">({formatRupee(totalExpenses)})</span>
              </div>
              {expenses.map((expCategory) => {
                // Group expenses locally
                return null;
              })}

              <div className="flex justify-between items-center py-3 border-t-2 border-double border-slate-350 bg-slate-100/50 px-3 text-sm font-bold mt-4 rounded-xl">
                <span className="text-slate-900 uppercase">Net Operating Profit / Loss</span>
                <span className={netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}>
                  {formatRupee(netProfit)}
                </span>
              </div>
            </div>
          </div>

          {/* Stock asset details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 no-print text-xs">
            <div className="border-b pb-4">
              <h3 className="font-bold text-slate-800 text-sm">Inventory Asset Valuation</h3>
              <p className="text-[10px] text-slate-400">Current live sheet value of stocked warehouse goods</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 border rounded-xl">
                <span className="block text-[10px] text-slate-400 font-semibold uppercase">Cumulative Items Qty</span>
                <span className="block text-lg font-bold text-slate-800 mt-1">{stockQtyTotal} Units</span>
              </div>
              <div className="p-3 bg-slate-50 border rounded-xl">
                <span className="block text-[10px] text-slate-400 font-semibold uppercase">Total Asset Valuation (Cost)</span>
                <span className="block text-lg font-bold text-slate-800 mt-1">{formatRupee(stockValuation)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
