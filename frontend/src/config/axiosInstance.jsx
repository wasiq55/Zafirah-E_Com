import axios from "axios";
import { store } from "../store/store";
import { setError } from "../store/features/errorSlice";
import {
  startRequestLoader,
  endRequestLoader,
} from "../store/features/uiSlice";

const API_URL = import.meta.env.VITE_API_URL;
const AUTH_TOKEN_KEY = "auth_token";
const MAX_GET_RETRIES = 2;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);

const getStoredToken = () => {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
};

const setStoredToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage access errors
  }
};

const clearStoredToken = () => {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
};

export const axiosInstance = axios.create({
  baseURL: API_URL || "https://zafirah-e-com.onrender.com/api",
  withCredentials: true,
  timeout: 25000,
  headers: {
    "Content-Type": "application/json",
  },
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const shouldRetryGetRequest = (error) => {
  if (axios.isCancel(error)) return false;

  const config = error.config;
  if (!config || config.method?.toLowerCase() !== "get") return false;
  if ((config._retryCount || 0) >= MAX_GET_RETRIES) return false;

  // Retry network/timeout errors and Render cold-start 502/503/504 gateway errors
  return !error.response || RETRYABLE_STATUSES.has(error.response.status);
};

axiosInstance.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token && !config.headers?.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (!config._isRetry && !config.skipLoader) {
      store.dispatch(startRequestLoader());
    }
    return config;
  },
  (error) => {
    if (!error.config?.skipLoader) {
      store.dispatch(endRequestLoader());
    }
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => {
    if (response.data?.token) {
      setStoredToken(response.data.token);
    }
    if (response.config?.url?.includes("/auth/user/logout")) {
      clearStoredToken();
    }
    if (!response.config?.skipLoader) {
      store.dispatch(endRequestLoader());
    }
    return response;
  },
  async (error) => {
    if (shouldRetryGetRequest(error)) {
      error.config._retryCount = (error.config._retryCount || 0) + 1;
      error.config._isRetry = true;
      await delay(1500 * error.config._retryCount);
      return axiosInstance(error.config);
    }

    if (error.response?.status === 401) {
      clearStoredToken();
    }

    if (!error.config?.skipLoader) {
      store.dispatch(endRequestLoader());
    }

    if (!axios.isCancel(error)) {
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong";

      store.dispatch(setError(errorMsg));
    }

    return Promise.reject(error);
  }
);
