import { createSlice } from "@reduxjs/toolkit";

export const uiSlice = createSlice({
  name: "ui",
  initialState: {
    pendingRequests: 0,
    isRouteLoading: false,
  },
  reducers: {
    startRequestLoader: (state) => {
      state.pendingRequests += 1;
    },
    endRequestLoader: (state) => {
      state.pendingRequests = Math.max(0, state.pendingRequests - 1);
    },
    setRouteLoading: (state, action) => {
      state.isRouteLoading = Boolean(action.payload);
    },
  },
});

export const { startRequestLoader, endRequestLoader, setRouteLoading } =
  uiSlice.actions;

export default uiSlice.reducer;
