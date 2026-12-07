import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import {
  closeCartDrawer,
  setCart,
  setLoading,
} from "../store/features/cartSlice";
import * as CartApi from "../api/CartApi";
import { toast } from "react-toastify";
import { FiX, FiMinus, FiPlus, FiTrash2, FiShoppingBag, FiArrowRight } from "react-icons/fi";

const FREE_SHIPPING_THRESHOLD = 1499;

const CartDrawer = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, totalItems, totalPrice, isDrawerOpen, loading } = useSelector(
    (state) => state.cart
  );
  const { isLoggedIn } = useSelector((state) => state.auth);

  if (!isDrawerOpen) return null;

  const progressPercent = Math.min(
    100,
    Math.round((totalPrice / FREE_SHIPPING_THRESHOLD) * 100)
  );
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - totalPrice);

  const handleUpdateQty = async (productId, nextQty) => {
    if (nextQty < 1) {
      return handleRemove(productId);
    }
    try {
      dispatch(setLoading(true));
      const response = await CartApi.updateCartItem(productId, nextQty);
      if (response?.cart) dispatch(setCart(response.cart));
    } catch {
      toast.error("Could not update quantity");
      dispatch(setLoading(false));
    }
  };

  const handleRemove = async (productId) => {
    try {
      dispatch(setLoading(true));
      const response = await CartApi.removeFromCart(productId);
      if (response?.cart) dispatch(setCart(response.cart));
      toast.success("Removed from bag");
    } catch {
      toast.error("Could not remove item");
      dispatch(setLoading(false));
    }
  };

  const goTo = (path) => {
    dispatch(closeCartDrawer());
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={() => dispatch(closeCartDrawer())}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-stone-900">
              Shopping Bag ({totalItems})
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              {remainingForFreeShipping === 0
                ? "You unlocked complimentary express delivery"
                : `Add ₹${remainingForFreeShipping.toLocaleString("en-IN")} more for free delivery`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dispatch(closeCartDrawer())}
            aria-label="Close shopping bag"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-stone-600 transition hover:border-stone-900 hover:text-stone-950 cursor-pointer"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="border-b border-stone-100 bg-[#F7F6F4] px-6 py-2.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full rounded-full bg-stone-900 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {!isLoggedIn ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <FiShoppingBag className="h-10 w-10 text-stone-300" />
              <p className="mt-3 text-sm font-semibold text-stone-900">
                Sign in to view your bag
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Save items, sync your cart, and check out seamlessly.
              </p>
              <button
                type="button"
                onClick={() => goTo("/auth")}
                className="mt-5 rounded-lg bg-stone-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <FiShoppingBag className="h-10 w-10 text-stone-300" />
              <p className="mt-3 text-sm font-semibold text-stone-900">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Explore the collection and add essentials to get started.
              </p>
              <button
                type="button"
                onClick={() => goTo("/")}
                className="mt-5 rounded-lg bg-stone-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const product = item.product || {};
                const unitPrice = Number(product?.price?.amount || 0);
                const img = Array.isArray(product.images)
                  ? product.images[0]
                  : product.images;

                return (
                  <div
                    key={product._id}
                    className="flex gap-4 border-b border-stone-100 pb-4"
                  >
                    <div
                      onClick={() => goTo(`/product-detail/${product._id}`)}
                      className="h-20 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#F3F2F0]"
                    >
                      {img && (
                        <img
                          src={img}
                          alt={product.title}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          onClick={() => goTo(`/product-detail/${product._id}`)}
                          className="cursor-pointer truncate text-xs font-semibold text-stone-900 hover:underline"
                        >
                          {product.title}
                        </h3>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleRemove(product._id)}
                          className="text-stone-400 hover:text-red-600 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <FiTrash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center rounded-lg border border-stone-200">
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              handleUpdateQty(product._id, item.quantity - 1)
                            }
                            className="p-1.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                          >
                            <FiMinus className="h-3 w-3" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-stone-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={
                              loading ||
                              (product.stock && item.quantity >= product.stock)
                            }
                            onClick={() =>
                              handleUpdateQty(product._id, item.quantity + 1)
                            }
                            className="p-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                          >
                            <FiPlus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="text-xs font-bold text-stone-900">
                          ₹{(unitPrice * item.quantity).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {isLoggedIn && items.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">
                Subtotal
              </span>
              <span className="text-base font-bold text-stone-950">
                ₹{Number(totalPrice || 0).toLocaleString("en-IN")}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => goTo("/cart")}
                className="rounded-xl border border-stone-300 py-3 text-xs font-semibold text-stone-900 transition hover:border-stone-900 cursor-pointer"
              >
                View Full Bag
              </button>
              <button
                type="button"
                onClick={() => goTo("/checkout")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 py-3 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
              >
                Checkout
                <FiArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
