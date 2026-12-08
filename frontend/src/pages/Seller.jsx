import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Package,
  Settings,
  Menu,
  Edit,
  Trash2,
  LayoutDashboard,
  ClipboardList,
  Star,
  Search,
  Download,
  ExternalLink,
  Minus,
  Tag,
  HelpCircle,
} from "lucide-react";
import { Link } from "react-router";
import CreateProduct from "../components/CreateProduct";
import SellerOverviewTab from "../components/seller/SellerOverviewTab";
import SellerOrdersTab from "../components/seller/SellerOrdersTab";
import SellerReviewsTab from "../components/seller/SellerReviewsTab";
import SellerSettingsTab from "../components/seller/SellerSettingsTab";
import SellerPromotionsTab from "../components/seller/SellerPromotionsTab";
import SellerQuestionsTab from "../components/seller/SellerQuestionsTab";
import { useSelector } from "react-redux";
import {
  answerProductQuestion,
  deleteProduct,
  fetchSellerProducts,
  fetchSellerQuestions,
  updateProduct,
  updateProductStock,
} from "../api/ProductApi";
import {
  createSellerCoupon,
  deleteSellerCoupon,
  fetchSellerCoupons,
  fetchSellerOrders,
  toggleSellerCoupon,
  updateSellerOrderTracking,
} from "../api/SellerApis";
import { toast } from "react-toastify";

