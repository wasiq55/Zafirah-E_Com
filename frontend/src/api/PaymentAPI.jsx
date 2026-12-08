import { axiosInstance } from "../config/axiosInstance";

export const createOrder = async (data) => {
  try {
    const res = await axiosInstance.post(
      "/payment/create-order",
      data
    );

    return res.data;
  } catch (error) {
    console.error(
      "Error while generating order:",
      error.response?.data || error.message
    );

    throw error;
  }
};

export const validateCouponCode = async (code, subtotal, itemCount = 1) => {
  const res = await axiosInstance.post("/payment/validate-coupon", {
    code,
    subtotal,
    itemCount,
  });
  return res.data;
};