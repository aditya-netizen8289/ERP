"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  ChevronDown,
  Building,
  User,
  Plus,
  FileText,
  Users,
  Box,
  ShoppingCart,
  DollarSign,
  UserPlus
} from "lucide-react";

export default function Navbar() {
  const router = useRouter();
  const [branches, setBranches] = useState<any[]>([]);
  const [activeBranch, setActiveBranch] = useState<any | null>(null);
  const [currentUser, setCurrentUser] = useState<any | null>(null);

  // Dropdowns
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);

  // Search Results
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any | null>(null);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadNavbarData() {
      try {
        const branchRes = await fetch("/api/branches");
        if (branchRes.ok) {
          const list = await branchRes.json();
          setBranches(list);

          const savedId = localStorage.getItem("erp_active_branch_id");
          const defaultBranch = list.find((b: any) => b.id === savedId) || list[0];
          setActiveBranch(defaultBranch);
          if (defaultBranch) {
            localStorage.setItem("erp_active_branch_id", defaultBranch.id);
          }
        }

        const userRes = await fetch("/api/auth/me");
        if (userRes.ok) {
          const data = await userRes.json();
          setCurrentUser(data.user);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadNavbarData();
  }, []);

  // Search autocomplete query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const delay = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
          setShowSearchDropdown(true);
        }
      } catch (e) {
        console.error(e);
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [searchQuery]);

  // Click outside listener for search dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const switchBranch = (branch: any) => {
    setActiveBranch(branch);
    localStorage.setItem("erp_active_branch_id", branch.id);
    setShowBranchMenu(false);
    window.location.reload();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <nav className="h-14 border-b border-slate-200 bg-white px-6 flex items-center justify-between sticky top-0 z-40 text-xs">
      {/* Left: Active Branch selector */}
      <div className="relative">
        <button
          onClick={() => setShowBranchMenu(!showBranchMenu)}
          className="flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-slate-700 font-semibold"
        >
          <Building size={14} className="text-slate-400" />
          <span>{activeBranch ? activeBranch.name : "Select Branch"}</span>
          <ChevronDown size={12} className="text-slate-400" />
        </button>

        {showBranchMenu && (
          <div className="absolute left-0 mt-1 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50">
            {branches.map((b) => (
              <button
                key={b.id}
                onClick={() => switchBranch(b)}
                className={`w-full text-left px-4 py-2 hover:bg-slate-50 block ${
                  activeBranch?.id === b.id ? "font-bold text-indigo-600 bg-indigo-50/20" : "text-slate-700"
                }`}
              >
                {b.name} ({b.city})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Middle: Autocomplete Search bar */}
      <div ref={searchContainerRef} className="relative w-full max-w-md mx-6 hidden md:block">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search anything (invoices, customers, staff)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setShowSearchDropdown(true)}
          className="w-full pl-8 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
        />

        {showSearchDropdown && searchResults && (
          <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-96 overflow-y-auto p-2 z-50 space-y-2">
            {/* Invoices */}
            {searchResults.invoices?.length > 0 && (
              <div>
                <span className="block text-[9px] font-bold text-slate-400 uppercase px-2 mb-1">Invoices</span>
                {searchResults.invoices.map((inv: any) => (
                  <Link
                    key={inv.id}
                    href={`/dashboard/billing?id=${inv.id}`}
                    onClick={() => setShowSearchDropdown(false)}
                    className="flex justify-between items-center px-3 py-1.5 hover:bg-slate-50 rounded-lg text-slate-700"
                  >
                    <span className="font-semibold">{inv.invoiceNumber}</span>
                    <span className="text-slate-450">{inv.customerName} (₹{inv.total.toLocaleString()})</span>
                  </Link>
                ))}
              </div>
            )}

            {/* Customers */}
            {searchResults.customers?.length > 0 && (
              <div className="border-t pt-2">
                <span className="block text-[9px] font-bold text-slate-400 uppercase px-2 mb-1">CRM Customers</span>
                {searchResults.customers.map((cust: any) => (
                  <Link
                    key={cust.id}
                    href={`/dashboard/customers?id=${cust.id}`}
                    onClick={() => setShowSearchDropdown(false)}
                    className="flex justify-between items-center px-3 py-1.5 hover:bg-slate-50 rounded-lg text-slate-700"
                  >
                    <span className="font-semibold">{cust.name}</span>
                    <span className="text-slate-450">{cust.companyName || cust.phone}</span>
                  </Link>
                ))}
              </div>
            )}

            {/* Employees */}
            {searchResults.employees?.length > 0 && (
              <div className="border-t pt-2">
                <span className="block text-[9px] font-bold text-slate-400 uppercase px-2 mb-1">Employees / Staff</span>
                {searchResults.employees.map((emp: any) => (
                  <Link
                    key={emp.id}
                    href={`/dashboard/employees?id=${emp.id}`}
                    onClick={() => setShowSearchDropdown(false)}
                    className="flex justify-between items-center px-3 py-1.5 hover:bg-slate-50 rounded-lg text-slate-700"
                  >
                    <span className="font-semibold">{emp.name}</span>
                    <span className="text-slate-450">{emp.designation} ({emp.department})</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: + Create Dropdown, Notification icon & Profile */}
      <div className="flex items-center gap-4">
        {/* Permanent Quick Create Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowCreateMenu(!showCreateMenu)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md shadow-indigo-100 transition-colors"
          >
            <Plus size={14} />
            <span>Create</span>
            <ChevronDown size={12} className="text-indigo-200" />
          </button>

          {showCreateMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 space-y-0.5">
              <Link
                href="/dashboard/billing/new"
                onClick={() => setShowCreateMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg mx-1"
              >
                <FileText size={14} className="text-slate-400" />
                <span>New Invoice</span>
              </Link>
              <Link
                href="/dashboard/customers?action=new"
                onClick={() => setShowCreateMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg mx-1"
              >
                <Users size={14} className="text-slate-400" />
                <span>New Customer</span>
              </Link>
              <Link
                href="/dashboard/inventory?action=new"
                onClick={() => setShowCreateMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg mx-1"
              >
                <Box size={14} className="text-slate-400" />
                <span>New Product</span>
              </Link>
              <Link
                href="/dashboard/purchases?action=new"
                onClick={() => setShowCreateMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg mx-1"
              >
                <ShoppingCart size={14} className="text-slate-400" />
                <span>New Purchase PO</span>
              </Link>
              <Link
                href="/dashboard/finance?action=new"
                onClick={() => setShowCreateMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg mx-1"
              >
                <DollarSign size={14} className="text-slate-400" />
                <span>Record Expense</span>
              </Link>
              <Link
                href="/dashboard/employees?action=new"
                onClick={() => setShowCreateMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg mx-1"
              >
                <UserPlus size={14} className="text-slate-400" />
                <span>New Employee</span>
              </Link>
            </div>
          )}
        </div>

        {/* Notifications */}
        <button className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 relative transition-colors text-slate-650">
          <Bell size={16} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-650 rounded-full" />
        </button>

        {/* Profile menu */}
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <div className="w-6 h-6 rounded-md bg-indigo-50 border border-indigo-150 flex items-center justify-center text-indigo-700 font-bold">
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : <User size={12} />}
            </div>
            <ChevronDown size={12} className="text-slate-400" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <span className="block font-semibold text-slate-800">{currentUser?.name}</span>
                <span className="block text-[10px] text-slate-400 uppercase mt-0.5">{currentUser?.role.replace("_", " ")}</span>
              </div>
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 hover:bg-rose-50 text-rose-600 font-semibold"
              >
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
