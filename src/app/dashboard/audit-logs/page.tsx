"use client";

import { useState, useEffect } from "react";
import { History, Search, Loader2 } from "lucide-react";
import { getAuditLogs } from "@/app/actions/erp";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const audit = await getAuditLogs();
        setLogs(audit.map((l: any) => ({
          ...l,
          createdAt: new Date(l.createdAt),
        })));
      } catch (err) {
        console.error("Failed to load audit logs", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const filteredLogs = logs.filter((l) => {
    return (
      l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.module.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.userName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Security Audit Logs</h1>
        <p className="text-slate-500 text-xs mt-1">Audit trail record logs of all major ERP operations and dashboard updates</p>
      </div>

      {/* Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
        <div className="relative w-full max-w-md text-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search logs by action, username, module..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>
      </section>

      {/* Table list */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading log trace...
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
          <History size={36} className="text-slate-300 animate-pulse" />
          <span>No audit records found.</span>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Module</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Record Link ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/40 text-slate-700">
                    <td className="p-4 text-slate-400 whitespace-nowrap">
                      {log.createdAt.toLocaleDateString()} {formatTime(log.createdAt)}
                    </td>
                    <td className="p-4 font-semibold text-slate-800">{log.userName}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-650 font-semibold uppercase">
                        {log.module}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-slate-800">{log.action}</td>
                    <td className="p-4 text-slate-400 font-mono select-all">
                      {log.recordId ? log.recordId.substring(0, 13) + "..." : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
