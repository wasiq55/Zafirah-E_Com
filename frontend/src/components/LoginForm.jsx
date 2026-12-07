import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { axiosInstance } from "../config/axiosInstance";
import { useDispatch } from "react-redux";
import { setUser } from "../store/features/authSlice";
import { toast } from "react-toastify";

const LoginForm = ({ setflag }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const loginData = {
        username: data.emailOrUsername,
        email: data.emailOrUsername,
        password: data.password,
      };

      const response = await axiosInstance.post("/auth/user/login", loginData, {
        withCredentials: true,
      });
      dispatch(setUser(response.data.user));
      toast.success("Login successful! Welcome back!");
      if (response.data.user.role === "seller") {
        navigate("/seller");
      } else {
        navigate("/");
      }
    } catch (error) {
      console.log(error);
      toast.error("Login failed! Please check your credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white">
      {/* Left Side - Editorial Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#ECE8E1] items-center justify-center relative overflow-hidden p-12">
        <div className="max-w-md space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500">
            Zafirah Studio
          </p>
          <h1 className="text-5xl font-bold tracking-tight text-[#2C1810] leading-tight">
            Crafted essentials for everyday living.
          </h1>
          <p className="text-sm leading-relaxed text-stone-600">
            Sign in to access your saved wishlist, track orders, and check out seamlessly with Razorpay.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="rounded-2xl bg-white/80 p-4 border border-stone-200/70">
              <div className="text-xl font-bold text-[#2C1810]">100%</div>
              <div className="text-xs text-stone-500">Authentic</div>
            </div>
            <div className="rounded-2xl bg-white/80 p-4 border border-stone-200/70">
              <div className="text-xl font-bold text-[#2C1810]">24h</div>
              <div className="text-xs text-stone-500">Fast Dispatch</div>
            </div>
            <div className="rounded-2xl bg-white/80 p-4 border border-stone-200/70">
              <div className="text-xl font-bold text-[#2C1810]">4.9★</div>
              <div className="text-xs text-stone-500">Buyer Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10 shadow-sm">
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                Account Access
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#2C1810]">
                Welcome Back
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                Sign in to continue your shopping experience
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-2"
                  htmlFor="emailOrUsername"
                >
                  Email or Username
                </label>
                <input
                  id="emailOrUsername"
                  type="text"
                  className="w-full rounded-xl border border-stone-300 bg-[#FAF9F7] px-4 py-3 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-[#3B1D0E] focus:bg-white"
                  placeholder="Enter email or username"
                  {...register("emailOrUsername", {
                    required: "Email or username is required",
                    minLength: {
                      value: 3,
                      message: "Must be at least 3 characters",
                    },
                  })}
                />
                {errors.emailOrUsername && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.emailOrUsername.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-2"
                  htmlFor="password"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className="w-full rounded-xl border border-stone-300 bg-[#FAF9F7] px-4 py-3 pr-14 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-[#3B1D0E] focus:bg-white"
                    placeholder="Enter your password"
                    {...register("password", {
                      required: "Password is required",
                      minLength: {
                        value: 6,
                        message: "Password must be at least 6 characters",
                      },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-4 text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-[#3B1D0E] py-3.5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#2A1409] disabled:bg-stone-400 cursor-pointer"
              >
                {isLoading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <div className="mt-8 border-t border-stone-200 pt-6 text-center">
              <p className="text-xs sm:text-sm text-stone-600">
                New to Zafirah?{" "}
                <button
                  type="button"
                  onClick={() => setflag((prev) => !prev)}
                  className="font-semibold text-[#3B1D0E] underline underline-offset-4 hover:text-[#2A1409] cursor-pointer"
                >
                  Create Account
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
