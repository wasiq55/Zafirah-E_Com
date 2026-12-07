import { useNavigate } from "react-router";
import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart as addToCartAction,
  openCartDrawer,
  setLoading,
} from "../store/features/cartSlice";
import { toggleWishlist } from "../store/features/wishlistSlice";
import * as CartApi from "../api/CartApi";
import { toast } from "react-toastify";
import { FiEye, FiHeart, FiShoppingBag, FiStar } from "react-icons/fi";

function ProductCard({
  id,
  title,
  description,
  images,
  price,
  stock,
  category,
  rating,
  badge,
  onQuickView,
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoggedIn } = useSelector((state) => state.auth);
  const { loading } = useSelector((state) => state.cart);
  const wishlistItems = useSelector((state) => state.wishlist.items);

  const [imageError, setImageError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const isWishlisted = wishlistItems.some((item) => item._id === id);

  const formatPrice = (value) => {
    if (typeof value === "object" && value?.amount !== undefined) {
      return `₹${Number(value.amount).toLocaleString("en-IN")}`;
    }
    return `₹${value?.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") || "0"}`;
  };

  const handleAddToCart = async (e) => {
    e.stopPropagation();

    if (!isLoggedIn) {
      toast.info("Please login to add items to bag");
      navigate("/auth");
      return;
    }

    if (stock === 0) return;

    try {
      setIsAddingToCart(true);
      dispatch(setLoading(true));

      await CartApi.addToCart(id, 1);
      dispatch(
        addToCartAction({
          product: { _id: id, title, price, images, stock },
          quantity: 1,
        })
      );
      dispatch(openCartDrawer());
      toast.success("Added to bag!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add to bag");
    } finally {
      setIsAddingToCart(false);
      dispatch(setLoading(false));
    }
  };

  const handleWishlist = (e) => {
    e.stopPropagation();
    dispatch(
      toggleWishlist({
        _id: id,
        title,
        description,
        images: Array.isArray(images) ? images : [images].filter(Boolean),
        price,
        stock,
        category,
        rating,
        badge,
      })
    );
    toast.success(isWishlisted ? "Removed from saved" : "Saved to wishlist");
  };

  const microLabel =
    stock === 0
      ? "Sold Out"
      : stock <= 5
      ? `Only ${stock} Left`
      : badge || category || "New Arrival";

  return (
    <article
      onClick={() => navigate(`/product-detail/${id}`)}
      className="group flex cursor-pointer flex-col"
    >
      {/* Image Frame */}
      <div className="relative aspect-square sm:aspect-[4/5] w-full overflow-hidden rounded-xl sm:rounded-2xl bg-[#F3F2F0]">
        {!imageError && images ? (
          <img
            src={images}
            alt={title || "Product"}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={() => setImageError(true)}
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#F3F2F0] text-stone-400">
            <svg
              className="h-10 w-10 sm:h-12 sm:w-12"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.25}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}

        {/* Quick View Button */}
        {onQuickView && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView();
            }}
            aria-label="Quick view product"
            className="absolute right-2 top-2 sm:right-3 sm:top-3 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/90 text-stone-700 opacity-100 shadow-xs backdrop-blur-sm transition hover:bg-stone-900 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
          >
            <FiEye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        )}

        {/* Quick Add Overlay */}
        {stock > 0 && (
          <div className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3 opacity-100 transition-all duration-200 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAddingToCart || loading}
              className="flex w-full items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl bg-stone-900/90 px-2.5 py-1.5 sm:px-4 sm:py-2.5 text-[11px] sm:text-xs font-semibold tracking-wide text-white backdrop-blur-sm transition hover:bg-stone-950 disabled:opacity-50 cursor-pointer"
            >
              <FiShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {isAddingToCart ? "Adding..." : "Quick Add"}
            </button>
          </div>
        )}
      </div>

      {/* Minimal Editorial Metadata */}
      <div className="pt-2 sm:pt-3">
        <div className="flex items-center justify-between gap-1">
          <p className="truncate text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-stone-400">
            {microLabel}
          </p>
          {rating && (
            <span className="inline-flex shrink-0 items-center gap-0.5 sm:gap-1 text-[10px] sm:text-[11px] font-medium text-stone-500">
              <FiStar className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-stone-800 text-stone-800" />
              {Number(rating).toFixed(1)}
            </span>
          )}
        </div>

        <h3
          className="mt-0.5 sm:mt-1 truncate text-xs sm:text-sm font-medium text-stone-900 transition-colors group-hover:text-stone-600"
          title={title}
        >
          {title || "Untitled Product"}
        </h3>

        <div className="mt-0.5 sm:mt-1 flex items-center justify-between">
          <span className="text-xs sm:text-sm font-semibold text-stone-950">
            {formatPrice(price)}
          </span>

          <button
            type="button"
            onClick={handleWishlist}
            aria-label="Save item"
            className={`rounded-full p-1 transition cursor-pointer ${
              isWishlisted
                ? "text-stone-950"
                : "text-stone-400 hover:text-stone-900"
            }`}
          >
            <FiHeart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isWishlisted ? "fill-stone-950" : ""}`}
            />
          </button>
        </div>

        {description && (
          <p className="mt-0.5 hidden truncate text-xs text-stone-400 sm:block">
            {description}
          </p>
        )}
      </div>
    </article>
  );
}

export default ProductCard;
