import { createSlice } from "@reduxjs/toolkit";

const loadCompare = () => {
  try {
    const raw = localStorage.getItem("zafirah_compare");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveCompare = (items) => {
  try {
    localStorage.setItem("zafirah_compare", JSON.stringify(items));
  } catch {
    // Ignore storage error
  }
};

export const compareSlice = createSlice({
  name: "compare",
  initialState: {
    items: loadCompare(),
    isModalOpen: false,
  },
  reducers: {
    toggleCompare: (state, action) => {
      const product = action.payload;
      if (!product?._id) return;
      const exists = state.items.some((item) => item._id === product._id);
      if (exists) {
        state.items = state.items.filter((item) => item._id !== product._id);
      } else {
        if (state.items.length >= 3) {
          state.items.shift();
        }
        state.items.push(product);
      }
      saveCompare(state.items);
    },
    removeFromCompare: (state, action) => {
      state.items = state.items.filter((item) => item._id !== action.payload);
      saveCompare(state.items);
    },
    clearCompare: (state) => {
      state.items = [];
      state.isModalOpen = false;
      saveCompare([]);
    },
    openCompareModal: (state) => {
      state.isModalOpen = true;
    },
    closeCompareModal: (state) => {
      state.isModalOpen = false;
    },
  },
});

export const {
  toggleCompare,
  removeFromCompare,
  clearCompare,
  openCompareModal,
  closeCompareModal,
} = compareSlice.actions;

export default compareSlice.reducer;
