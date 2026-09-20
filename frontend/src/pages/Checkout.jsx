import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { createOrder } from "../api/PaymentAPI";
import { axiosInstance } from "../config/axiosInstance";
import * as CartApi from "../api/CartApi";
import { setCart } from "../store/features/cartSlice";

const Checkout = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { items, totalItems, totalPrice } = useSelector(
        (state) => state.cart
    );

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
                    color: "#4f46e5",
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
        <div className="min-h-screen bg-slate-50 py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl font-bold text-slate-800 mb-8">
                    Checkout
                </h1>

                <form onSubmit={handlePayment}>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white rounded-2xl border border-slate-200 p-6">
                                <h2 className="text-xl font-semibold text-slate-800 mb-6">
                                    Delivery Address
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {[
                                        ["fullName", "Full Name", "text"],
                                        ["phone", "Phone Number", "tel"],
                                        ["email", "Email Address", "email"],
                                        ["city", "City", "text"],
                                        ["state", "State", "text"],
                                        ["pincode", "Pincode", "text"],
                                    ].map(([name, label, type]) => (
                                        <div key={name}>
                                            <label className="block text-sm font-medium text-slate-700 mb-2">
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
                                                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
                                                placeholder={`Enter ${label.toLowerCase()}`}
                                            />
                                        </div>
                                    ))}

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Complete Address
                                        </label>

                                        <textarea
                                            name="addressLine"
                                            value={address.addressLine}
                                            onChange={handleChange}
                                            rows="3"
                                            placeholder="House number, street, area"
                                            className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 resize-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl border border-slate-200 p-6">
                                <h2 className="text-xl font-semibold text-slate-800 mb-6">
                                    Your Products
                                </h2>

                                <div className="space-y-5">
                                    {items.map((item) => (
                                        <div
                                            key={item.product._id}
                                            className="flex items-center gap-4 border-b border-slate-200 pb-5"
                                        >
                                            <img
                                                src={item.product.images?.[0]}
                                                alt={item.product.title}
                                                className="w-20 h-20 rounded-lg object-cover"
                                            />

                                            <div className="flex-1">
                                                <h3 className="font-semibold text-slate-800">
                                                    {item.product.title}
                                                </h3>

                                                <p className="text-sm text-slate-500">
                                                    Quantity: {item.quantity}
                                                </p>

                                                <p className="text-sm text-slate-600">
                                                    ₹{item.product.price.amount} each
                                                </p>
                                            </div>

                                            <p className="font-semibold text-slate-800">
                                                ₹{item.product.price.amount * item.quantity}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-6">
                                <h2 className="text-xl font-semibold text-slate-800 mb-6">
                                    Order Summary
                                </h2>

                                <div className="space-y-4">
                                    <div className="flex justify-between text-slate-600">
                                        <span>Items ({totalItems})</span>
                                        <span>₹{totalPrice}</span>
                                    </div>

                                    <div className="flex justify-between text-slate-600">
                                        <span>Shipping</span>
                                        <span className="text-green-600">Free</span>
                                    </div>

                                    <div className="border-t border-slate-200 pt-4">
                                        <div className="flex justify-between text-lg font-bold text-slate-800">
                                            <span>Total</span>
                                            <span>₹{totalPrice}</span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full mt-6 bg-indigo-600 text-white py-4 rounded-xl font-semibold hover:bg-indigo-700 disabled:bg-slate-400"
                                >
                                    {loading ? "Processing..." : "Pay Now"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate("/cart")}
                                    className="w-full mt-3 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold"
                                >
                                    Back to Cart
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