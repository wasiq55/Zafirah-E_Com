const mongoose = require("mongoose");
const paymentModel = require("../models/payment.model");
const cartModel = require("../models/cart.model");
const productModel = require("../models/product.model");
const couponModel = require("../models/coupon.model");
const razorpayInstance = require("../services/payment.service");
const crypto = require("crypto");

const PROMO_CODES = {
  ZAFIRAH15: 0.15,
};
const FREE_SHIPPING_THRESHOLD = 1499;
const STANDARD_SHIPPING_FEE = 99;

const resolveCouponDiscount = async (rawCode, subtotal, itemCount = 1) => {
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!code) {
    return { valid: false, code: "", discountAmount: 0, message: "Enter a promo code" };
  }

  if (PROMO_CODES[code]) {
    const discountAmount = Math.round(subtotal * PROMO_CODES[code]);
    return {
      valid: true,
      code,
      discountType: "percent",
      discountValue: PROMO_CODES[code] * 100,
      discountAmount,
      message: `${code} applied (${Math.round(PROMO_CODES[code] * 100)}% off)`,
    };
  }

  if (code === "BUNDLE10") {
    if (itemCount < 2) {
      return {
        valid: false,
        code: "",
        discountAmount: 0,
        message: "BUNDLE10 requires at least 2 items in your bag",
      };
    }
    const discountAmount = Math.round(subtotal * 0.1);
    return {
      valid: true,
      code,
      discountType: "percent",
      discountValue: 10,
      discountAmount,
      message: "BUNDLE10 applied (10% bundle savings)",
    };
  }

  const dbCoupon = await couponModel.findOne({ code }).lean();
  if (!dbCoupon || !dbCoupon.isActive) {
    return { valid: false, code: "", discountAmount: 0, message: "Invalid or inactive promo code" };
  }

  if (dbCoupon.expiresAt && new Date(dbCoupon.expiresAt) < new Date()) {
    return { valid: false, code: "", discountAmount: 0, message: "This promo code has expired" };
  }

  if (dbCoupon.usageLimit && dbCoupon.usedCount >= dbCoupon.usageLimit) {
    return { valid: false, code: "", discountAmount: 0, message: "This promo code has reached its usage limit" };
  }

  if (dbCoupon.minOrderAmount && subtotal < dbCoupon.minOrderAmount) {
    return {
      valid: false,
      code: "",
      discountAmount: 0,
      message: `Minimum order of ₹${Number(dbCoupon.minOrderAmount).toLocaleString("en-IN")} required for ${code}`,
    };
  }

  let discountAmount = 0;
  if (dbCoupon.discountType === "flat") {
    discountAmount = Math.round(dbCoupon.discountValue);
  } else {
    discountAmount = Math.round((subtotal * dbCoupon.discountValue) / 100);
    if (dbCoupon.maxDiscount) {
      discountAmount = Math.min(discountAmount, Math.round(dbCoupon.maxDiscount));
    }
  }

  discountAmount = Math.max(0, Math.min(discountAmount, Math.max(0, subtotal - 1)));

  return {
    valid: true,
    code: dbCoupon.code,
    discountType: dbCoupon.discountType,
    discountValue: dbCoupon.discountValue,
    minOrderAmount: dbCoupon.minOrderAmount || 0,
    maxDiscount: dbCoupon.maxDiscount || null,
    discountAmount,
    message:
      dbCoupon.discountType === "flat"
        ? `${dbCoupon.code} applied (₹${dbCoupon.discountValue} off)`
        : `${dbCoupon.code} applied (${dbCoupon.discountValue}% off)`,
  };
};

const createOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const { deliveryAddress, couponCode } = req.body;

    if (
      !deliveryAddress ||
      !deliveryAddress.fullName ||
      !deliveryAddress.phone ||
      !deliveryAddress.email ||
      !deliveryAddress.addressLine ||
      !deliveryAddress.city ||
      !deliveryAddress.state ||
      !deliveryAddress.pincode
    ) {
      return res.status(400).json({
        message: "Complete delivery address is required",
      });
    }

    const cart = await cartModel.findOne({ user: userId }).populate({
      path: "items.product",
      select: "title price stock",
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty",
      });
    }

    let totalAmount = 0;
    const paymentItems = [];

    for (const item of cart.items) {
      if (!item.product) {
        return res.status(400).json({
          message: "A product in your cart is unavailable",
        });
      }

      const productPrice = Number(item.product.price?.amount);
      const productStock = Number(item.product.stock);
      const quantity = Number(item.quantity);

      if (!Number.isFinite(productPrice) || productPrice <= 0) {
        return res.status(400).json({
          message: `${item.product.title} has an invalid price`,
        });
      }

      if (!Number.isFinite(quantity) || quantity <= 0) {
        return res.status(400).json({
          message: "Invalid product quantity",
        });
      }

      if (productStock < quantity) {
        return res.status(400).json({
          message: `${item.product.title} has insufficient stock`,
        });
      }

      totalAmount += productPrice * quantity;

      paymentItems.push({
        product: item.product._id,
        quantity,
        price: productPrice,
      });
    }

    const subtotal = Number(totalAmount.toFixed(2));

    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return res.status(400).json({
        message: "Invalid cart amount",
      });
    }

    const totalUnitsInCart = paymentItems.reduce((sum, item) => sum + item.quantity, 0);
    const couponCheck = couponCode
      ? await resolveCouponDiscount(couponCode, subtotal, totalUnitsInCart)
      : { valid: false, code: "", discountAmount: 0 };
    const discountAmount = couponCheck.valid ? couponCheck.discountAmount : 0;
    const discountedSubtotal = Math.max(1, subtotal - discountAmount);
    const shippingFee =
      discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    totalAmount = Number((discountedSubtotal + shippingFee).toFixed(2));

    const razorpayAmount = Math.round(totalAmount * 100);

    if (!Number.isInteger(razorpayAmount) || razorpayAmount <= 0) {
      return res.status(400).json({
        message: "Invalid Razorpay amount",
      });
    }

    console.log("Payment amount:", {
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      razorpayAmount,
    });

    const options = {
      amount: razorpayAmount,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const razorpayOrder = await razorpayInstance.orders.create(options);

    const payment = await paymentModel.create({
      items: paymentItems,
      subtotal,
      discountAmount,
      shippingFee,
      couponCode: couponCheck.valid ? couponCheck.code : undefined,
      amount: totalAmount,
      currency: "INR",
      order_id: razorpayOrder.id,
      user: userId,
      deliveryAddress,
      status: "Pending",
      trackingStatus: "Confirmed",
    });

    return res.status(201).json({
      message: "Order created successfully",
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
      },
      paymentId: payment._id,
      razorpay_key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Create order error:", {
      message: error.message,
      description: error.description,
      statusCode: error.statusCode,
      error: error.error,
    });

    return res.status(500).json({
      message: error.description || error.message || "Internal Server Error",
    });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: "Payment verification details are required",
      });
    }

    const sign = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      await paymentModel.findOneAndUpdate(
        { order_id: razorpay_order_id },
        {
          status: "Failed",
          payment_id: razorpay_payment_id,
        }
      );

      return res.status(400).json({
        message: "Payment verification failed",
      });
    }

    const payment = await paymentModel.findOneAndUpdate(
      {
        order_id: razorpay_order_id,
        user: req.user._id,
      },
      {
        status: "Success",
        payment_id: razorpay_payment_id,
        signature: razorpay_signature,
      },
      {
        new: true,
      }
    );

    if (!payment) {
      return res.status(404).json({
        message: "Payment record not found",
      });
    }

    // Decrement product stock cleanly for each purchased item
    if (Array.isArray(payment.items)) {
      await Promise.all(
        payment.items.map((item) =>
          productModel.findOneAndUpdate(
            { _id: item.product, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } }
          )
        )
      );
    }

    await cartModel.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          items: [],
        },
      }
    );

    if (payment.couponCode && !PROMO_CODES[payment.couponCode] && payment.couponCode !== "BUNDLE10") {
      await couponModel.findOneAndUpdate(
        { code: payment.couponCode },
        { $inc: { usedCount: 1 } }
      );
    }

    return res.status(200).json({
      message: "Payment verification successful",
      payment,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const userId = req.user._id;

    const orders = await paymentModel
      .find({ user: userId })
      .populate({
        path: "items.product",
        select: "title description images price",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Orders fetched successfully",
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      message: "Unable to fetch orders",
    });
  }
};

const ALLOWED_TRACKING_STATUSES = [
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
];

const buildMonthBuckets = () => {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-US", { month: "short" });
    buckets.push({ key, label, revenue: 0, orders: 0 });
  }
  return buckets;
};

