"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Users,
  Search,
  Plus,
  Mail,
  Phone,
  FileSpreadsheet,
  Upload,
  Download,
  DollarSign,
  ChevronRight,
  MapPin,
  Receipt,
  CreditCard,
  Loader2
} from "lucide-react";
import { getCustomers, createCustomer, importCustomersBulk } from "@/app/actions/erp";

export default function CustomersPage() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("id");

  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Modals
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields for New Customer
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [openingBalance, setOpeningBalance] = useState(0);
  const [creditLimit, setCreditLimit] = useState(100000);
  const [notes, setNotes] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");

  // Import state
  const [csvContent, setCsvContent] = useState("");
  const [importCount, setImportCount] = useState(0);

  const [gstLoading, setGstLoading] = useState(false);
  const handleGSTLookup = async (gst: string) => {
    const cleanGst = gst.trim().toUpperCase();
    if (cleanGst.length !== 15) return;
    setGstLoading(true);
    try {
      const res = await fetch(`/api/gst-lookup?gstin=${cleanGst}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setCompanyName(data.companyName || "");
          setName(data.companyName || ""); // Map legal company name to customer name
          setAddress(data.address || "");
          setEmail(data.email || "");
          setPhone(data.phone || "");
        }
      }
    } catch (err) {
      console.error("GST lookup failed:", err);
    } finally {
      setGstLoading(false);
    }
  };

  useEffect(() => {
    async function loadData() {
      try {
        const custs = await getCustomers();
        setCustomers(custs);
        
        // Load branch ID
        const savedBranchId = localStorage.getItem("erp_active_branch_id");
        if (savedBranchId) setActiveBranchId(savedBranchId);

        if (highlightId) {
          const match = custs.find((c) => c.id === highlightId);
          if (match) setSelectedCustomer(match);
        }
      } catch (err) {
        console.error("Failed to load customers", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [highlightId]);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const custs = await getCustomers();
      setCustomers(custs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      alert("Name and phone are required.");
      return;
    }

    setActionLoading(true);
    try {
      await createCustomer({
        name,
        companyName,
        phone,
        email,
        address,
        taxNumber,
        openingBalance,
        creditLimit,
        notes,
        branchId: activeBranchId,
      });

      alert("Customer profile created successfully!");
      setShowAddModal(false);
      
      // Reset form fields
      setName("");
      setCompanyName("");
      setPhone("");
      setEmail("");
      setAddress("");
      setTaxNumber("");
      setOpeningBalance(0);
      setCreditLimit(100000);
      setNotes("");

      await handleRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to create customer.");
    } finally {
      setActionLoading(false);
    }
  };

  // CSV Import parser
  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setActionLoading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      setCsvContent(text);
      
      try {
        const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
        const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
        
        const parsedRows = lines.slice(1).map((line) => {
          const cols = line.split(",").map(c => c.trim().replace(/^"|"$/g, ""));
          const rowObj: any = {};
          headers.forEach((h, idx) => {
            rowObj[h] = cols[idx];
          });
          return rowObj;
        });

        const res = await importCustomersBulk(parsedRows, activeBranchId);
        alert(`Successfully imported ${res.count} customers!`);
        setShowImportPanel(false);
        await handleRefresh();
      } catch (err) {
        alert("Failed to parse CSV file. Ensure correct headers: name, companyName, phone, email, address, taxNumber, openingBalance, creditLimit, notes");
      } finally {
        setActionLoading(false);
      }
    };
    reader.readAsText(file);
  };

  // Client-side CSV Exporter
  const handleExportCSV = () => {
    if (customers.length === 0) return;
    const headers = ["Customer ID", "Name", "Company Name", "Phone", "Email", "Address", "Tax Number", "Opening Balance", "Credit Limit", "Notes"];
    const csvRows = [headers.join(",")];
    
    customers.forEach((c) => {
      const row = [
        c.customerId,
        `"${c.name}"`,
        `"${c.companyName || ""}"`,
        c.phone,
        c.email || "",
        `"${c.address || ""}"`,
        c.taxNumber || "",
        c.openingBalance,
        c.creditLimit,
        `"${c.notes || ""}"`
      ];
      csvRows.push(row.join(","));
    });

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `ERP_Customers_List_${new Date().toISOString().split("T")[0]}.csv`);
    a.click();
  };

  // Format currency
  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Aggregated CRM numbers
  const totalSalesVal = customers.reduce((sum, c) => {
    const custTotal = c.invoices.reduce((s: number, i: any) => s + i.total, 0);
    return sum + custTotal;
  }, 0);

  const totalOutstandingVal = customers.reduce((sum, c) => {
    const custDue = c.invoices.reduce((s: number, i: any) => s + i.balanceDue, 0);
    return sum + custDue;
  }, 0);

  // Search filter
  const filteredCustomers = customers.filter((c) => {
    return (
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      (c.companyName && c.companyName.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header card with action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Customer CRM Hub</h1>
          <p className="text-slate-500 text-xs mt-1">Monitor buyer logs, outstanding payments, profile statements, and ledger entries</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          
          <button
            onClick={() => setShowImportPanel(!showImportPanel)}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
          >
            <Upload size={14} />
            <span>Import CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
          >
            <Plus size={16} />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* CSV Import drawer panel */}
      {showImportPanel && (
        <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex justify-between items-center pb-2 border-b">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Bulk Import Customers</span>
            <button onClick={() => setShowImportPanel(false)} className="text-slate-400 hover:text-slate-600 text-xs">Close</button>
          </div>
          <div className="p-4 border-2 border-dashed rounded-lg text-center flex flex-col items-center gap-2">
            <FileSpreadsheet size={24} className="text-slate-400" />
            <span className="text-xs text-slate-500">Choose a CSV file structured with headers: name, companyName, phone, email, address, taxNumber, openingBalance, creditLimit, notes</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleCSVImport}
              className="mt-2 text-xs text-slate-500 file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-150"
            />
          </div>
        </section>
      )}

      {/* CRM Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl border border-slate-200 bg-white flex justify-between items-start shadow-sm">
          <div className="space-y-1">
            <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">Total Sales Invoiced</span>
            <span className="block text-2xl font-bold text-slate-900 leading-none">{formatRupee(totalSalesVal)}</span>
            <span className="block text-slate-500 text-[10px]">Accumulated order volumes</span>
          </div>
          <div className="p-2.5 rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
            <DollarSign size={20} />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white flex justify-between items-start shadow-sm">
          <div className="space-y-1">
            <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">Total Outstanding</span>
            <span className="block text-2xl font-bold text-slate-900 leading-none">{formatRupee(totalOutstandingVal)}</span>
            <span className="block text-slate-500 text-[10px]">Unsettled receivables pending</span>
          </div>
          <div className="p-2.5 rounded-xl border border-amber-100 bg-amber-50 text-amber-700">
            <Phone size={20} />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white flex justify-between items-start shadow-sm">
          <div className="space-y-1">
            <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">CRM Directory Size</span>
            <span className="block text-2xl font-bold text-slate-900 leading-none">{customers.length} Accounts</span>
            <span className="block text-slate-500 text-[10px]">Registered corporate entities</span>
          </div>
          <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
            <Users size={20} />
          </div>
        </div>
      </div>

      {/* Search Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex gap-4 items-center">
        <div className="relative w-full max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by customer name, company, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>
      </section>

      {/* Customers Table list */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading CRM database...
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
          <Users size={36} className="text-slate-300" />
          <span>No customers logged.</span>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Customer ID</th>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Company Name</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4 text-right">Total Purchased</th>
                  <th className="p-4 text-right">Outstanding</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((cust) => {
                  const totalPurchased = cust.invoices.reduce((sum: number, i: any) => sum + i.total, 0);
                  const outstanding = cust.invoices.reduce((sum: number, i: any) => sum + i.balanceDue, 0);
                  return (
                    <tr
                      key={cust.id}
                      className={`hover:bg-slate-50/50 cursor-pointer ${
                        highlightId === cust.id ? "bg-indigo-50/30" : ""
                      }`}
                      onClick={() => setSelectedCustomer(cust)}
                    >
                      <td className="p-4 font-semibold text-slate-800">{cust.customerId}</td>
                      <td className="p-4 font-semibold text-slate-900">{cust.name}</td>
                      <td className="p-4 text-slate-650">{cust.companyName || "—"}</td>
                      <td className="p-4 text-slate-500">{cust.phone}</td>
                      <td className="p-4 text-right font-medium text-slate-900">{formatRupee(totalPurchased)}</td>
                      <td className={`p-4 text-right font-bold ${outstanding > 0 ? "text-amber-600" : "text-slate-400"}`}>
                        {outstanding > 0 ? formatRupee(outstanding) : "Fully Settled"}
                      </td>
                      <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedCustomer(cust)}
                          className="text-slate-400 hover:text-slate-900 p-1 bg-slate-50 hover:bg-slate-100 rounded transition-colors animate-fade-in"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Detail View Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-end z-50 transition-opacity">
          <div className="bg-white w-full max-w-2xl h-screen flex flex-col shadow-2xl relative animate-slide-left text-xs">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">{selectedCustomer.name}</h3>
                <p className="text-[10px] text-slate-400">Customer CRM Account Summary</p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-150 rounded"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Scrollable details */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Profile Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm text-slate-850">{selectedCustomer.name}</h4>
                    {selectedCustomer.companyName && <p className="text-slate-500 font-medium">{selectedCustomer.companyName}</p>}
                    <span className="inline-block mt-1 text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded uppercase">
                      ID: {selectedCustomer.customerId}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Limit</span>
                    <span className="block font-semibold text-slate-800">Limit: {formatRupee(selectedCustomer.creditLimit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-t pt-3 text-[11px]">
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    <span>{selectedCustomer.phone}</span>
                  </div>
                  {selectedCustomer.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="text-slate-400" />
                      <span>{selectedCustomer.email}</span>
                    </div>
                  )}
                  {selectedCustomer.taxNumber && (
                    <div className="flex items-center gap-2">
                      <Receipt size={14} className="text-slate-400" />
                      <span className="font-semibold">GST: {selectedCustomer.taxNumber}</span>
                    </div>
                  )}
                </div>
                {selectedCustomer.address && (
                  <div className="flex items-start gap-2 border-t pt-3 text-[11px] text-slate-500">
                    <MapPin size={14} className="text-slate-450 mt-0.5" />
                    <p>{selectedCustomer.address}</p>
                  </div>
                )}
              </div>

              {/* Purchase Summaries */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 border rounded-xl text-center space-y-1">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Purchases</span>
                  <span className="block font-bold text-slate-900 text-sm">
                    {formatRupee(selectedCustomer.invoices.reduce((sum: number, i: any) => sum + i.total, 0))}
                  </span>
                </div>
                <div className="p-3 border rounded-xl text-center space-y-1">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Paid</span>
                  <span className="block font-bold text-emerald-600 text-sm">
                    {formatRupee(selectedCustomer.invoices.reduce((sum: number, i: any) => sum + i.amountPaid, 0))}
                  </span>
                </div>
                <div className="p-3 border rounded-xl text-center space-y-1">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Outstanding</span>
                  <span className="block font-bold text-amber-600 text-sm">
                    {formatRupee(selectedCustomer.invoices.reduce((sum: number, i: any) => sum + i.balanceDue, 0))}
                  </span>
                </div>
              </div>

              {/* Invoice History list */}
              <div className="space-y-3">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Invoice History</span>
                {selectedCustomer.invoices.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 border border-dashed rounded-xl">No transactions recorded for this customer.</div>
                ) : (
                  <div className="border rounded-xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b font-semibold text-slate-500">
                        <tr>
                          <th className="p-3">Invoice #</th>
                          <th className="p-3">Date</th>
                          <th className="p-3 text-right">Total</th>
                          <th className="p-3 text-right">Due</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedCustomer.invoices.map((inv: any) => (
                          <tr key={inv.id} className="hover:bg-slate-50/50">
                            <td className="p-3 font-semibold text-slate-800">{inv.invoiceNumber}</td>
                            <td className="p-3 text-slate-500">{new Date(inv.date).toLocaleDateString()}</td>
                            <td className="p-3 text-right font-medium text-slate-900">{formatRupee(inv.total)}</td>
                            <td className="p-3 text-right font-semibold text-slate-800">
                              {inv.balanceDue > 0 ? formatRupee(inv.balanceDue) : "—"}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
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
            </div>

            {/* Actions footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg font-semibold"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal popup */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Add Customer Profile</h4>
              <p className="text-slate-400 text-[10px]">Create new customer entry in database directory</p>
            </div>

            <form onSubmit={handleCreateCustomer} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="c-name" className="block font-semibold text-slate-600">Full Name</label>
                <input
                  id="c-name"
                  type="text"
                  placeholder="e.g. Rajesh Yadav"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="c-comp" className="block font-semibold text-slate-600">Company Name (Optional)</label>
                <input
                  id="c-comp"
                  type="text"
                  placeholder="e.g. Tata Steel"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="c-phone" className="block font-semibold text-slate-600">Phone Number</label>
                <input
                  id="c-phone"
                  type="tel"
                  placeholder="e.g. 9810123456"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="c-email" className="block font-semibold text-slate-600">Email Address (Optional)</label>
                <input
                  id="c-email"
                  type="email"
                  placeholder="e.g. contact@tatasteel.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label htmlFor="c-gst" className="block font-semibold text-slate-600">GSTIN / Tax Number (Optional)</label>
                  {gstLoading && <span className="text-[10px] text-indigo-650 animate-pulse font-semibold">Auto-fetching from GSTIN...</span>}
                </div>
                <input
                  id="c-gst"
                  type="text"
                  placeholder="e.g. 06AAAAA1111A1Z1"
                  value={taxNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTaxNumber(val);
                    if (val.trim().length === 15) {
                      handleGSTLookup(val);
                    }
                  }}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">Note: Live GST registry searches are simulated in this local sandbox environment.</p>
              </div>

              <div>
                <label htmlFor="c-bal" className="block font-semibold text-slate-600">Opening Balance (₹)</label>
                <input
                  id="c-bal"
                  type="number"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="c-limit" className="block font-semibold text-slate-600">Credit Limit (₹)</label>
                <input
                  id="c-limit"
                  type="number"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="c-addr" className="block font-semibold text-slate-600">Office Address</label>
                <input
                  id="c-addr"
                  type="text"
                  placeholder="e.g. Plot 15, Sector 4, Gurugram"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="c-notes" className="block font-semibold text-slate-600">Internal Accounts Notes</label>
                <textarea
                  id="c-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Specific accounts terms..."
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 h-16 resize-none"
                />
              </div>

              <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
