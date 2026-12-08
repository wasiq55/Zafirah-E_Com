import React from "react";
import HomePage from "../pages/HomePage";
import { Route, Routes } from "react-router";
import AuthPage from "../pages/AuthPage";
import CartPage from "../pages/CartPage";
import ProtectedRoute from "./ProtectedRoute";
import ProductDetail from "../pages/ProductDetail";
import Seller from "../pages/Seller";
import Wishlist from "../pages/Wishlist";
import Checkout from "../pages/Checkout";
import OrderSuccess from "../pages/OrderSuccess";
import Orders from "../pages/Orders";
import StudioStorefront from "../pages/StudioStorefront";
import Moodboard from "../pages/Moodboard";

const AuthRoute = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/product-detail/:id" element={<ProductDetail />} />
      <Route path="/studio/:sellerId" element={<StudioStorefront />} />
      <Route path="/moodboard" element={<Moodboard />} />
      <Route path="/wishlist" element={<Wishlist/>} />
      <Route path="/checkout" element={<Checkout />} />
      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <CartPage />
          </ProtectedRoute>
        }
      />
      <Route path="/seller" element={<Seller/>} />
      <Route path="/order-success" element={<OrderSuccess />} />
      <Route path="/orders" element={<Orders />} />
    </Routes>
  );
};

export default AuthRoute;
