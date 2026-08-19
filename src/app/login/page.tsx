"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Briefcase, TrendingUp, Sparkles, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e?: React.FormEvent, customEmail?: string, customPassword?: string) => {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);

    const submitEmail = customEmail || email;
    const submitPassword = customPassword || password;

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: submitEmail, password: submitPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
      setLoading(false);
    }
  };

  const triggerDemo = async (role: string) => {
    let demoEmail = "";
    let demoPass = "";

    if (role === "SUPER_ADMIN") {
      demoEmail = "admin@apex.com";
      demoPass = "admin123";
    } else if (role === "MANAGER") {
      demoEmail = "manager@apex.com";
      demoPass = "manager123";
    } else if (role === "ACCOUNTANT") {
      demoEmail = "accountant@apex.com";
      demoPass = "accountant123";
    } else if (role === "EMPLOYEE") {
      demoEmail = "employee@apex.com";
      demoPass = "employee123";
    }

    setEmail(demoEmail);
    setPassword(demoPass);
    await handleLogin(undefined, demoEmail, demoPass);
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50 font-sans text-xs">
      {/* Left Column: Premium Branding & Value Prop */}
      <section className="hidden lg:flex lg:col-span-7 bg-indigo-950 text-white p-12 flex-col justify-between relative overflow-hidden">
        {/* Subtle mesh background decoration */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#4f46e5,transparent_55%)] opacity-40" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-650 rounded-full blur-3xl opacity-20" />

        <header className="z-10 flex items-center gap-2">
          <div className="p-2 bg-indigo-600 rounded-xl">
            <ShieldCheck size={20} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Apex ERP</span>
        </header>

        <div className="z-10 max-w-md my-auto space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-900/50 border border-indigo-800 text-[10px] font-bold text-indigo-300 uppercase tracking-wider">
            <Sparkles size={10} /> Commercial Suite
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
            Run Your Entire Business From One Place
          </h1>
          <p className="text-indigo-200 text-sm leading-relaxed">
            Unify billing, inventory management, double-entry ledgers, staff payroll, and real-time P&L analytics under one centralized platform.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-indigo-900">
            <div>
              <span className="block text-indigo-400 font-bold uppercase tracking-wider text-[10px]">Sales & Accounting</span>
              <span className="text-slate-200 text-[11px] mt-1 block">Invoices • Ledgers • P&L</span>
            </div>
            <div>
              <span className="block text-indigo-400 font-bold uppercase tracking-wider text-[10px]">Operations & HR</span>
              <span className="text-slate-200 text-[11px] mt-1 block">Inventory • Payroll • Tasks</span>
            </div>
          </div>
        </div>

        <footer className="z-10 text-[10px] text-indigo-400">
          © {new Date().getFullYear()} Apex Solutions Pvt Ltd. All rights reserved.
        </footer>
      </section>

      {/* Right Column: Clean Login Card & Try Demo */}
      <section className="flex lg:col-span-5 items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">Sign in to your workspace</h2>
            <p className="text-slate-500">Enter your credentials to manage your dashboard</p>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg font-medium">
              {error}
            </div>
          )}

          <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block font-semibold text-slate-655">Corporate Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="e.g. manager@apex.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full mt-1 px-3 py-2.5 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 transition-colors"
                required
              />
            </div>

            <div>
              <div className="flex justify-between items-center">
                <label htmlFor="login-pass" className="block font-semibold text-slate-655">Password</label>
                <a href="#" className="text-indigo-650 hover:underline text-[10px] font-semibold">Forgot password?</a>
              </div>
              <input
                id="login-pass"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full mt-1 px-3 py-2.5 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 transition-colors"
                required
              />
            </div>

            <div className="flex items-center gap-2">
              <input id="remember" type="checkbox" className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 border-slate-300" />
              <label htmlFor="remember" className="text-slate-500 select-none">Remember this device</label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md shadow-indigo-100 disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader2 className="animate-spin mr-1.5" size={14} /> : null}
              <span>Sign In</span>
            </button>
          </form>

          {/* Try Demo Mode Section */}
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <div>
              <h4 className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">Explore Demo Env</h4>
              <p className="text-slate-400 text-[10px]">Select a role below to automatically log in and evaluate sandbox datasets:</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => triggerDemo("SUPER_ADMIN")}
                className="flex items-center justify-center gap-1 py-2 px-3 border border-slate-200 rounded-lg bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 font-semibold text-[10px] transition-all"
              >
                👑 Super Admin
              </button>
              <button
                type="button"
                onClick={() => triggerDemo("MANAGER")}
                className="flex items-center justify-center gap-1 py-2 px-3 border border-slate-200 rounded-lg bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 font-semibold text-[10px] transition-all"
              >
                🧑‍💼 Manager
              </button>
              <button
                type="button"
                onClick={() => triggerDemo("ACCOUNTANT")}
                className="flex items-center justify-center gap-1 py-2 px-3 border border-slate-200 rounded-lg bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 font-semibold text-[10px] transition-all"
              >
                💰 Accountant
              </button>
              <button
                type="button"
                onClick={() => triggerDemo("EMPLOYEE")}
                className="flex items-center justify-center gap-1 py-2 px-3 border border-slate-200 rounded-lg bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 font-semibold text-[10px] transition-all"
              >
                👨‍🔧 Employee
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
