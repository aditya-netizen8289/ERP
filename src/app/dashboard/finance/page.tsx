"use client";

import { useState, useEffect } from "react";
import {
  CreditCard,
  Plus,
  Search,
  Layers,
  DollarSign,
  TrendingDown,
  TrendingUp,
  FolderPlus,
  BookOpen,
  ArrowDownRight,
  ArrowUpRight,
  Loader2
} from "lucide-react";
import {
  getExpenses,
  getExpenseCategories,
  getAccounts,
  getLedgerEntries,
  createExpense,
  createExpenseCategory
} from "@/app/actions/erp";

export default function FinancePage() {
  const [activeTab, setActiveTab] = useState<"EXPENSES" | "CASH_BOOK" | "BANK_BOOK" | "LEDGER">("EXPENSES");
  const [expenses, setExpenses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");

  // Modals
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields: New Expense
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [paidTo, setPaidTo] = useState("");
  const [description, setDescription] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");

  // Form Fields: New Expense Category
  const [newCatName, setNewCatName] = useState("");

  const loadData = async () => {
    try {
      const [exps, cats, accs, ledg] = await Promise.all([
        getExpenses(),
        getExpenseCategories(),
        getAccounts(),
        getLedgerEntries()
      ]);
      
      setExpenses(exps.map((e: any) => ({ ...e, date: new Date(e.date) })));
      setCategories(cats);
      setAccounts(accs);
      setLedgerEntries(ledg.map((l: any) => ({ ...l, date: new Date(l.date) })));

      const savedBranchId = localStorage.getItem("erp_active_branch_id");
      if (savedBranchId) setActiveBranchId(savedBranchId);
    } catch (err) {
      console.error("Failed to load finance data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setActionLoading(true);
    try {
      await createExpenseCategory(newCatName.trim());
      alert("Expense Category created successfully!");
      setNewCatName("");
      setShowAddCategoryModal(false);
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to create category.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || amount <= 0 || !paidTo) {
      alert("Please enter a category, amount, and payee.");
      return;
    }

    setActionLoading(true);
    try {
      await createExpense({
        date: new Date(date),
        categoryId,
        amount,
        paymentMethod,
        paidTo,
        description,
        branchId: activeBranchId,
      });

      alert("Expense recorded successfully! Ledger entries generated.");
      setShowAddExpenseModal(false);
      
      setAmount(0);
      setPaidTo("");
      setDescription("");
      
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to save expense.");
    } finally {
      setActionLoading(false);
    }
  };

  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Get running accounts balances
  const cashAccount = accounts.find((a) => a.name === "Cash on Hand");
  const bankAccount = accounts.find((a) => a.name === "HDFC Current Account");
  const receivablesAccount = accounts.find((a) => a.name === "Accounts Receivable");
  const payablesAccount = accounts.find((a) => a.name === "Accounts Payable");

  // Filter lists based on tab context
  const filteredExpenses = expenses.filter((exp) => {
    return (
      exp.paidTo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exp.category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (exp.description && exp.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  // Cash Book ledger list (linked to "Cash on Hand" account ID)
  const cashEntries = cashAccount
    ? ledgerEntries.filter((l) => l.accountId === cashAccount.id)
    : [];

  // Bank Book ledger list (linked to "HDFC Current Account" account ID)
  const bankEntries = bankAccount
    ? ledgerEntries.filter((l) => l.accountId === bankAccount.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Header and buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Finance & Accounting</h1>
          <p className="text-slate-500 text-xs mt-1">Monitor operational expenses, reconcile bank/cash books, and review double-entry ledgers</p>
        </div>

        <div className="flex gap-2">
          {activeTab === "EXPENSES" && (
            <>
              <button
                onClick={() => setShowAddCategoryModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
              >
                <FolderPlus size={14} />
                <span>Add Category</span>
              </button>
              <button
                onClick={() => setShowAddExpenseModal(true)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
              >
                <Plus size={16} />
                <span>Record Expense</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Financial Accounts balance summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-slate-400 text-[10px] font-semibold uppercase">Cash Balance</span>
            <span className="block text-xl font-bold text-slate-900 mt-1">{formatRupee(cashAccount?.balance || 0)}</span>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
            <DollarSign size={16} />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-slate-400 text-[10px] font-semibold uppercase">Bank Balance</span>
            <span className="block text-xl font-bold text-slate-900 mt-1">{formatRupee(bankAccount?.balance || 0)}</span>
          </div>
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
            <BookOpen size={16} />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-slate-400 text-[10px] font-semibold uppercase">Receivables Due</span>
            <span className="block text-xl font-bold text-amber-600 mt-1">{formatRupee(receivablesAccount?.balance || 0)}</span>
          </div>
          <div className="p-2 rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
            <TrendingUp size={16} />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-slate-400 text-[10px] font-semibold uppercase">Payables Liability</span>
            <span className="block text-xl font-bold text-rose-600 mt-1">{formatRupee(payablesAccount?.balance || 0)}</span>
          </div>
          <div className="p-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-100">
            <TrendingDown size={16} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab("EXPENSES");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "EXPENSES"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Expense Log
        </button>
        <button
          onClick={() => {
            setActiveTab("CASH_BOOK");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "CASH_BOOK"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Cash Book
        </button>
        <button
          onClick={() => {
            setActiveTab("BANK_BOOK");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "BANK_BOOK"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Bank Book
        </button>
        <button
          onClick={() => {
            setActiveTab("LEDGER");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "LEDGER"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          General Ledger
        </button>
      </div>

      {/* Table grids list based on selected tab */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading financial records...
        </div>
      ) : activeTab === "EXPENSES" ? (
        /* EXPENSES LOG view */
        <div className="space-y-4 text-xs">
          <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="relative w-full max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search expenses by category, payee, description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
              />
            </div>
          </section>

          {filteredExpenses.length === 0 ? (
            <div className="h-40 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400">
              No expenses recorded.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="p-4">Date</th>
                      <th className="p-4">Paid To</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Description</th>
                      <th className="p-4">Method</th>
                      <th className="p-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/50">
                        <td className="p-4 text-slate-500">{exp.date.toLocaleDateString()}</td>
                        <td className="p-4 font-semibold text-slate-900">{exp.paidTo}</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600 font-semibold">
                            {exp.category.name}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500">{exp.description || "—"}</td>
                        <td className="p-4 text-slate-600">{exp.paymentMethod.replace("_", " ")}</td>
                        <td className="p-4 text-right font-bold text-rose-600">{formatRupee(exp.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === "CASH_BOOK" ? (
        /* CASH BOOK entries view */
        cashEntries.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs">No cash ledger entries.</div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-4">Entry Date</th>
                    <th className="p-4">Description</th>
                    <th className="p-4 text-right">Debit (In)</th>
                    <th className="p-4 text-right">Credit (Out)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {cashEntries.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/50">
                      <td className="p-4 text-slate-500">{l.date.toLocaleDateString()}</td>
                      <td className="p-4 text-slate-800">{l.description}</td>
                      <td className="p-4 text-right font-bold text-emerald-600">
                        {l.type === "DEBIT" ? `+${formatRupee(l.amount)}` : "—"}
                      </td>
                      <td className="p-4 text-right font-bold text-rose-600">
                        {l.type === "CREDIT" ? `-${formatRupee(l.amount)}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : activeTab === "BANK_BOOK" ? (
        /* BANK BOOK entries view */
        bankEntries.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs">No bank ledger entries.</div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-4">Entry Date</th>
                    <th className="p-4">Description</th>
                    <th className="p-4 text-right">Debit (In)</th>
                    <th className="p-4 text-right">Credit (Out)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {bankEntries.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/50">
                      <td className="p-4 text-slate-500">{l.date.toLocaleDateString()}</td>
                      <td className="p-4 text-slate-800">{l.description}</td>
                      <td className="p-4 text-right font-bold text-emerald-600">
                        {l.type === "DEBIT" ? `+${formatRupee(l.amount)}` : "—"}
                      </td>
                      <td className="p-4 text-right font-bold text-rose-600">
                        {l.type === "CREDIT" ? `-${formatRupee(l.amount)}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* GENERAL LEDGER full entries view */
        ledgerEntries.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs">No ledger entries.</div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-4">Date</th>
                    <th className="p-4">Account Head</th>
                    <th className="p-4">Description</th>
                    <th className="p-4 text-right">Debit (₹)</th>
                    <th className="p-4 text-right">Credit (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ledgerEntries.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/50">
                      <td className="p-4 text-slate-500">{l.date.toLocaleDateString()}</td>
                      <td className="p-4 font-semibold text-slate-800">{l.account.name}</td>
                      <td className="p-4 text-slate-650">{l.description}</td>
                      <td className="p-4 text-right font-bold text-emerald-650">
                        {l.type === "DEBIT" ? formatRupee(l.amount) : "—"}
                      </td>
                      <td className="p-4 text-right font-bold text-rose-650">
                        {l.type === "CREDIT" ? formatRupee(l.amount) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Modal: Add Expense Category popup */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Add Expense Category</h4>
              <p className="text-slate-400 text-[10px]">Create new classification category for disbursements</p>
            </div>
            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label htmlFor="exp-cat" className="block font-semibold text-slate-600">Category Name</label>
                <input
                  id="exp-cat"
                  type="text"
                  placeholder="e.g. Marketing & Ads"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-805 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Expense Payout log popup */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Record Expense Payout</h4>
              <p className="text-slate-400 text-[10px]">Log operating disbursements with automatic double ledger offsets</p>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="exp-date" className="block font-semibold text-slate-600">Expense Date</label>
                  <input
                    id="exp-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="exp-sel-cat" className="block font-semibold text-slate-600">Select Category</label>
                  <select
                    id="exp-sel-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none"
                    required
                  >
                    <option value="">-- Choose Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="exp-amt" className="block font-semibold text-slate-600">Amount Paid (₹)</label>
                  <input
                    id="exp-amt"
                    type="number"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="exp-pay-method" className="block font-semibold text-slate-600">Payment Mode</label>
                  <select
                    id="exp-pay-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none"
                  >
                    <option value="BANK_TRANSFER">Bank Account (HDFC)</option>
                    <option value="CASH">Cash on Hand</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">Company Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="exp-payee" className="block font-semibold text-slate-600">Paid To (Payee)</label>
                <input
                  id="exp-payee"
                  type="text"
                  placeholder="e.g. BSES Rajdhani or Airtel Commercial"
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="exp-desc" className="block font-semibold text-slate-600">Description / Memo</label>
                <input
                  id="exp-desc"
                  type="text"
                  placeholder="August office utility logs..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
