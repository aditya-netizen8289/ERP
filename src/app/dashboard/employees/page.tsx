"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Users,
  Search,
  Plus,
  Calendar,
  DollarSign,
  Briefcase,
  FileText,
  CheckCircle,
  XCircle,
  Receipt,
  Printer,
  ChevronRight,
  Clock,
  Building,
  UserCheck,
  CreditCard,
  Download,
  Loader2
} from "lucide-react";
import {
  getEmployees,
  createEmployee,
  recordAttendance,
  reviewLeaveRequest,
  generateMonthlyPayroll,
  payEmployeeSalary
} from "@/app/actions/erp";
import { jsPDF } from "jspdf";

export default function EmployeesPage() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("id");

  const [activeTab, setActiveTab] = useState<"EMPLOYEES" | "ATTENDANCE" | "LEAVES" | "PAYROLL">("EMPLOYEES");
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");

  // Modals
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [showPayrollModal, setShowPayrollModal] = useState<any | null>(null); // holds employee to generate for
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields: New Employee
  const [empName, setEmpName] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empPhone, setEmpPhone] = useState("");
  const [empAddress, setEmpAddress] = useState("");
  const [empJoining, setEmpJoining] = useState(new Date().toISOString().split("T")[0]);
  const [empDept, setEmpDept] = useState("Engineering");
  const [empDesig, setEmpDesig] = useState("Software Engineer");
  const [empSalary, setEmpSalary] = useState(30000);
  const [empBankName, setEmpBankName] = useState("");
  const [empAccountNo, setEmpAccountNo] = useState("");
  const [empIfsc, setEmpIfsc] = useState("");
  const [empEmergencyName, setEmpEmergencyName] = useState("");
  const [empEmergencyRelation, setEmpEmergencyRelation] = useState("");
  const [empEmergencyPhone, setEmpEmergencyPhone] = useState("");

  // Form Fields: Attendance Logging
  const [attDate, setAttDate] = useState(new Date().toISOString().split("T")[0]);
  const [attendanceInputs, setAttendanceInputs] = useState<Record<string, { status: string; checkIn: string; checkOut: string }>>({});

  // Form Fields: Payroll Generation
  const [payMonth, setPayMonth] = useState(new Date().getMonth() + 1); // 1-12
  const [payYear, setPayYear] = useState(new Date().getFullYear());
  const [allowances, setAllowances] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [overtime, setOvertime] = useState(0);
  const [commission, setCommission] = useState(0);
  const [deduction, setDeduction] = useState(0);

  const loadData = async () => {
    try {
      const emps = await getEmployees();
      
      // Clean dates
      const cleaned = emps.map((e: any) => ({
        ...e,
        dateOfJoining: new Date(e.dateOfJoining),
        attendance: e.attendance.map((a: any) => ({ ...a, date: new Date(a.date) })),
        leaves: e.leaves.map((l: any) => ({ ...l, startDate: new Date(l.startDate), endDate: new Date(l.endDate) })),
        salaries: e.salaries.map((s: any) => ({ ...s, createdAt: new Date(s.createdAt) })),
      }));
      
      setEmployees(cleaned);

      // Prepopulate attendance inputs
      const initialAtts: any = {};
      cleaned.forEach((emp) => {
        initialAtts[emp.id] = { status: "PRESENT", checkIn: "09:00", checkOut: "17:30" };
      });
      setAttendanceInputs(initialAtts);

      const savedBranchId = localStorage.getItem("erp_active_branch_id");
      if (savedBranchId) setActiveBranchId(savedBranchId);

      if (highlightId) {
        const match = cleaned.find((e) => e.id === highlightId);
        if (match) setSelectedEmployee(match);
      }
    } catch (err) {
      console.error("Failed to load HR data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [highlightId]);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName || !empEmail || !empPhone) {
      alert("Please fill in name, email, and phone.");
      return;
    }

    setActionLoading(true);
    try {
      await createEmployee({
        name: empName,
        email: empEmail,
        phone: empPhone,
        address: empAddress,
        dateOfJoining: new Date(empJoining),
        department: empDept,
        designation: empDesig,
        salary: empSalary,
        bankDetails: {
          bankName: empBankName,
          accountNo: empAccountNo,
          ifsc: empIfsc,
          holderName: empName,
        },
        emergencyContact: {
          name: empEmergencyName,
          relation: empEmergencyRelation,
          phone: empEmergencyPhone,
        },
        branchId: activeBranchId,
      });

      alert("Employee profile created successfully! Logins enabled.");
      setShowAddEmployeeModal(false);
      
      // Reset fields
      setEmpName("");
      setEmpEmail("");
      setEmpPhone("");
      setEmpAddress("");
      setEmpBankName("");
      setEmpAccountNo("");
      setEmpIfsc("");
      setEmpEmergencyName("");
      setEmpEmergencyRelation("");
      setEmpEmergencyPhone("");

      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to create employee.");
    } finally {
      setActionLoading(false);
    }
  };

  // Submit daily attendance log
  const handleSaveAttendance = async (empId: string) => {
    const input = attendanceInputs[empId];
    if (!input) return;

    try {
      await recordAttendance({
        employeeId: empId,
        date: new Date(attDate),
        status: input.status,
        checkIn: input.status === "PRESENT" ? input.checkIn : undefined,
        checkOut: input.status === "PRESENT" ? input.checkOut : undefined,
      });
      alert("Attendance record updated successfully!");
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to save attendance.");
    }
  };

  // Review submitted leaves
  const handleReviewLeave = async (leaveId: string, status: string) => {
    try {
      await reviewLeaveRequest(leaveId, status);
      alert(`Leave request updated as ${status}`);
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to update leave request.");
    }
  };

  // Generate payroll
  const handleGeneratePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showPayrollModal) return;

    setActionLoading(true);
    try {
      await generateMonthlyPayroll(showPayrollModal.id, payMonth, payYear, {
        allowances,
        bonus,
        overtime,
        commission,
        deduction,
      });

      alert("Salary payroll details calculated and generated!");
      setShowPayrollModal(null);
      
      setAllowances(0);
      setBonus(0);
      setOvertime(0);
      setCommission(0);
      setDeduction(0);

      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to generate payroll.");
    } finally {
      setActionLoading(false);
    }
  };

  // Pay released salary
  const handlePaySalary = async (salaryId: string, method: string) => {
    if (!confirm(`Are you sure you want to release salary payment? This will record an expense logs and debit general account.`)) return;
    
    try {
      await payEmployeeSalary(salaryId, method);
      alert("Salary successfully paid and logged in ledger books.");
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to release salary.");
    }
  };

  // PDF Salary Slip generator (client-side jsPDF)
  const handleDownloadSalarySlip = (emp: any, sal: any) => {
    const doc = new jsPDF();

    // Border
    doc.rect(10, 10, 190, 277);

    // Title & Brand logo
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Apex Solutions Pvt Ltd", 15, 25);
    
    doc.setFontSize(10);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(100);
    doc.text("Plot 42, Sector 18, Udyog Vihar, Gurugram, India", 15, 30);
    doc.text("Salary Slip / Payslip Statement", 15, 35);
    
    doc.setDrawColor(200);
    doc.line(10, 42, 200, 42);

    // Employee & Slip detail grids
    doc.setTextColor(0);
    doc.setFont("Helvetica", "bold");
    doc.text("Employee Details", 15, 50);
    
    doc.setFont("Helvetica", "normal");
    doc.text(`Employee ID: ${emp.employeeId}`, 15, 57);
    doc.text(`Name: ${emp.name}`, 15, 64);
    doc.text(`Designation: ${emp.designation}`, 15, 71);
    doc.text(`Department: ${emp.department}`, 15, 78);

    doc.setFont("Helvetica", "bold");
    doc.text("Payslip Details", 120, 50);
    
    doc.setFont("Helvetica", "normal");
    doc.text(`Pay Month: ${sal.month} / ${sal.year}`, 120, 57);
    doc.text(`Slip Reference: PAY-${sal.id.substring(0, 8).toUpperCase()}`, 120, 64);
    doc.text(`Status: ${sal.status}`, 120, 71);

    doc.line(10, 86, 200, 86);

    // Earnings Table Columns
    doc.setFont("Helvetica", "bold");
    doc.text("Earnings (Credits)", 15, 95);
    doc.text("Amount (₹)", 80, 95);

    doc.text("Deductions (Debits)", 110, 95);
    doc.text("Amount (₹)", 175, 95);
    doc.line(10, 98, 200, 98);

    // Rows
    doc.setFont("Helvetica", "normal");
    doc.text("Basic Salary", 15, 106);
    doc.text(`${sal.basicSalary.toLocaleString()}`, 80, 106, { align: "right" });

    doc.text("Salary Deductions", 110, 106);
    doc.text(`${sal.deduction.toLocaleString()}`, 175, 106, { align: "right" });

    doc.text("HRA & Allowances", 15, 114);
    doc.text(`${sal.allowances.toLocaleString()}`, 80, 114, { align: "right" });

    doc.text("Advance Repayment", 110, 114);
    doc.text("0.00", 175, 114, { align: "right" });

    doc.text("Performance Bonus", 15, 122);
    doc.text(`${sal.bonus.toLocaleString()}`, 80, 122, { align: "right" });

    doc.text("Overtime Pay", 15, 130);
    doc.text(`${sal.overtime.toLocaleString()}`, 80, 130, { align: "right" });

    doc.line(10, 136, 200, 136);

    // Net Summary calculations
    const gross = sal.basicSalary + sal.allowances + sal.bonus + sal.overtime + sal.commission;
    doc.setFont("Helvetica", "bold");
    doc.text("Gross Earnings:", 15, 144);
    doc.text(`₹${gross.toLocaleString()}`, 80, 144, { align: "right" });

    doc.text("Total Deductions:", 110, 144);
    doc.text(`₹${sal.deduction.toLocaleString()}`, 175, 144, { align: "right" });

    doc.setFontSize(12);
    doc.text(`NET PAYABLE RELEASED:  INR ${sal.netSalary.toLocaleString()}.00`, 15, 156);

    doc.setFontSize(9);
    doc.setFont("Helvetica", "italic");
    doc.text("Note: This slip is generated by Apex ERP. Signature not required.", 15, 170);

    doc.save(`Salary_Slip_${emp.name.replace(/\s+/g, "_")}_${sal.month}_${sal.year}.pdf`);
  };

  // Search Filter
  const filteredEmployees = employees.filter((emp) => {
    return (
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Pull all pending leaves
  const pendingLeaves = employees.reduce((list: any[], emp) => {
    const leaves = emp.leaves.filter((l: any) => l.status === "PENDING").map((l: any) => ({ ...l, employee: emp }));
    return [...list, ...leaves];
  }, []);

  // Pull all generated salaries
  const allSalaries = employees.reduce((list: any[], emp) => {
    const salaries = emp.salaries.map((s: any) => ({ ...s, employee: emp }));
    return [...list, ...salaries];
  }, []);

  return (
    <div className="space-y-6">
      {/* Header action panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Staff & Payroll Management</h1>
          <p className="text-slate-500 text-xs mt-1">Manage employee records, log active attendance sheets, authorize leaves, and generate payslips</p>
        </div>

        <div className="flex gap-2">
          {activeTab === "EMPLOYEES" && (
            <button
              onClick={() => setShowAddEmployeeModal(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
            >
              <Plus size={16} />
              <span>Register Employee</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab("EMPLOYEES");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "EMPLOYEES"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Staff Directory
        </button>
        <button
          onClick={() => {
            setActiveTab("ATTENDANCE");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "ATTENDANCE"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Attendance Sheets
        </button>
        <button
          onClick={() => {
            setActiveTab("LEAVES");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "LEAVES"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Leave Approvals
          {pendingLeaves.length > 0 && (
            <span className="ml-1.5 bg-rose-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
              {pendingLeaves.length}
            </span>
          )}
        </button>
        <button
          onClick={() => {
            setActiveTab("PAYROLL");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "PAYROLL"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Payroll & Salaries
        </button>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading HR metrics...
        </div>
      ) : activeTab === "EMPLOYEES" ? (
        /* Staff Directory list */
        <div className="space-y-4">
          <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="relative w-full max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff by name, designation, department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
              />
            </div>
          </section>

          {filteredEmployees.length === 0 ? (
            <div className="h-40 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
              No employee matches found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEmployees.map((emp) => (
                <div
                  key={emp.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 hover:shadow-md transition-shadow relative"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{emp.name}</h3>
                      <p className="text-slate-450 text-[10px] font-semibold uppercase">{emp.designation}</p>
                      <span className="inline-block mt-1 text-[8px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase">
                        {emp.employeeId}
                      </span>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      emp.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" :
                      emp.status === "ON_LEAVE" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"
                    }`}>
                      {emp.status}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs border-t pt-3 text-slate-600">
                    <div className="flex justify-between">
                      <span>Department:</span>
                      <span className="font-semibold text-slate-800">{emp.department}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Base Salary:</span>
                      <span className="font-bold text-slate-800">₹{emp.salary.toLocaleString()} / mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Contact Phone:</span>
                      <span className="text-slate-700">{emp.phone}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedEmployee(emp)}
                    className="w-full mt-2 flex justify-center items-center py-2 bg-slate-50 hover:bg-slate-100 border rounded-lg text-slate-650 font-semibold text-xs transition-colors"
                  >
                    <span>View Profile Dossier</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === "ATTENDANCE" ? (
        /* Attendance Sheets */
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Daily Attendance Sheet</h3>
              <p className="text-[10px] text-slate-400">Log employee attendance records for selected date</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">Select Date:</span>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-150">
            {employees.filter(e => e.status !== "INACTIVE").map((emp) => {
              const input = attendanceInputs[emp.id] || { status: "PRESENT", checkIn: "09:00", checkOut: "17:30" };
              // Find existing attendance for this date if exists
              const logDateStr = new Date(attDate).setHours(0,0,0,0);
              const logged = emp.attendance.find((a: any) => a.date.getTime() === logDateStr);

              return (
                <div key={emp.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <span className="block font-semibold text-slate-800 text-sm">{emp.name}</span>
                    <span className="block text-[10px] text-slate-400">{emp.designation} | {emp.department}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Status dropdown */}
                    <select
                      value={input.status}
                      onChange={(e) => setAttendanceInputs(prev => ({
                        ...prev,
                        [emp.id]: { ...input, status: e.target.value }
                      }))}
                      className="px-3 py-1.5 border border-slate-200 rounded bg-white text-slate-700 focus:outline-none"
                    >
                      <option value="PRESENT">Present</option>
                      <option value="HALF_DAY">Half Day</option>
                      <option value="ABSENT">Absent</option>
                      <option value="LEAVE">Leave</option>
                      <option value="HOLIDAY">Holiday</option>
                    </select>

                    {/* Check In / Out */}
                    {input.status === "PRESENT" && (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={input.checkIn}
                          onChange={(e) => setAttendanceInputs(prev => ({
                            ...prev,
                            [emp.id]: { ...input, checkIn: e.target.value }
                          }))}
                          className="w-14 px-2 py-1 border border-slate-200 rounded text-center"
                          placeholder="09:00"
                        />
                        <span className="text-slate-400">to</span>
                        <input
                          type="text"
                          value={input.checkOut}
                          onChange={(e) => setAttendanceInputs(prev => ({
                            ...prev,
                            [emp.id]: { ...input, checkOut: e.target.value }
                          }))}
                          className="w-14 px-2 py-1 border border-slate-200 rounded text-center"
                          placeholder="17:30"
                        />
                      </div>
                    )}

                    <button
                      onClick={() => handleSaveAttendance(emp.id)}
                      className="px-3.5 py-1.5 bg-indigo-650 hover:bg-indigo-750 text-white rounded font-bold shadow-sm transition-colors"
                    >
                      Save Status
                    </button>

                    {logged && (
                      <span className="flex items-center text-[10px] text-emerald-600 font-semibold gap-1">
                        <UserCheck size={12} />
                        <span>Logged: {logged.status} ({logged.workingHours} hrs)</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeTab === "LEAVES" ? (
        /* Leave Requests approvals */
        pendingLeaves.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
            <CheckCircle size={36} className="text-emerald-500" />
            <span>No pending leave approvals. All requests resolved!</span>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm text-xs divide-y divide-slate-100">
            {pendingLeaves.map((leave) => (
              <div key={leave.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 text-sm">{leave.employee.name}</span>
                    <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded text-[9px] font-semibold border border-rose-100">
                      {leave.leaveType}
                    </span>
                  </div>
                  <p className="text-slate-500">Reason: {leave.reason || "N/A"}</p>
                  <p className="text-[10px] text-slate-400">
                    Duration: {leave.startDate.toLocaleDateString()} to {leave.endDate.toLocaleDateString()}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleReviewLeave(leave.id, "REJECTED")}
                    className="flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-700 rounded font-semibold transition-colors"
                  >
                    <XCircle size={14} />
                    <span>Reject</span>
                  </button>

                  <button
                    onClick={() => handleReviewLeave(leave.id, "APPROVED")}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-700 rounded font-semibold transition-colors"
                  >
                    <CheckCircle size={14} />
                    <span>Approve</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Payroll & Salary generation */
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 text-sm">Generate Employee Salary</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end">
              <div>
                <label htmlFor="pay-month" className="block font-semibold text-slate-600">Select Month</label>
                <select
                  id="pay-month"
                  value={payMonth}
                  onChange={(e) => setPayMonth(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                    <option key={m} value={m}>{new Date(2026, m-1, 1).toLocaleString("en-US", { month: "long" })}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pay-year" className="block font-semibold text-slate-600">Select Year</label>
                <select
                  id="pay-year"
                  value={payYear}
                  onChange={(e) => setPayYear(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <p className="text-[10px] text-slate-450 italic">Generate salary calculations. Once generated, select 'Release' below to execute accounting transactions.</p>
              </div>
            </div>

            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b font-semibold text-slate-600">
                  <tr>
                    <th className="p-3">Staff Name</th>
                    <th className="p-3 text-right">Base Salary</th>
                    <th className="p-3 text-center">Department</th>
                    <th className="p-3 text-right">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {employees.filter(e => e.status !== "INACTIVE").map((emp) => {
                    const salExists = emp.salaries.find((s: any) => s.month === payMonth && s.year === payYear);
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-semibold text-slate-800">{emp.name}</td>
                        <td className="p-3 text-right font-medium">₹{emp.salary.toLocaleString()}</td>
                        <td className="p-3 text-center text-slate-500">{emp.department}</td>
                        <td className="p-3 text-right">
                          {salExists ? (
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              salExists.status === "PAID" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                            }`}>
                              {salExists.status}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">Not Generated</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          {!salExists ? (
                            <button
                              onClick={() => {
                                setAllowances(Math.round(emp.salary * 0.1));
                                setShowPayrollModal(emp);
                              }}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold text-[10px] transition-colors"
                            >
                              Calculate
                            </button>
                          ) : (
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => handleDownloadSalarySlip(emp, salExists)}
                                className="p-1.5 border hover:bg-slate-50 rounded text-slate-600"
                                title="Download Slip PDF"
                              >
                                <Download size={14} />
                              </button>
                              {salExists.status !== "PAID" && (
                                <button
                                  onClick={() => handlePaySalary(salExists.id, "BANK_TRANSFER")}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-750 text-white rounded text-[10px] font-bold"
                                >
                                  Release Pay
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Drawer: Detailed Employee Profile Dossier */}
      {selectedEmployee && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-end z-50 transition-opacity">
          <div className="bg-white w-full max-w-xl h-screen flex flex-col shadow-2xl relative animate-slide-left text-xs">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">{selectedEmployee.name}</h3>
                <p className="text-[10px] text-slate-400">Employee dossier folder details</p>
              </div>
              <button
                onClick={() => setSelectedEmployee(null)}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-150 rounded"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="p-4 bg-slate-50 border rounded-2xl space-y-2">
                <div className="flex justify-between">
                  <h4 className="font-semibold text-slate-800">{selectedEmployee.name}</h4>
                  <span className="font-mono text-indigo-600 font-bold">{selectedEmployee.employeeId}</span>
                </div>
                <p className="text-slate-500 font-medium">{selectedEmployee.designation} | {selectedEmployee.department}</p>
                <div className="grid grid-cols-2 gap-2 border-t pt-2 mt-2 text-[11px] text-slate-500">
                  <span>Joined: {selectedEmployee.dateOfJoining.toLocaleDateString()}</span>
                  <span>Contact: {selectedEmployee.phone}</span>
                  <span className="col-span-2">Email: {selectedEmployee.email}</span>
                </div>
              </div>

              {/* Bank accounts details */}
              <div className="space-y-2">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Salary & Bank Ledger</span>
                <div className="p-3 bg-slate-50 rounded-xl border space-y-1">
                  <div className="flex justify-between">
                    <span>Base Monthly Salary:</span>
                    <span className="font-bold text-slate-800">₹{selectedEmployee.salary.toLocaleString()}</span>
                  </div>
                  {/* Parse and print JSON bank details */}
                  {selectedEmployee.bankDetails && (
                    <div className="border-t pt-2 mt-2 space-y-1 text-slate-500">
                      <div className="flex justify-between">
                        <span>Bank Name:</span>
                        <span className="font-medium text-slate-700">{JSON.parse(selectedEmployee.bankDetails).bankName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Account No:</span>
                        <span className="font-mono text-slate-700">{JSON.parse(selectedEmployee.bankDetails).accountNo}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>IFSC Code:</span>
                        <span className="font-mono text-slate-700">{JSON.parse(selectedEmployee.bankDetails).ifsc}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedEmployee(null)}
                className="px-4 py-2 bg-slate-100 text-slate-650 hover:bg-slate-200 rounded-lg font-semibold"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Payroll Generation Popup Form */}
      {showPayrollModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Salary Calculation</h4>
              <p className="text-slate-400 text-[10px]">Generate payroll parameters for {showPayrollModal.name} for Month {payMonth}/{payYear}</p>
            </div>

            <form onSubmit={handleGeneratePayroll} className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-500">Base Salary</label>
                <span className="block text-sm font-bold text-slate-800 mt-1">₹{showPayrollModal.salary.toLocaleString()}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="allow" className="block font-semibold text-slate-600">Allowances / HRA (₹)</label>
                  <input
                    id="allow"
                    type="number"
                    value={allowances}
                    onChange={(e) => setAllowances(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="bonus-val" className="block font-semibold text-slate-600">Bonus / Incentives (₹)</label>
                  <input
                    id="bonus-val"
                    type="number"
                    value={bonus}
                    onChange={(e) => setBonus(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="over" className="block font-semibold text-slate-600">Overtime Pay (₹)</label>
                  <input
                    id="over"
                    type="number"
                    value={overtime}
                    onChange={(e) => setOvertime(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="deduct" className="block font-semibold text-slate-600">Deductions / Loss of Pay (₹)</label>
                  <input
                    id="deduct"
                    type="number"
                    value={deduction}
                    onChange={(e) => setDeduction(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-4 border rounded-xl space-y-1.5">
                <div className="flex justify-between font-bold text-slate-900 text-sm">
                  <span>Net Payable Salary:</span>
                  <span className="text-indigo-600">
                    ₹{(showPayrollModal.salary + allowances + bonus + overtime - deduction).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowPayrollModal(null)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Generating..." : "Generate Slip"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Employee Popup Form */}
      {showAddEmployeeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-xl shadow-2xl space-y-4 animate-scale-up text-xs overflow-y-auto max-h-[90vh]">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Register New Employee</h4>
              <p className="text-slate-400 text-[10px]">Create staff folder file and initialize default employee user login</p>
            </div>

            <form onSubmit={handleCreateEmployee} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 border-b pb-2">
                <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">Personal Files</span>
              </div>

              <div>
                <label htmlFor="e-name" className="block font-semibold text-slate-600">Full Name</label>
                <input
                  id="e-name"
                  type="text"
                  placeholder="e.g. Vikas Sharma"
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-email" className="block font-semibold text-slate-600">Corporate Email</label>
                <input
                  id="e-email"
                  type="email"
                  placeholder="e.g. vikas@company.com"
                  value={empEmail}
                  onChange={(e) => setEmpEmail(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-phone" className="block font-semibold text-slate-600">Phone Number</label>
                <input
                  id="e-phone"
                  type="tel"
                  placeholder="e.g. 9812345601"
                  value={empPhone}
                  onChange={(e) => setEmpPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-join" className="block font-semibold text-slate-600">Date of Joining</label>
                <input
                  id="e-join"
                  type="date"
                  value={empJoining}
                  onChange={(e) => setEmpJoining(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-dept" className="block font-semibold text-slate-600">Department</label>
                <select
                  id="e-dept"
                  value={empDept}
                  onChange={(e) => setEmpDept(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Management">Management</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Sales">Sales</option>
                  <option value="HR">HR / Recruitment</option>
                  <option value="Finance">Finance & Accounting</option>
                  <option value="Operations">Warehouse Operations</option>
                </select>
              </div>

              <div>
                <label htmlFor="e-desig" className="block font-semibold text-slate-600">Designation</label>
                <input
                  id="e-desig"
                  type="text"
                  placeholder="e.g. Lead Developer"
                  value={empDesig}
                  onChange={(e) => setEmpDesig(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-salary" className="block font-semibold text-slate-600">Base Monthly Salary (₹)</label>
                <input
                  id="e-salary"
                  type="number"
                  value={empSalary}
                  onChange={(e) => setEmpSalary(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-addr" className="block font-semibold text-slate-600">Residential Address</label>
                <input
                  id="e-addr"
                  type="text"
                  placeholder="Sector 45, Gurugram"
                  value={empAddress}
                  onChange={(e) => setEmpAddress(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 border-b pb-2 pt-2">
                <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">Bank Details</span>
              </div>

              <div>
                <label htmlFor="e-bank" className="block font-semibold text-slate-600">Bank Name</label>
                <input
                  id="e-bank"
                  type="text"
                  placeholder="e.g. HDFC Bank"
                  value={empBankName}
                  onChange={(e) => setEmpBankName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-acc" className="block font-semibold text-slate-600">Account Number</label>
                <input
                  id="e-acc"
                  type="text"
                  placeholder="e.g. 5010012345"
                  value={empAccountNo}
                  onChange={(e) => setEmpAccountNo(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-ifsc" className="block font-semibold text-slate-600">IFSC Code</label>
                <input
                  id="e-ifsc"
                  type="text"
                  placeholder="e.g. HDFC0000123"
                  value={empIfsc}
                  onChange={(e) => setEmpIfsc(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2 border-b pb-2 pt-2">
                <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">Emergency Contact</span>
              </div>

              <div>
                <label htmlFor="e-emerg-name" className="block font-semibold text-slate-600">Contact Name</label>
                <input
                  id="e-emerg-name"
                  type="text"
                  placeholder="Spouse or parent name"
                  value={empEmergencyName}
                  onChange={(e) => setEmpEmergencyName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-emerg-rel" className="block font-semibold text-slate-600">Relation</label>
                <input
                  id="e-emerg-rel"
                  type="text"
                  placeholder="e.g. Spouse / Father"
                  value={empEmergencyRelation}
                  onChange={(e) => setEmpEmergencyRelation(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="e-emerg-phone" className="block font-semibold text-slate-600">Emergency Phone</label>
                <input
                  id="e-emerg-phone"
                  type="tel"
                  placeholder="e.g. 9812345611"
                  value={empEmergencyPhone}
                  onChange={(e) => setEmpEmergencyPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2 flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddEmployeeModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Registering..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
