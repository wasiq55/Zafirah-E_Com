import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { fetchAllProducts } from "../api/ProductApi";
import * as CartApi from "../api/CartApi";
import {
  addToCart as addToCartAction,
  applyCoupon,
  openCartDrawer,
} from "../store/features/cartSlice";
import { toast } from "react-toastify";
import {
  Sparkles,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowUp,
  ArrowDown,
  Search,
  Save,
} from "lucide-react";

const STORAGE_KEY = "zafirah_moodboard_v1";

const BOARD_THEMES = [
  { id: "lookbook", label: "Outfit Lookbook", hint: "Pair Fashion + Accessories" },
  { id: "living", label: "Living Space", hint: "Pair Home + Beauty + Lifestyle" },
];

const Moodboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoggedIn } = useSelector((state) => state.auth);

  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [boardTheme, setBoardTheme] = useState("lookbook");
  const [boardTitle, setBoardTitle] = useState("My Zafirah Curated Board");
  const [notes, setNotes] = useState("");
  const [boardItems, setBoardItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [addingAll, setAddingAll] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.boardTitle) setBoardTitle(parsed.boardTitle);
        if (parsed.boardTheme) setBoardTheme(parsed.boardTheme);
        if (parsed.notes) setNotes(parsed.notes);
        if (Array.isArray(parsed.boardItems)) setBoardItems(parsed.boardItems);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        setLoading(true);
        const res = await fetchAllProducts("", 1, 50, "");
        setCatalog(res?.products || []);
      } catch {
        setCatalog([]);
      } finally {
        setLoading(false);
      }
    };
    loadCatalog();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(catalog.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalog.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return `${p.title || ""} ${p.category || ""}`.toLowerCase().includes(q);
    });
  }, [catalog, searchTerm, categoryFilter]);

  const addToBoard = (product) => {
    if (boardItems.some((item) => item._id === product._id)) {
      toast.info("Already on your board");
      return;
    }
    if (boardItems.length >= 6) {
      toast.info("Moodboard holds up to 6 curated items");
      return;
    }
    setBoardItems((prev) => [...prev, product]);
  };

  const removeFromBoard = (id) => {
    setBoardItems((prev) => prev.filter((item) => item._id !== id));
  };

  const moveItem = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= boardItems.length) return;
    setBoardItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const saveBoard = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ boardTitle, boardTheme, notes, boardItems })
      );
      toast.success("Moodboard saved!");
    } catch {
      toast.error("Could not save moodboard locally");
    }
  };

  const subtotal = boardItems.reduce(
    (sum, item) => sum + Number(item?.price?.amount || 0),
    0
  );
  const qualifiesBundleDiscount = boardItems.length >= 2;
  const bundleDiscount = qualifiesBundleDiscount ? Math.round(subtotal * 0.1) : 0;
  const estimatedTotal = Math.max(0, subtotal - bundleDiscount);

  const handleAddBoardToBag = async () => {
    const inStockItems = boardItems.filter((item) => (item.stock || 0) > 0);
    if (!inStockItems.length) {
      toast.error("No in-stock items on your board");
      return;
    }
    if (!isLoggedIn) {
      toast.info("Please sign in to add your board to bag");
      navigate("/auth");
      return;
    }

    try {
      setAddingAll(true);
      for (const item of inStockItems) {
        await CartApi.addToCart(item._id, 1);
        dispatch(addToCartAction({ product: item, quantity: 1 }));
      }
      if (inStockItems.length >= 2) {
        dispatch(applyCoupon("BUNDLE10"));
      }
      dispatch(openCartDrawer());
      toast.success(
        inStockItems.length >= 2
          ? `Added ${inStockItems.length} items + applied BUNDLE10 (10% off)!`
          : `Added ${inStockItems.length} item to bag!`
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add board to bag");
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-white px-4 py-8 sm:px-8 lg:px-14 xl:px-20">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B45309]">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Studio Canvas
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#2C1810]">
            Style &amp; Space Moodboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-500">
            Pair outfits or living space essentials side by side. Combine 2+ items to unlock{" "}
            <strong>BUNDLE10</strong> (10% off).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {BOARD_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setBoardTheme(t.id)}
              className={`rounded-xl border px-3.5 py-2 text-left transition cursor-pointer ${
                boardTheme === t.id
                  ? "border-[#3B1D0E] bg-[#3B1D0E] text-white"
                  : "border-stone-200 bg-[#FAF9F7] text-stone-700 hover:border-stone-400"
              }`}
            >
              <p className="text-xs font-bold">{t.label}</p>
              <p
                className={`text-[10px] ${
                  boardTheme === t.id ? "text-stone-300" : "text-stone-500"
                }`}
              >
                {t.hint}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Catalog Picker */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4 space-y-3">
            <h2 className="text-sm font-bold text-stone-900">
              1. Pick Pieces from Zafirah
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products to add..."
                className="w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 py-2 text-xs outline-none focus:border-stone-900"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    categoryFilter === cat
                      ? "bg-stone-900 text-white"
                      : "bg-white text-stone-600 border border-stone-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
              {loading ? (
                <p className="py-10 text-center text-xs text-stone-500">
                  Loading catalog...
                </p>
              ) : (
                filteredCatalog.map((prod) => {
                  const alreadyOnBoard = boardItems.some(
                    (item) => item._id === prod._id
                  );
                  return (
                    <div
                      key={prod._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prod.images?.[0]}
                          alt={prod.title}
                          className="h-12 w-12 rounded-lg object-cover bg-[#F3F2F0] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-stone-900 truncate">
                            {prod.title}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {prod.category} • ₹
                            {Number(prod?.price?.amount || 0).toLocaleString(
                              "en-IN"
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyOnBoard}
                        onClick={() => addToBoard(prod)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-stone-800 disabled:bg-stone-200 disabled:text-stone-500 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        {alreadyOnBoard ? "Added" : "Add"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Interactive Board Canvas */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={boardTitle}
                onChange={(e) => setBoardTitle(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-lg font-bold text-[#2C1810] outline-none border-b border-transparent focus:border-stone-400"
              />
              <button
                type="button"
                onClick={saveBoard}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:border-stone-900 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Save Board
              </button>
            </div>

            {boardItems.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 p-12 text-center">
                <Sparkles className="mx-auto h-9 w-9 text-stone-300 mb-3" />
                <p className="text-sm font-bold text-stone-800">
                  Your {boardTheme === "lookbook" ? "Outfit Lookbook" : "Living Space"} canvas is empty
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Click &ldquo;Add&rdquo; on items from the catalog to preview how they pair together.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {boardItems.map((item, idx) => (
                  <div
                    key={item._id}
                    className="group relative rounded-2xl border border-stone-200 bg-white p-2.5 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-[#F3F2F0] mb-2">
                        <img
                          src={item.images?.[0]}
                          alt={item.title}
                          onClick={() => navigate(`/product-detail/${item._id}`)}
                          className="h-full w-full object-cover cursor-pointer"
                        />
                        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-stone-800">
                          #{idx + 1}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-stone-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-bold text-[#3B1D0E]">
                        ₹{Number(item?.price?.amount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-2">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          aria-label="Move earlier"
                          className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === boardItems.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          aria-label="Move later"
                          className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromBoard(item._id)}
                        aria-label="Remove from board"
                        className="rounded p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1">
                Styling Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes on colors, room placement, or occasion..."
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-stone-900 outline-none focus:border-stone-900"
              />
            </div>

            {/* Summary & Add All */}
            <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-stone-500">
                  Board Total ({boardItems.length} item{boardItems.length === 1 ? "" : "s"})
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#2C1810]">
                    ₹{estimatedTotal.toLocaleString("en-IN")}
                  </span>
                  {qualifiesBundleDiscount && (
                    <span className="text-xs text-stone-400 line-through">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium text-emerald-700">
                  {qualifiesBundleDiscount
                    ? `10% BUNDLE10 savings (-₹${bundleDiscount.toLocaleString("en-IN")}) unlocked`
                    : "Add 2+ items to unlock 10% BUNDLE10 savings"}
                </p>
              </div>

              <button
                type="button"
                disabled={addingAll || boardItems.length === 0}
                onClick={handleAddBoardToBag}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B1D0E] px-6 py-3 text-xs font-semibold text-white hover:bg-[#2A1409] disabled:bg-stone-300 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                {addingAll ? "Adding Board..." : "Add Board to Bag"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Moodboard;
