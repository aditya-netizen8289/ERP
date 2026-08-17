"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  ShoppingCart,
  Users,
  Search,
  Plus,
  Mail,
  Phone,
  DollarSign,
  ChevronRight,
  MapPin,
  Calendar,
  Layers,
  Wrench,
  Loader2
} from "lucide-react";
import {
  getPurchases,
  getSuppliers,
  getProducts,
  createSupplier,
  createPurchase
} from "@/app/actions/erp";

export default function PurchasesPage() {
  const searchParams = useSearchParams();
  const highlightSupplierId = searchParams.get("supplierId");

  const [activeTab, setActiveTab] = useState<"PURCHASES" | "SUPPLIERS">("PURCHASES");
  const [purchases, setPurchases] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");

  // Modals
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showAddPurchaseModal, setShowAddPurchaseModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<any | null>(null);
  const [selectedPurchase, setSelectedPurchase] = useState<any | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields: New Supplier
  const [supName, setSupName] = useState("");
  const [supCompany, setSupCompany] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supEmail, setSupEmail] = useState("");
  const [supAddress, setSupAddress] = useState("");
  const [supTax, setSupTax] = useState("");
  const [supBal, setSupBal] = useState(0);
  const [supTerms, setSupTerms] = useState("NET_30");
  const [activeBranchId, setActiveBranchId] = useState("");

  // Form Fields: New Purchase Order
  const [purSupplierId, setPurSupplierId] = useState("");
  const [purDate, setPurDate] = useState(new Date().toISOString().split("T")[0]);
  const [purItems, setPurItems] = useState<{ productId: string; quantity: number; purchasePrice: number; tax: number; discount: number }[]>([]);
  const [purPaidAmount, setPurPaidAmount] = useState(0);
  const [purPaymentMethod, setPurPaymentMethod] = useState("BANK_TRANSFER");
  const [purNotes, setPurNotes] = useState("");

  const loadData = async () => {
    try {
      const [purs, supps, prods] = await Promise.all([getPurchases(), getSuppliers(), getProducts()]);
      setPurchases(purs.map((p: any) => ({
        ...p,
        date: new Date(p.date),
        createdAt: new Date(p.createdAt),
      })));
      setSuppliers(supps);
      setProducts(prods);

      const savedBranchId = localStorage.getItem("erp_active_branch_id");
      if (savedBranchId) setActiveBranchId(savedBranchId);

      if (highlightSupplierId) {
        setActiveTab("SUPPLIERS");
        const match = supps.find((s) => s.id === highlightSupplierId);
        if (match) setSelectedSupplier(match);
      }
    } catch (err) {
      console.error("Failed to load purchases", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [highlightSupplierId]);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName || !supPhone) {
      alert("Name and phone are required.");
      return;
    }

    setActionLoading(true);
    try {
      await createSupplier({
        name: supName,
        companyName: supCompany,
        phone: supPhone,
        email: supEmail,
        address: supAddress,
        taxNumber: supTax,
        openingBalance: supBal,
        paymentTerms: supTerms,
        branchId: activeBranchId,
      });

      alert("Supplier profile created successfully!");
      setShowAddSupplierModal(false);
      
      setSupName("");
      setSupCompany("");
      setSupPhone("");
      setSupEmail("");
      setSupAddress("");
      setSupTax("");
      setSupBal(0);
      setSupTerms("NET_30");

      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to add supplier.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddPurchaseItem = () => {
    setPurItems((prev) => [
      ...prev,
      { productId: "", quantity: 1, purchasePrice: 0, tax: 18, discount: 0 },
    ]);
  };

  const handlePurchaseItemChange = (index: number, field: string, value: any) => {
    setPurItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };
      
      if (field === "productId") {
        const prod = products.find((p) => p.id === value);
        if (prod) {
          item.productId = value;
          item.purchasePrice = prod.purchasePrice;
          item.tax = prod.tax || 18;
        }
      } else if (field === "quantity") {
        item.quantity = Number(value);
      } else if (field === "purchasePrice") {
        item.purchasePrice = Number(value);
      } else if (field === "tax") {
        item.tax = Number(value);
      } else if (field === "discount") {
        item.discount = Number(value);
      }

      updated[index] = item;
      return updated;
    });
  };

  const handleRemovePurchaseItem = (index: number) => {
    setPurItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const calculatePurchaseTotal = () => {
    return purItems.reduce((sum, item) => {
      const rowSub = item.quantity * item.purchasePrice;
      const taxable = rowSub - item.discount;
      return sum + taxable + taxable * (item.tax / 100);
    }, 0);
  };

  const handleCreatePurchaseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purSupplierId || purItems.length === 0) {
      alert("Specify supplier and at least one item.");
      return;
    }

    for (const item of purItems) {
      if (!item.productId) {
        alert("Please specify product for all purchase rows.");
        return;
      }
    }

    setActionLoading(true);
    try {
      const formattedItems = purItems.map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        return {
          productId: item.productId,
          productName: prod?.name || "Inventory Supply",
          quantity: item.quantity,
          purchasePrice: item.purchasePrice,
          discount: item.discount,
          tax: item.tax,
        };
      });

      await createPurchase({
        supplierId: purSupplierId,
        date: new Date(purDate),
        discount: 0,
        notes: purNotes,
        branchId: activeBranchId,
        items: formattedItems,
        paidAmount: purPaidAmount,
        paymentMethod: purPaymentMethod,
      });

      alert("Purchase order successfully completed! Inventory stock levels updated.");
      setShowAddPurchaseModal(false);
      
      setPurSupplierId("");
      setPurItems([]);
      setPurPaidAmount(0);
      setPurNotes("");

      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to create purchase order.");
    } finally {
      setActionLoading(false);
    }
  };

  const formatRupee = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Filters application
  const filteredSuppliers = suppliers.filter((s) => {
    return (
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm) ||
      (s.companyName && s.companyName.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  const filteredPurchases = purchases.filter((p) => {
    return (
      p.purchaseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.supplier.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header and buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Purchases & Suppliers</h1>
          <p className="text-slate-500 text-xs mt-1">Manage vendor suppliers, track procurement purchases, and update accounts payable</p>
        </div>

        <div className="flex gap-2">
          {activeTab === "SUPPLIERS" ? (
            <button
              onClick={() => setShowAddSupplierModal(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
            >
              <Plus size={16} />
              <span>Add Supplier</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setPurItems([]);
                setShowAddPurchaseModal(true);
              }}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
            >
              <ShoppingCart size={16} className="text-white" />
              <span>Record Purchase</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab("PURCHASES");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "PURCHASES"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Purchase Orders
        </button>
        <button
          onClick={() => {
            setActiveTab("SUPPLIERS");
            setSearchTerm("");
          }}
          className={`px-4 py-2.5 font-semibold text-xs border-b-2 transition-colors ${
            activeTab === "SUPPLIERS"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Suppliers Directory
        </button>
      </div>

      {/* Search bar toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="relative w-full max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={
              activeTab === "PURCHASES"
                ? "Search by purchase number or supplier..."
                : "Search by supplier name, company..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>
      </section>

      {/* Loading state */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading procurement data...
        </div>
      ) : activeTab === "PURCHASES" ? (
        /* Purchase list Table */
        filteredPurchases.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
            <ShoppingCart size={36} className="text-slate-350" />
            <span>No purchases logged.</span>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="p-4">PO Number</th>
                    <th className="p-4">Supplier</th>
                    <th className="p-4">Order Date</th>
                    <th className="p-4 text-right">Purchase Cost</th>
                    <th className="p-4 text-right">Paid Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPurchases.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/50 cursor-pointer"
                      onClick={() => setSelectedPurchase(p)}
                    >
                      <td className="p-4 font-semibold text-slate-800">{p.purchaseNumber}</td>
                      <td className="p-4">
                        <span className="block font-semibold text-slate-900">{p.supplier.name}</span>
                        {p.supplier.companyName && (
                          <span className="block text-[10px] text-slate-450">{p.supplier.companyName}</span>
                        )}
                      </td>
                      <td className="p-4 text-slate-500">{p.date.toLocaleDateString()}</td>
                      <td className="p-4 text-right font-medium text-slate-900">{formatRupee(p.total)}</td>
                      <td className="p-4 text-right text-emerald-600 font-medium">{formatRupee(p.paidAmount)}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          p.status === "PAID" ? "bg-emerald-50 text-emerald-700" :
                          p.status === "PARTIALLY_PAID" ? "bg-indigo-50 text-indigo-700" :
                          p.status === "RECEIVED" ? "bg-slate-100 text-slate-700" : "bg-rose-50 text-rose-700"
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSelectedPurchase(p)}
                          className="text-slate-400 hover:text-slate-900 p-1 bg-slate-50 hover:bg-slate-100 rounded transition-colors"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* Suppliers List Table */
        filteredSuppliers.length === 0 ? (
          <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
            <Users size={36} className="text-slate-350" />
            <span>No suppliers found.</span>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="p-4">Supplier ID</th>
                    <th className="p-4">Name</th>
                    <th className="p-4">Company Name</th>
                    <th className="p-4">Phone</th>
                    <th className="p-4 text-right">Outstanding Balance</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSuppliers.map((s) => {
                    const outstanding = s.purchases.reduce((sum: number, p: any) => sum + p.balanceDue, 0);
                    return (
                      <tr
                        key={s.id}
                        className="hover:bg-slate-50/50 cursor-pointer"
                        onClick={() => setSelectedSupplier(s)}
                      >
                        <td className="p-4 font-mono font-semibold text-slate-650">{s.supplierId}</td>
                        <td className="p-4 font-semibold text-slate-900">{s.name}</td>
                        <td className="p-4 text-slate-650">{s.companyName || "—"}</td>
                        <td className="p-4 text-slate-500">{s.phone}</td>
                        <td className={`p-4 text-right font-bold ${outstanding > 0 ? "text-rose-600" : "text-slate-400"}`}>
                          {outstanding > 0 ? formatRupee(outstanding) : "Fully Settled"}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => setSelectedSupplier(s)}
                            className="text-slate-400 hover:text-slate-900 p-1 bg-slate-50 hover:bg-slate-100 rounded transition-colors"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Drawer: Supplier Detail Modal */}
      {selectedSupplier && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-end z-50 transition-opacity">
          <div className="bg-white w-full max-w-xl h-screen flex flex-col shadow-2xl relative animate-slide-left text-xs">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">{selectedSupplier.name}</h3>
                <p className="text-[10px] text-slate-400">Supplier Procurement Details</p>
              </div>
              <button
                onClick={() => setSelectedSupplier(null)}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-150 rounded"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="p-4 bg-slate-50 border rounded-2xl space-y-2">
                <h4 className="font-semibold text-slate-800">{selectedSupplier.name}</h4>
                {selectedSupplier.companyName && <p className="text-slate-500">{selectedSupplier.companyName}</p>}
                <div className="grid grid-cols-2 gap-2 border-t pt-2 mt-2 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <Phone size={12} />
                    <span>{selectedSupplier.phone}</span>
                  </div>
                  {selectedSupplier.email && (
                    <div className="flex items-center gap-1">
                      <Mail size={12} />
                      <span>{selectedSupplier.email}</span>
                    </div>
                  )}
                  {selectedSupplier.taxNumber && (
                    <span className="block font-semibold">Tax No: {selectedSupplier.taxNumber}</span>
                  )}
                </div>
                {selectedSupplier.address && (
                  <div className="flex items-start gap-1 text-[11px] border-t pt-2 text-slate-500">
                    <MapPin size={12} className="mt-0.5" />
                    <p>{selectedSupplier.address}</p>
                  </div>
                )}
              </div>

              {/* Order history list */}
              <div className="space-y-3">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purchase History</span>
                {selectedSupplier.purchases?.length === 0 ? (
                  <div className="p-4 text-center border border-dashed rounded-lg">No orders placed.</div>
                ) : (
                  <div className="border rounded-xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b font-semibold text-slate-500">
                        <tr>
                          <th className="p-3">Order #</th>
                          <th className="p-3 text-right">Total</th>
                          <th className="p-3 text-right">Outstanding</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedSupplier.purchases?.map((pur: any) => (
                          <tr key={pur.id}>
                            <td className="p-3 font-semibold text-slate-800">{pur.purchaseNumber}</td>
                            <td className="p-3 text-right">{formatRupee(pur.total)}</td>
                            <td className="p-3 text-right font-bold text-rose-600">
                              {pur.balanceDue > 0 ? formatRupee(pur.balanceDue) : "—"}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[9px] bg-slate-100 font-semibold">{pur.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedSupplier(null)}
                className="px-4 py-2 bg-slate-100 text-slate-650 hover:bg-slate-200 rounded-lg font-semibold"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer: Purchase Order Detail Modal */}
      {selectedPurchase && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-end z-50 transition-opacity">
          <div className="bg-white w-full max-w-xl h-screen flex flex-col shadow-2xl relative animate-slide-left text-xs">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Purchase Order: {selectedPurchase.purchaseNumber}</h3>
                <p className="text-[10px] text-slate-400">Inventory Supply Procurement Invoice</p>
              </div>
              <button
                onClick={() => setSelectedPurchase(null)}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-150 rounded"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Vendor Supplier</span>
                  <p className="font-semibold text-slate-800 mt-1">{selectedPurchase.supplier.name}</p>
                  <p className="text-slate-500">{selectedPurchase.supplier.companyName}</p>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase">Receipt Date</span>
                  <p className="text-slate-700 mt-1">{selectedPurchase.date.toLocaleDateString()}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Replenished Products</span>
                <div className="border rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b font-semibold text-slate-500">
                      <tr>
                        <th className="p-3">Product Description</th>
                        <th className="p-3 text-right">Cost Price</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-right">Tax (GST)</th>
                        <th className="p-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedPurchase.items?.map((item: any) => (
                        <tr key={item.id}>
                          <td className="p-3 font-medium text-slate-800">{item.productName}</td>
                          <td className="p-3 text-right">{formatRupee(item.purchasePrice)}</td>
                          <td className="p-3 text-center font-bold text-indigo-600">{item.quantity}</td>
                          <td className="p-3 text-right">{item.tax}%</td>
                          <td className="p-3 text-right font-medium text-slate-900">{formatRupee(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Purchase summary aggregates */}
              <div className="flex justify-end pt-2">
                <div className="w-60 space-y-1.5 border-t pt-3">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal Cost:</span>
                    <span>{formatRupee(selectedPurchase.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>GST Tax Input:</span>
                    <span>{formatRupee(selectedPurchase.tax)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 border-t pt-2 text-sm">
                    <span>Total Cost:</span>
                    <span>{formatRupee(selectedPurchase.total)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Paid Amount:</span>
                    <span>{formatRupee(selectedPurchase.paidAmount)}</span>
                  </div>
                  {selectedPurchase.balanceDue > 0 && (
                    <div className="flex justify-between text-rose-600 font-bold border-t pt-1.5">
                      <span>Accounts Payable Due:</span>
                      <span>{formatRupee(selectedPurchase.balanceDue)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedPurchase(null)}
                className="px-4 py-2 bg-slate-100 text-slate-650 hover:bg-slate-200 rounded-lg font-semibold"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Supplier Modal popup */}
      {showAddSupplierModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Add Supplier Account</h4>
              <p className="text-slate-400 text-[10px]">Create new vendor supplier entry</p>
            </div>

            <form onSubmit={handleCreateSupplier} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="s-name" className="block font-semibold text-slate-600">Supplier / Vendor Name</label>
                <input
                  id="s-name"
                  type="text"
                  placeholder="e.g. TATA Projects"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="s-comp" className="block font-semibold text-slate-600">Company Name (Optional)</label>
                <input
                  id="s-comp"
                  type="text"
                  value={supCompany}
                  onChange={(e) => setSupCompany(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="s-phone" className="block font-semibold text-slate-600">Phone Number</label>
                <input
                  id="s-phone"
                  type="tel"
                  placeholder="e.g. 9810908765"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="s-email" className="block font-semibold text-slate-600">Email Address (Optional)</label>
                <input
                  id="s-email"
                  type="email"
                  placeholder="e.g. sales@tataprojects.com"
                  value={supEmail}
                  onChange={(e) => setSupEmail(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="s-tax" className="block font-semibold text-slate-600">GSTIN / VAT Tax Number (Optional)</label>
                <input
                  id="s-tax"
                  type="text"
                  placeholder="e.g. 29AAAAA0001A1Z1"
                  value={supTax}
                  onChange={(e) => setSupTax(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="s-bal" className="block font-semibold text-slate-600">Opening Balance (₹)</label>
                <input
                  id="s-bal"
                  type="number"
                  value={supBal}
                  onChange={(e) => setSupBal(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="s-terms" className="block font-semibold text-slate-600">Payment Terms</label>
                <select
                  id="s-terms"
                  value={supTerms}
                  onChange={(e) => setSupTerms(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="NET_15">Net 15 Days</option>
                  <option value="NET_30">Net 30 Days</option>
                  <option value="NET_45">Net 45 Days</option>
                  <option value="NET_60">Net 60 Days</option>
                  <option value="CASH_ON_DELIVERY">Cash on Delivery</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="s-addr" className="block font-semibold text-slate-600">Warehouse Address</label>
                <input
                  id="s-addr"
                  type="text"
                  placeholder="e.g. Block B, Industrial Area, Bangalore"
                  value={supAddress}
                  onChange={(e) => setSupAddress(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSupplierModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Purchase Order Modal popup */}
      {showAddPurchaseModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-2xl shadow-2xl space-y-4 animate-scale-up text-xs overflow-y-auto max-h-[90vh]">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Record Purchase Invoice</h4>
              <p className="text-slate-400 text-[10px]">Log received items from vendor and automatically increase inventory stock</p>
            </div>

            <form onSubmit={handleCreatePurchaseOrder} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-order-sup" className="block font-semibold text-slate-600">Select Supplier</label>
                  <select
                    id="p-order-sup"
                    value={purSupplierId}
                    onChange={(e) => setPurSupplierId(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                    required
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.companyName ? `(${s.companyName})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="p-order-date" className="block font-semibold text-slate-600">Order Date</label>
                  <input
                    id="p-order-date"
                    type="date"
                    value={purDate}
                    onChange={(e) => setPurDate(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-850 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
              </div>

              {/* Dynamic lines items list */}
              <div className="space-y-2">
                <div className="flex justify-between items-center border-t pt-3">
                  <span className="font-bold text-slate-700">Procured Items</span>
                  <button
                    type="button"
                    onClick={handleAddPurchaseItem}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 font-semibold"
                  >
                    <Plus size={12} />
                    <span>Add Item Row</span>
                  </button>
                </div>

                {purItems.length === 0 ? (
                  <div className="h-28 border border-dashed rounded-xl flex items-center justify-center text-slate-400">
                    No items specified yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {purItems.map((item, index) => (
                      <div key={index} className="flex flex-col sm:flex-row gap-3 items-end bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <div className="flex-1 w-full">
                          <label className="block font-semibold text-slate-550">Product</label>
                          <select
                            value={item.productId}
                            onChange={(e) => handlePurchaseItemChange(index, "productId", e.target.value)}
                            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                            required
                          >
                            <option value="">-- Choose Product --</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.sku})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="w-full sm:w-20">
                          <label className="block font-semibold text-slate-550">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handlePurchaseItemChange(index, "quantity", e.target.value)}
                            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded text-slate-800 focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>

                        <div className="w-full sm:w-28">
                          <label className="block font-semibold text-slate-550">Cost Price (₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={item.purchasePrice}
                            onChange={(e) => handlePurchaseItemChange(index, "purchasePrice", e.target.value)}
                            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded text-slate-850 focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemovePurchaseItem(index)}
                          className="text-rose-600 hover:bg-rose-50 border p-2 rounded self-end"
                        >
                          <Plus size={14} className="rotate-45" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Calculations panel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t pt-3">
                <div className="space-y-3">
                  <div>
                    <label htmlFor="p-paid" className="block font-semibold text-slate-600">Amount Paid Now (₹)</label>
                    <input
                      id="p-paid"
                      type="number"
                      min="0"
                      max={calculatePurchaseTotal()}
                      value={purPaidAmount}
                      onChange={(e) => setPurPaidAmount(Number(e.target.value))}
                      className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-850 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {purPaidAmount > 0 && (
                    <div>
                      <label htmlFor="p-paid-mode" className="block font-semibold text-slate-600">Payment Mode</label>
                      <select
                        id="p-paid-mode"
                        value={purPaymentMethod}
                        onChange={(e) => setPurPaymentMethod(e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none"
                      >
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                        <option value="UPI">UPI</option>
                        <option value="CASH">Cash on Hand</option>
                        <option value="CHEQUE">Cheque</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl space-y-2 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-500">
                      <span>Total Cost:</span>
                      <span className="font-bold text-slate-800">{formatRupee(calculatePurchaseTotal())}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Total Paid:</span>
                      <span className="font-bold text-emerald-600">{formatRupee(purPaidAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-1 font-bold text-slate-900">
                      <span>Payable Balance:</span>
                      <span className="text-rose-600">{formatRupee(calculatePurchaseTotal() - purPaidAmount)}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end mt-4">
                    <button
                      type="button"
                      onClick={() => setShowAddPurchaseModal(false)}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                    >
                      {actionLoading ? "Saving..." : "Save Order"}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
