import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COOKIE_NAME = "erp_session";

interface DecodedToken {
  id: string;
  email: string;
  name: string;
  role: string; // "SUPER_ADMIN", "ADMIN", "ACCOUNTANT", "EMPLOYEE"
  status: string;
  exp: number;
}

// Lightweight Edge-compatible JWT parser
function parseJwtPayload(token: string): DecodedToken | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const decoded = JSON.parse(jsonPayload);
    // Check expiration
    if (decoded.exp && Date.now() >= decoded.exp * 1000) {
      return null;
    }
    return decoded;
  } catch (error) {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Static files and system assets bypass
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.includes("favicon.ico") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const user = token ? parseJwtPayload(token) : null;

  // 1. Unauthenticated redirects
  if (!user && pathname.startsWith("/dashboard")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 2. Already logged in redirect from login page
  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // 3. Role-based Route Protection
  if (user && pathname.startsWith("/dashboard")) {
    const { role } = user;

    // Accountant restriction: Only finance, billing, customers, reports, tasks, profile
    if (role === "ACCOUNTANT") {
      const allowedPaths = [
        "/dashboard",
        "/dashboard/billing",
        "/dashboard/customers",
        "/dashboard/finance",
        "/dashboard/reports",
        "/dashboard/tasks",
        "/dashboard/settings", // Can see settings but not save admin items
      ];
      const isAllowed = allowedPaths.some(
        (path) => pathname === path || pathname.startsWith(path + "/")
      );
      if (!isAllowed) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
      }
    }

    // Employee restriction: Only view profile/attendance/salary/assigned tasks
    if (role === "EMPLOYEE") {
      const allowedPaths = [
        "/dashboard",
        "/dashboard/employees", // Can view their own profile/attendance
        "/dashboard/tasks", // Can view their tasks
      ];
      
      // Block billing, CRM, purchases, finance, reports, settings, audit logs
      const blockedPaths = [
        "/dashboard/billing",
        "/dashboard/customers",
        "/dashboard/inventory",
        "/dashboard/purchases",
        "/dashboard/finance",
        "/dashboard/reports",
        "/dashboard/settings",
        "/dashboard/audit-logs",
      ];
      
      const isBlocked = blockedPaths.some(
        (path) => pathname === path || pathname.startsWith(path + "/")
      );
      if (isBlocked) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
