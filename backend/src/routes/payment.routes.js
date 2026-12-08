const express = require("express");

const {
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
} = require("../controllers/payment.controller");

const { authUser, authSeller } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/create-order", authUser, createOrder);

router.post("/verify-payment", authUser, verifyPayment);

router.get("/my-orders", authUser, getMyOrders);

router.post("/validate-coupon", validateCoupon);

router.get("/seller-orders", authSeller, getSellerOrders);

router.patch("/seller-orders/:id/tracking", authSeller, updateOrderTrackingStatus);

router.get("/seller-coupons", authSeller, getSellerCoupons);

router.post("/coupons", authSeller, createSellerCoupon);

router.patch("/coupons/:id/toggle", authSeller, toggleSellerCoupon);

router.delete("/coupons/:id", authSeller, deleteSellerCoupon);

module.exports = router;