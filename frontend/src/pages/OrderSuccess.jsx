import React from "react";
import { useNavigate } from "react-router";

const OrderSuccess = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-5xl text-green-600">✓</span>
                </div>

                <h1 className="text-3xl font-bold text-slate-800 mb-3">
                    Payment Successful!
                </h1>

                <p className="text-slate-600 mb-2">
                    Thank you for shopping with Zafirah.
                </p>

                <p className="text-slate-500 mb-8">
                    Your order has been placed successfully.
                </p>

                <button
                    onClick={() => navigate("/orders")}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold mb-3"
                >
                    View My Orders
                </button>

                <button
                    onClick={() => navigate("/")}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold"
                >
                    Continue Shopping
                </button>
            </div>
        </div>
    );
};

export default OrderSuccess;