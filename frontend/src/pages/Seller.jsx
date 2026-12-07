import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Package,
  Settings,
  Menu,
  Edit,
  Trash2,
} from "lucide-react";
import CreateProduct from "../components/CreateProduct";
import { useSelector } from "react-redux";
import { deleteProduct, fetchSellerProducts } from "../api/ProductApi";
import { toast } from "react-toastify";

const Seller = () => {
  const [products, setProducts] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const { user } = useSelector((state) => state.auth);

  const seller = user;

  const fetchAllProducts = async () => {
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

  useEffect(() => {
    fetchAllProducts();
  }, []);

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const lowStock = products.filter((p) => (p.stock || 0) <= 5).length;
    const inventoryValue = products.reduce(
      (sum, p) => sum + Number(p?.price?.amount || 0) * Number(p.stock || 0),
      0
    );
    return { totalProducts, lowStock, inventoryValue };
  }, [products]);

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

  const openCreate = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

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
                  {seller?.username || "Seller"}
                </h3>
                <p className="text-xs text-stone-500 truncate">
                  {seller?.email}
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
            <button
              onClick={() => {
                setShowForm(false);
                setEditingProduct(null);
                setIsSidebarOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Package className="w-4 h-4" />
              <span>Products</span>
            </button>
            <button
              onClick={() => {
                openCreate();
                setIsSidebarOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-stone-600 hover:bg-stone-200/70 rounded-xl text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-stone-600 hover:bg-stone-200/70 rounded-xl text-xs font-medium cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Studio Settings</span>
            </button>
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
                {showForm
                  ? editingProduct
                    ? "Edit Product"
                    : "Create Product"
                  : "Seller Inventory"}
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
          {/* Seller Stats Strip */}
          {!showForm && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                  Low Stock Alerts (&le; 5)
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {stats.lowStock}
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
          )}

          {showForm ? (
            <CreateProduct
              initialProduct={editingProduct}
              onProductCreated={(newProduct) => {
                setProducts((prev) => [newProduct, ...prev]);
                setShowForm(false);
                setEditingProduct(null);
              }}
              onProductUpdated={(updated) => {
                setProducts((prev) =>
                  prev.map((p) => (p._id === updated._id ? updated : p))
                );
                setShowForm(false);
                setEditingProduct(null);
              }}
              onCancel={() => {
                setShowForm(false);
                setEditingProduct(null);
              }}
            />
          ) : loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-stone-200 border-t-stone-900" />
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col justify-center items-center h-64 text-center rounded-2xl bg-[#F7F6F4] p-8">
              <Package className="w-12 h-12 text-stone-300 mb-3" />
              <h3 className="text-base font-bold text-stone-900 mb-1">
                No products yet
              </h3>
              <p className="text-xs text-stone-500 mb-4">
                Start by creating your first product
              </p>
              <button
                onClick={openCreate}
                className="bg-stone-900 hover:bg-stone-800 text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Product
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {products.map((product) => (
                <div
                  key={product._id}
                  className="rounded-2xl border border-stone-200 bg-white p-3 sm:p-4 transition hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-square bg-[#F3F2F0] rounded-xl overflow-hidden mb-3">
                      <img
                        src={product.images?.[0]}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      {product.category || "Lifestyle"}
                    </p>
                    <h3 className="mt-0.5 text-xs sm:text-sm font-semibold text-stone-900 truncate">
                      {product.title}
                    </h3>
                    <p className="mt-1 hidden sm:line-clamp-2 text-xs text-stone-500">
                      {product.description}
                    </p>
                  </div>

                  <div className="mt-3">
                    <div className="flex flex-wrap justify-between items-center gap-1 mb-3">
                      <span className="text-xs sm:text-sm font-bold text-stone-950">
                        ₹{Number(product?.price?.amount || 0).toLocaleString("en-IN")}
                      </span>
                      <span
                        className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-medium ${
                          product.stock > 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {product.stock > 0 ? `${product.stock} left` : "Out"}
                      </span>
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
