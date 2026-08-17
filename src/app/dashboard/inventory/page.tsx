"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Layers,
  Search,
  Plus,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle,
  FolderPlus,
  Wrench,
  Loader2
} from "lucide-react";
import {
  getProducts,
  getCategories,
  getSuppliers,
  createProduct,
  createCategory,
  recordStockAdjustment
} from "@/app/actions/erp";

export default function InventoryPage() {
  const searchParams = useSearchParams();
  const highlightSku = searchParams.get("sku");

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");

  // Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields: New Category
  const [newCategoryName, setNewCategoryName] = useState("");

  // Form Fields: New Product
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brand, setBrand] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [minStockLevel, setMinStockLevel] = useState(5);
  const [tax, setTax] = useState(18);
  const [unit, setUnit] = useState("pcs");
  const [barcode, setBarcode] = useState("");
  const [description, setDescription] = useState("");

  // Form Fields: Stock Adjustment
  const [adjProductId, setAdjProductId] = useState("");
  const [adjType, setAdjType] = useState("STOCK_IN"); // STOCK_IN, STOCK_OUT, DAMAGE, RETURN, ADJUSTMENT
  const [adjQty, setAdjQty] = useState(1);
  const [adjNotes, setAdjNotes] = useState("");

  const loadData = async () => {
    try {
      const [prods, cats, supps] = await Promise.all([getProducts(), getCategories(), getSuppliers()]);
      setProducts(prods);
      setCategories(cats);
      setSuppliers(supps);
      
      // Auto pre-fill if highlighted by SKU query
      if (highlightSku) {
        setSearchTerm(highlightSku);
        const match = prods.find(p => p.sku === highlightSku);
        if (match) {
          setAdjProductId(match.id);
        }
      }
    } catch (err) {
      console.error("Failed to load inventory data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [highlightSku]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    setActionLoading(true);
    try {
      await createCategory(newCategoryName.trim());
      alert("Category created successfully!");
      setNewCategoryName("");
      setShowAddCategoryModal(false);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to create category.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku || !name || !categoryId) {
      alert("SKU, Name, and Category are required.");
      return;
    }

    const savedBranchId = localStorage.getItem("erp_active_branch_id");
    if (!savedBranchId) {
      alert("Active branch not found. Switch branch in the dashboard header first.");
      return;
    }

    setActionLoading(true);
    try {
      await createProduct({
        sku,
        name,
        categoryId,
        brand,
        supplierId: supplierId || undefined,
        purchasePrice,
        sellingPrice,
        quantity,
        minStockLevel,
        tax,
        unit,
        barcode,
        description,
        branchId: savedBranchId,
      });

      alert("Product added successfully!");
      setShowAddProductModal(false);
      
      // Reset fields
      setSku("");
      setName("");
      setCategoryId("");
      setBrand("");
      setSupplierId("");
      setPurchasePrice(0);
      setSellingPrice(0);
      setQuantity(0);
      setMinStockLevel(5);
      setTax(18);
      setUnit("pcs");
      setBarcode("");
      setDescription("");

      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to create product.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjProductId || adjQty <= 0) {
      alert("Specify product and quantity.");
      return;
    }

    setActionLoading(true);
    try {
      await recordStockAdjustment(adjProductId, adjType, adjQty, adjNotes);
      alert("Stock adjustment successfully completed!");
      setShowAdjustmentModal(false);
      
      setAdjProductId("");
      setAdjQty(1);
      setAdjNotes("");
      
      await loadData();
    } catch (err: any) {
      alert(err.message || "Adjustment failed.");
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

  // Filter Catalog
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === "ALL" || p.categoryId === selectedCategory;

    let matchesStock = true;
    if (stockFilter === "LOW") {
      matchesStock = p.quantity <= p.minStockLevel && p.quantity > 0;
    } else if (stockFilter === "OUT") {
      matchesStock = p.quantity === 0;
    } else if (stockFilter === "OK") {
      matchesStock = p.quantity > p.minStockLevel;
    }

    return matchesSearch && matchesCategory && matchesStock;
  });

  const totalValue = products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0);
  const lowCount = products.filter((p) => p.quantity <= p.minStockLevel && p.quantity > 0).length;
  const outCount = products.filter((p) => p.quantity === 0).length;

  return (
    <div className="space-y-6">
      {/* Header action panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Inventory & Stock Control</h1>
          <p className="text-slate-500 text-xs mt-1">Track product catalogs, monitor minimum alert thresholds, and log adjustments</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowAddCategoryModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
          >
            <FolderPlus size={14} />
            <span>Add Category</span>
          </button>

          <button
            onClick={() => setShowAdjustmentModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 bg-white text-xs font-semibold shadow-sm transition-all"
          >
            <Wrench size={14} />
            <span>Stock Adjustment</span>
          </button>

          <button
            onClick={() => setShowAddProductModal(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
          >
            <Plus size={16} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Stock Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl border border-slate-200 bg-white flex justify-between items-start shadow-sm">
          <div className="space-y-1">
            <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">Stock Valuation</span>
            <span className="block text-2xl font-bold text-slate-900 leading-none">{formatRupee(totalValue)}</span>
            <span className="block text-slate-500 text-[10px]">Total assets asset cost value</span>
          </div>
          <div className="p-2.5 rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
            <Layers size={20} />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white flex justify-between items-start shadow-sm">
          <div className="space-y-1">
            <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">Low Stock Warnings</span>
            <span className="block text-2xl font-bold text-amber-600 leading-none">{lowCount} Items</span>
            <span className="block text-slate-500 text-[10px]">Below minimum threshold levels</span>
          </div>
          <div className="p-2.5 rounded-xl border border-amber-100 bg-amber-50 text-amber-700">
            <AlertTriangle size={20} />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white flex justify-between items-start shadow-sm">
          <div className="space-y-1">
            <span className="block text-slate-400 text-xs font-medium uppercase tracking-wider">Out of Stock</span>
            <span className="block text-2xl font-bold text-rose-600 leading-none">{outCount} Items</span>
            <span className="block text-slate-500 text-[10px]">Depleted products in shelves</span>
          </div>
          <div className="p-2.5 rounded-xl border border-rose-100 bg-rose-50 text-rose-700">
            <AlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* Filter toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search SKU, product, brand..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto items-center">
          {/* Category Dropdown Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-xs text-slate-700 focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.products.length})
              </option>
            ))}
          </select>

          {/* Stock Level Filter Tabs */}
          <div className="flex border rounded-lg overflow-hidden bg-slate-100 p-0.5 text-slate-600">
            <button
              onClick={() => setStockFilter("ALL")}
              className={`px-3 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                stockFilter === "ALL" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStockFilter("OK")}
              className={`px-3 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                stockFilter === "OK" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              }`}
            >
              In Stock
            </button>
            <button
              onClick={() => setStockFilter("LOW")}
              className={`px-3 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                stockFilter === "LOW" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              }`}
            >
              Low Stock
            </button>
            <button
              onClick={() => setStockFilter("OUT")}
              className={`px-3 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                stockFilter === "OUT" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              }`}
            >
              Out
            </button>
          </div>
        </div>
      </section>

      {/* Product Catalog Grid list */}
      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs shadow-sm">
          <Loader2 className="animate-spin mr-2 text-indigo-500" /> Loading catalog...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="h-60 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs shadow-sm gap-2">
          <Layers size={36} className="text-slate-300" />
          <span>No products found.</span>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">SKU</th>
                  <th className="p-4">Product Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Brand</th>
                  <th className="p-4 text-right">Purchase (Cost)</th>
                  <th className="p-4 text-right">Selling Price</th>
                  <th className="p-4 text-center">Remaining Stock</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isOut = p.quantity === 0;
                  const isLow = p.quantity <= p.minStockLevel && p.quantity > 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-semibold text-slate-600">{p.sku}</td>
                      <td className="p-4 font-semibold text-slate-900">
                        {p.name}
                        {p.description && <span className="block text-[10px] text-slate-400 font-normal">{p.description}</span>}
                      </td>
                      <td className="p-4 text-slate-600">{p.category.name}</td>
                      <td className="p-4 text-slate-500">{p.brand || "—"}</td>
                      <td className="p-4 text-right text-slate-550">{formatRupee(p.purchasePrice)}</td>
                      <td className="p-4 text-right font-medium text-slate-900">{formatRupee(p.sellingPrice)}</td>
                      <td className={`p-4 text-center font-bold ${isOut ? "text-rose-600" : isLow ? "text-amber-600" : "text-emerald-600"}`}>
                        {p.quantity} {p.unit}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                          isOut ? "bg-rose-50 text-rose-700" :
                          isLow ? "bg-amber-50 text-amber-700" :
                          "bg-emerald-50 text-emerald-700"
                        }`}>
                          {isOut ? "Out of Stock" : isLow ? "Low Stock" : "In Stock"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals: Add Category popup */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Add Category</h4>
              <p className="text-slate-400 text-[10px]">Create new catalog division</p>
            </div>
            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label htmlFor="cat-name" className="block font-semibold text-slate-600">Category Name</label>
                <input
                  id="cat-name"
                  type="text"
                  placeholder="e.g. Mechanical Tools"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modals: Add Product popup */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-xl shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Add Catalog Product</h4>
              <p className="text-slate-400 text-[10px]">Create new product profile and initial opening stock</p>
            </div>

            <form onSubmit={handleCreateProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-sku" className="block font-semibold text-slate-600">Product SKU / Code</label>
                <input
                  id="p-sku"
                  type="text"
                  placeholder="e.g. ELC-LAP-02"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="p-name" className="block font-semibold text-slate-600">Product Title Name</label>
                <input
                  id="p-name"
                  type="text"
                  placeholder="e.g. Dell Vostro 15"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="p-cat" className="block font-semibold text-slate-600">Category</label>
                <select
                  id="p-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                >
                  <option value="">-- Choose Category --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="p-brand" className="block font-semibold text-slate-600">Brand / Manufacturer</label>
                <input
                  id="p-brand"
                  type="text"
                  placeholder="e.g. Dell"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="p-supp" className="block font-semibold text-slate-600">Default Supplier (Optional)</label>
                <select
                  id="p-supp"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="p-cost" className="block font-semibold text-slate-600">Purchase Price / Unit Cost (₹)</label>
                <input
                  id="p-cost"
                  type="number"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="p-price" className="block font-semibold text-slate-600">Selling Price (₹)</label>
                <input
                  id="p-price"
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="p-qty" className="block font-semibold text-slate-600">Opening Stock Qty</label>
                <input
                  id="p-qty"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="p-min" className="block font-semibold text-slate-600">Min Alert Limit Level</label>
                <input
                  id="p-min"
                  type="number"
                  value={minStockLevel}
                  onChange={(e) => setMinStockLevel(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="p-tax" className="block font-semibold text-slate-600">Standard GST %</label>
                <input
                  id="p-tax"
                  type="number"
                  value={tax}
                  onChange={(e) => setTax(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="p-unit" className="block font-semibold text-slate-600">Unit (e.g. pcs, kg, bundle)</label>
                <input
                  id="p-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="p-bar" className="block font-semibold text-slate-600">Barcode / UPC (Optional)</label>
                <input
                  id="p-bar"
                  type="text"
                  placeholder="e.g. 880918029"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="p-desc" className="block font-semibold text-slate-600">Product Description</label>
                <input
                  id="p-desc"
                  type="text"
                  placeholder="Detailed specifications..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modals: Stock Adjustment popup */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-scale-up text-xs">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Stock Adjustment</h4>
              <p className="text-slate-400 text-[10px]">Manually update inventory stock levels with transaction logs</p>
            </div>

            <form onSubmit={handleStockAdjustment} className="space-y-4">
              <div>
                <label htmlFor="adj-prod" className="block font-semibold text-slate-600">Select Product</label>
                <select
                  id="adj-prod"
                  value={adjProductId}
                  onChange={(e) => setAdjProductId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — Stock: {p.quantity} {p.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="adj-type" className="block font-semibold text-slate-600">Adjustment Type</label>
                  <select
                    id="adj-type"
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="STOCK_IN">Stock In (Replenish)</option>
                    <option value="STOCK_OUT">Stock Out (Issue)</option>
                    <option value="DAMAGE">Damaged Stock</option>
                    <option value="RETURN">Sales Return</option>
                    <option value="ADJUSTMENT">Reset Stock (Absolute)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="adj-qty" className="block font-semibold text-slate-600">Adjustment Quantity</label>
                  <input
                    id="adj-qty"
                    type="number"
                    min="1"
                    value={adjQty}
                    onChange={(e) => setAdjQty(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="adj-notes" className="block font-semibold text-slate-600">Adjustment Notes / Reason</label>
                <textarea
                  id="adj-notes"
                  value={adjNotes}
                  onChange={(e) => setAdjNotes(e.target.value)}
                  placeholder="e.g. Audit check correction or item damaged during transit"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 h-16 resize-none"
                  required
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustmentModal(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Apply Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
