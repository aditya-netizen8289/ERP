"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Users,
  AlertTriangle,
  Layers,
  Banknote,
  DollarSign,
  PlusCircle,
  FileText,
  UserPlus,
  Briefcase,
  AlertOctagon,
  Eye,
  EyeOff,
  SlidersHorizontal,
  FolderMinus,
  Sparkles,
  ClipboardList
} from "lucide-react";
import DashboardCharts from "@/components/DashboardCharts";

interface DashboardGridProps {
  stats: {
    totalSales: number;
    todaySales: number;
    monthlySales: number;
    totalPurchases: number;
    outstandingReceivables: number;
    totalExpenses: number;
    totalEmployees: number;
    employeesPresent: number;
    lowStockCount: number;
    stockValuation: number;
    pendingSalaries: number;
    netProfit: number;
  };
  chartSalesData: { name: string; sales: number; profit: number }[];
  chartExpenseData: { name: string; value: number }[];
  recentInvoices: any[];
  recentPayments: any[];
  lowStockItems: any[];
  pendingTasks: any[];
  pendingSalariesList: any[];
}

export default function DashboardGrid({
  stats,
  chartSalesData,
  chartExpenseData,
  recentInvoices,
  recentPayments,
  lowStockItems,
  pendingTasks,
  pendingSalariesList,
}: DashboardGridProps) {
  // Widget customization states
  const [showConfig, setShowConfig] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState<Record<string, boolean>>({
    revenue: true,
    expenses: true,
    profit: true,
    sales: true,
    purchases: true,
    employees: true,
    inventory: true,
    receivables: true,
    payables: true,
  });

  useEffect(() => {
    const saved = localStorage.getItem("erp_dashboard_widgets");
    if (saved) {
      try {
        setVisibleWidgets(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const toggleWidget = (key: string) => {
    const updated = { ...visibleWidgets, [key]: !visibleWidgets[key] };
    setVisibleWidgets(updated);
    localStorage.setItem("erp_dashboard_widgets", JSON.stringify(updated));
  };

  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const widgetCards = [
    {
      key: "revenue",
      title: "Net Revenue",
      value: formatRupee(stats.totalSales),
      subtitle: "Gross invoices billed",
      icon: DollarSign,
      color: "bg-indigo-50 text-indigo-700 border-indigo-100",
    },
    {
      key: "expenses",
      title: "Total Expenses",
      value: formatRupee(stats.totalExpenses),
      subtitle: "Operational disbursements",
      icon: TrendingDown,
      color: "bg-rose-50 text-rose-700 border-rose-100",
    },
    {
      key: "profit",
      title: "Net Profit",
      value: formatRupee(stats.netProfit),
      subtitle: "Sales - Purchases - Expenses",
      icon: TrendingUp,
      color: stats.netProfit >= 0 ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-red-50 text-red-700 border-red-100",
    },
    {
      key: "sales",
      title: "Today's Billings",
      value: formatRupee(stats.todaySales),
      subtitle: "Sales invoices logged today",
      icon: FileText,
      color: "bg-slate-50 text-slate-700 border-slate-200",
    },
    {
      key: "purchases",
      title: "Purchases Value",
      value: formatRupee(stats.totalPurchases),
      subtitle: "Inventory supplies restocked",
      icon: ShoppingCartIcon,
      color: "bg-slate-50 text-slate-700 border-slate-200",
    },
    {
      key: "employees",
      title: "Staff Count",
      value: `${stats.totalEmployees} Active`,
      subtitle: `${stats.employeesPresent} present in office today`,
      icon: Users,
      color: "bg-cyan-50 text-cyan-700 border-cyan-100",
    },
    {
      key: "inventory",
      title: "Inventory Stock",
      value: formatRupee(stats.stockValuation),
      subtitle: `${stats.lowStockCount} items low / out of stock`,
      icon: Layers,
      color: stats.lowStockCount > 0 ? "bg-amber-50 text-amber-700 border-amber-100" : "bg-slate-50 text-slate-700 border-slate-200",
    },
    {
      key: "receivables",
      title: "Outstanding Receivables",
      value: formatRupee(stats.outstandingReceivables),
      subtitle: "Customer unpaid balance due",
      icon: Banknote,
      color: "bg-amber-50 text-amber-700 border-amber-100",
    },
    {
      key: "payables",
      title: "Pending Payables",
      value: formatRupee(stats.pendingSalaries), // Includes pending payroll
      subtitle: "Salary payroll liabilities",
      icon: AlertOctagon,
      color: "bg-rose-50 text-rose-700 border-rose-100",
    },
  ];

  function ShoppingCartIcon(props: any) {
    return <TrendingDown {...props} />;
  }

  return (
    <div className="space-y-8">
      {/* Header bar with customization toggle */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Main ERP Dashboard</h1>
          <p className="text-slate-500 text-xs mt-1">Real-time metrics, accounts status, and operational actions</p>
        </div>

        <button
          onClick={() => setShowConfig(!showConfig)}
          className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
        >
          <SlidersHorizontal size={14} />
          <span>Customize Widgets</span>
        </button>
      </div>

      {/* Widget customization drawer */}
      {showConfig && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Configure Dashboard Cards</span>
            <button onClick={() => setShowConfig(false)} className="text-indigo-600 hover:underline text-xs font-semibold">Done</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {Object.keys(visibleWidgets).map((widgetKey) => {
              const card = widgetCards.find((c) => c.key === widgetKey);
              if (!card) return null;
              const isVisible = visibleWidgets[widgetKey];
              return (
                <button
                  key={widgetKey}
                  onClick={() => toggleWidget(widgetKey)}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border text-left text-xs transition-colors ${
                    isVisible ? "bg-slate-50 border-slate-300 font-medium" : "bg-white border-slate-100 text-slate-400"
                  }`}
                >
                  {isVisible ? <Eye size={14} className="text-slate-600" /> : <EyeOff size={14} className="text-slate-300" />}
                  <span>{card.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Actions Panel */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <Sparkles size={16} className="text-indigo-600" />
          <span>ERP Quick Actions</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <Link href="/dashboard/billing/new" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <PlusCircle size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Create Invoice</span>
          </Link>
          <Link href="/dashboard/customers" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <UserPlus size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Add Customer</span>
          </Link>
          <Link href="/dashboard/inventory" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <Layers size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Add Product</span>
          </Link>
          <Link href="/dashboard/purchases" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <ShoppingCartIcon size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Add Purchase</span>
          </Link>
          <Link href="/dashboard/employees" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <Users size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Add Employee</span>
          </Link>
          <Link href="/dashboard/finance" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <Banknote size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Record Expense</span>
          </Link>
          <Link href="/dashboard/billing" className="flex flex-col items-center gap-2 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-center group transition-colors">
            <DollarSign size={20} className="text-indigo-600 group-hover:scale-105 transition-transform" />
            <span className="text-xs font-medium text-slate-700">Record Payment</span>
          </Link>
        </div>
      </section>

      {/* Customizable Dashboard Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {widgetCards.map((card) => {
          if (!visibleWidgets[card.key]) return null;
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className={`p-5 rounded-2xl border bg-white flex justify-between items-start shadow-sm transition-all`}
            >
              <div className="space-y-1">
                <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">{card.title}</span>
                <span className="block text-2xl font-bold text-slate-900 leading-none">{card.value}</span>
                <span className="block text-slate-500 text-[10px]">{card.subtitle}</span>
              </div>
              <div className={`p-2.5 rounded-xl border ${card.color}`}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Charts Row */}
      <DashboardCharts salesData={chartSalesData} expenseData={chartExpenseData} />

      {/* Detailed Operations Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices list */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Recent Sales Invoices</h3>
            <Link href="/dashboard/billing" className="text-xs text-indigo-600 hover:underline font-semibold">View All</Link>
          </div>
          {recentInvoices.length === 0 ? (
            <div className="p-4 text-center text-slate-400 text-xs flex-1 flex items-center justify-center">No recent invoices logged.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold">
                    <th className="pb-2">Invoice #</th>
                    <th className="pb-2">Customer</th>
                    <th className="pb-2">Total</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 font-semibold text-slate-800">{inv.invoiceNumber}</td>
                      <td className="py-2.5 text-slate-600">{inv.customer.name}</td>
                      <td className="py-2.5 font-medium text-slate-800">₹{inv.total.toLocaleString()}</td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          inv.status === "PAID" ? "bg-emerald-50 text-emerald-700" :
                          inv.status === "PARTIALLY_PAID" ? "bg-indigo-50 text-indigo-700" :
                          inv.status === "OVERDUE" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Products list */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1">
              <AlertTriangle size={15} className="text-amber-500" />
              <span>Low Stock Alerts</span>
            </h3>
            <Link href="/dashboard/inventory" className="text-xs text-indigo-600 hover:underline font-semibold">Manage Stock</Link>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="p-4 text-center text-slate-400 text-xs flex-1 flex items-center justify-center">All inventory supplies are well-stocked.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold">
                    <th className="pb-2">Product</th>
                    <th className="pb-2">SKU</th>
                    <th className="pb-2 text-right">In Stock</th>
                    <th className="pb-2 text-right">Min Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {lowStockItems.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 text-slate-800 font-semibold">{prod.name}</td>
                      <td className="py-2.5 text-slate-500 font-mono">{prod.sku}</td>
                      <td className={`py-2.5 text-right font-bold ${prod.quantity === 0 ? "text-rose-600 animate-pulse" : "text-amber-600"}`}>
                        {prod.quantity} {prod.unit}
                      </td>
                      <td className="py-2.5 text-right text-slate-400">{prod.minStockLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Pending Tasks & Salaries Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Work Tasks */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1">
              <ClipboardList size={15} className="text-slate-600" />
              <span>Assigned Work Tasks</span>
            </h3>
            <Link href="/dashboard/tasks" className="text-xs text-indigo-600 hover:underline font-semibold">View All Tasks</Link>
          </div>
          {pendingTasks.length === 0 ? (
            <div className="p-4 text-center text-slate-400 text-xs flex-1 flex items-center justify-center">No pending employee tasks.</div>
          ) : (
            <div className="space-y-3">
              {pendingTasks.map((t) => (
                <div key={t.id} className="flex justify-between items-start p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-slate-800 leading-tight">{t.title}</span>
                    <span className="block text-[10px] text-slate-400">Assigned: {t.assignedEmployee.name} | Due: {new Date(t.dueDate).toLocaleDateString()}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                    t.priority === "URGENT" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                    t.priority === "HIGH" ? "bg-amber-50 text-amber-700 border border-amber-100" :
                    "bg-slate-100 text-slate-600"
                  }`}>
                    {t.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Salaries payroll */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Pending Payroll Releases</h3>
            <Link href="/dashboard/employees" className="text-xs text-indigo-600 hover:underline font-semibold">Manage Payroll</Link>
          </div>
          {pendingSalariesList.length === 0 ? (
            <div className="p-4 text-center text-slate-400 text-xs flex-1 flex items-center justify-center">No pending salaries. All payrolls are settled.</div>
          ) : (
            <div className="space-y-3">
              {pendingSalariesList.map((sal) => (
                <div key={sal.id} className="flex justify-between items-center p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="space-y-0.5">
                    <span className="block text-xs font-semibold text-slate-800">{sal.employee.name}</span>
                    <span className="block text-[10px] text-slate-400">Salary Month: {sal.month}/{sal.year}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-xs font-bold text-slate-800">₹{sal.netSalary.toLocaleString()}</span>
                    <span className="block text-[9px] text-rose-600 font-medium">Pending Release</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
