import React, { useMemo, useState } from "react";
import { Search, Download, MapPin, PackageCheck } from "lucide-react";

const TRACKING_OPTIONS = ["Confirmed", "Packed", "Shipped", "Delivered"];

const STATUS_BADGE = {
  Confirmed: "bg-stone-100 text-stone-800",
  Packed: "bg-amber-50 text-amber-800",
  Shipped: "bg-blue-50 text-blue-800",
  Delivered: "bg-emerald-50 text-emerald-800",
};

const SellerOrdersTab = ({ orders, loading, onUpdateTracking }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [trackingFilter, setTrackingFilter] = useState("All");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      if (
        trackingFilter !== "All" &&
        (order.trackingStatus || "Confirmed") !== trackingFilter
      ) {
        return false;
      }
      if (!q) return true;
      const addr = order.deliveryAddress || {};
      const itemTitles = (order.items || [])
        .map((i) => i?.product?.title || "")
        .join(" ");
      const hay = `${order.order_id || ""} ${addr.fullName || ""} ${
        addr.city || ""
      } ${addr.email || ""} ${itemTitles}`.toLowerCase();
      return hay.includes(q);
    });
  }, [orders, searchTerm, trackingFilter]);

  const handleTrackingChange = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await onUpdateTracking(orderId, nextStatus);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const exportCsv = () => {
    const header = [
      "Order ID",
      "Date",
      "Customer",
      "City",
      "State",
      "Payment Status",
      "Fulfillment Status",
      "Units",
      "Seller Subtotal (INR)",
    ];
    const rows = filteredOrders.map((o) => [
      o.order_id,
      new Date(o.createdAt).toISOString().slice(0, 10),
      o.deliveryAddress?.fullName || "",
      o.deliveryAddress?.city || "",
      o.deliveryAddress?.state || "",
      o.status,
      o.trackingStatus || "Confirmed",
      o.sellerUnits,
      o.sellerSubtotal,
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
    link.download = `zafirah-seller-orders.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-stone-200 border-t-stone-900" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search order ID, customer, city, or product..."
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] pl-9 pr-3 py-2 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["All", ...TRACKING_OPTIONS].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setTrackingFilter(status)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                trackingFilter === status
                  ? "bg-stone-900 text-white"
                  : "bg-[#FAF9F7] text-stone-600 hover:bg-stone-200"
              }`}
            >
              {status}
            </button>
          ))}
          {filteredOrders.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF9F7] p-10 text-center">
          <PackageCheck className="mx-auto h-10 w-10 text-stone-300 mb-3" />
          <h3 className="text-sm font-bold text-stone-900">
            No matching orders
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Orders containing your products will appear here once customers check out.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const addr = order.deliveryAddress || {};
            const isPaid = order.status === "Success";
            return (
              <div
                key={order._id}
                className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-stone-900">
                        {order.order_id}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700"
                            : order.status === "Failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        Payment: {order.status}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          STATUS_BADGE[order.trackingStatus || "Confirmed"] ||
                          "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {order.trackingStatus || "Confirmed"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500">
                      Placed on{" "}
                      {new Date(order.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                        Your Revenue
                      </p>
                      <p className="text-sm font-bold text-stone-900">
                        ₹{Number(order.sellerSubtotal || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <select
                      value={order.trackingStatus || "Confirmed"}
                      disabled={!isPaid || updatingOrderId === order._id}
                      onChange={(e) =>
                        handleTrackingChange(order._id, e.target.value)
                      }
                      aria-label="Update fulfillment status"
                      className="rounded-xl border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-xs font-semibold text-stone-800 outline-none focus:border-stone-900 disabled:opacity-50 cursor-pointer"
                    >
                      {TRACKING_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Items + Shipping Address */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="lg:col-span-2 space-y-2">
                    {(order.items || []).map((item, idx) => (
                      <div
                        key={item._id || idx}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF9F7] p-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.product?.images?.[0] ? (
                            <img
                              src={item.product.images[0]}
                              alt={item.product?.title || "Product"}
                              className="h-11 w-11 rounded-lg object-cover shrink-0 bg-stone-200"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-lg bg-stone-200 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-stone-900 truncate">
                              {item.product?.title || "Product"}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              Qty: {item.quantity} × ₹
                              {Number(item.price || 0).toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-stone-900 shrink-0">
                          ₹
                          {(
                            Number(item.price || 0) * Number(item.quantity || 1)
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-stone-100 bg-[#FAF9F7] p-3 text-xs">
                    <p className="font-semibold text-stone-900 flex items-center gap-1.5 mb-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#3B1D0E]" />
                      Shipping Address
                    </p>
                    <p className="font-semibold text-stone-800">
                      {addr.fullName}
                    </p>
                    <p className="text-stone-600">{addr.addressLine}</p>
                    <p className="text-stone-600">
                      {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="mt-1 text-stone-500">
                      {addr.phone} • {addr.email}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SellerOrdersTab;
