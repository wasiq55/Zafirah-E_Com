import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { createOrder, validateCouponCode } from "../api/PaymentAPI";
import { axiosInstance } from "../config/axiosInstance";
import * as CartApi from "../api/CartApi";
import { setCart, applyCoupon, clearCoupon } from "../store/features/cartSlice";
import { calculateOrderPricing } from "../utils/pricing";

const Checkout = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { items, totalItems, totalPrice, couponCode, couponMeta } = useSelector(
        (state) => state.cart
    );
    const [couponInput, setCouponInput] = useState(couponCode || "");
    const pricing = calculateOrderPricing(totalPrice, couponCode, couponMeta);

    const { isLoggedIn, user } = useSelector((state) => state.auth);

    const [loading, setLoading] = useState(false);

    const [address, setAddress] = useState({
        fullName: user?.name || "",
        phone: user?.phone || "",
        email: user?.email || "",
        addressLine: "",
        city: "",
        state: "",
        pincode: "",
    });

    const handleChange = (event) => {
        const { name, value } = event.target;

        setAddress((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }

            const oldScript = document.querySelector(
                'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
            );

            if (oldScript) {
                oldScript.remove();
            }

            const script = document.createElement("script");

            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;

            let completed = false;

            const finish = (result) => {
                if (completed) return;

                completed = true;
                clearTimeout(timeout);
                resolve(result);
            };

            const timeout = setTimeout(() => {
                console.error("Razorpay script loading timed out");
                script.remove();
                finish(false);
            }, 15000);

            script.onload = () => {
                console.log("Razorpay script loaded");

                if (window.Razorpay) {
                    finish(true);
                } else {
                    console.error("Razorpay object is unavailable");
                    finish(false);
                }
            };

            script.onerror = () => {
                console.error("Unable to load Razorpay script");
                finish(false);
            };

            document.body.appendChild(script);
        });
    };

    const handlePayment = async (event) => {
        event.preventDefault();

        if (!isLoggedIn) {
            toast.error("Please login first");
            navigate("/auth");
            return;
        }

        if (!items.length) {
            toast.error("Your cart is empty");
            navigate("/cart");
            return;
        }

        const requiredFields = Object.values(address);

        if (requiredFields.some((field) => !field.trim())) {
            toast.error("Please fill all delivery details");
            return;
        }

        if (!/^[0-9]{10}$/.test(address.phone)) {
            toast.error("Enter a valid 10-digit phone number");
            return;
        }

        if (!/^[0-9]{6}$/.test(address.pincode)) {
            toast.error("Enter a valid 6-digit pincode");
            return;
        }

        setLoading(true);

        try {
            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                toast.error("Razorpay failed to load");
                return;
            }

            const response = await createOrder({
                deliveryAddress: address,
                couponCode: pricing.couponCode,
            });

            if (!response?.order?.id || !response?.razorpay_key) {
                toast.error("Invalid payment order response");
                console.error("Invalid payment response:", response);
                return;
            }

            const options = {
                key: response.razorpay_key,
                amount: response.order.amount,
                currency: response.order.currency,
                name: "Zafirah",
                description: "Zafirah Shopping Order",
                order_id: response.order.id,

                prefill: {
                    name: address.fullName,
                    email: address.email,
                    contact: address.phone,
                },

                theme: {
                    color: "#3B1D0E",
                },

                handler: async (paymentResponse) => {
                    try {
                        setLoading(true);

                        const verificationResponse =
                            await axiosInstance.post("/payment/verify-payment", {
                                razorpay_order_id: paymentResponse.razorpay_order_id,
                                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                                razorpay_signature: paymentResponse.razorpay_signature,
                            });

                        if (verificationResponse.status === 200) {
                            const updatedCart = await CartApi.getCart();

                            dispatch(setCart(updatedCart.cart));
                            dispatch(clearCoupon());

                            toast.success("Payment successful!");

                            navigate("/order-success");
                        }
                    } catch (error) {
                        console.error(
                            "Payment verification error:",
                            error.response?.data || error.message
                        );

                        toast.error(
                            error.response?.data?.message ||
                            "Payment verification failed"
                        );
                    } finally {
                        setLoading(false);
                    }
                },

                modal: {
                    ondismiss: () => {
                        setLoading(false);
                        toast.info("Payment cancelled");
                    },
                },
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", (error) => {
                console.error("Payment failed:", error);
                toast.error("Payment failed. Please try again.");
                setLoading(false);
            });

            razorpay.open();
        } catch (error) {
            console.error(
                "Payment error:",
                error.response?.data || error.message
            );

            toast.error(
                error.response?.data?.message ||
                "Unable to start payment"
            );
        } finally {
            setLoading(false);
        }
    };

    if (!isLoggedIn) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-800 mb-4">
                        Please login to continue
                    </h2>

                    <button
                        onClick={() => navigate("/auth")}
                        className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold"
                    >
                        Login
                    </button>
                </div>
            </div>
        );
    }

    if (!items.length) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-800 mb-4">
                        Your cart is empty
                    </h2>

                    <button
                        onClick={() => navigate("/")}
                        className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold"
                    >
                        Continue Shopping
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen w-full bg-white py-8">
            <div className="w-full px-4 sm:px-8 lg:px-12">
                <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 mb-6">
                    Checkout
                </h1>

                <form onSubmit={handlePayment}>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="min-w-0 lg:col-span-2 space-y-6">
                            <div className="bg-[#F7F6F4] rounded-2xl border border-stone-200 p-5 sm:p-6">
                                <h2 className="text-lg font-semibold text-stone-900 mb-5">
                                    Delivery Address
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    {[
                                        ["fullName", "Full Name", "text"],
                                        ["phone", "Phone Number", "tel"],
                                        ["email", "Email Address", "email"],
                                        ["city", "City", "text"],
                                        ["state", "State", "text"],
                                        ["pincode", "Pincode", "text"],
                                    ].map(([name, label, type]) => (
                                        <div key={name}>
                                            <label className="block text-xs font-medium text-stone-700 mb-1.5">
                                                {label}
                                            </label>

                                            <input
                                                type={type}
                                                name={name}
                                                value={address[name]}
                                                onChange={handleChange}
                                                maxLength={
                                                    name === "phone"
                                                        ? 10
                                                        : name === "pincode"
                                                            ? 6
                                                            : undefined
                                                }
                                                className="w-full border border-stone-300 bg-white rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
                                                placeholder={`Enter ${label.toLowerCase()}`}
                                            />
                                        </div>
                                    ))}

                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-medium text-stone-700 mb-1.5">
                                            Complete Address
                                        </label>

                                        <textarea
                                            name="addressLine"
                                            value={address.addressLine}
                                            onChange={handleChange}
                                            rows="3"
                                            placeholder="House number, street, area"
                                            className="w-full border border-stone-300 bg-white rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-stone-900 resize-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6">
                                <h2 className="text-lg font-semibold text-stone-900 mb-5">
                                    Your Products
                                </h2>

                                <div className="space-y-4">
                                    {items.map((item) => (
                                        <div
                                            key={item.product._id}
                                            className="flex items-center gap-3 sm:gap-4 border-b border-stone-200 pb-4 last:border-b-0 last:pb-0"
                                        >
                                            <img
                                                src={item.product.images?.[0]}
                                                alt={item.product.title}
                                                className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl bg-[#F3F2F0] object-cover"
                                            />

                                            <div className="min-w-0 flex-1">
                                                <h3 className="text-sm font-semibold text-stone-900 truncate">
                                                    {item.product.title}
                                                </h3>

                                                <p className="text-xs text-stone-500 mt-0.5">
                                                    Quantity: {item.quantity}
                                                </p>

                                                <p className="text-xs text-stone-600">
                                                    ₹{item.product.price.amount} each
                                                </p>
                                            </div>

                                            <p className="shrink-0 text-sm font-semibold text-stone-900">
                                                ₹{(item.product.price.amount * item.quantity).toLocaleString("en-IN")}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="bg-[#F7F6F4] rounded-2xl border border-stone-200 p-6 lg:sticky lg:top-20">
                                <h2 className="text-lg font-semibold text-stone-900 mb-5">
                                    Order Summary
                                </h2>

                                {/* Coupon Box */}
                                <div className="mb-5 space-y-2">
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={couponInput}
                                            onChange={(e) => setCouponInput(e.target.value)}
                                            placeholder="Promo code (ZAFIRAH15)"
                                            className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs uppercase outline-none focus:border-stone-900"
                                        />
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                const code = couponInput.trim().toUpperCase();
                                                if (!code) {
                                                    toast.info("Enter a promo code");
                                                    return;
                                                }
                                                try {
                                                    const res = await validateCouponCode(code, totalPrice, totalItems);
                                                    dispatch(applyCoupon(res));
                                                    toast.success(res.message || `${res.code} applied!`);
                                                } catch (error) {
                                                    toast.error(error.response?.data?.message || "Invalid promo code");
                                                }
                                            }}
                                            className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                    {pricing.isValidCoupon && (
                                        <div className="flex items-center justify-between text-xs text-emerald-700">
                                            <span><strong>{pricing.couponCode}</strong> applied</span>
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
                                    )}
                                </div>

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
                                    type="submit"
                                    disabled={loading}
                                    className="w-full mt-6 bg-[#3B1D0E] text-white py-3.5 rounded-xl text-xs font-semibold hover:bg-[#2A1409] disabled:bg-stone-400 cursor-pointer"
                                >
                                    {loading ? "Processing..." : "Pay Now"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate("/cart")}
                                    className="w-full mt-3 bg-white border border-stone-200 text-stone-700 py-3 rounded-xl text-xs font-semibold hover:border-stone-900 cursor-pointer"
                                >
                                    Back to Bag
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Checkout;