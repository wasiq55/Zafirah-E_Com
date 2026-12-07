import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import {
  clearWishlist,
  removeFromWishlist,
} from "../store/features/wishlistSlice";
import {
  addToCart as addToCartAction,
  openCartDrawer,
} from "../store/features/cartSlice";
import * as CartApi from "../api/CartApi";
import { toast } from "react-toastify";
import { FiHeart, FiShoppingBag, FiTrash2, FiArrowRight } from "react-icons/fi";

const Wishlist = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items } = useSelector((state) => state.wishlist);
  const { isLoggedIn } = useSelector((state) => state.auth);

  const formatPrice = (price) => {
    if (typeof price === "object" && price?.amount !== undefined) {
      return `₹${Number(price.amount).toLocaleString("en-IN")}`;
    }
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
  };

  const handleMoveToBag = async (product) => {
    if (!isLoggedIn) {
      toast.info("Please sign in to move items to your bag");
      navigate("/auth");
      return;
    }

    if (product.stock === 0) {
      toast.error("This item is currently out of stock");
      return;
    }

    try {
      await CartApi.addToCart(product._id, 1);
      dispatch(
        addToCartAction({
          product,
          quantity: 1,
        })
      );
      dispatch(removeFromWishlist(product._id));
      dispatch(openCartDrawer());
      toast.success("Moved to bag");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add to bag");
    }
  };

  return (
    <main className="min-h-screen w-full bg-white px-4 py-10 sm:px-8 lg:px-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
            Saved Collection
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Wishlist ({items.length})
          </h1>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              dispatch(clearWishlist());
              toast.info("Wishlist cleared");
            }}
            className="text-xs font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline cursor-pointer"
          >
            Clear all saved items
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F6F4] px-6 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-stone-400 shadow-xs">
            <FiHeart className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-stone-900">
            No saved items yet
          </h2>
          <p className="mt-1.5 max-w-sm text-xs text-stone-500">
            Tap the heart icon on any product in the catalog to save favorites for later.
          </p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-stone-900 px-6 py-3 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
          >
            Explore Catalog
            <FiArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-3 2xl:grid-cols-4">
          {items.map((product) => {
            const img = Array.isArray(product.images)
              ? product.images[0]
              : product.images;

            return (
              <article key={product._id} className="group flex flex-col">
                <div
                  onClick={() => navigate(`/product-detail/${product._id}`)}
                  className="relative aspect-[4/5] cursor-pointer overflow-hidden rounded-2xl bg-[#F3F2F0]"
                >
                  {img ? (
                    <img
                      src={img}
                      alt={product.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-stone-400">
                      No image
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(removeFromWishlist(product._id));
                      toast.info("Removed from saved items");
                    }}
                    aria-label="Remove from wishlist"
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-600 shadow-xs transition hover:text-red-600 cursor-pointer"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="pt-3 space-y-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                      {product.category || "Curated"}
                    </p>
                    <h3
                      onClick={() => navigate(`/product-detail/${product._id}`)}
                      className="mt-1 cursor-pointer truncate text-sm font-medium text-stone-900 hover:underline"
                    >
                      {product.title}
                    </h3>
                    <p className="mt-0.5 text-sm font-semibold text-stone-950">
                      {formatPrice(product.price)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={product.stock === 0}
                    onClick={() => handleMoveToBag(product)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:bg-stone-300 cursor-pointer"
                  >
                    <FiShoppingBag className="h-3.5 w-3.5" />
                    {product.stock === 0 ? "Out of Stock" : "Move to Bag"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};

export default Wishlist;
