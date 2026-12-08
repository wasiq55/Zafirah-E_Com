import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import {
  setCart,
  setLoading,
  setError,
  applyCoupon,
  clearCoupon,
} from "../store/features/cartSlice";
import * as CartApi from "../api/CartApi";
import { validateCouponCode } from "../api/PaymentAPI";
import { calculateOrderPricing } from "../utils/pricing";
import { toast } from "react-toastify";

const CartPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, totalItems, totalPrice, couponCode, couponMeta, loading } = useSelector(
    (state) => state.cart
  );
  const { isLoggedIn } = useSelector((state) => state.auth);
  const [couponInput, setCouponInput] = useState(couponCode || "");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const pricing = calculateOrderPricing(totalPrice, couponCode, couponMeta);

  useEffect(() => {
    if (isLoggedIn) {
      fetchCart();
    }
  }, [isLoggedIn]);

  const fetchCart = async () => {
    try {
      dispatch(setLoading(true));
      const response = await CartApi.getCart();
      dispatch(setCart(response.cart));
    } catch {
      dispatch(setError("Failed to load cart"));
      toast.error("Failed to load cart");
    }
  };

  const handleUpdateQuantity = async (productId, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      dispatch(setLoading(true));
      const response = await CartApi.updateCartItem(productId, newQuantity);
      dispatch(setCart(response.cart));
      toast.success("Cart updated");
    } catch {
      toast.error("Failed to update cart");
      dispatch(setError("Failed to update cart"));
    }
  };

  const handleRemoveItem = async (productId) => {
    try {
      dispatch(setLoading(true));
      const response = await CartApi.removeFromCart(productId);
      dispatch(setCart(response.cart));
      toast.success("Item removed from cart");
    } catch {
      toast.error("Failed to remove item");
      dispatch(setError("Failed to remove item"));
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm("Are you sure you want to clear your cart?")) return;

    try {
      dispatch(setLoading(true));
      const response = await CartApi.clearCart();
      dispatch(setCart(response.cart));
      toast.success("Cart cleared");
    } catch (error) {
      toast.error("Failed to clear cart");
      dispatch(setError("Failed to clear cart"));
    }
  };

  const handleCheckout = () => {
    navigate("/checkout");
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      toast.info("Enter a promo code (e.g. ZAFIRAH15)");
      return;
    }
    try {
      setApplyingCoupon(true);
      const res = await validateCouponCode(code, totalPrice, totalItems);
      dispatch(applyCoupon(res));
      toast.success(res.message || `${res.code} applied!`);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Invalid coupon code. Try ZAFIRAH15!"
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-stone-900 mb-4">
            Please login to view your bag
          </h2>
          <button
            onClick={() => navigate("/auth")}
            className="bg-stone-900 text-white px-6 py-3 rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white py-8">
      <div className="w-full px-4 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="mb-8 border-b border-stone-200 pb-5">
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 mb-1">
            Shopping Bag
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            {totalItems} {totalItems === 1 ? "item" : "items"} in your bag
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-[#F7F6F4] text-center py-16 px-4">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-5 shadow-xs">
              <svg
                className="w-9 h-9 text-stone-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l-1 12a2 2 0 01-2 2H8a2 2 0 01-2-2L5 9z"
                ></path>
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-stone-900 mb-2">
              Your bag is empty
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mb-6">
              Add some products to get started
            </p>
            <button
              onClick={() => navigate("/")}
              className="bg-stone-900 text-white px-7 py-3 rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="min-w-0 lg:col-span-2">
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-stone-200 flex justify-between items-center">
                  <h2 className="text-base sm:text-lg font-semibold text-stone-900">
                    Bag Items
                  </h2>
                  <button
                    onClick={handleClearCart}
                    disabled={loading}
                    className="text-red-600 hover:text-red-700 font-medium text-xs sm:text-sm disabled:opacity-50 cursor-pointer"
                  >
                    Clear Bag
                  </button>
                </div>

                <div className="divide-y divide-stone-200">
                  {items.map((item) => (
                    <div key={item.product._id} className="p-4 sm:p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          {/* Product Image */}
                          <div className="w-20 h-20 bg-[#F3F2F0] rounded-xl overflow-hidden flex-shrink-0">
                            {item.product.images?.[0] ? (
                              <img
                                src={item.product.images[0]}
                                alt={item.product.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-stone-200 flex items-center justify-center">
                                <svg
                                  className="w-8 h-8 text-stone-400"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                  ></path>
                                </svg>
                              </div>
                            )}
                          </div>

                          {/* Product Details */}
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm sm:text-base font-semibold text-stone-900 truncate">
                              {item.product.title}
                            </h3>
                            <p className="text-stone-600 text-xs sm:text-sm mt-1">
                              ₹{Number(item.product.price.amount || 0).toLocaleString("en-IN")}
                            </p>
                            <p className="text-stone-400 text-xs mt-0.5">
                              Stock: {item.product.stock}
                            </p>
                          </div>
                        </div>

                        {/* Quantity + Item Total & Remove */}
                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() =>
                                handleUpdateQuantity(
                                  item.product._id,
                                  item.quantity - 1
                                )
                              }
                              disabled={loading || item.quantity <= 1}
                              className="w-8 h-8 bg-stone-100 hover:bg-stone-200 rounded-full flex items-center justify-center disabled:opacity-50 cursor-pointer"
                            >
                              <svg
                                className="w-3.5 h-3.5 text-stone-700"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M20 12H4"
                                ></path>
                              </svg>
                            </button>

                            <span className="w-8 text-center text-sm font-semibold text-stone-900">
                              {item.quantity}
                            </span>

                            <button
                              onClick={() =>
                                handleUpdateQuantity(
                                  item.product._id,
                                  item.quantity + 1
                                )
                              }
                              disabled={
                                loading || item.quantity >= item.product.stock
                              }
                              className="w-8 h-8 bg-stone-100 hover:bg-stone-200 rounded-full flex items-center justify-center disabled:opacity-50 cursor-pointer"
                            >
                              <svg
                                className="w-3.5 h-3.5 text-stone-700"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M12 4v16m8-8H4"
                                ></path>
                              </svg>
                            </button>
                          </div>

                          <div className="text-right min-w-[72px]">
                            <p className="text-sm sm:text-base font-semibold text-stone-900">
                              ₹{(item.product.price.amount * item.quantity).toLocaleString("en-IN")}
                            </p>
                            <button
                              onClick={() => handleRemoveItem(item.product._id)}
                              disabled={loading}
                              className="text-red-600 hover:text-red-700 text-xs font-medium mt-1 disabled:opacity-50 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-[#F7F6F4] rounded-2xl border border-stone-200 p-6 lg:sticky lg:top-20">
                <h2 className="text-lg font-semibold text-stone-900 mb-5">
                  Order Summary
                </h2>

                {/* Promo Coupon Box */}
                <form onSubmit={handleApplyCoupon} className="mb-5 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (ZAFIRAH15)"
                      className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs uppercase outline-none focus:border-stone-900"
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon}
                      className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                    >
                      {applyingCoupon ? "..." : "Apply"}
                    </button>
                  </div>
                  {pricing.isValidCoupon ? (
                    <div className="flex items-center justify-between text-xs text-emerald-700">
                      <span>Code <strong>{pricing.couponCode}</strong> applied (-₹{pricing.discountAmount.toLocaleString("en-IN")})</span>
                      <button
                        type="button"
                        onClick={() => {
                          dispatch(clearCoupon());
                          setCouponInput("");
                        }}
                        className="underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCouponInput("ZAFIRAH15");
                        dispatch(applyCoupon("ZAFIRAH15"));
                        toast.success("Coupon ZAFIRAH15 applied!");
                      }}
                      className="text-[11px] font-medium text-stone-600 underline underline-offset-2 hover:text-stone-900 cursor-pointer"
                    >
                      Tap to apply ZAFIRAH15 (15% off)
                    </button>
                  )}
                </form>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-stone-600">
                    <span>Items ({totalItems})</span>
                    <span>₹{pricing.subtotal.toLocaleString("en-IN")}</span>
                  </div>

                  {pricing.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Discount ({pricing.couponCode})</span>
                      <span>-₹{pricing.discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-stone-600">
                    <span>Shipping</span>
                    <span className={pricing.shippingFee === 0 ? "text-emerald-700 font-medium" : ""}>
                      {pricing.shippingFee === 0 ? "Free" : `₹${pricing.shippingFee}`}
                    </span>
                  </div>

                  <div className="border-t border-stone-200 pt-3">
                    <div className="flex justify-between text-base font-bold text-stone-950">
                      <span>Total</span>
                      <span>₹{pricing.finalTotal.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={loading || items.length === 0}
                  className="w-full bg-stone-900 text-white py-3.5 px-6 rounded-xl text-xs font-semibold hover:bg-stone-800 disabled:bg-stone-400 transition-colors mt-6 cursor-pointer"
                >
                  Proceed to Checkout
                </button>

                <button
                  onClick={() => navigate("/")}
                  className="w-full bg-white border border-stone-200 text-stone-700 py-3 px-6 rounded-xl text-xs font-semibold hover:border-stone-900 transition-colors mt-3 cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
