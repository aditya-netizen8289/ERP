"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  Users,
  Box,
  ShoppingCart,
  UserCheck,
  CreditCard,
  BarChart3,
  CheckSquare,
  Settings,
  Menu,
  ChevronLeft,
  ChevronRight,
  LogOut,
  FolderOpen,
  History
} from "lucide-react";

interface SidebarProps {
  userRole: string;
  userName: string;
  userEmail: string;
}

export default function Sidebar({ userRole, userName, userEmail }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        router.refresh();
        router.push("/login");
      }
    }
  };

  // Base navigation items
  const menuItems = [
    {
      title: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT", "EMPLOYEE"],
    },
    {
      title: "Sales & Invoices",
      path: "/dashboard/billing",
      icon: Receipt,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
    {
      title: "Customers CRM",
      path: "/dashboard/customers",
      icon: Users,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
    {
      title: "Inventory Stock",
      path: "/dashboard/inventory",
      icon: Box,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
    {
      title: "Purchases & Suppliers",
      path: "/dashboard/purchases",
      icon: ShoppingCart,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
    {
      title: "Employees & HR",
      path: "/dashboard/employees",
      icon: UserCheck,
      roles: ["SUPER_ADMIN", "ADMIN", "EMPLOYEE"], // Accountant doesn't access raw employee files, employee can view their profile
    },
    {
      title: "Finance & Accounts",
      path: "/dashboard/finance",
      icon: CreditCard,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
    {
      title: "Reports Center",
      path: "/dashboard/reports",
      icon: BarChart3,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
    {
      title: "Tasks Management",
      path: "/dashboard/tasks",
      icon: CheckSquare,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT", "EMPLOYEE"],
    },
    {
      title: "Audit Logs",
      path: "/dashboard/audit-logs",
      icon: History,
      roles: ["SUPER_ADMIN", "ADMIN"],
    },
    {
      title: "ERP Settings",
      path: "/dashboard/settings",
      icon: Settings,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"],
    },
  ];

  const filteredItems = menuItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside
      className={`no-print bg-slate-900 text-slate-100 flex flex-col h-screen transition-all duration-300 border-r border-slate-800 ${
        collapsed ? "w-20" : "w-64"
      } fixed left-0 top-0 z-30`}
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800 h-16">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md">
              A
            </div>
            <span className="font-semibold text-lg tracking-wide text-white">Apex ERP</span>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md mx-auto">
            A
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path || pathname.startsWith(item.path + "/");
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex items-center gap-3 p-3 rounded-lg text-sm transition-all ${
                isActive
                  ? "bg-indigo-600 text-white font-medium shadow-sm"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              } ${collapsed ? "justify-center" : ""}`}
              title={collapsed ? item.title : undefined}
            >
              <Icon size={20} className={isActive ? "text-white" : "text-slate-400 group-hover:text-white"} />
              {!collapsed && <span>{item.title}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User profile details at bottom */}
      <div className="border-t border-slate-800 p-4 flex flex-col gap-2">
        {!collapsed && (
          <div className="flex flex-col mb-2">
            <span className="font-medium text-sm text-slate-200 truncate">{userName}</span>
            <span className="text-xs text-indigo-400 font-semibold uppercase">{userRole.replace("_", " ")}</span>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 p-2 text-sm text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all ${
            collapsed ? "justify-center" : ""
          }`}
          title={collapsed ? "Log Out" : undefined}
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
