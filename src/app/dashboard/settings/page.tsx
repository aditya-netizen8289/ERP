"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  Building,
  Receipt,
  Users,
  ShieldAlert,
  Download,
  Upload,
  Save,
  Loader2
} from "lucide-react";
import {
  getCompanySettings,
  updateCompanySettings,
  getUsers,
  updateUserRoleOrStatus
} from "@/app/actions/erp";

export default function SettingsPage() {
  const [settings, setSettings] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [sessionUser, setSessionUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"COMPANY" | "INVOICE" | "USERS" | "BACKUP">("COMPANY");

  // Company Settings Form State
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [taxNumber, setTaxNumber] = useState("");

  // Invoice Settings Form State
  const [invoicePrefix, setInvoicePrefix] = useState("INV");
  const [defaultTax, setDefaultTax] = useState(18);
  const [invoiceFooter, setInvoiceFooter] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState(5);

  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    try {
      const [sett, usr] = await Promise.all([getCompanySettings(), getUsers()]);
      setSettings(sett);
      setUsers(usr);

      // Prepopulate
      if (sett) {
        setCompanyName(sett.name);
        setPhone(sett.phone || "");
        setEmail(sett.email || "");
        setWebsite(sett.website || "");
        setAddress(sett.address || "");
        setTaxNumber(sett.taxNumber || "");
        setInvoicePrefix(sett.invoicePrefix);
        setDefaultTax(sett.defaultTax);
        setInvoiceFooter(sett.invoiceFooter || "");
        setLowStockThreshold(sett.lowStockThreshold);
      }

      // Load session details
      const sessionRes = await fetch("/api/auth/me");
      if (sessionRes.ok) {
        const data = await sessionRes.json();
        setSessionUser(data.user);
      }
    } catch (err) {
      console.error("Failed to load settings data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setActionLoading(true);
    try {
      await updateCompanySettings(settings.id, {
        name: companyName,
        phone,
        email,
        website,
        address,
        taxNumber,
      });
      alert("Company details updated successfully!");
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to update details.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setActionLoading(true);
    try {
      await updateCompanySettings(settings.id, {
        invoicePrefix,
        defaultTax,
        invoiceFooter,
        lowStockThreshold,
      });
      alert("Invoice defaults and parameters updated successfully!");
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to update templates.");
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle active/inactive users
  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (!confirm(`Are you sure you want to change this user status to ${nextStatus}?`)) return;

    try {
      await updateUserRoleOrStatus(userId, { status: nextStatus });
      alert(`User marked as ${nextStatus.toLowerCase()}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to toggle status.");
    }
  };

  // Switch role helper
  const handleRoleChange = async (userId: string, role: string) => {
    try {
      await updateUserRoleOrStatus(userId, { role });
      alert(`User role updated successfully to ${role.replace("_", " ").toLowerCase()}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to update user role.");
    }
  };

  // Backup Trigger (Download JSON)
  const handleExportBackup = async () => {
    try {
      const res = await fetch("/api/db-backup");
      if (!res.ok) throw new Error("Failed to export backup data");
      
      const json = await res.json();
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("href", url);
      a.setAttribute("download", `Apex_ERP_Backup_${new Date().toISOString().split("T")[0]}.json`);
      a.click();
    } catch (err: any) {
      alert(err.message || "Export backup failed.");
    }
  };

  // Restore Trigger (Upload JSON)
  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm("CRITICAL WARNING: Restoring a backup will overwrite and delete all current records. Are you sure you want to proceed?")) return;

    setActionLoading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const backupData = JSON.parse(text);

        const res = await fetch("/api/db-backup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(backupData),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Restore failed");
        }

        alert("Database backup restored successfully! Reloading path.");
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Restore failed. Ensure the JSON file is a valid ERP backup file.");
      } finally {
        setActionLoading(false);
      }
    };
    reader.readAsText(file);
  };

  const isSuperAdmin = sessionUser?.role === "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Settings</h1>
        <p className="text-slate-500 text-xs mt-1">Configure company profiles, invoice rules, manage users, and backup datasets</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab("COMPANY")}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "COMPANY" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Company Profile
        </button>
        <button
          onClick={() => setActiveTab("INVOICE")}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "INVOICE" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Billing Defaults
        </button>
        {(sessionUser?.role === "SUPER_ADMIN" || sessionUser?.role === "ADMIN") && (
          <button
            onClick={() => setActiveTab("USERS")}
            className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
              activeTab === "USERS" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            User Roles & Staff Status
          </button>
        )}
        <button
          onClick={() => setActiveTab("BACKUP")}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "BACKUP" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Backup & Restore
        </button>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading configuration panels...
        </div>
      ) : activeTab === "COMPANY" ? (
        /* Company Settings Form */
        <div className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-xs">
          <form onSubmit={handleSaveCompany} className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 pb-2 border-b">Company Details</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="comp-name" className="block font-semibold text-slate-650">Company Name</label>
                <input
                  id="comp-name"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="comp-phone" className="block font-semibold text-slate-655">Corporate Phone</label>
                <input
                  id="comp-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="comp-email" className="block font-semibold text-slate-655">Corporate Email</label>
                <input
                  id="comp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="comp-web" className="block font-semibold text-slate-655">Website URL</label>
                <input
                  id="comp-web"
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label htmlFor="comp-tax" className="block font-semibold text-slate-655">GSTIN / VAT Number</label>
                <input
                  id="comp-tax"
                  type="text"
                  value={taxNumber}
                  onChange={(e) => setTaxNumber(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="comp-addr" className="block font-semibold text-slate-655">Registered Address</label>
                <input
                  id="comp-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md shadow-indigo-100 disabled:opacity-50 ml-auto"
            >
              {actionLoading ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
              <span>Save Company Details</span>
            </button>
          </form>
        </div>
      ) : activeTab === "INVOICE" ? (
        /* Invoice Defaults Form */
        <div className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-xs">
          <form onSubmit={handleSaveInvoice} className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 pb-2 border-b">Invoicing defaults</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inv-prefix" className="block font-semibold text-slate-655">Invoice Number Prefix</label>
                <input
                  id="inv-prefix"
                  type="text"
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="inv-tax" className="block font-semibold text-slate-655">Default GST Rate (%)</label>
                <input
                  id="inv-tax"
                  type="number"
                  value={defaultTax}
                  onChange={(e) => setDefaultTax(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="inv-low-stock" className="block font-semibold text-slate-655">Low Stock Threshold Limit</label>
                <input
                  id="inv-low-stock"
                  type="number"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="inv-foot" className="block font-semibold text-slate-655">Default Invoice Footer terms</label>
                <textarea
                  id="inv-foot"
                  value={invoiceFooter}
                  onChange={(e) => setInvoiceFooter(e.target.value)}
                  placeholder="Terms shown on invoice margins..."
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none h-20 resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md shadow-indigo-100 disabled:opacity-50 ml-auto"
            >
              {actionLoading ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
              <span>Save Invoicing defaults</span>
            </button>
          </form>
        </div>
      ) : activeTab === "USERS" ? (
        /* User management view */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-xs">
          <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">ERP User Permissions Directory</h3>
            <span className="text-[10px] text-slate-450 italic">Manage employee credentials and authorizations</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 border-b text-slate-500 font-semibold uppercase">
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/40">
                    <td className="p-4 font-semibold text-slate-900">{u.name}</td>
                    <td className="p-4 text-slate-500">{u.email}</td>
                    <td className="p-4">
                      {isSuperAdmin ? (
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="px-2 py-1 border border-slate-200 rounded bg-white text-xs font-semibold text-slate-700 focus:outline-none"
                        >
                          <option value="SUPER_ADMIN">Super Admin</option>
                          <option value="ADMIN">Admin Manager</option>
                          <option value="ACCOUNTANT">Accountant</option>
                          <option value="EMPLOYEE">Employee</option>
                        </select>
                      ) : (
                        <span className="font-semibold text-slate-650 uppercase">{u.role.replace("_", " ")}</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        u.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {isSuperAdmin && u.email !== sessionUser?.email ? (
                        <button
                          onClick={() => handleToggleUserStatus(u.id, u.status)}
                          className={`px-3 py-1.5 rounded text-[10px] font-bold shadow-sm ${
                            u.status === "ACTIVE"
                              ? "bg-rose-50 text-rose-700 border border-rose-100 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100"
                          }`}
                        >
                          {u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* BACKUP & RESTORE PANEL */
        <div className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 text-xs">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">ERP Database snapshot backup Manager</h3>
            <p className="text-slate-450 text-[10px] mt-1">Export complete table structures or restore databases from JSON backup files</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t">
            {/* Export Section */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 flex flex-col justify-between">
              <div className="space-y-1.5">
                <h4 className="font-bold text-slate-800 flex items-center gap-1">
                  <Download size={14} className="text-indigo-600" />
                  <span>Export JSON backup</span>
                </h4>
                <p className="text-slate-450 text-[10px]">Downloads all active relational records into a structured JSON file compatible for future restores.</p>
              </div>
              <button
                onClick={handleExportBackup}
                className="w-full flex justify-center items-center py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm transition-colors"
              >
                Download Snapshot File
              </button>
            </div>

            {/* Import Section */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 flex flex-col justify-between">
              <div className="space-y-1.5">
                <h4 className="font-bold text-slate-800 flex items-center gap-1">
                  <Upload size={14} className="text-indigo-600" />
                  <span>Restore Snapshot</span>
                </h4>
                <p className="text-slate-450 text-[10px] font-semibold text-rose-600 flex items-center gap-1">
                  <ShieldAlert size={12} />
                  <span>Overwrites and clears all current records.</span>
                </p>
              </div>
              <div>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  disabled={!isSuperAdmin || actionLoading}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-150 disabled:opacity-50"
                />
                {!isSuperAdmin && (
                  <span className="block text-[9px] text-rose-500 mt-1">Super Admin authorization required.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
