import { useState } from "react";
import { useForm } from "react-hook-form";
import { axiosInstance } from "../config/axiosInstance";
import { useNavigate } from "react-router";
import { useSelector, useDispatch } from "react-redux";
import { registerSeller } from "../api/SellerApis";
import { setUser, updateUserRole } from "../store/features/authSlice";
import { toast } from "react-toastify";

const roleOptions = [
  { value: "user", label: "Customer (Shopper)" },
  { value: "seller", label: "Seller Studio" },
];

const RegisterForm = ({ setflag }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setIsLoading(true);

    try {
      const newObj = {
        username: data.username,
        email: data.email,
        fullname: {
          firstName: data.firstName,
          lastName: data.lastName,
        },
        password: data.password,
        role: data.role,
      };
      if (isLoggedIn) {
        const response = await axiosInstance.put("/auth/user/role", {
          role: data.role,
        });
        console.log("role updated:", response.data);
        dispatch(updateUserRole(data.role));
        toast.success("Role updated successfully! You are now a seller.");
        navigate("/seller");
      } else {
        if (data.role === "seller") {
          const seller = await registerSeller(newObj);
          if (seller) {
            dispatch(setUser(seller));
          }
          toast.success("Seller account created successfully!");
        } else {
          const response = await axiosInstance.post("/auth/user/register", newObj);
          if (response.data?.user) {
            dispatch(setUser(response.data.user));
          }
          toast.success("User account created successfully!");
        }
        reset();
        navigate("/");
      }
      reset();
    } catch (error) {
      console.log(error);
      toast.error("Registration failed! Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white">
      {/* Left Side - Editorial Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#ECE8E1] items-center justify-center p-12">
        <div className="max-w-md space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500">
            Zafirah Studio
          </p>
          <h1 className="text-5xl font-bold tracking-tight text-[#2C1810] leading-tight">
            {isLoggedIn ? "Upgrade to Seller Studio" : "Join Zafirah"}
          </h1>
          <p className="text-sm leading-relaxed text-stone-600">
            Create an account to save favorites, track orders, or launch your own storefront inside Zafirah.
          </p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-9 shadow-sm">
            <div className="mb-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                {isLoggedIn ? "Role Upgrade" : "New Account"}
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#2C1810]">
                {isLoggedIn ? "Become a Seller" : "Create Account"}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                {isLoggedIn
                  ? "Switch your account to Seller Studio to list products"
                  : "Join Zafirah in under a minute"}
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                  htmlFor="username"
                >
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  defaultValue={user?.username}
                  disabled={isLoggedIn}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                    isLoggedIn
                      ? "border-stone-200 bg-stone-100 text-stone-500"
                      : "border-stone-300 bg-[#FAF9F7] text-stone-900 focus:border-[#3B1D0E] focus:bg-white"
                  }`}
                  placeholder="Choose a unique username"
                  {...register("username", {
                    required: isLoggedIn ? false : "Username is required",
                    minLength: {
                      value: 3,
                      message: "Username must be at least 3 characters",
                    },
                  })}
                />
                {errors.username && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.username.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                  htmlFor="email"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  defaultValue={user?.email}
                  disabled={isLoggedIn}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                    isLoggedIn
                      ? "border-stone-200 bg-stone-100 text-stone-500"
                      : "border-stone-300 bg-[#FAF9F7] text-stone-900 focus:border-[#3B1D0E] focus:bg-white"
                  }`}
                  placeholder="Enter your email address"
                  {...register("email", {
                    required: isLoggedIn ? false : "Email is required",
                    pattern: {
                      value: /^\S+@\S+$/i,
                      message: "Please enter a valid email",
                    },
                  })}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                    htmlFor="firstName"
                  >
                    First Name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    defaultValue={user?.fullname?.firstName}
                    disabled={isLoggedIn}
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                      isLoggedIn
                        ? "border-stone-200 bg-stone-100 text-stone-500"
                        : "border-stone-300 bg-[#FAF9F7] text-stone-900 focus:border-[#3B1D0E] focus:bg-white"
                    }`}
                    placeholder="First name"
                    {...register("firstName", {
                      required: isLoggedIn ? false : "First name is required",
                    })}
                  />
                  {errors.firstName && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.firstName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                    htmlFor="lastName"
                  >
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    defaultValue={user?.fullname?.lastName}
                    disabled={isLoggedIn}
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                      isLoggedIn
                        ? "border-stone-200 bg-stone-100 text-stone-500"
                        : "border-stone-300 bg-[#FAF9F7] text-stone-900 focus:border-[#3B1D0E] focus:bg-white"
                    }`}
                    placeholder="Last name"
                    {...register("lastName")}
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                  htmlFor="role"
                >
                  Account Type
                </label>
                <select
                  id="role"
                  className="w-full rounded-xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 outline-none focus:border-[#3B1D0E] focus:bg-white cursor-pointer"
                  {...register("role", {
                    required: "Please select account type",
                  })}
                >
                  <option value="">Choose account type</option>
                  {roleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors.role && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.role.message}
                  </p>
                )}
              </div>

              {!isLoggedIn && (
                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      className="w-full rounded-xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 pr-14 text-sm text-stone-900 outline-none transition focus:border-[#3B1D0E] focus:bg-white"
                      placeholder="Create a password (min 8 chars)"
                      {...register("password", {
                        required: isLoggedIn ? false : "Password is required",
                        minLength: {
                          value: 8,
                          message: "Password must be at least 8 characters",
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
                    <p className="mt-1 text-xs text-red-600">
                      {errors.password.message}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 w-full rounded-xl bg-[#3B1D0E] py-3.5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#2A1409] disabled:bg-stone-400 cursor-pointer"
              >
                {isLoading
                  ? isLoggedIn
                    ? "Updating Role..."
                    : "Creating Account..."
                  : isLoggedIn
                  ? "Update to Seller"
                  : "Create Account"}
              </button>
            </form>

            <div className="mt-6 border-t border-stone-200 pt-5 text-center">
              <p className="text-xs sm:text-sm text-stone-600">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setflag((prev) => !prev)}
                  className="font-semibold text-[#3B1D0E] underline underline-offset-4 hover:text-[#2A1409] cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterForm;
