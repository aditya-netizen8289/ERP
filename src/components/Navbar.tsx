"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Bell, Search, Building2, User, ChevronDown, Check, Loader2, Sparkles } from "lucide-react";
import { getNotifications, markNotificationsAsRead } from "@/app/actions/erp";

interface NotificationItem {
  id: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  type: string;
  link: string;
}

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  // Branch Selection
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [activeBranch, setActiveBranch] = useState<{ id: string; name: string } | null>(null);
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);

  // Global Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotificationDropdown(false);
      }
      if (branchRef.current && !branchRef.current.contains(event.target as Node)) {
        setShowBranchDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch branches and notifications on mount
  useEffect(() => {
    async function loadInitialData() {
      try {
        // Load branches
        const branchRes = await fetch("/api/branches");
        if (branchRes.ok) {
          const data = await branchRes.json();
          setBranches(data);
          
          // Set active branch from localStorage or default to first
          const savedBranchId = localStorage.getItem("erp_active_branch_id");
          const savedBranch = data.find((b: any) => b.id === savedBranchId);
          if (savedBranch) {
            setActiveBranch(savedBranch);
          } else if (data.length > 0) {
            setActiveBranch(data[0]);
            localStorage.setItem("erp_active_branch_id", data[0].id);
          }
        }

        // Load notifications
        const notifs = await getNotifications();
        setNotifications(notifs.map((n: any) => ({
          ...n,
          createdAt: n.createdAt.toISOString()
        })));
        setUnreadCount(notifs.filter((n: any) => !n.read).length);
      } catch (err) {
        console.error("Failed to load initial navbar data:", err);
      }
    }
    loadInitialData();
  }, [pathname]);

  // Handle branch switch
  const handleBranchChange = (branch: { id: string; name: string }) => {
    setActiveBranch(branch);
    localStorage.setItem("erp_active_branch_id", branch.id);
    setShowBranchDropdown(false);
    // Reload path to refresh dashboard context
    router.refresh();
  };

  // Handle notifications read
  const handleMarkNotificationsRead = async () => {
    try {
      await markNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  // Global Search trigger
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      setShowSearchDropdown(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const selectSearchResult = (link: string) => {
    setSearchQuery("");
    setShowSearchDropdown(false);
    router.push(link);
  };

  return (
    <header className="no-print h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 fixed right-0 top-0 left-0 z-20 md:left-64 md:left-[var(--sidebar-width)] transition-all">
      {/* Global Search */}
      <div ref={searchRef} className="relative w-full max-w-md hidden sm:block">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSearchDropdown(true)}
            placeholder="Search customers, products, invoices, tasks..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
          {isSearching && (
            <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-indigo-500" />
          )}
        </div>

        {/* Search Results Dropdown */}
        {showSearchDropdown && searchQuery.trim() && (
          <div className="absolute top-12 left-0 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-80 overflow-y-auto z-50">
            {searchResults.length === 0 ? (
              <div className="p-4 text-center text-slate-400 text-sm">
                No records found matching "{searchQuery}"
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {searchResults.map((res) => (
                  <button
                    key={`${res.type}-${res.id}`}
                    onClick={() => selectSearchResult(res.link)}
                    className="w-full text-left p-3 rounded-lg hover:bg-slate-50 flex justify-between items-center transition-colors border-b border-slate-100 last:border-b-0"
                  >
                    <div>
                      <span className="block text-sm font-semibold text-slate-800">{res.title}</span>
                      <span className="block text-xs text-slate-400">{res.subtitle}</span>
                    </div>
                    <span className="text-xs uppercase bg-slate-100 text-slate-500 font-semibold px-2 py-1 rounded">
                      {res.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4 ml-auto">
        {/* Branch Selector */}
        {activeBranch && (
          <div ref={branchRef} className="relative">
            <button
              onClick={() => setShowBranchDropdown(!showBranchDropdown)}
              className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg border border-slate-200 text-slate-700 transition-colors"
            >
              <Building2 size={18} className="text-indigo-600" />
              <span className="text-sm font-medium hidden md:inline truncate max-w-[120px]">{activeBranch.name}</span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {showBranchDropdown && (
              <div className="absolute top-12 right-0 bg-white border border-slate-200 rounded-lg shadow-lg w-52 py-1 z-50">
                <span className="block px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Switch Branch
                </span>
                {branches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => handleBranchChange(b)}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between transition-colors"
                  >
                    <span>{b.name}</span>
                    {b.id === activeBranch.id && <Check size={14} className="text-indigo-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Notifications Bell */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setShowNotificationDropdown(!showNotificationDropdown)}
            className="p-2 hover:bg-slate-50 rounded-lg text-slate-600 transition-colors border border-slate-200 relative"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
            )}
          </button>

          {showNotificationDropdown && (
            <div className="absolute top-12 right-0 bg-white border border-slate-200 rounded-xl shadow-xl w-80 max-h-96 overflow-y-auto py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkNotificationsRead}
                    className="text-xs text-indigo-600 hover:underline font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 text-xs">
                    No new notifications.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs leading-relaxed transition-colors ${
                        !n.read ? "bg-indigo-50/40 text-slate-800" : "text-slate-500"
                      }`}
                    >
                      <p>{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* AI Portal Helper Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-full text-xs font-medium cursor-help" title="ERP AI Assistant active at the bottom right of dashboard.">
          <Sparkles size={12} className="text-indigo-600 animate-pulse" />
          <span>AI Active</span>
        </div>
      </div>
    </header>
  );
}
