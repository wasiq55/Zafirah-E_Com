import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import Navbar from "./components/Navbar";
import CartDrawer from "./components/CartDrawer";
import CompareDrawer from "./components/CompareDrawer";
import InstallAppPrompt from "./components/InstallAppPrompt";
import AiShoppingAssistant from "./components/AiShoppingAssistant";
import GlobalLoader from "./components/GlobalLoader";
import AppRoute from "./routes/AppRoute";
import { useDispatch, useSelector } from "react-redux";
import { axiosInstance } from "./config/axiosInstance";
import { setUser, removeUser } from "./store/features/authSlice";
import { setCart } from "./store/features/cartSlice";
import { setRouteLoading } from "./store/features/uiSlice";
import * as CartApi from "./api/CartApi";

const App = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { isLoggedIn } = useSelector((state) => state.auth);
  const loaderTimerRef = useRef(null);

  const pulseCenterLoader = (durationMs = 240) => {
    dispatch(setRouteLoading(true));
    if (loaderTimerRef.current) clearTimeout(loaderTimerRef.current);
    loaderTimerRef.current = setTimeout(() => {
      dispatch(setRouteLoading(false));
    }, durationMs);
  };

  // Show centered animated loader on route transitions
  useEffect(() => {
    pulseCenterLoader(300);
    return () => {
      if (loaderTimerRef.current) clearTimeout(loaderTimerRef.current);
    };
  }, [location.pathname, location.search]);

  // Show brief centered animated loader on every button/link click
  useEffect(() => {
    const handleGlobalClick = (event) => {
      const clickable = event.target?.closest?.("button, a");
      if (!clickable || clickable.disabled || clickable.dataset.noLoader === "true") {
        return;
      }
      pulseCenterLoader(220);
    };

    document.addEventListener("click", handleGlobalClick, true);
    return () => document.removeEventListener("click", handleGlobalClick, true);
  }, []);

  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const me = await axiosInstance.get("/auth/me", { skipLoader: true });
        if (me?.data?.user) {
          dispatch(setUser(me.data.user));
        } else {
          dispatch(removeUser());
        }
      } catch (err) {
        dispatch(removeUser());
        if (err.response?.status !== 401) {
          console.error("Error fetching current user:", err);
        }
      }
    };

    getCurrentUser();
  }, [dispatch]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const syncCart = async () => {
      try {
        const response = await CartApi.getCart();
        if (response?.cart) {
          dispatch(setCart(response.cart));
        }
      } catch {
        // Non-blocking background sync
      }
    };
    syncCart();
  }, [isLoggedIn, dispatch]);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-stone-900">
      <GlobalLoader />
      <Navbar />
      <CartDrawer />
      <CompareDrawer />
      <InstallAppPrompt />
      <AppRoute />
      <AiShoppingAssistant />
    </div>
  );
};

export default App;
