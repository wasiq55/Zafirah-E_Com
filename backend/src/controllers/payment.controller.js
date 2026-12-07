const paymentModel = require("../models/payment.model");
const cartModel = require("../models/cart.model");
const productModel = require("../models/product.model");
const razorpayInstance = require("../services/payment.service");
const crypto = require("crypto");

const PROMO_CODES = {
  ZAFIRAH15: 0.15,
};
const FREE_SHIPPING_THRESHOLD = 1499;
const STANDARD_SHIPPING_FEE = 99;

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

    const normalizedCoupon =
      typeof couponCode === "string" ? couponCode.trim().toUpperCase() : "";
    const discountRate = PROMO_CODES[normalizedCoupon] || 0;
    const discountAmount = Math.round(subtotal * discountRate);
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
      couponCode: discountRate > 0 ? normalizedCoupon : undefined,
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

module.exports = {
  createOrder,
  verifyPayment,
  getMyOrders,
};