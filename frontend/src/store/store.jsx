import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./features/authSlice";
import errorReducer from "./features/errorSlice";
import cartReducer from "./features/cartSlice";
import wishlistReducer from "./features/wishlistSlice";
import uiReducer from "./features/uiSlice";
import compareReducer from "./features/compareSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    error: errorReducer,
    cart: cartReducer,
    wishlist: wishlistReducer,
    ui: uiReducer,
    compare: compareReducer,
  },
});
