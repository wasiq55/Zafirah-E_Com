import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import {
  clearCompare,
  closeCompareModal,
  openCompareModal,
  removeFromCompare,
} from "../store/features/compareSlice";
import {
  addToCart as addToCartAction,
  openCartDrawer,
} from "../store/features/cartSlice";
import * as CartApi from "../api/CartApi";
import { toast } from "react-toastify";
import { Scale, X, ShoppingBag, Star, Check, Minus } from "lucide-react";

const CompareDrawer = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, isModalOpen } = useSelector((state) => state.compare);
  const { isLoggedIn } = useSelector((state) => state.auth);

  if (items.length === 0) return null;

  const handleAdd = async (prod) => {
    if (!isLoggedIn) {
      toast.info("Please sign in to add items to bag");
      dispatch(closeCompareModal());
      navigate("/auth");
      return;
    }
    if ((prod.stock || 0) <= 0) return;
    try {
      await CartApi.addToCart(prod._id, 1);
      dispatch(addToCartAction({ product: prod, quantity: 1 }));
      dispatch(closeCompareModal());
      dispatch(openCartDrawer());
      toast.success(`Added ${prod.title} to bag!`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add to bag");
    }
  };

  return (
    <>
      {/* Floating Compare Bar */}
      {!isModalOpen && (
        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-3 rounded-2xl border border-stone-200 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md max-w-[calc(100vw-6rem)]">
          <div className="flex items-center gap-1.5">
            {items.map((item) => (
              <div key={item._id} className="relative">
                <img
                  src={Array.isArray(item.images) ? item.images[0] : item.images}
                  alt={item.title}
                  className="h-9 w-9 rounded-lg object-cover border border-stone-200 bg-[#F3F2F0]"
                />
                <button
                  type="button"
                  onClick={() => dispatch(removeFromCompare(item._id))}
                  aria-label={`Remove ${item.title} from compare`}
                  className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-stone-900 text-white text-[9px] cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => dispatch(openCompareModal())}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1D0E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2A1409] cursor-pointer whitespace-nowrap"
          >
            <Scale className="h-3.5 w-3.5" />
            Compare ({items.length}/3)
          </button>

          <button
            type="button"
            onClick={() => dispatch(clearCompare())}
            className="text-[11px] font-medium text-stone-500 hover:text-stone-900 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => dispatch(closeCompareModal())}
        >
          <div
            className="relative max-h-[88vh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-5 sm:p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Scale className="h-4 w-4 text-[#3B1D0E]" />
                  Side-by-Side Comparison
                </h2>
                <p className="text-xs text-stone-500">
                  Comparing {items.length} selected product{items.length > 1 ? "s" : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dispatch(clearCompare())}
                  className="text-xs font-semibold text-stone-500 hover:text-stone-900 px-2 py-1 cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => dispatch(closeCompareModal())}
                  className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-200">
                    <th className="w-32 py-3 pr-4 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      Product
                    </th>
                    {items.map((item) => (
                      <th key={item._id} className="p-3 align-top">
                        <div className="relative rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
                          <button
                            type="button"
                            onClick={() => dispatch(removeFromCompare(item._id))}
                            className="absolute right-2 top-2 rounded-full bg-white p-1 text-stone-500 hover:text-stone-900 shadow-xs cursor-pointer"
                            aria-label="Remove item"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          <img
                            src={
                              Array.isArray(item.images)
                                ? item.images[0]
                                : item.images
                            }
                            alt={item.title}
                            onClick={() => {
                              dispatch(closeCompareModal());
                              navigate(`/product-detail/${item._id}`);
                            }}
                            className="h-28 w-full rounded-lg object-cover cursor-pointer bg-[#F3F2F0] mb-2"
                          />
                          <p
                            onClick={() => {
                              dispatch(closeCompareModal());
                              navigate(`/product-detail/${item._id}`);
                            }}
                            className="font-bold text-stone-900 hover:underline cursor-pointer line-clamp-2"
                          >
                            {item.title}
                          </p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Price</td>
                    {items.map((item) => (
                      <td key={item._id} className="p-3 font-bold text-stone-950 text-sm">
                        ₹{Number(item?.price?.amount || 0).toLocaleString("en-IN")}
                        {item.compareAtPrice > item?.price?.amount && (
                          <span className="ml-2 text-xs font-normal text-stone-400 line-through">
                            ₹{Number(item.compareAtPrice).toLocaleString("en-IN")}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Category</td>
                    {items.map((item) => (
                      <td key={item._id} className="p-3 text-stone-700">
                        {item.category || "Lifestyle"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Rating</td>
                    {items.map((item) => (
                      <td key={item._id} className="p-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-stone-900">
                          <Star className="h-3.5 w-3.5 fill-[#F2B23E] text-[#F2B23E]" />
                          {Number(item.rating || 4.8).toFixed(1)}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Availability</td>
                    {items.map((item) => (
                      <td key={item._id} className="p-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            (item.stock || 0) > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {(item.stock || 0) > 0
                            ? `${item.stock} in stock`
                            : "Out of stock"}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Free Shipping</td>
                    {items.map((item) => {
                      const free = Number(item?.price?.amount || 0) >= 1499;
                      return (
                        <td key={item._id} className="p-3">
                          {free ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <Check className="h-3.5 w-3.5" /> Eligible
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-stone-500">
                              <Minus className="h-3.5 w-3.5" /> Over ₹1,499
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Summary</td>
                    {items.map((item) => (
                      <td key={item._id} className="p-3 text-stone-600 align-top">
                        <p className="line-clamp-3">{item.description}</p>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-stone-500">Action</td>
                    {items.map((item) => (
                      <td key={item._id} className="p-3">
                        <button
                          type="button"
                          disabled={(item.stock || 0) <= 0}
                          onClick={() => handleAdd(item)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#3B1D0E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2A1409] disabled:bg-stone-300 cursor-pointer"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Add to Bag
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CompareDrawer;
