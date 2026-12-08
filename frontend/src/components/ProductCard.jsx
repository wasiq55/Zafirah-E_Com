import { useNavigate } from "react-router";
import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart as addToCartAction,
  openCartDrawer,
  setLoading,
} from "../store/features/cartSlice";
import { toggleWishlist } from "../store/features/wishlistSlice";
import { toggleCompare } from "../store/features/compareSlice";
import * as CartApi from "../api/CartApi";
import { toast } from "react-toastify";
import { FiEye, FiHeart, FiShoppingBag } from "react-icons/fi";
import { Scale, Star, Truck, Sparkles } from "lucide-react";

const CATEGORY_SWATCHES = {
  Fashion: ["#2C1810", "#D6CFC7", "#4A5D4E"],
  Electronics: ["#1C1917", "#78716C", "#1E3A5F"],
  Accessories: ["#3B1D0E", "#C89D54", "#1C1917"],
  Home: ["#E7E0D6", "#9C7A54", "#4A5D4E"],
  Beauty: ["#F3E8E2", "#B45309", "#57534E"],
  Lifestyle: ["#1C1917", "#3B1D0E", "#64748B"],
};

function ProductCard({
  id,
  title,
  description,
  images,
  secondaryImage,
  price,
  stock,
  category,
  rating,
  badge,
  compareAtPrice,
  flashSaleEndsAt,
  onQuickView,
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoggedIn } = useSelector((state) => state.auth);
  const { loading } = useSelector((state) => state.cart);
  const wishlistItems = useSelector((state) => state.wishlist.items);
  const compareItems = useSelector((state) => state.compare.items);

  const [imageError, setImageError] = useState(false);
  const [secondaryError, setSecondaryError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const isWishlisted = wishlistItems.some((item) => item._id === id);
  const isCompared = compareItems.some((item) => item._id === id);
  const currentAmount = Number(price?.amount || 0);
  const hasDiscount =
    Number(compareAtPrice || 0) > currentAmount && currentAmount > 0;
  const discountPct = hasDiscount
    ? Math.round(
        ((Number(compareAtPrice) - currentAmount) / Number(compareAtPrice)) * 100
      )
    : 0;
  const isFlashActive =
    flashSaleEndsAt && new Date(flashSaleEndsAt) > new Date();
  const freeDelivery = currentAmount >= 1499;
  const swatches = CATEGORY_SWATCHES[category] || CATEGORY_SWATCHES.Lifestyle;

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
        compareAtPrice,
      })
    );
    toast.success(isWishlisted ? "Removed from saved" : "Saved to wishlist");
  };

  const handleCompare = (e) => {
    e.stopPropagation();
    dispatch(
      toggleCompare({
        _id: id,
        title,
        description,
        images: Array.isArray(images) ? images : [images].filter(Boolean),
        price,
        stock,
        category,
        rating,
        badge,
        compareAtPrice,
      })
    );
    toast.info(isCompared ? "Removed from comparison" : "Added to comparison");
  };

  const showSecondAngle = Boolean(
    secondaryImage && secondaryImage !== images && !secondaryError
  );

  return (
    <article
      onClick={() => navigate(`/product-detail/${id}`)}
      className="group flex cursor-pointer flex-col rounded-2xl border border-stone-200/80 bg-white p-2 sm:p-2.5 transition-all duration-300 hover:-translate-y-1 hover:border-stone-300 hover:shadow-[0_16px_36px_-16px_rgba(44,24,16,0.2)]"
    >
      {/* Image Frame */}
      <div className="relative aspect-square sm:aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F3F2F0]">
        {!imageError && images ? (
          <>
            <img
              src={images}
              alt={title || "Product"}
              className={`h-full w-full object-cover transition-all duration-500 ease-out ${
                showSecondAngle
                  ? "group-hover:scale-105 group-hover:opacity-0"
                  : "group-hover:scale-105"
              }`}
              onError={() => setImageError(true)}
              loading="lazy"
            />
            {showSecondAngle && (
              <img
                src={secondaryImage}
                alt={`${title || "Product"} alternate view`}
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
                onError={() => setSecondaryError(true)}
                loading="lazy"
              />
            )}
          </>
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

        {/* Top-Left Editorial / Discount / Stock Pill */}
        <div className="absolute left-2 top-2 sm:left-2.5 sm:top-2.5 flex flex-col gap-1">
          {hasDiscount && (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#3B1D0E] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#F2B23E] shadow-sm">
              {isFlashActive ? `FLASH -${discountPct}%` : `SAVE ${discountPct}%`}
            </span>
          )}
          {stock === 0 ? (
            <span className="inline-flex w-fit rounded-full bg-red-600/90 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
              Sold Out
            </span>
          ) : stock <= 5 ? (
            <span className="inline-flex w-fit rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
              Only {stock} Left
            </span>
          ) : (
            badge && (
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/92 px-2.5 py-0.5 text-[10px] font-semibold text-[#2C1810] shadow-xs backdrop-blur-sm">
                <Sparkles className="h-2.5 w-2.5 text-[#D97706]" />
                {badge}
              </span>
            )
          )}
        </div>

        {/* Top-Right Floating Action Stack: Wishlist, Quick View, Compare */}
        <div className="absolute right-2 top-2 sm:right-2.5 sm:top-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWishlist}
            aria-label="Save item"
            title={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-md transition cursor-pointer ${
              isWishlisted
                ? "bg-[#3B1D0E] text-[#F2B23E]"
                : "bg-white/92 text-stone-700 hover:bg-[#3B1D0E] hover:text-white"
            }`}
          >
            <FiHeart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                isWishlisted ? "fill-current" : ""
              }`}
            />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView();
              }}
              aria-label="Quick view product"
              title="Quick View"
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/92 text-stone-700 opacity-100 shadow-sm backdrop-blur-md transition hover:bg-[#3B1D0E] hover:text-white sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <FiEye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleCompare}
            aria-label="Compare product"
            title={isCompared ? "Remove from compare" : "Compare product"}
            className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-md transition cursor-pointer ${
              isCompared
                ? "bg-[#3B1D0E] text-[#F2B23E] opacity-100"
                : "bg-white/92 text-stone-700 opacity-100 hover:bg-[#3B1D0E] hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Editorial Product Details */}
      <div className="flex flex-1 flex-col justify-between px-1 pt-2.5 sm:pt-3 pb-1">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9A6B3B]">
              {category || "Studio"}
            </span>
            {rating && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FAF7F2] border border-stone-200/80 px-2 py-0.5 text-[10px] font-bold text-[#2C1810]">
                <Star className="h-2.5 w-2.5 fill-[#F2B23E] text-[#F2B23E]" />
                {Number(rating).toFixed(1)}
              </span>
            )}
          </div>

          <h3
            className="mt-1 truncate text-xs sm:text-sm font-semibold text-[#2C1810] transition-colors group-hover:text-[#3B1D0E]"
            title={title}
          >
            {title || "Untitled Product"}
          </h3>

          {description && (
            <p className="mt-0.5 hidden line-clamp-1 text-[11px] text-stone-400 sm:block">
              {description}
            </p>
          )}

          {/* Free Delivery & Studio Tones Strip */}
          <div className="mt-2 flex items-center justify-between gap-2 min-h-[16px]">
            {freeDelivery ? (
              <p className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                <Truck className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">Free Delivery</span>
              </p>
            ) : (
              <span />
            )}

            <div
              className="hidden sm:flex items-center -space-x-1"
              title="Available studio tones"
            >
              {swatches.map((hex) => (
                <span
                  key={hex}
                  className="h-3 w-3 rounded-full border border-white ring-1 ring-stone-200"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Price + Responsive Add to Bag Button */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-bold text-[#2C1810]">
                {formatPrice(price)}
              </span>
              {hasDiscount && (
                <span className="text-[10px] sm:text-[11px] text-stone-400 line-through">
                  ₹{Number(compareAtPrice).toLocaleString("en-IN")}
                </span>
              )}
            </div>
          </div>

          {stock > 0 ? (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAddingToCart || loading}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#3B1D0E] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs font-semibold tracking-wide text-white shadow-xs transition hover:bg-[#2C1810] active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <FiShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#F2B23E]" />
              <span>{isAddingToCart ? "Adding..." : "Add to Bag"}</span>
            </button>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded-xl bg-stone-100 px-2.5 py-1.5 text-[10px] sm:text-xs font-semibold text-stone-400">
              Sold Out
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