const getSellerOrders = async (req, res) => {
  try {
    const sellerId = req.seller._id;
    const sellerProducts = await productModel
      .find({ seller: sellerId })
      .select("_id title images price")
      .lean();

    const sellerProductIds = sellerProducts.map((p) => p._id);
    const sellerIdSet = new Set(sellerProductIds.map((id) => String(id)));

    if (sellerProductIds.length === 0) {
      return res.status(200).json({
        orders: [],
        analytics: {
          totalRevenue: 0,
          paidOrdersCount: 0,
          totalUnitsSold: 0,
          pendingFulfillmentCount: 0,
          trackingCounts: {
            Confirmed: 0,
            Packed: 0,
            Shipped: 0,
            Delivered: 0,
          },
          monthlyRevenue: buildMonthBuckets(),
          topProducts: [],
        },
      });
    }

    const rawOrders = await paymentModel
      .find({
        $or: [
          { "items.product": { $in: sellerProductIds } },
          { product_id: { $in: sellerProductIds } },
        ],
      })
      .populate({
        path: "items.product",
        select: "title images price category seller",
      })
      .populate({
        path: "product_id",
        select: "title images price category seller",
      })
      .sort({ createdAt: -1 })
      .lean();

    const monthBuckets = buildMonthBuckets();
    const monthMap = new Map(monthBuckets.map((b) => [b.key, b]));
    const productStatsMap = new Map();
    const trackingCounts = {
      Confirmed: 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
    };

    let totalRevenue = 0;
    let paidOrdersCount = 0;
    let totalUnitsSold = 0;
    let pendingFulfillmentCount = 0;

    const orders = rawOrders.map((order) => {
      const matchedItems = (order.items || []).filter((item) => {
        const prodId = item?.product?._id || item?.product;
        return prodId && sellerIdSet.has(String(prodId));
      });

      // Support legacy single-product orders if items array is empty
      if (matchedItems.length === 0 && order.product_id) {
        const legacyId = order.product_id._id || order.product_id;
        if (sellerIdSet.has(String(legacyId))) {
          matchedItems.push({
            product: order.product_id,
            quantity: 1,
            price: Number(order.product_id?.price?.amount || order.amount || 0),
          });
        }
      }

      const sellerSubtotal = matchedItems.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
        0
      );
      const sellerUnits = matchedItems.reduce(
        (sum, item) => sum + Number(item.quantity || 1),
        0
      );

      if (order.status === "Success") {
        totalRevenue += sellerSubtotal;
        paidOrdersCount += 1;
        totalUnitsSold += sellerUnits;

        const tStatus = order.trackingStatus || "Confirmed";
        if (trackingCounts[tStatus] !== undefined) {
          trackingCounts[tStatus] += 1;
        }
        if (tStatus === "Confirmed" || tStatus === "Packed") {
          pendingFulfillmentCount += 1;
        }

        const created = new Date(order.createdAt);
        const monthKey = `${created.getFullYear()}-${String(
          created.getMonth() + 1
        ).padStart(2, "0")}`;
        const bucket = monthMap.get(monthKey);
        if (bucket) {
          bucket.revenue += sellerSubtotal;
          bucket.orders += 1;
        }

        for (const item of matchedItems) {
          const prod = item.product;
          const pid = String(prod?._id || prod);
          const prev = productStatsMap.get(pid) || {
            _id: pid,
            title: prod?.title || "Product",
            image: prod?.images?.[0] || "",
            unitsSold: 0,
            revenue: 0,
          };
          prev.unitsSold += Number(item.quantity || 1);
          prev.revenue += Number(item.price || 0) * Number(item.quantity || 1);
          productStatsMap.set(pid, prev);
        }
      }

      return {
        _id: order._id,
        order_id: order.order_id,
        payment_id: order.payment_id,
        status: order.status,
        trackingStatus: order.trackingStatus || "Confirmed",
        createdAt: order.createdAt,
        deliveryAddress: order.deliveryAddress,
        items: matchedItems,
        sellerSubtotal,
        sellerUnits,
      };
    });

    const topProducts = Array.from(productStatsMap.values())
      .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
      .slice(0, 5);

    return res.status(200).json({
      orders,
      analytics: {
        totalRevenue,
        paidOrdersCount,
        totalUnitsSold,
        pendingFulfillmentCount,
        trackingCounts,
        monthlyRevenue: monthBuckets,
        topProducts,
      },
    });
  } catch (error) {
    console.error("Get seller orders error:", error);
    return res.status(500).json({
      message: "Unable to fetch seller orders",
    });
  }
};

const updateOrderTrackingStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { trackingStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    if (!ALLOWED_TRACKING_STATUSES.includes(trackingStatus)) {
      return res.status(400).json({
        message: `Tracking status must be one of: ${ALLOWED_TRACKING_STATUSES.join(", ")}`,
      });
    }

    const sellerProducts = await productModel
      .find({ seller: req.seller._id })
      .select("_id")
      .lean();
    const sellerIdSet = new Set(sellerProducts.map((p) => String(p._id)));

    const order = await paymentModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const belongsToSeller =
      (order.items || []).some((item) => {
        const pid = item?.product?._id || item?.product;
        return pid && sellerIdSet.has(String(pid));
      }) ||
      (order.product_id &&
        sellerIdSet.has(String(order.product_id?._id || order.product_id)));

    if (!belongsToSeller) {
      return res.status(403).json({ message: "Forbidden: order contains none of your products" });
    }

    if (order.status !== "Success") {
      return res.status(400).json({
        message: "Only paid orders can have their fulfillment status updated",
      });
    }

    order.trackingStatus = trackingStatus;
    await order.save();

    return res.status(200).json({
      message: `Order marked as ${trackingStatus}`,
      orderId: order._id,
      trackingStatus: order.trackingStatus,
    });
  } catch (error) {
    console.error("Update order tracking error:", error);
    return res.status(500).json({
      message: "Unable to update order tracking status",
    });
  }
};

const validateCoupon = async (req, res) => {
  try {
    const { code, subtotal = 0, itemCount = 1 } = req.body;
    const result = await resolveCouponDiscount(
      code,
      Number(subtotal || 0),
      Number(itemCount || 1)
    );
    if (!result.valid) {
      return res.status(400).json(result);
    }
    return res.status(200).json(result);
  } catch (error) {
    console.error("Validate coupon error:", error);
    return res.status(500).json({ message: "Unable to validate coupon" });
  }
};

const createSellerCoupon = async (req, res) => {
  try {
    const {
      code,
      discountType = "percent",
      discountValue,
      minOrderAmount = 0,
      maxDiscount = null,
      expiresAt = null,
      usageLimit = null,
    } = req.body;

    const normalized = typeof code === "string" ? code.trim().toUpperCase() : "";
    if (!normalized || normalized.length < 3) {
      return res.status(400).json({ message: "Coupon code must be at least 3 characters" });
    }
    if (PROMO_CODES[normalized] || normalized === "BUNDLE10") {
      return res.status(422).json({ message: "That code is reserved by the store" });
    }

    const numericVal = Number(discountValue);
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      return res.status(400).json({ message: "Discount value must be greater than 0" });
    }
    if (discountType === "percent" && numericVal > 80) {
      return res.status(400).json({ message: "Percentage discount cannot exceed 80%" });
    }

    const exists = await couponModel.findOne({ code: normalized });
    if (exists) {
      return res.status(422).json({ message: "Coupon code already exists" });
    }

    const coupon = await couponModel.create({
      code: normalized,
      seller: req.seller._id,
      discountType: discountType === "flat" ? "flat" : "percent",
      discountValue: numericVal,
      minOrderAmount: Math.max(0, Number(minOrderAmount || 0)),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
    });

    return res.status(201).json({
      message: `Coupon ${coupon.code} created!`,
      coupon,
    });
  } catch (error) {
    console.error("Create coupon error:", error);
    return res.status(500).json({ message: "Unable to create coupon" });
  }
};

const getSellerCoupons = async (req, res) => {
  try {
    const coupons = await couponModel
      .find({ seller: req.seller._id })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ coupons });
  } catch (error) {
    console.error("Get seller coupons error:", error);
    return res.status(500).json({ message: "Unable to fetch coupons" });
  }
};

const toggleSellerCoupon = async (req, res) => {
  try {
    const couponId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(couponId)) {
      return res.status(400).json({ message: "Invalid coupon ID" });
    }
    const coupon = await couponModel.findById(couponId);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }
    if (String(coupon.seller) !== String(req.seller._id)) {
      return res.status(403).json({ message: "Forbidden: not your coupon" });
    }
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    return res.status(200).json({
      message: `Coupon ${coupon.code} ${coupon.isActive ? "activated" : "paused"}`,
      coupon,
    });
  } catch (error) {
    console.error("Toggle coupon error:", error);
    return res.status(500).json({ message: "Unable to update coupon" });
  }
};

const deleteSellerCoupon = async (req, res) => {
  try {
    const couponId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(couponId)) {
      return res.status(400).json({ message: "Invalid coupon ID" });
    }
    const coupon = await couponModel.findById(couponId);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }
    if (String(coupon.seller) !== String(req.seller._id)) {
      return res.status(403).json({ message: "Forbidden: not your coupon" });
    }
    await couponModel.findByIdAndDelete(couponId);
    return res.status(200).json({ message: "Coupon deleted" });
  } catch (error) {
    console.error("Delete coupon error:", error);
    return res.status(500).json({ message: "Unable to delete coupon" });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  getMyOrders,
  getSellerOrders,
  updateOrderTrackingStatus,
  validateCoupon,
  createSellerCoupon,
  getSellerCoupons,
  toggleSellerCoupon,
  deleteSellerCoupon,
};