import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { axiosInstance } from "../config/axiosInstance";
import * as CartApi from "../api/CartApi";
import {
  addToCart as addToCartAction,
  openCartDrawer,
} from "../store/features/cartSlice";
import { toast } from "react-toastify";
import { CheckCircle2, Printer, RotateCcw } from "lucide-react";

const TRACKING_STEPS = ["Confirmed", "Packed", "Shipped", "Delivered"];

const Orders = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reorderingId, setReorderingId] = useState(null);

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

  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const handlePrintInvoice = (order) => {
    const win = window.open("", "_blank", "width=900,height=980");
    if (!win) return;

    const itemsRows = (order.items || [])
      .map((item, idx) => {
        const title = escapeHtml(getProductTitle(item.product));
        const imgUrl = escapeHtml(getProductImage(item.product));
        const price = Number(getProductPrice(item));
        const qty = Number(item.quantity || 1);
        return `
          <tr>
            <td class="idx">${String(idx + 1).padStart(2, "0")}</td>
            <td>
              <div class="prod-cell">
                <img src="${imgUrl}" alt="${title}" class="prod-img" />
                <div>
                  <div class="prod-title">${title}</div>
                  <div class="prod-sub">Verified Zafirah Listing</div>
                </div>
              </div>
            </td>
            <td class="center"><span class="qty-pill">${qty}</span></td>
            <td class="right">₹${price.toLocaleString("en-IN")}</td>
            <td class="right bold">₹${(price * qty).toLocaleString("en-IN")}</td>
          </tr>`;
      })
      .join("");

    const totalPaid = Number(getTotalAmount(order));
    const taxableValue = Math.round(totalPaid / 1.18);
    const halfGst = Math.round((totalPaid - taxableValue) / 2);
    const gstAmount = Math.max(0, totalPaid - taxableValue);
    const addr = order.deliveryAddress || {};
    const statusText = escapeHtml(getOrderStatus(order));
    const trackingText = escapeHtml(order.trackingStatus || "Confirmed");
    const isFailed = order.status === "Failed";
    const invoiceNo = `ZF-${String(order._id || "000000").slice(-6).toUpperCase()}`;

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Zafirah Invoice - ${invoiceNo}</title>
          <style>
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            @page {
              size: A4;
              margin: 12mm;
            }
            body {
              margin: 0;
              padding: 24px;
              font-family: "Segoe UI", Arial, sans-serif;
              background: #f5f2ed;
              color: #1c1917;
            }
            .sheet {
              max-width: 820px;
              margin: 0 auto;
              background: #ffffff;
              border-radius: 18px;
              overflow: hidden;
              box-shadow: 0 18px 45px rgba(44, 24, 16, 0.12);
              border: 1px solid #e7e2da;
            }
            .gold-bar {
              height: 6px;
              background: linear-gradient(90deg, #f2b23e 0%, #d97706 50%, #f2b23e 100%);
            }
            .header {
              background: linear-gradient(135deg, #2c1810 0%, #3b1d0e 65%, #5c2e14 100%);
              color: #ffffff;
              padding: 28px 32px;
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              gap: 20px;
            }
            .brand {
              font-size: 24px;
              font-weight: 800;
              letter-spacing: 5px;
              margin: 0;
              color: #f2b23e;
            }
            .brand-sub {
              margin: 6px 0 0;
              font-size: 12px;
              color: #e7dfd5;
              letter-spacing: 0.4px;
            }
            .invoice-badge {
              text-align: right;
            }
            .invoice-tag {
              display: inline-block;
              background: rgba(242, 178, 62, 0.18);
              color: #f2b23e;
              border: 1px solid rgba(242, 178, 62, 0.45);
              padding: 4px 12px;
              border-radius: 999px;
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 1.5px;
              text-transform: uppercase;
            }
            .invoice-no {
              margin: 8px 0 2px;
              font-size: 18px;
              font-weight: 700;
            }
            .invoice-date {
              font-size: 12px;
              color: #d6ccc2;
            }
            .content {
              padding: 28px 32px;
            }
            .cards {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 16px;
              margin-bottom: 24px;
            }
            .card {
              background: #faf7f2;
              border: 1px solid #ece5da;
              border-radius: 14px;
              padding: 16px 18px;
            }
            .card-label {
              font-size: 10px;
              font-weight: 700;
              letter-spacing: 1.4px;
              text-transform: uppercase;
              color: #9a6b3b;
              margin: 0 0 8px;
            }
            .card-title {
              font-size: 14px;
              font-weight: 700;
              color: #2c1810;
              margin: 0 0 4px;
            }
            .card-line {
              font-size: 12px;
              color: #57534e;
              line-height: 1.55;
              margin: 0;
            }
            .pill-row {
              display: flex;
              flex-wrap: wrap;
              gap: 8px;
              margin-top: 10px;
            }
            .pill-paid {
              background: ${isFailed ? "#fee2e2" : "#dcfce7"};
              color: ${isFailed ? "#b91c1c" : "#166534"};
              padding: 4px 10px;
              border-radius: 999px;
              font-size: 11px;
              font-weight: 700;
            }
            .pill-track {
              background: #fef3c7;
              color: #92400e;
              padding: 4px 10px;
              border-radius: 999px;
              font-size: 11px;
              font-weight: 700;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 8px;
              border-radius: 12px;
              overflow: hidden;
            }
            thead th {
              background: #3b1d0e;
              color: #ffffff;
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 1px;
              padding: 12px 14px;
              text-align: left;
            }
            tbody td {
              padding: 12px 14px;
              border-bottom: 1px solid #efeae2;
              font-size: 12.5px;
              vertical-align: middle;
            }
            tbody tr:nth-child(even) {
              background: #fcfaf7;
            }
            .idx {
              color: #a8a29e;
              font-weight: 700;
              width: 36px;
            }
            .prod-cell {
              display: flex;
              align-items: center;
              gap: 10px;
            }
            .prod-img {
              width: 40px;
              height: 40px;
              border-radius: 8px;
              object-fit: cover;
              border: 1px solid #e7e2da;
              background: #f3f2f0;
            }
            .prod-title {
              font-weight: 700;
              color: #1c1917;
            }
            .prod-sub {
              font-size: 10.5px;
              color: #78716c;
              margin-top: 2px;
            }
            .qty-pill {
              display: inline-block;
              background: #f5efe6;
              color: #3b1d0e;
              font-weight: 700;
              padding: 3px 10px;
              border-radius: 999px;
              font-size: 11.5px;
            }
            .center { text-align: center !important; }
            .right { text-align: right !important; }
            .bold { font-weight: 700; color: #2c1810; }
            .bottom-grid {
              display: grid;
              grid-template-columns: 1.1fr 0.9fr;
              gap: 20px;
              margin-top: 24px;
              align-items: start;
            }
            .note-box {
              background: #faf7f2;
              border-left: 4px solid #f2b23e;
              border-radius: 10px;
              padding: 14px 16px;
              font-size: 11.5px;
              color: #57534e;
              line-height: 1.6;
            }
            .totals-box {
              background: #faf7f2;
              border: 1px solid #ece5da;
              border-radius: 14px;
              overflow: hidden;
            }
            .totals-body {
              padding: 14px 18px;
              font-size: 12.5px;
            }
            .t-row {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              color: #57534e;
            }
            .t-row.discount {
              color: #15803d;
              font-weight: 600;
            }
            .grand-bar {
              background: linear-gradient(135deg, #2c1810 0%, #3b1d0e 100%);
              color: #ffffff;
              padding: 14px 18px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 15px;
              font-weight: 800;
            }
            .grand-bar span:last-child {
              color: #f2b23e;
              font-size: 18px;
            }
            .footer {
              background: #faf7f2;
              border-top: 1px solid #ece5da;
              padding: 16px 32px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 11px;
              color: #78716c;
            }
            .print-actions {
              max-width: 820px;
              margin: 0 auto 14px;
              display: flex;
              justify-content: flex-end;
              gap: 10px;
            }
            .btn-print {
              background: #3b1d0e;
              color: #ffffff;
              border: none;
              border-radius: 10px;
              padding: 10px 18px;
              font-size: 12px;
              font-weight: 700;
              cursor: pointer;
            }
            .btn-close {
              background: #ffffff;
              color: #2c1817;
              border: 1px solid #d6d3d1;
              border-radius: 10px;
              padding: 10px 16px;
              font-size: 12px;
              font-weight: 600;
              cursor: pointer;
            }
            @media print {
              body { background: #ffffff; padding: 0; }
              .sheet { box-shadow: none; border-radius: 0; border: none; }
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="print-actions no-print">
            <button class="btn-close" onclick="window.close()">Close</button>
            <button class="btn-print" onclick="window.print()">Print / Save PDF</button>
          </div>
          <div class="sheet">
            <div class="gold-bar"></div>
            <div class="header">
              <div>
                <h1 class="brand">ZAFIRAH STUDIO</h1>
                <p class="brand-sub">Curated Marketplace &middot; Tax Invoice &amp; Order Receipt</p>
              </div>
              <div class="invoice-badge">
                <span class="invoice-tag">Tax Invoice</span>
                <div class="invoice-no">${invoiceNo}</div>
                <div class="invoice-date">Issued ${escapeHtml(getOrderDate(order))}</div>
              </div>
            </div>

            <div class="content">
              <div class="cards">
                <div class="card">
                  <p class="card-label">Billed &amp; Delivered To</p>
                  <p class="card-title">${escapeHtml(addr.fullName || "Valued Customer")}</p>
                  <p class="card-line">
                    ${escapeHtml(addr.addressLine || "")}<br/>
                    ${escapeHtml(addr.city || "")}${addr.state ? `, ${escapeHtml(addr.state)}` : ""}${addr.pincode ? ` - ${escapeHtml(addr.pincode)}` : ""}<br/>
                    ${addr.phone ? `Phone: ${escapeHtml(addr.phone)}` : ""}${addr.email ? ` &middot; ${escapeHtml(addr.email)}` : ""}
                  </p>
                </div>

                <div class="card">
                  <p class="card-label">Order &amp; Payment Info</p>
                  <p class="card-line">
                    <strong>Order ID:</strong> ${escapeHtml(order._id)}<br/>
                    ${order.order_id ? `<strong>Gateway Ref:</strong> ${escapeHtml(order.order_id)}<br/>` : ""}
                    ${order.payment_id ? `<strong>Payment ID:</strong> ${escapeHtml(order.payment_id)}<br/>` : ""}
                    <strong>Payment Method:</strong> Razorpay Online
                  </p>
                  <div class="pill-row">
                    <span class="pill-paid">Payment: ${statusText}</span>
                    <span class="pill-track">Stage: ${trackingText}</span>
                  </div>
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Product</th>
                    <th class="center">Qty</th>
                    <th class="right">Unit Price</th>
                    <th class="right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${itemsRows}</tbody>
              </table>

              <div class="bottom-grid">
                <div class="note-box">
                  <strong style="color:#2c1810;">Thank you for shopping with Zafirah Studio!</strong><br/>
                  All prices are inclusive of applicable GST (9% CGST + 9% SGST). For 7-day returns or support, reach out with your Order ID <strong>${invoiceNo}</strong>.
                </div>

                <div class="totals-box">
                  <div class="totals-body">
                    ${order.subtotal ? `<div class="t-row"><span>Subtotal</span><span>₹${Number(order.subtotal).toLocaleString("en-IN")}</span></div>` : ""}
                    ${order.discountAmount ? `<div class="t-row discount"><span>Promo (${escapeHtml(order.couponCode || "Promo")})</span><span>-₹${Number(order.discountAmount).toLocaleString("en-IN")}</span></div>` : ""}
                    <div class="t-row"><span>Shipping Fee</span><span>${order.shippingFee ? `₹${Number(order.shippingFee).toLocaleString("en-IN")}` : "Free"}</span></div>
                    <div class="t-row"><span>Taxable Value</span><span>₹${taxableValue.toLocaleString("en-IN")}</span></div>
                    <div class="t-row"><span>CGST (9%) + SGST (9%)</span><span>₹${halfGst.toLocaleString("en-IN")} + ₹${Math.max(0, gstAmount - halfGst).toLocaleString("en-IN")}</span></div>
                  </div>
                  <div class="grand-bar">
                    <span>Amount Paid</span>
                    <span>₹${totalPaid.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="footer">
              <span>Zafirah Studio &middot; Computer-generated GST Invoice</span>
              <span>7-Day Easy Returns &middot; 100% Authentic</span>
            </div>
          </div>
          <script>
            window.onload = function () {
              setTimeout(function () { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleReorder = async (order) => {
    const orderItems = (order.items || []).filter((item) => item.product?._id);
    if (!orderItems.length) return;
    try {
      setReorderingId(order._id);
      for (const item of orderItems) {
        await CartApi.addToCart(item.product._id, item.quantity || 1);
        dispatch(
          addToCartAction({
            product: item.product,
            quantity: item.quantity || 1,
          })
        );
      }
      dispatch(openCartDrawer());
      toast.success("Items added back to your bag!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reorder items");
    } finally {
      setReorderingId(null);
    }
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

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={reorderingId === order._id}
                          onClick={() => handleReorder(order)}
                          className="inline-flex items-center gap-1.5 bg-[#3B1D0E] hover:bg-[#2A1409] text-white px-4 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {reorderingId === order._id ? "Adding..." : "Reorder"}
                        </button>
                        <button
                          onClick={() => navigate("/")}
                          className="bg-stone-100 hover:bg-stone-200 text-stone-800 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Continue Shopping
                        </button>
                      </div>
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
