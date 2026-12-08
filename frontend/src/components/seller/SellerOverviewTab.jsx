import React from "react";
import {
  IndianRupee,
  ShoppingBag,
  Package,
  AlertTriangle,
  Star,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

const TRACKING_STEPS = ["Confirmed", "Packed", "Shipped", "Delivered"];

const SellerOverviewTab = ({
  products,
  analytics,
  onNavigateTab,
  onQuickRestock,
  updatingStockId,
}) => {
  const lowStockItems = products.filter((p) => (p.stock || 0) <= 5);
  const totalReviews = products.reduce(
    (sum, p) => sum + (p.reviews?.length || 0),
    0
  );
  const avgRating = products.length
    ? (
        products.reduce((sum, p) => sum + Number(p.rating || 4.8), 0) /
        products.length
      ).toFixed(1)
    : "—";

  const monthlyRevenue = analytics?.monthlyRevenue || [];
  const maxRevenue = Math.max(
    1,
    ...monthlyRevenue.map((m) => Number(m.revenue || 0))
  );
  const trackingCounts = analytics?.trackingCounts || {};
  const topProducts = analytics?.topProducts || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Total Revenue
            </span>
            <IndianRupee className="h-4 w-4 text-[#3B1D0E]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            ₹{Number(analytics?.totalRevenue || 0).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            From {analytics?.paidOrdersCount || 0} paid orders
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Units Sold
            </span>
            <ShoppingBag className="h-4 w-4 text-[#3B1D0E]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {analytics?.totalUnitsSold || 0}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {analytics?.pendingFulfillmentCount || 0} awaiting shipment
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Catalog & Stock
            </span>
            <Package className="h-4 w-4 text-[#3B1D0E]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {products.length}
          </p>
          <p className="mt-1 text-[11px] text-amber-700 font-medium">
            {lowStockItems.length} low-stock (&le; 5)
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Store Rating
            </span>
            <Star className="h-4 w-4 text-[#F2B23E]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">{avgRating}</p>
          <p className="mt-1 text-[11px] text-stone-500">
            Across {totalReviews} customer review{totalReviews === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Revenue Chart + Fulfillment Pipeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#3B1D0E]" />
                6-Month Sales Revenue
              </h2>
              <p className="text-xs text-stone-500">
                Completed Razorpay orders containing your products
              </p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {monthlyRevenue.map((month) => {
              const heightPct =
                month.revenue > 0
                  ? Math.max(12, Math.round((month.revenue / maxRevenue) * 100))
                  : 4;
              return (
                <div
                  key={month.key}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-[10px] font-semibold text-stone-600 truncate max-w-full">
                    {month.revenue > 0
                      ? `₹${Math.round(month.revenue).toLocaleString("en-IN")}`
                      : "₹0"}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      title={`${month.label}: ₹${month.revenue.toLocaleString("en-IN")} (${month.orders} orders)`}
                      className={`w-full rounded-t-lg transition-all ${
                        month.revenue > 0 ? "bg-[#3B1D0E]" : "bg-stone-200"
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-stone-500">
                    {month.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              Fulfillment Pipeline
            </h2>
            <p className="text-xs text-stone-500 mb-4">
              Track and advance paid customer orders
            </p>
            <div className="space-y-3">
              {TRACKING_STEPS.map((step) => (
                <div
                  key={step}
                  className="flex items-center justify-between rounded-xl bg-[#FAF9F7] px-3.5 py-2.5"
                >
                  <span className="text-xs font-semibold text-stone-700">
                    {step}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-stone-900 border border-stone-200">
                    {trackingCounts[step] || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("orders")}
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
          >
            Manage Orders
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Top Selling + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-bold text-stone-900 mb-3">
            Top Performing Products
          </h2>
          {topProducts.length === 0 ? (
            <p className="text-xs text-stone-500 py-6 text-center bg-[#FAF9F7] rounded-xl">
              Sales breakdown will appear here once paid orders come in.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topProducts.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-[#FAF9F7] p-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-10 w-10 rounded-lg object-cover shrink-0 bg-stone-200"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-stone-200 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-stone-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {item.unitsSold} unit{item.unitsSold === 1 ? "" : "s"} sold
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-stone-900 shrink-0">
                    ₹{Number(item.revenue || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Low & Out-of-Stock Alerts
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("products")}
              className="text-xs font-semibold text-[#3B1D0E] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-xs text-emerald-700 py-6 text-center bg-emerald-50/70 rounded-xl font-medium">
              All products have healthy inventory (&gt; 5 units).
            </p>
          ) : (
            <div className="space-y-2.5">
              {lowStockItems.slice(0, 5).map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-[#FAF9F7] p-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-amber-700 font-medium">
                      {item.stock > 0 ? `${item.stock} remaining` : "Out of stock"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={updatingStockId === item._id}
                    onClick={() =>
                      onQuickRestock(item._id, (item.stock || 0) + 10)
                    }
                    className="shrink-0 rounded-lg bg-stone-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                  >
                    +10 Stock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerOverviewTab;
