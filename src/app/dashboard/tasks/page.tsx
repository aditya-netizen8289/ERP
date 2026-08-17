"use client";

import { useState, useEffect } from "react";
import {
  CheckSquare,
  Plus,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle,
  User,
  PlusCircle,
  Loader2
} from "lucide-react";
import { getTasks, getEmployees, createTask, updateTaskStatus } from "@/app/actions/erp";

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [sessionUser, setSessionUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields: New Task
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedEmployeeId, setAssignedEmployeeId] = useState("");
  const [priority, setPriority] = useState("MEDIUM"); // LOW, MEDIUM, HIGH, URGENT
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]);

  // Tab
  const [activeTab, setActiveTab] = useState<"ALL" | "MY_TASKS">("ALL");

  const loadData = async () => {
    try {
      const [tsk, emps] = await Promise.all([getTasks(), getEmployees()]);
      setTasks(tsk.map((t: any) => ({
        ...t,
        startDate: new Date(t.startDate),
        dueDate: new Date(t.dueDate),
      })));
      setEmployees(emps);

      // Fetch active user session details
      const sessionRes = await fetch("/api/auth/me");
      if (sessionRes.ok) {
        const data = await sessionRes.json();
        setSessionUser(data.user);
        // If logged in as basic Employee, default to "My Tasks" tab
        if (data.user?.role === "EMPLOYEE") {
          setActiveTab("MY_TASKS");
        }
      }
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !assignedEmployeeId) {
      alert("Title and Assignee are required.");
      return;
    }

    setActionLoading(true);
    try {
      await createTask({
        title,
        description,
        assignedEmployeeId,
        priority,
        startDate: new Date(startDate),
        dueDate: new Date(dueDate),
      });

      alert("Task assigned successfully!");
      setShowAddModal(false);
      
      setTitle("");
      setDescription("");
      setAssignedEmployeeId("");
      setPriority("MEDIUM");

      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to create task.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (taskId: string, newStatus: string) => {
    try {
      await updateTaskStatus(taskId, newStatus);
      alert(`Task marked as ${newStatus.replace("_", " ").toLowerCase()}`);
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to update task status.");
    }
  };

  // Filter Tasks list
  const filteredTasks = tasks.filter((t) => {
    if (activeTab === "MY_TASKS" && sessionUser) {
      return t.assignedEmployee.email === sessionUser.email;
    }
    return true;
  });

  const isManagement = sessionUser?.role === "SUPER_ADMIN" || sessionUser?.role === "ADMIN";

  return (
    <div className="space-y-6">
      {/* Header and Add Task button */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Work Task Manager</h1>
          <p className="text-slate-500 text-xs mt-1">Assign projects, monitor due dates, and update task statuses</p>
        </div>

        {isManagement && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
          >
            <Plus size={16} />
            <span>Create Task</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      {sessionUser && sessionUser.role !== "EMPLOYEE" && (
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
              activeTab === "ALL"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            All Office Tasks
          </button>
          <button
            onClick={() => setActiveTab("MY_TASKS")}
            className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
              activeTab === "MY_TASKS"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            My Assigned Tasks
          </button>
        </div>
      )}

      {/* Grid of Tasks */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading tasks board...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
          <CheckSquare size={36} className="text-slate-300" />
          <span>No pending tasks logged.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          {filteredTasks.map((t) => {
            const isCompleted = t.status === "COMPLETED";
            const isOverdue = new Date(t.dueDate).getTime() < Date.now() && !isCompleted;

            return (
              <div
                key={t.id}
                className={`bg-white border rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition-shadow relative ${
                  isOverdue ? "border-rose-200 bg-rose-50/10" : "border-slate-200"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className={`font-bold text-slate-850 text-sm ${isCompleted ? "line-through text-slate-400" : ""}`}>
                      {t.title}
                    </h3>

                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      t.priority === "URGENT" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                      t.priority === "HIGH" ? "bg-amber-50 text-amber-700 border border-amber-100" :
                      "bg-slate-105 text-slate-600"
                    }`}>
                      {t.priority}
                    </span>
                  </div>

                  {t.description && <p className="text-slate-500 leading-relaxed">{t.description}</p>}
                </div>

                <div className="space-y-3 pt-3 border-t">
                  <div className="flex justify-between items-center text-[10px] text-slate-450">
                    <span className="flex items-center gap-1">
                      <User size={12} />
                      <span className="font-semibold text-slate-700">Assignee: {t.assignedEmployee.name}</span>
                    </span>

                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      <span className={isOverdue ? "text-rose-600 font-bold" : ""}>
                        Due: {t.dueDate.toLocaleDateString()}
                      </span>
                    </span>
                  </div>

                  {/* Actions to update status */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className="text-slate-400 font-medium">Status:</span>
                      <span className={`font-bold uppercase ${
                        t.status === "COMPLETED" ? "text-emerald-600" :
                        t.status === "IN_PROGRESS" ? "text-indigo-600" : "text-amber-600"
                      }`}>
                        {t.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="flex gap-1.5 ml-auto">
                      {t.status !== "IN_PROGRESS" && t.status !== "COMPLETED" && (
                        <button
                          onClick={() => handleUpdateStatus(t.id, "IN_PROGRESS")}
                          className="px-2.5 py-1 border hover:bg-slate-50 text-slate-600 font-semibold rounded"
                        >
                          Start
                        </button>
                      )}

                      {t.status !== "COMPLETED" && (
                        <button
                          onClick={() => handleUpdateStatus(t.id, "COMPLETED")}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded flex items-center gap-1 shadow-sm"
                        >
                          <CheckCircle size={12} />
                          <span>Complete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Task Modal popup */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Assign Work Task</h4>
              <p className="text-slate-400 text-[10px]">Allocate task details and due schedules to staff</p>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label htmlFor="t-title" className="block font-semibold text-slate-655">Task Title</label>
                <input
                  id="t-title"
                  type="text"
                  placeholder="e.g. Audit Q1 Sales tax filings"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="t-desc" className="block font-semibold text-slate-655">Task Description</label>
                <textarea
                  id="t-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide scope guidelines..."
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 h-16 resize-none"
                />
              </div>

              <div>
                <label htmlFor="t-assign" className="block font-semibold text-slate-655">Assign Employee</label>
                <select
                  id="t-assign"
                  value={assignedEmployeeId}
                  onChange={(e) => setAssignedEmployeeId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Assignee --</option>
                  {employees.filter(e => e.status !== "INACTIVE").map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.designation} — {emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="t-prio" className="block font-semibold text-slate-655">Priority Level</label>
                  <select
                    id="t-prio"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="t-due" className="block font-semibold text-slate-655">Due Date</label>
                  <input
                    id="t-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2">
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
                  {actionLoading ? "Saving..." : "Assign Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
