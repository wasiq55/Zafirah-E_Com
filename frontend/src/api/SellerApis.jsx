import { axiosInstance } from "../config/axiosInstance.jsx";

export const registerSeller = async (data) => {
  try {
    const response = await axiosInstance.post("/auth/seller/register", data);
    console.log(response);
    if(response){
        return response.data.seller
    }
  } catch (error) {
    console.log("Error while seller registration: ",error);
  }
};

export const loginSeller = async (data) => {
  try {
    const response = await axiosInstance.post("/auth/seller/login", data);
    console.log(response);
    if(response){
        return response.data.seller
    }
  } catch (error) {
    console.log("Error while seller login: ",error);
  }
};

export const fetchSellerOrders = async () => {
  const response = await axiosInstance.get("/payment/seller-orders");
  return response.data;
};

export const updateSellerOrderTracking = async (orderId, trackingStatus) => {
  const response = await axiosInstance.patch(
    `/payment/seller-orders/${orderId}/tracking`,
    { trackingStatus }
  );
  return response.data;
};

export const updateSellerProfile = async (data) => {
  const response = await axiosInstance.put("/auth/seller/profile", data);
  return response.data;
};

export const fetchSellerCoupons = async () => {
  const response = await axiosInstance.get("/payment/seller-coupons");
  return response.data;
};

export const createSellerCoupon = async (data) => {
  const response = await axiosInstance.post("/payment/coupons", data);
  return response.data;
};

export const toggleSellerCoupon = async (couponId) => {
  const response = await axiosInstance.patch(`/payment/coupons/${couponId}/toggle`);
  return response.data;
};

export const deleteSellerCoupon = async (couponId) => {
  const response = await axiosInstance.delete(`/payment/coupons/${couponId}`);
  return response.data;
};
