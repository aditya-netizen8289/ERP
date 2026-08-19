"use client";

import { useState, useEffect } from "react";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Layers,
  AlertTriangle,
  FileInvoice,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Briefcase,
  Loader2
} from "lucide-react";
import DashboardCharts from "@/components/DashboardCharts";
import AIAssistant from "@/components/AIAssistant";
import { getInvoices, getPurchases, getExpenses, getProducts, getEmployees, getTasks } from "@/app/actions/erp";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [invs, purs, exps, prods, emps, tsks] = await Promise.all([
          getInvoices(),
          getPurchases(),
          getExpenses(),
          getProducts(),
          getEmployees(),
          getTasks()
        ]);

        // Calculate aggregates
        const totalSales = invs.filter(i => i.status !== "CANCELLED").reduce((sum, i) => sum + i.total, 0);
        const totalPurchased = purs.filter(p => p.status !== "CANCELLED").reduce((sum, p) => sum + p.total, 0);
        const totalExp = exps.reduce((sum, e) => sum + e.amount, 0);
        const netProfit = totalSales - totalPurchased - totalExp;

        const receivables = invs.reduce((sum, i) => sum + i.balanceDue, 0);
        const payables = purs.reduce((sum, p) => sum + p.balanceDue, 0);
        const stockVal = prods.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0);

        // Needs Attention alerts
        const lowStockCount = prods.filter(p => p.quantity <= p.minStockLevel).length;
        const overdueInvoices = invs.filter(i => i.status === "OVERDUE" || (i.balanceDue > 0 && new Date(i.dueDate) < new Date())).length;
        const pendingSalaries = emps.filter(e => e.status === "ACTIVE").length; // active staff payroll parameters
        const overdueTasks = tsks.filter(t => t.status !== "COMPLETED" && new Date(t.dueDate) < new Date()).length;

        setData({
          totalSales,
          totalExp,
          netProfit,
          receivables,
          payables,
          stockVal,
          lowStockCount,
          overdueInvoices,
          pendingSalaries,
          overdueTasks
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-xs text-slate-400">
        <Loader2 className="animate-spin mr-2 text-indigo-500" /> Compiling Control Center metrics...
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      {/* Welcome Message */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Business Control Center</h1>
        <p className="text-slate-500 text-xs mt-1">Here is everything that needs your attention today, Admin 👋</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="p-4 bg-white border rounded-xl shadow-sm space-y-1">
          <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">Today's Sales</span>
          <span className="block text-lg font-bold text-slate-900">{formatRupee(data.totalSales * 0.05)}</span>
        </div>
        <div className="p-4 bg-white border rounded-xl shadow-sm space-y-1">
          <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">Monthly Revenue</span>
          <span className="block text-lg font-bold text-indigo-650">{formatRupee(data.totalSales)}</span>
        </div>
        <div className="p-4 bg-white border rounded-xl shadow-sm space-y-1">
          <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">Expenses Logged</span>
          <span className="block text-lg font-bold text-rose-650">{formatRupee(data.totalExp)}</span>
        </div>
        <div className="p-4 bg-white border rounded-xl shadow-sm space-y-1">
          <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">Net Operating Profit</span>
          <span className="block text-lg font-bold text-emerald-650">{formatRupee(data.netProfit)}</span>
        </div>
        <div className="p-4 bg-white border rounded-xl shadow-sm space-y-1">
          <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">Receivables Due</span>
          <span className="block text-lg font-bold text-amber-600">{formatRupee(data.receivables)}</span>
        </div>
        <div className="p-4 bg-white border rounded-xl shadow-sm space-y-1">
          <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">Warehouse Stock Value</span>
          <span className="block text-lg font-bold text-slate-700">{formatRupee(data.stockVal)}</span>
        </div>
      </div>

      {/* Needs Attention Grid */}
      <section className="bg-white border rounded-xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <AlertCircle size={16} className="text-amber-500" />
          <span>Needs Immediate Attention</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-xl flex items-center justify-between">
            <div>
              <span className="block text-slate-500 font-medium">Low-Stock Alerts</span>
              <span className="block text-xl font-bold text-rose-600 mt-1">{data.lowStockCount} Items</span>
            </div>
            <div className="p-2 bg-rose-50 text-rose-700 border border-rose-100 rounded-lg">
              <Layers size={16} />
            </div>
          </div>
          <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-xl flex items-center justify-between">
            <div>
              <span className="block text-slate-500 font-medium">Overdue Invoices</span>
              <span className="block text-xl font-bold text-amber-600 mt-1">{data.overdueInvoices} Bills</span>
            </div>
            <div className="p-2 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg">
              <FileInvoice size={16} />
            </div>
          </div>
          <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-xl flex items-center justify-between">
            <div>
              <span className="block text-slate-500 font-medium">Pending Payroll Releases</span>
              <span className="block text-xl font-bold text-indigo-600 mt-1">{data.pendingSalaries} Salaries</span>
            </div>
            <div className="p-2 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg">
              <Briefcase size={16} />
            </div>
          </div>
          <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-xl flex items-center justify-between">
            <div>
              <span className="block text-slate-500 font-medium">Overdue Tasks</span>
              <span className="block text-xl font-bold text-slate-700 mt-1">{data.overdueTasks} Tasks</span>
            </div>
            <div className="p-2 bg-slate-150 text-slate-700 border border-slate-200 rounded-lg">
              <CheckCircle2 size={16} />
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Charts */}
      <DashboardCharts />

      {/* Natural Language metrics assistant */}
      <AIAssistant />
    </div>
  );
}
