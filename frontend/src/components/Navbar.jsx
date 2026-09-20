import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";
import { removeUser } from "../store/features/authSlice";
import { axiosInstance } from "../config/axiosInstance";
import { toast } from "react-toastify";
import ProfileModal from "./ProfileModal";
import {
  FiSearch,
  FiShoppingCart,
  FiMenu,
  FiX,
  FiUser,
  FiHeart,
  FiLogOut,
  FiShoppingBag,
  FiPackage,
  FiHome,
  FiChevronDown,
} from "react-icons/fi";

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const { isLoggedIn, user } = useSelector((state) => state.auth);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((previous) => !previous);
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) {
      toast.info("Please enter a product name");
      return;
    }

    navigate(`/search?query=${encodeURIComponent(query)}`);
    closeMobileMenu();
  };

  const logoutUser = async () => {
    try {
      const response = await axiosInstance.get("/auth/user/logout");

      if (response.data) {
        toast.success(response.data.message || "Logged out successfully!");
      }
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Logout failed! Please try again.");
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    dispatch(removeUser());
    setIsUserMenuOpen(false);
    closeMobileMenu();
    navigate("/auth");
  };

  const handleBecomeSeller = () => {
    if (!isLoggedIn) {
      toast.info("Please login to become a seller");
      navigate("/auth");
    } else {
      navigate("/auth", {
        state: {
          showRegister: true,
        },
      });
    }

    closeMobileMenu();
  };

  const openProfile = () => {
    setIsProfileModalOpen(true);
    setIsUserMenuOpen(false);
    closeMobileMenu();
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const desktopLinkClass = (path) => {
    return `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive(path)
        ? "bg-blue-100 text-blue-700"
        : "text-gray-700 hover:bg-gray-100 hover:text-blue-600"
    }`;
  };

  const mobileLinkClass = (path) => {
    return `w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition ${
      isActive(path)
        ? "bg-blue-100 text-blue-700"
        : "text-gray-700 hover:bg-gray-100"
    }`;
  };

  return (
    <>
      <nav className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="flex-shrink-0 text-2xl font-extrabold tracking-tight text-blue-600 transition hover:text-blue-700"
            >
              Zafirah
            </Link>

            <form
              onSubmit={handleSearch}
              className="hidden max-w-xl flex-1 md:flex"
            >
              <div className="relative w-full">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search products..."
                  className="w-full rounded-xl border border-gray-300 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </form>

            <div className="hidden items-center gap-1 lg:flex">
              <Link to="/" className={desktopLinkClass("/")}>
                <FiHome className="h-4 w-4" />
                Home
              </Link>

              <Link to="/wishlist" className={desktopLinkClass("/wishlist")}>
                <FiHeart className="h-4 w-4" />
                Wishlist
              </Link>

              {isLoggedIn && (
                <Link to="/orders" className={desktopLinkClass("/orders")}>
                  <FiPackage className="h-4 w-4" />
                  Orders
                </Link>
              )}

              <Link to="/cart" className={desktopLinkClass("/cart")}>
                <FiShoppingCart className="h-4 w-4" />
                Cart
              </Link>
            </div>

            <div className="hidden items-center gap-2 md:flex">
              {!isLoggedIn ? (
                <button
                  onClick={() => navigate("/auth")}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <FiUser className="h-4 w-4" />
                  Login
                </button>
              ) : (
                <>
                  {user?.role === "seller" ? (
                    <button
                      onClick={() => navigate("/seller")}
                      className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <FiShoppingBag className="h-4 w-4" />
                      Seller
                    </button>
                  ) : (
                    <button
                      onClick={handleBecomeSeller}
                      className="flex items-center gap-2 rounded-xl border border-emerald-600 px-3 py-2.5 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-50"
                    >
                      <FiShoppingBag className="h-4 w-4" />
                      Become Seller
                    </button>
                  )}

                  <div className="relative">
                    <button
                      onClick={() =>
                        setIsUserMenuOpen((previous) => !previous)
                      }
                      className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                      <FiUser className="h-4 w-4" />
                      <span className="max-w-20 truncate">
                        {user?.username || "Account"}
                      </span>
                      <FiChevronDown className="h-4 w-4" />
                    </button>

                    {isUserMenuOpen && (
                      <div className="absolute right-0 top-14 w-48 rounded-xl border border-gray-200 bg-white p-2 shadow-xl">
                        <button
                          onClick={openProfile}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition hover:bg-gray-100"
                        >
                          <FiUser />
                          My Profile
                        </button>

                        <Link
                          to="/orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 transition hover:bg-gray-100"
                        >
                          <FiPackage />
                          My Orders
                        </Link>

                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
                        >
                          <FiLogOut />
                          Logout
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 md:hidden">
              <Link
                to="/cart"
                onClick={closeMobileMenu}
                className="rounded-lg p-2 text-gray-700 transition hover:bg-gray-100 hover:text-blue-600"
              >
                <FiShoppingCart className="h-6 w-6" />
              </Link>

              <button
                onClick={toggleMobileMenu}
                className="rounded-lg p-2 text-gray-700 transition hover:bg-gray-100"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? (
                  <FiX className="h-6 w-6" />
                ) : (
                  <FiMenu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSearch}
            className="mb-4 flex md:hidden"
          >
            <div className="relative w-full">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products..."
                className="w-full rounded-xl border border-gray-300 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </form>

          {isMobileMenuOpen && (
            <div className="border-t border-gray-200 py-4 md:hidden">
              {user && (
                <div className="mb-4 flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
                    {user?.username?.charAt(0)?.toUpperCase() ||
                      user?.email?.charAt(0)?.toUpperCase() ||
                      "U"}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-800">
                      {user?.username || "User"}
                    </p>
                    <p className="truncate text-sm text-gray-500">
                      {user?.email}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Link
                  to="/"
                  onClick={closeMobileMenu}
                  className={mobileLinkClass("/")}
                >
                  <FiHome className="h-5 w-5" />
                  Home
                </Link>

                <Link
                  to="/wishlist"
                  onClick={closeMobileMenu}
                  className={mobileLinkClass("/wishlist")}
                >
                  <FiHeart className="h-5 w-5" />
                  My Wishlist
                </Link>

                {isLoggedIn && (
                  <Link
                    to="/orders"
                    onClick={closeMobileMenu}
                    className={mobileLinkClass("/orders")}
                  >
                    <FiPackage className="h-5 w-5" />
                    My Orders
                  </Link>
                )}

                <Link
                  to="/cart"
                  onClick={closeMobileMenu}
                  className={mobileLinkClass("/cart")}
                >
                  <FiShoppingCart className="h-5 w-5" />
                  My Cart
                </Link>

                {!isLoggedIn && (
                  <button
                    onClick={() => {
                      navigate("/auth");
                      closeMobileMenu();
                    }}
                    className="flex w-full items-center gap-4 rounded-xl bg-blue-600 px-4 py-3 text-left font-semibold text-white transition hover:bg-blue-700"
                  >
                    <FiUser className="h-5 w-5" />
                    Login / Register
                  </button>
                )}

                {isLoggedIn && (
                  <>
                    {user?.role === "seller" ? (
                      <button
                        onClick={() => {
                          navigate("/seller");
                          closeMobileMenu();
                        }}
                        className="flex w-full items-center gap-4 rounded-xl bg-emerald-600 px-4 py-3 text-left font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <FiShoppingBag className="h-5 w-5" />
                        Seller Dashboard
                      </button>
                    ) : (
                      <button
                        onClick={handleBecomeSeller}
                        className="flex w-full items-center gap-4 rounded-xl border border-emerald-600 px-4 py-3 text-left font-semibold text-emerald-600 transition hover:bg-emerald-50"
                      >
                        <FiShoppingBag className="h-5 w-5" />
                        Become a Seller
                      </button>
                    )}

                    <button
                      onClick={openProfile}
                      className="flex w-full items-center gap-4 rounded-xl border border-gray-200 px-4 py-3 text-left font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                      <FiUser className="h-5 w-5" />
                      My Profile
                    </button>

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-4 rounded-xl bg-red-600 px-4 py-3 text-left font-semibold text-white transition hover:bg-red-700"
                    >
                      <FiLogOut className="h-5 w-5" />
                      Logout
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </>
  );
};

export default Navbar;