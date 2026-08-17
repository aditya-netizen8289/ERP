"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Loader2, ShieldCheck, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
      } else {
        router.refresh();
        router.push("/dashboard");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // Demo accounts helper
  const handleQuickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-2xl shadow-xl border border-slate-100 transition-all">
        <div>
          <div className="mx-auto h-12 w-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <ShieldCheck size={28} />
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-slate-900">
            Apex ERP Software
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500">
            Office Management & Business Accounting Hub
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-rose-50 border border-rose-100 text-rose-700 text-sm p-3 rounded-lg flex items-center">
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email Address
              </label>
              <div className="mt-1 relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Mail size={18} />
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Password
              </label>
              <div className="mt-1 relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Lock size={18} />
                </span>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-100"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin text-white" />
              ) : (
                "Log In to Dashboard"
              )}
            </button>
          </div>
        </form>

        {/* Quick Fill Demo Section */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <div className="flex items-center gap-1.5 justify-center mb-4 text-xs font-medium text-indigo-700 bg-indigo-50/50 py-1.5 px-3 rounded-full w-fit mx-auto border border-indigo-100">
            <Sparkles size={12} className="animate-pulse" />
            <span>Select Role for Quick Evaluation</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleQuickFill("admin@apex.com", "admin123")}
              className="p-2 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-left transition-colors flex flex-col"
            >
              <span className="font-semibold text-slate-800">Super Admin</span>
              <span className="text-[10px] text-slate-400">admin@apex.com</span>
            </button>

            <button
              onClick={() => handleQuickFill("manager@apex.com", "manager123")}
              className="p-2 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-left transition-colors flex flex-col"
            >
              <span className="font-semibold text-slate-800">Admin Manager</span>
              <span className="text-[10px] text-slate-400">manager@apex.com</span>
            </button>

            <button
              onClick={() => handleQuickFill("accountant@apex.com", "accountant123")}
              className="p-2 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-left transition-colors flex flex-col"
            >
              <span className="font-semibold text-slate-800">Accountant</span>
              <span className="text-[10px] text-slate-400">accountant@apex.com</span>
            </button>

            <button
              onClick={() => handleQuickFill("employee@apex.com", "employee123")}
              className="p-2 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-left transition-colors flex flex-col"
            >
              <span className="font-semibold text-slate-800">Employee</span>
              <span className="text-[10px] text-slate-400">employee@apex.com</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
