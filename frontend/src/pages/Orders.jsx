import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { axiosInstance } from "../config/axiosInstance";

const Orders = () => {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const response = await axiosInstance.get("/payment/my-orders");

                const orderData = response.data?.orders || [];

                setOrders(Array.isArray(orderData) ? orderData : []);
            } catch (err) {
                console.error("Error fetching orders:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load your orders"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []);

    const getOrderStatus = (order) => {
        return order.status || "Processing";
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

    const getProductImage = (product) => {
        return product?.images?.[0] || "https://via.placeholder.com/150";
    };

    const getProductTitle = (product) => {
        return product?.title || "Product";
    };

    const getProductPrice = (item) => {
        return item.price || item.product?.price?.amount || 0;
    };

    const getTotalAmount = (order) => {
        return order.amount || 0;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <p className="text-slate-600 text-lg">
                    Loading your orders...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
                <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
                    <h2 className="text-xl font-semibold text-red-600 mb-4">
                        {error}
                    </h2>

                    <button
                        onClick={() => navigate("/")}
                        className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold"
                    >
                        Continue Shopping
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 px-4 py-8">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">
                            Your Orders
                        </h1>

                        <p className="text-slate-500 mt-2">
                            Track and manage your Zafirah purchases
                        </p>
                    </div>

                    <button
                        onClick={() => navigate("/")}
                        className="hidden sm:block bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-semibold"
                    >
                        Continue Shopping
                    </button>
                </div>

                {orders.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                        <div className="text-6xl mb-5">📦</div>

                        <h2 className="text-2xl font-bold text-slate-800 mb-3">
                            No Orders Yet
                        </h2>

                        <p className="text-slate-500 mb-6">
                            You haven't placed any orders yet.
                        </p>

                        <button
                            onClick={() => navigate("/")}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold"
                        >
                            Start Shopping
                        </button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {orders.map((order, orderIndex) => (
                            <div
                                key={order._id || orderIndex}
                                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                            >
                                <div className="bg-slate-50 border-b border-slate-200 px-5 py-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-slate-500">
                                                Order Date
                                            </p>

                                            <p className="font-semibold text-slate-800">
                                                {getOrderDate(order)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-slate-500">
                                                Order ID
                                            </p>

                                            <p className="text-sm font-medium text-slate-700 break-all">
                                                {order._id || "Unavailable"}
                                            </p>
                                        </div>

                                        <span className="inline-flex w-fit rounded-full bg-green-100 text-green-700 px-3 py-1 text-sm font-semibold">
                                            {getOrderStatus(order)}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-5">
                                    <div className="space-y-5">
                                        {order.items?.map((item, itemIndex) => {
                                            const product = item.product;

                                            return (
                                                <div
                                                    key={item._id || itemIndex}
                                                    className="flex gap-4 border-b border-slate-200 pb-5 last:border-b-0 last:pb-0"
                                                >
                                                    <img
                                                        src={getProductImage(product)}
                                                        alt={getProductTitle(product)}
                                                        className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl object-cover border border-slate-200"
                                                    />

                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-slate-800 text-base sm:text-lg">
                                                            {getProductTitle(product)}
                                                        </h3>

                                                        <p className="text-sm text-slate-500 mt-2">
                                                            Quantity: {item.quantity}
                                                        </p>

                                                        <p className="text-sm text-slate-600 mt-1">
                                                            Price: ₹{getProductPrice(item)}
                                                        </p>

                                                        <p className="text-sm text-green-600 font-medium mt-3">
                                                            Payment Successful
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6 pt-5 border-t border-slate-200">
                                        <div>
                                            <p className="text-sm text-slate-500">
                                                Total Amount
                                            </p>

                                            <p className="text-2xl font-bold text-slate-800">
                                                ₹{getTotalAmount(order)}
                                            </p>
                                        </div>

                                        <button
                                            onClick={() => navigate("/")}
                                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-3 rounded-xl font-semibold"
                                        >
                                            Continue Shopping
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <button
                    onClick={() => navigate("/")}
                    className="sm:hidden w-full mt-6 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-semibold"
                >
                    Continue Shopping
                </button>
            </div>
        </div>
    );
};

export default Orders;