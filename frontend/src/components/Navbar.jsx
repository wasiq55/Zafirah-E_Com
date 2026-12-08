import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";
import { removeUser } from "../store/features/authSlice";
import { openCartDrawer } from "../store/features/cartSlice";
import { axiosInstance } from "../config/axiosInstance";
import { toast } from "react-toastify";
import ProfileModal from "./ProfileModal";
import {
  FiSearch,
  FiShoppingBag,
  FiMenu,
  FiX,
  FiUser,
  FiHeart,
  FiLogOut,
  FiPackage,
  FiChevronDown,
  FiBriefcase,
} from "react-icons/fi";

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const { isLoggedIn, user } = useSelector((state) => state.auth);
  const { totalItems } = useSelector((state) => state.cart);
  const wishlistCount = useSelector((state) => state.wishlist.items.length);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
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
      navigate("/");
      setIsSearchOpen(false);
      closeMobileMenu();
      return;
    }

    navigate(`/?search=${encodeURIComponent(query)}#products`);
    setIsSearchOpen(false);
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

  const isActive = (path) => location.pathname === path;

  const navLinkClass = (path) =>
    `text-xs font-medium tracking-wide transition ${
      isActive(path)
        ? "text-stone-950 underline underline-offset-8 decoration-stone-900"
        : "text-stone-500 hover:text-stone-950"
    }`;

  return (
    <>
      <nav className="sticky top-0 z-50 w-full border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="w-full px-4 sm:px-8 lg:px-12">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand Logo + Wordmark */}
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="flex flex-shrink-0 items-center gap-2.5 text-lg font-extrabold uppercase tracking-[0.2em] text-stone-950 transition hover:opacity-80"
            >
              <img
                src="/brandlogo.png"
                alt="Zafirah logo"
                className="h-8 w-8 rounded-xl object-cover shadow-xs ring-1 ring-stone-200"
              />
              <span>Zafirah</span>
            </Link>

            {/* Center Editorial Links */}
            <div className="hidden items-center gap-6 lg:flex xl:gap-8">
              <Link to="/" className={`${navLinkClass("/")} whitespace-nowrap`}>
                Catalog
              </Link>
              <a
                href="/#products"
                className="whitespace-nowrap text-xs font-medium tracking-wide text-stone-500 transition hover:text-stone-950"
              >
                New Arrivals
              </a>
              <Link to="/wishlist" className={`${navLinkClass("/wishlist")} whitespace-nowrap`}>
                Saved
              </Link>
              <Link to="/moodboard" className={`${navLinkClass("/moodboard")} whitespace-nowrap`}>
                Style Board
              </Link>
              {isLoggedIn && (
                <Link to="/orders" className={`${navLinkClass("/orders")} whitespace-nowrap`}>
                  Orders
                </Link>
              )}
              {isLoggedIn && user?.role === "seller" ? (
                <Link to="/seller" className={`${navLinkClass("/seller")} whitespace-nowrap`}>
                  Seller Studio
                </Link>
              ) : (
                <button
                  onClick={handleBecomeSeller}
                  className="whitespace-nowrap text-xs font-medium tracking-wide text-stone-500 transition hover:text-stone-950 cursor-pointer"
                >
                  Sell on Zafirah
                </button>
              )}
            </div>

            {/* Right Minimal Icon Cluster */}
            <div className="hidden items-center gap-2 md:flex">
              {isSearchOpen ? (
                <form onSubmit={handleSearch} className="relative flex items-center">
                  <FiSearch className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-stone-400" />
                  <input
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search catalog..."
                    className="w-52 rounded-full border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-8 text-xs text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(false)}
                    className="absolute right-2.5 text-stone-400 hover:text-stone-800 cursor-pointer"
                    aria-label="Close search"
                  >
                    <FiX className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setIsSearchOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-stone-700 transition hover:bg-stone-100 hover:text-stone-950 cursor-pointer"
                  aria-label="Search products"
                >
                  <FiSearch className="h-[18px] w-[18px]" />
                </button>
              )}

              <Link
                to="/wishlist"
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-stone-700 transition hover:bg-stone-100 hover:text-stone-950"
                aria-label="Wishlist"
              >
                <FiHeart className="h-[18px] w-[18px]" />
                {wishlistCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-semibold text-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => dispatch(openCartDrawer())}
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-stone-700 transition hover:bg-stone-100 hover:text-stone-950 cursor-pointer"
                aria-label="Shopping bag"
              >
                <FiShoppingBag className="h-[18px] w-[18px]" />
                {totalItems > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-semibold text-white">
                    {totalItems}
                  </span>
                )}
              </button>

              {!isLoggedIn ? (
                <button
                  onClick={() => navigate("/auth")}
                  className="ml-1 flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
                >
                  <FiUser className="h-3.5 w-3.5" />
                  Sign In
                </button>
              ) : (
                <div className="relative ml-1">
                  <button
                    onClick={() => setIsUserMenuOpen((previous) => !previous)}
                    className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 transition hover:border-stone-400 cursor-pointer"
                  >
                    <FiUser className="h-3.5 w-3.5" />
                    <span className="max-w-20 truncate">
                      {user?.username || "Account"}
                    </span>
                    <FiChevronDown className="h-3.5 w-3.5 text-stone-500" />
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-12 w-48 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl">
                      <button
                        onClick={openProfile}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-stone-700 transition hover:bg-stone-100 cursor-pointer"
                      >
                        <FiUser className="h-3.5 w-3.5" />
                        My Profile
                      </button>

                      <Link
                        to="/orders"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                      >
                        <FiPackage className="h-3.5 w-3.5" />
                        My Orders
                      </Link>

                      {user?.role === "seller" ? (
                        <Link
                          to="/seller"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                        >
                          <FiBriefcase className="h-3.5 w-3.5" />
                          Seller Dashboard
                        </Link>
                      ) : (
                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            handleBecomeSeller();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-stone-700 transition hover:bg-stone-100 cursor-pointer"
                        >
                          <FiBriefcase className="h-3.5 w-3.5" />
                          Become a Seller
                        </button>
                      )}

                      <div className="my-1 border-t border-stone-100" />

                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 cursor-pointer"
                      >
                        <FiLogOut className="h-3.5 w-3.5" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile & Tablet Right Icons */}
            <div className="flex items-center gap-1 lg:hidden">
              <button
                type="button"
                onClick={() => {
                  closeMobileMenu();
                  dispatch(openCartDrawer());
                }}
                className="relative rounded-full p-2 text-stone-800 transition hover:bg-stone-100 cursor-pointer md:hidden"
                aria-label="Shopping bag"
              >
                <FiShoppingBag className="h-5 w-5" />
                {totalItems > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-semibold text-white">
                    {totalItems}
                  </span>
                )}
              </button>

              <button
                onClick={toggleMobileMenu}
                className="rounded-full p-2 text-stone-800 transition hover:bg-stone-100 cursor-pointer"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? (
                  <FiX className="h-5 w-5" />
                ) : (
                  <FiMenu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Search */}
          <form onSubmit={handleSearch} className="pb-3 md:hidden">
            <div className="relative w-full">
              <FiSearch className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products..."
                className="w-full rounded-full border border-stone-200 bg-stone-50 py-2 pl-10 pr-4 text-xs text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
              />
            </div>
          </form>

          {/* Mobile & Tablet Menu Drawer */}
          {isMobileMenuOpen && (
            <div className="border-t border-stone-200 py-4 lg:hidden space-y-2">
              {user && (
                <div className="mb-3 flex items-center gap-3 rounded-2xl bg-stone-100 p-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-900 text-sm font-bold text-white">
                    {user?.username?.charAt(0)?.toUpperCase() ||
                      user?.email?.charAt(0)?.toUpperCase() ||
                      "U"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-900">
                      {user?.username || "User"}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {user?.email}
                    </p>
                  </div>
                </div>
              )}

              <Link
                to="/"
                onClick={closeMobileMenu}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
              >
                Catalog
              </Link>
              <Link
                to="/wishlist"
                onClick={closeMobileMenu}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
              >
                Saved Wishlist
              </Link>
              <Link
                to="/moodboard"
                onClick={closeMobileMenu}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
              >
                Style Board
              </Link>
              {isLoggedIn && (
                <Link
                  to="/orders"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
                >
                  My Orders
                </Link>
              )}
              <Link
                to="/cart"
                onClick={closeMobileMenu}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
              >
                Shopping Bag
              </Link>

              {!isLoggedIn ? (
                <button
                  onClick={() => {
                    navigate("/auth");
                    closeMobileMenu();
                  }}
                  className="mt-2 w-full rounded-xl bg-stone-900 px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  Sign In / Register
                </button>
              ) : (
                <div className="space-y-2 pt-2">
                  {user?.role === "seller" ? (
                    <button
                      onClick={() => {
                        navigate("/seller");
                        closeMobileMenu();
                      }}
                      className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-left text-sm font-semibold text-white"
                    >
                      Seller Studio
                    </button>
                  ) : (
                    <button
                      onClick={handleBecomeSeller}
                      className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-left text-sm font-semibold text-stone-800"
                    >
                      Become a Seller
                    </button>
                  )}

                  <button
                    onClick={openProfile}
                    className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-left text-sm font-medium text-stone-700"
                  >
                    My Profile
                  </button>

                  <button
                    onClick={handleLogout}
                    className="w-full rounded-xl bg-red-50 px-4 py-2.5 text-left text-sm font-medium text-red-600"
                  >
                    Logout
                  </button>
                </div>
              )}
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
