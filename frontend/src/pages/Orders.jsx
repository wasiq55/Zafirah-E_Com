import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { axiosInstance } from "../config/axiosInstance";
import { CheckCircle2, Printer } from "lucide-react";

const TRACKING_STEPS = ["Confirmed", "Packed", "Shipped", "Delivered"];

const Orders = () => {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await axiosInstance.get("/payment/my-orders");
        const orderData = response.data?.orders || [];
        setOrders(Array.isArray(orderData) ? orderData : []);
      } catch (err) {
        console.error("Error fetching orders:", err);
        setError(
          err.response?.data?.message || "Unable to load your orders"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const getOrderStatus = (order) => order.status || "Confirmed";

  const getTrackingIndex = (order) => {
    if (order.status === "Failed") return -1;
    const idx = TRACKING_STEPS.indexOf(order.trackingStatus || "Confirmed");
    return idx >= 0 ? idx : 0;
  };

  const getOrderDate = (order) => {
    const date = order.createdAt || order.created_at;
    if (!date) return "Date unavailable";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getProductImage = (product) =>
    product?.images?.[0] || "https://via.placeholder.com/150";

  const getProductTitle = (product) => product?.title || "Product";

  const getProductPrice = (item) =>
    item.price || item.product?.price?.amount || 0;

  const getTotalAmount = (order) => order.amount || 0;

  const handlePrintInvoice = (order) => {
    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) return;

    const itemsRows = (order.items || [])
      .map((item) => {
        const title = getProductTitle(item.product);
        const price = Number(getProductPrice(item));
        const qty = Number(item.quantity || 1);
        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e5e5e5;">${title}</td>
            <td style="padding:10px;border-bottom:1px solid #e5e5e5;text-align:center;">${qty}</td>
            <td style="padding:10px;border-bottom:1px solid #e5e5e5;text-align:right;">₹${price.toLocaleString("en-IN")}</td>
            <td style="padding:10px;border-bottom:1px solid #e5e5e5;text-align:right;">₹${(price * qty).toLocaleString("en-IN")}</td>
          </tr>`;
      })
      .join("");

    const addr = order.deliveryAddress || {};
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Zafirah Invoice - ${order._id}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #1c1917; }
            h1 { margin: 0; letter-spacing: 3px; font-size: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 13px; }
            th { text-align: left; background: #f5f5f4; padding: 10px; border-bottom: 1px solid #d6d3d1; }
            .meta { margin-top: 16px; font-size: 13px; color: #57534e; line-height: 1.6; }
            .totals { margin-top: 20px; margin-left: auto; width: 280px; font-size: 13px; }
            .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
            .grand { font-weight: bold; font-size: 16px; border-top: 1px solid #1c1917; padding-top: 8px; margin-top: 6px; }
          </style>
        </head>
        <body>
          <h1>ZAFIRAH STUDIO</h1>
          <p style="font-size:12px;color:#78716c;margin-top:4px;">Tax Invoice &amp; Order Receipt</p>
          <div class="meta">
            <strong>Order ID:</strong> ${order._id}<br/>
            <strong>Order Date:</strong> ${getOrderDate(order)}<br/>
            <strong>Status:</strong> ${getOrderStatus(order)}<br/>
            <strong>Deliver To:</strong> ${addr.fullName || ""}, ${addr.addressLine || ""}, ${addr.city || ""}, ${addr.state || ""} - ${addr.pincode || ""} (${addr.phone || ""})
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Unit Price</th>
                <th style="text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>
          <div class="totals">
            ${order.subtotal ? `<div><span>Subtotal</span><span>₹${Number(order.subtotal).toLocaleString("en-IN")}</span></div>` : ""}
            ${order.discountAmount ? `<div><span>Discount (${order.couponCode || "Promo"})</span><span>-₹${Number(order.discountAmount).toLocaleString("en-IN")}</span></div>` : ""}
            <div><span>Shipping</span><span>${order.shippingFee ? `₹${order.shippingFee}` : "Free"}</span></div>
            <div class="grand"><span>Amount Paid</span><span>₹${Number(getTotalAmount(order)).toLocaleString("en-IN")}</span></div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-stone-200 border-t-stone-900" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="bg-[#F7F6F4] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-semibold text-red-600 mb-4">{error}</h2>
          <button
            onClick={() => navigate("/")}
            className="bg-stone-900 text-white px-6 py-3 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white px-4 py-8 sm:px-8 lg:px-12">
      <div className="w-full">
        <div className="flex items-center justify-between gap-4 mb-8 border-b border-stone-200 pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
              Your Orders
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Track shipments and download invoices for your Zafirah purchases
            </p>
          </div>

          <button
            onClick={() => navigate("/")}
            className="hidden sm:block bg-stone-900 hover:bg-stone-800 text-white px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-[#F7F6F4] rounded-2xl border border-stone-200 p-10 text-center">
            <div className="text-5xl mb-4">📦</div>
            <h2 className="text-xl font-bold text-stone-900 mb-2">
              No Orders Yet
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mb-6">
              You haven&apos;t placed any orders yet.
            </p>
            <button
              onClick={() => navigate("/")}
              className="bg-stone-900 hover:bg-stone-800 text-white px-6 py-3 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order, orderIndex) => {
              const activeStep = getTrackingIndex(order);

              return (
                <div
                  key={order._id || orderIndex}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden"
                >
                  <div className="bg-[#F7F6F4] border-b border-stone-200 px-4 sm:px-5 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-stone-500">
                          Order Date
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-stone-900">
                          {getOrderDate(order)}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wide text-stone-500">
                          Order ID
                        </p>
                        <p className="text-xs sm:text-sm font-medium text-stone-700 break-all">
                          {order._id || "Unavailable"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                            order.status === "Failed"
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {getOrderStatus(order)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handlePrintInvoice(order)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-800 hover:border-stone-900 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Invoice
                        </button>
                      </div>
                    </div>

                    {/* 4-Step Order Tracking Stepper */}
                    {activeStep >= 0 && (
                      <div className="mt-4 border-t border-stone-200/80 pt-4">
                        <div className="grid grid-cols-4 gap-2">
                          {TRACKING_STEPS.map((step, idx) => {
                            const done = idx <= activeStep;
                            return (
                              <div key={step} className="flex flex-col items-start gap-1">
                                <div className="flex w-full items-center gap-1.5">
                                  <CheckCircle2
                                    className={`h-4 w-4 shrink-0 ${
                                      done ? "text-emerald-700" : "text-stone-300"
                                    }`}
                                  />
                                  <div
                                    className={`h-1 flex-1 rounded-full ${
                                      done ? "bg-emerald-600" : "bg-stone-200"
                                    }`}
                                  />
                                </div>
                                <span
                                  className={`text-[10px] sm:text-xs font-medium ${
                                    done ? "text-stone-900" : "text-stone-400"
                                  }`}
                                >
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-5">
                    <div className="space-y-4">
                      {order.items?.map((item, itemIndex) => {
                        const product = item.product;

                        return (
                          <div
                            key={item._id || itemIndex}
                            className="flex gap-3 sm:gap-4 border-b border-stone-200 pb-4 last:border-b-0 last:pb-0"
                          >
                            <img
                              src={getProductImage(product)}
                              alt={getProductTitle(product)}
                              className="w-20 h-20 sm:w-28 sm:h-28 shrink-0 rounded-xl object-cover bg-[#F3F2F0] border border-stone-200"
                            />

                            <div className="min-w-0 flex-1">
                              <h3 className="font-semibold text-stone-900 text-sm sm:text-base truncate">
                                {getProductTitle(product)}
                              </h3>
                              <p className="text-xs sm:text-sm text-stone-500 mt-1.5">
                                Quantity: {item.quantity}
                              </p>
                              <p className="text-xs sm:text-sm text-stone-700 mt-0.5">
                                Price: ₹{Number(getProductPrice(item)).toLocaleString("en-IN")}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-5 pt-4 border-t border-stone-200">
                      <div className="space-y-0.5">
                        {order.discountAmount > 0 && (
                          <p className="text-xs text-emerald-700 font-medium">
                            Saved ₹{Number(order.discountAmount).toLocaleString("en-IN")} ({order.couponCode})
                          </p>
                        )}
                        <p className="text-xs text-stone-500">Total Amount</p>
                        <p className="text-xl font-bold text-stone-900">
                          ₹{Number(getTotalAmount(order)).toLocaleString("en-IN")}
                        </p>
                      </div>

                      <button
                        onClick={() => navigate("/")}
                        className="bg-stone-100 hover:bg-stone-200 text-stone-800 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        Continue Shopping
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          onClick={() => navigate("/")}
          className="sm:hidden w-full mt-6 bg-stone-900 hover:bg-stone-800 text-white px-5 py-3 rounded-xl text-xs font-semibold cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>
    </div>
  );
};

export default Orders;
