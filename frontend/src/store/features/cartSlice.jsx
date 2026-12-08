import { createSlice } from "@reduxjs/toolkit";

const loadCoupon = () => {
  try {
    return localStorage.getItem("zafirah_coupon") || "";
  } catch {
    return "";
  }
};

const loadCouponMeta = () => {
  try {
    const raw = localStorage.getItem("zafirah_coupon_meta");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: [],
    totalItems: 0,
    totalPrice: 0,
    couponCode: loadCoupon(),
    couponMeta: loadCouponMeta(),
    loading: false,
    error: null,
    isDrawerOpen: false,
  },
  reducers: {
    setCart: (state, action) => {
      state.items = action.payload.items || [];
      state.totalItems = action.payload.totalItems || 0;
      state.totalPrice = action.payload.totalPrice || 0;
      state.loading = false;
      state.error = null;
    },
    addToCart: (state, action) => {
      const { product, quantity } = action.payload;
      const existingItem = state.items.find(
        (item) => item.product._id === product._id
      );

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        state.items.push({
          product,
          quantity,
          addedAt: new Date().toISOString(),
        });
      }

      // Recalculate totals
      state.totalItems = state.items.reduce(
        (sum, item) => sum + item.quantity,
        0
      );
      state.totalPrice = state.items.reduce(
        (sum, item) => sum + item.product.price.amount * item.quantity,
        0
      );
    },
    updateCartItem: (state, action) => {
      const { productId, quantity } = action.payload;
      const item = state.items.find((item) => item.product._id === productId);

      if (item) {
        item.quantity = quantity;

        // Recalculate totals
        state.totalItems = state.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        );
        state.totalPrice = state.items.reduce(
          (sum, item) => sum + item.product.price.amount * item.quantity,
          0
        );
      }
    },
    removeFromCart: (state, action) => {
      const productId = action.payload;
      state.items = state.items.filter(
        (item) => item.product._id !== productId
      );

      // Recalculate totals
      state.totalItems = state.items.reduce(
        (sum, item) => sum + item.quantity,
        0
      );
      state.totalPrice = state.items.reduce(
        (sum, item) => sum + item.product.price.amount * item.quantity,
        0
      );
    },
    clearCart: (state) => {
      state.items = [];
      state.totalItems = 0;
      state.totalPrice = 0;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearError: (state) => {
      state.error = null;
    },
    openCartDrawer: (state) => {
      state.isDrawerOpen = true;
    },
    closeCartDrawer: (state) => {
      state.isDrawerOpen = false;
    },
    applyCoupon: (state, action) => {
      const payload = action.payload;
      const code =
        typeof payload === "string"
          ? payload.trim().toUpperCase()
          : (payload?.code || "").trim().toUpperCase();
      const meta = typeof payload === "object" && payload ? payload : null;

      state.couponCode = code;
      state.couponMeta = meta;
      try {
        localStorage.setItem("zafirah_coupon", code);
        if (meta) {
          localStorage.setItem("zafirah_coupon_meta", JSON.stringify(meta));
        } else {
          localStorage.removeItem("zafirah_coupon_meta");
        }
      } catch {
        // Ignore storage error
      }
    },
    clearCoupon: (state) => {
      state.couponCode = "";
      state.couponMeta = null;
      try {
        localStorage.removeItem("zafirah_coupon");
        localStorage.removeItem("zafirah_coupon_meta");
      } catch {
        // Ignore storage error
      }
    },
  },
});

export const {
  setCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  setLoading,
  setError,
  clearError,
  openCartDrawer,
  closeCartDrawer,
  applyCoupon,
  clearCoupon,
} = cartSlice.actions;

export default cartSlice.reducer;
