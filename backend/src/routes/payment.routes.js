const express = require("express");

const {
  createOrder,
  verifyPayment,
  getMyOrders,
} = require("../controllers/payment.controller");

const { authUser } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/create-order", authUser, createOrder);

router.post("/verify-payment", authUser, verifyPayment);

router.get("/my-orders", authUser, getMyOrders);

module.exports = router;