const Seller = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [couponsLoading, setCouponsLoading] = useState(true);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingStockId, setUpdatingStockId] = useState(null);

  // Inventory filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const { user } = useSelector((state) => state.auth);
  const seller = user;

  const loadProducts = async () => {
    try {
      setLoading(true);
      const productsData = await fetchSellerProducts();
      setProducts(productsData || []);
    } catch (error) {
      console.log(error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      setOrdersLoading(true);
      const data = await fetchSellerOrders();
      setOrders(data?.orders || []);
      setAnalytics(data?.analytics || null);
    } catch (error) {
      console.error("Failed to fetch seller orders:", error);
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const loadCoupons = async () => {
    try {
      setCouponsLoading(true);
      const data = await fetchSellerCoupons();
      setCoupons(data?.coupons || []);
    } catch {
      setCoupons([]);
    } finally {
      setCouponsLoading(false);
    }
  };

  const loadQuestions = async () => {
    try {
      setQuestionsLoading(true);
      const data = await fetchSellerQuestions();
      setQuestions(data?.questions || []);
    } catch {
      setQuestions([]);
    } finally {
      setQuestionsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    loadOrders();
    loadCoupons();
    loadQuestions();
  }, []);

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const lowStock = products.filter(
      (p) => (p.stock || 0) > 0 && (p.stock || 0) <= 5
    ).length;
    const outOfStock = products.filter((p) => (p.stock || 0) <= 0).length;
    const inventoryValue = products.reduce(
      (sum, p) => sum + Number(p?.price?.amount || 0) * Number(p.stock || 0),
      0
    );
    const totalReviews = products.reduce(
      (sum, p) => sum + (p.reviews?.length || 0),
      0
    );
    return { totalProducts, lowStock, outOfStock, inventoryValue, totalReviews };
  }, [products]);

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) {
        return false;
      }
      const stock = Number(p.stock || 0);
      if (stockFilter === "in" && stock <= 0) return false;
      if (stockFilter === "low" && (stock <= 0 || stock > 5)) return false;
      if (stockFilter === "out" && stock > 0) return false;

      if (!q) return true;
      const hay = `${p.title || ""} ${p.description || ""} ${
        p.category || ""
      } ${p.badge || ""}`.toLowerCase();
      return hay.includes(q);
    });

    list.sort((a, b) => {
      if (sortBy === "price-asc") {
        return Number(a?.price?.amount || 0) - Number(b?.price?.amount || 0);
      }
      if (sortBy === "price-desc") {
        return Number(b?.price?.amount || 0) - Number(a?.price?.amount || 0);
      }
      if (sortBy === "stock-asc") {
        return Number(a.stock || 0) - Number(b.stock || 0);
      }
      if (sortBy === "rating") {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    return list;
  }, [products, searchQuery, categoryFilter, stockFilter, sortBy]);

  const handleDelete = async (productId) => {
    if (!window.confirm("Delete this product permanently?")) return;
    try {
      setDeletingId(productId);
      await deleteProduct(productId);
      setProducts((prev) => prev.filter((p) => p._id !== productId));
      toast.success("Product deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  };

  const handleQuickStock = async (productId, nextStock) => {
    const clamped = Math.max(0, Number(nextStock || 0));
    try {
      setUpdatingStockId(productId);
      const res = await updateProductStock(productId, clamped);
      if (res?.product) {
        setProducts((prev) =>
          prev.map((p) => (p._id === productId ? res.product : p))
        );
      }
      toast.success(`Stock updated to ${clamped}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update stock");
    } finally {
      setUpdatingStockId(null);
    }
  };

  const handleUpdateTracking = async (orderId, trackingStatus) => {
    try {
      const res = await updateSellerOrderTracking(orderId, trackingStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, trackingStatus: res.trackingStatus } : o
        )
      );
      toast.success(res?.message || `Order marked as ${trackingStatus}`);
      loadOrders();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update order status"
      );
    }
  };

  const handleCreateCoupon = async (data) => {
    try {
      const res = await createSellerCoupon(data);
      if (res?.coupon) setCoupons((prev) => [res.coupon, ...prev]);
      toast.success(res?.message || "Coupon created!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create coupon");
    }
  };

  const handleToggleCoupon = async (couponId) => {
    try {
      const res = await toggleSellerCoupon(couponId);
      if (res?.coupon) {
        setCoupons((prev) =>
          prev.map((c) => (c._id === couponId ? res.coupon : c))
        );
      }
      toast.success(res?.message || "Coupon updated");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update coupon");
    }
  };

  const handleDeleteCoupon = async (couponId) => {
    try {
      await deleteSellerCoupon(couponId);
      setCoupons((prev) => prev.filter((c) => c._id !== couponId));
      toast.success("Coupon deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete coupon");
    }
  };

  const handleUpdateFlashDeal = async (productId, payload) => {
    try {
      const res = await updateProduct(productId, payload);
      if (res?.product) {
        setProducts((prev) =>
          prev.map((p) => (p._id === productId ? res.product : p))
        );
      }
      toast.success(
        payload.compareAtPrice ? "Flash deal launched!" : "Flash deal ended"
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update deal");
    }
  };

  const handleAnswerQuestion = async (productId, questionId, answer) => {
    try {
      const res = await answerProductQuestion(productId, questionId, answer);
      if (res?.question) {
        setQuestions((prev) =>
          prev.map((q) =>
            q._id === questionId
              ? {
                  ...q,
                  answer: res.question.answer,
                  answeredBy: res.question.answeredBy,
                  answeredAt: res.question.answeredAt,
                }
              : q
          )
        );
      }
      toast.success("Reply published!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to publish reply");
    }
  };

  const exportInventoryCsv = () => {
    const header = ["Title", "Category", "Badge", "Price (INR)", "Stock", "Rating"];
    const rows = filteredProducts.map((p) => [
      p.title,
      p.category || "Lifestyle",
      p.badge || "",
      Number(p?.price?.amount || 0),
      Number(p.stock || 0),
      Number(p.rating || 4.8),
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "zafirah-seller-inventory.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openCreate = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setShowForm(false);
    setEditingProduct(null);
    setIsSidebarOpen(false);
  };

  const unansweredQuestions = useMemo(
    () => questions.filter((q) => !q.answer).length,
    [questions]
  );

  const pageTitle = showForm
    ? editingProduct
      ? "Edit Product"
      : "Create Product"
    : {
        overview: "Seller Overview",
        products: "Inventory Management",
        orders: "Customer Orders",
        promotions: "Promotions & Flash Deals",
        questions: "Customer Q&A",
        reviews: "Reviews & Ratings",
        settings: "Studio Settings",
      }[activeTab];

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "products",
      label: "Products",
      icon: Package,
      badge: stats.totalProducts,
    },
    {
      id: "orders",
      label: "Orders",
      icon: ClipboardList,
      badge: analytics?.pendingFulfillmentCount || 0,
      highlightBadge: (analytics?.pendingFulfillmentCount || 0) > 0,
    },
    {
      id: "promotions",
      label: "Promotions",
      icon: Tag,
      badge: coupons.filter((c) => c.isActive).length,
    },
    {
      id: "questions",
      label: "Customer Q&A",
      icon: HelpCircle,
      badge: unansweredQuestions,
      highlightBadge: unansweredQuestions > 0,
    },
    {
      id: "reviews",
      label: "Reviews",
      icon: Star,
      badge: stats.totalReviews,
    },
    { id: "settings", label: "Studio Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen w-full bg-white flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-stone-200 bg-[#FAF9F7] transform pt-16 lg:pt-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform lg:translate-x-0 lg:static`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-stone-200">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                  Seller Studio
                </p>
                <h3 className="mt-1 font-bold text-stone-900 truncate">
                  {seller?.sellerProfile?.storeName ||
                    seller?.username ||
                    "Seller"}
                </h3>
                <p className="text-xs text-stone-500 truncate">
                  {seller?.sellerProfile?.tagline || seller?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden rounded-lg px-2 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-200"
              >
                Close
              </button>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = !showForm && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-stone-900 text-white"
                      : "text-stone-600 hover:bg-stone-200/70"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : item.highlightBadge
                          ? "bg-amber-100 text-amber-800"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => {
                  openCreate();
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  showForm && !editingProduct
                    ? "bg-[#3B1D0E] text-white"
                    : "text-[#3B1D0E] bg-[#F2B23E]/20 hover:bg-[#F2B23E]/30"
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 bg-white">
        {/* Header */}
        <header className="border-b border-stone-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden p-2 hover:bg-stone-100 rounded-lg"
                aria-label="Toggle seller sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
                {pageTitle}
              </h1>
            </div>
            {!showForm && (
              <button
                onClick={openCreate}
                className="bg-[#3B1D0E] hover:bg-[#2A1409] text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Product
              </button>
            )}
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 space-y-6">
          {showForm ? (
            <CreateProduct
              initialProduct={editingProduct}
              onProductCreated={(newProduct) => {
                setProducts((prev) => [newProduct, ...prev]);
                setShowForm(false);
                setEditingProduct(null);
                setActiveTab("products");
              }}
              onProductUpdated={(updated) => {
                setProducts((prev) =>
                  prev.map((p) => (p._id === updated._id ? updated : p))
                );
                setShowForm(false);
                setEditingProduct(null);
                setActiveTab("products");
              }}
              onCancel={() => {
                setShowForm(false);
                setEditingProduct(null);
              }}
            />
          ) : activeTab === "overview" ? (
            <SellerOverviewTab
              products={products}
              analytics={analytics}
              onNavigateTab={switchTab}
              onQuickRestock={handleQuickStock}
              updatingStockId={updatingStockId}
            />
          ) : activeTab === "orders" ? (
            <SellerOrdersTab
              orders={orders}
              loading={ordersLoading}
              onUpdateTracking={handleUpdateTracking}
            />
          ) : activeTab === "promotions" ? (
            <SellerPromotionsTab
              coupons={coupons}
              loading={couponsLoading}
              products={products}
              onCreateCoupon={handleCreateCoupon}
              onToggleCoupon={handleToggleCoupon}
              onDeleteCoupon={handleDeleteCoupon}
              onUpdateFlashDeal={handleUpdateFlashDeal}
            />
          ) : activeTab === "questions" ? (
            <SellerQuestionsTab
              questions={questions}
              loading={questionsLoading}
              onAnswerQuestion={handleAnswerQuestion}
            />
          ) : activeTab === "reviews" ? (
            <SellerReviewsTab products={products} />
          ) : activeTab === "settings" ? (
            <SellerSettingsTab seller={seller} />
          ) : (
            <>
              {/* Inventory Stats Strip */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-stone-200 bg-[#F7F6F4] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Total Listings
                  </p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">
                    {stats.totalProducts}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-[#F7F6F4] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Low Stock (1–5)
                  </p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {stats.lowStock}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-[#F7F6F4] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Out of Stock
                  </p>
                  <p className="mt-1 text-2xl font-bold text-red-600">
                    {stats.outOfStock}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-[#F7F6F4] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Inventory Value
                  </p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">
                    ₹{stats.inventoryValue.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Inventory Filters Toolbar */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search your listings by title, category, or badge..."
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] pl-9 pr-3 py-2 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-xl border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-xs font-semibold text-stone-700 outline-none cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === "All" ? "All Categories" : cat}
                      </option>
                    ))}
                  </select>

                  <select
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value)}
                    className="rounded-xl border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-xs font-semibold text-stone-700 outline-none cursor-pointer"
                  >
                    <option value="All">All Stock</option>
                    <option value="in">In Stock</option>
                    <option value="low">Low Stock (&le; 5)</option>
                    <option value="out">Out of Stock</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-xl border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-xs font-semibold text-stone-700 outline-none cursor-pointer"
                  >
                    <option value="newest">Newest First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="stock-asc">Stock: Low to High</option>
                    <option value="rating">Top Rated</option>
                  </select>

                  {filteredProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={exportInventoryCsv}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-stone-200 border-t-stone-900" />
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="flex flex-col justify-center items-center h-64 text-center rounded-2xl bg-[#F7F6F4] p-8">
                  <Package className="w-12 h-12 text-stone-300 mb-3" />
                  <h3 className="text-base font-bold text-stone-900 mb-1">
                    {products.length === 0
                      ? "No products yet"
                      : "No listings match those filters"}
                  </h3>
                  <p className="text-xs text-stone-500 mb-4">
                    {products.length === 0
                      ? "Start by creating your first product"
                      : "Try clearing the search or stock filter"}
                  </p>
                  {products.length === 0 && (
                    <button
                      onClick={openCreate}
                      className="bg-stone-900 hover:bg-stone-800 text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add Product
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <div
                      key={product._id}
                      className="rounded-2xl border border-stone-200 bg-white p-3 sm:p-4 transition hover:shadow-md flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-square bg-[#F3F2F0] rounded-xl overflow-hidden mb-3">
                          <img
                            src={product.images?.[0]}
                            alt={product.title}
                            className="w-full h-full object-cover"
                          />
                          {product.badge && (
                            <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-stone-800 shadow-xs">
                              {product.badge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                            {product.category || "Lifestyle"}
                          </p>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-stone-600">
                            <Star className="h-3 w-3 fill-[#F2B23E] text-[#F2B23E]" />
                            {product.rating || 4.8}
                          </span>
                        </div>
                        <h3 className="mt-0.5 text-xs sm:text-sm font-semibold text-stone-900 truncate">
                          {product.title}
                        </h3>
                        <p className="mt-1 hidden sm:line-clamp-2 text-xs text-stone-500">
                          {product.description}
                        </p>
                      </div>

                      <div className="mt-3 space-y-2.5">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-stone-950">
                            ₹
                            {Number(product?.price?.amount || 0).toLocaleString(
                              "en-IN"
                            )}
                          </span>

                          {/* Quick Stock Stepper */}
                          <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-[#FAF9F7] p-0.5">
                            <button
                              type="button"
                              disabled={
                                updatingStockId === product._id ||
                                (product.stock || 0) <= 0
                              }
                              onClick={() =>
                                handleQuickStock(
                                  product._id,
                                  (product.stock || 0) - 1
                                )
                              }
                              aria-label="Decrease stock"
                              className="rounded-md p-1 text-stone-600 hover:bg-stone-200 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span
                              className={`px-1.5 text-[11px] font-bold ${
                                (product.stock || 0) > 5
                                  ? "text-emerald-700"
                                  : (product.stock || 0) > 0
                                  ? "text-amber-700"
                                  : "text-red-600"
                              }`}
                            >
                              {product.stock || 0}
                            </span>
                            <button
                              type="button"
                              disabled={updatingStockId === product._id}
                              onClick={() =>
                                handleQuickStock(
                                  product._id,
                                  (product.stock || 0) + 1
                                )
                              }
                              aria-label="Increase stock"
                              className="rounded-md p-1 text-stone-600 hover:bg-stone-200 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(product)}
                            className="flex-1 bg-[#F7F6F4] text-stone-800 py-2 px-2.5 rounded-lg hover:bg-stone-200 transition-colors flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <Link
                            to={`/product-detail/${product._id}`}
                            className="bg-[#F7F6F4] text-stone-700 p-2 rounded-lg hover:bg-stone-200 transition-colors"
                            aria-label="View product page"
                            title="View live product page"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === product._id}
                            onClick={() => handleDelete(product._id)}
                            className="bg-red-50 text-red-600 p-2 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 cursor-pointer"
                            aria-label="Delete product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Seller;
