import React, { useState } from "react";
import { Tag, Plus, Trash2, Power, Zap } from "lucide-react";
import { toast } from "react-toastify";

const SellerPromotionsTab = ({
  coupons,
  loading,
  products,
  onCreateCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onUpdateFlashDeal,
}) => {
  const [creating, setCreating] = useState(false);
  const [savingFlashId, setSavingFlashId] = useState(null);
  const [form, setForm] = useState({
    code: "",
    discountType: "percent",
    discountValue: "15",
    minOrderAmount: "0",
    maxDiscount: "",
    expiresAt: "",
    usageLimit: "",
  });

  const [flashTargetId, setFlashTargetId] = useState("");
  const [compareAtInput, setCompareAtInput] = useState("");
  const [flashHours, setFlashHours] = useState("24");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setCreating(true);
      await onCreateCoupon({
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        expiresAt: form.expiresAt || null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      });
      setForm({
        code: "",
        discountType: "percent",
        discountValue: "15",
        minOrderAmount: "0",
        maxDiscount: "",
        expiresAt: "",
        usageLimit: "",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleApplyFlashSale = async (e) => {
    e.preventDefault();
    const target = products.find((p) => p._id === flashTargetId);
    if (!target) {
      toast.error("Please select a product");
      return;
    }
    const compareAt = Number(compareAtInput);
    const currentPrice = Number(target?.price?.amount || 0);
    if (!compareAt || compareAt <= currentPrice) {
      toast.error(
        `Original MRP must be higher than current price (₹${currentPrice})`
      );
      return;
    }

    const endsAt = new Date(
      Date.now() + Number(flashHours || 24) * 60 * 60 * 1000
    ).toISOString();

    try {
      setSavingFlashId(target._id);
      await onUpdateFlashDeal(target._id, {
        compareAtPrice: compareAt,
        flashSaleEndsAt: endsAt,
      });
      setFlashTargetId("");
      setCompareAtInput("");
    } finally {
      setSavingFlashId(null);
    }
  };

  const activeDeals = products.filter(
    (p) => Number(p.compareAtPrice || 0) > Number(p?.price?.amount || 0)
  );

  return (
    <div className="space-y-8">
      {/* Create Coupon Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#3B1D0E]" />
            Create Custom Store Promo Code
          </h2>
          <p className="text-xs text-stone-500">
            Shoppers can apply your active codes directly in Bag &amp; Razorpay Checkout.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Coupon Code
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) =>
                setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
              }
              placeholder="e.g. FESTIVE20"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs uppercase outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Discount Type
            </label>
            <select
              value={form.discountType}
              onChange={(e) =>
                setForm((p) => ({ ...p, discountType: e.target.value }))
              }
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat Amount (₹)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Discount Value ({form.discountType === "percent" ? "%" : "₹"})
            </label>
            <input
              type="number"
              min={1}
              max={form.discountType === "percent" ? 80 : undefined}
              required
              value={form.discountValue}
              onChange={(e) =>
                setForm((p) => ({ ...p, discountValue: e.target.value }))
              }
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Min Order (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.minOrderAmount}
              onChange={(e) =>
                setForm((p) => ({ ...p, minOrderAmount: e.target.value }))
              }
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Usage Limit (Optional)
            </label>
            <input
              type="number"
              min={1}
              value={form.usageLimit}
              onChange={(e) =>
                setForm((p) => ({ ...p, usageLimit: e.target.value }))
              }
              placeholder="Unlimited"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={form.expiresAt}
              onChange={(e) =>
                setForm((p) => ({ ...p, expiresAt: e.target.value }))
              }
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1D0E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A1409] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {creating ? "Creating..." : "Create Coupon"}
          </button>
        </div>
      </form>

      {/* Active Coupons List */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-stone-900">Your Promo Codes</h3>
        {loading ? (
          <p className="text-xs text-stone-500">Loading coupons...</p>
        ) : coupons.length === 0 ? (
          <p className="rounded-xl bg-[#FAF9F7] py-6 text-center text-xs text-stone-500">
            No custom coupons yet. Default store codes ZAFIRAH15 and BUNDLE10 are always active.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {coupons.map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs tracking-wider text-[#3B1D0E]">
                      {c.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        c.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {c.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-700 font-medium">
                    {c.discountType === "flat"
                      ? `₹${c.discountValue} flat off`
                      : `${c.discountValue}% off`}
                    {c.minOrderAmount > 0 ? ` • Min ₹${c.minOrderAmount}` : ""}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Used {c.usedCount || 0}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ""} times
                    {c.expiresAt
                      ? ` • Expires ${new Date(c.expiresAt).toLocaleDateString("en-IN")}`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleCoupon(c._id)}
                    title={c.isActive ? "Pause coupon" : "Activate coupon"}
                    className="rounded-lg border border-stone-200 bg-white p-2 text-stone-700 hover:border-stone-900 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCoupon(c._id)}
                    title="Delete coupon"
                    className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Flash Sale & Compare-at-Price Manager */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#B45309]" />
            Flash Sale &amp; Strikethrough MRP Pricing
          </h3>
          <p className="text-xs text-stone-500">
            Show a verified discount badge and limited-time flash countdown on product cards.
          </p>
        </div>

        <form
          onSubmit={handleApplyFlashSale}
          className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Select Product
            </label>
            <select
              value={flashTargetId}
              onChange={(e) => setFlashTargetId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="">Choose a listing...</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} (₹{p?.price?.amount})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Original MRP (₹)
            </label>
            <input
              type="number"
              min={1}
              value={compareAtInput}
              onChange={(e) => setCompareAtInput(e.target.value)}
              placeholder="Higher than sale price"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2 text-xs outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={flashHours}
              onChange={(e) => setFlashHours(e.target.value)}
              className="rounded-xl border border-stone-200 bg-[#FAF9F7] px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="12">12h</option>
              <option value="24">24h</option>
              <option value="48">48h</option>
              <option value="72">72h</option>
            </select>
            <button
              type="submit"
              disabled={Boolean(savingFlashId)}
              className="flex-1 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              Launch
            </button>
          </div>
        </form>

        {activeDeals.length > 0 && (
          <div className="space-y-2">
            {activeDeals.map((deal) => (
              <div
                key={deal._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF9F7] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-stone-900">
                    {deal.title}
                  </span>
                  <span className="ml-2 text-stone-600">
                    ₹{deal.price?.amount} (was ₹{deal.compareAtPrice})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFlashDeal(deal._id, {
                      compareAtPrice: null,
                      flashSaleEndsAt: null,
                    })
                  }
                  className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  End Deal
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerPromotionsTab;
