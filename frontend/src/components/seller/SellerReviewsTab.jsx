import React, { useMemo, useState } from "react";
import { Star, MessageSquare } from "lucide-react";
import { Link } from "react-router";

const SellerReviewsTab = ({ products }) => {
  const [ratingFilter, setRatingFilter] = useState("All");

  const allReviews = useMemo(() => {
    const list = [];
    for (const product of products) {
      for (const rev of product.reviews || []) {
        list.push({
          ...rev,
          productId: product._id,
          productTitle: product.title,
          productImage: product.images?.[0] || "",
        });
      }
    }
    list.sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
    return list;
  }, [products]);

  const distribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const rev of allReviews) {
      const r = Math.min(5, Math.max(1, Math.round(Number(rev.rating || 5))));
      counts[r] += 1;
    }
    return counts;
  }, [allReviews]);

  const avgRating = useMemo(() => {
    if (allReviews.length > 0) {
      const sum = allReviews.reduce((s, r) => s + Number(r.rating || 0), 0);
      return (sum / allReviews.length).toFixed(1);
    }
    if (products.length > 0) {
      const sum = products.reduce((s, p) => s + Number(p.rating || 4.8), 0);
      return (sum / products.length).toFixed(1);
    }
    return "—";
  }, [allReviews, products]);

  const filteredReviews = useMemo(() => {
    if (ratingFilter === "All") return allReviews;
    if (ratingFilter === "3-") {
      return allReviews.filter((r) => Number(r.rating) <= 3);
    }
    const target = Number(ratingFilter);
    return allReviews.filter((r) => Math.round(Number(r.rating)) === target);
  }, [allReviews, ratingFilter]);

  return (
    <div className="space-y-6">
      {/* Rating Summary */}
      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-stone-200 bg-[#FAF9F7] p-5 md:grid-cols-3">
        <div className="flex flex-col justify-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Overall Customer Rating
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-4xl font-bold text-stone-900">
              {avgRating}
            </span>
            <Star className="h-5 w-5 fill-[#F2B23E] text-[#F2B23E]" />
          </div>
          <p className="mt-1 text-xs text-stone-500">
            {allReviews.length} verified review{allReviews.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="md:col-span-2 space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = distribution[star] || 0;
            const pct = allReviews.length
              ? Math.round((count / allReviews.length) * 100)
              : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-8 font-semibold text-stone-700">
                  {star} ★
                </span>
                <div className="h-2 flex-1 rounded-full bg-stone-200 overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-[#3B1D0E]"
                  />
                </div>
                <span className="w-8 text-right text-stone-500">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: "All", label: "All Reviews" },
          { value: "5", label: "5 Stars" },
          { value: "4", label: "4 Stars" },
          { value: "3-", label: "3 Stars & Below" },
        ].map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setRatingFilter(opt.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              ratingFilter === opt.value
                ? "bg-stone-900 text-white"
                : "bg-[#FAF9F7] text-stone-600 hover:bg-stone-200"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filteredReviews.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF9F7] p-10 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-stone-300 mb-3" />
          <h3 className="text-sm font-bold text-stone-900">No reviews yet</h3>
          <p className="mt-1 text-xs text-stone-500">
            Customer reviews on your listed products will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((rev, idx) => (
            <div
              key={rev._id || idx}
              className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F7] px-2.5 py-0.5 text-xs font-bold text-stone-900">
                    <Star className="h-3 w-3 fill-[#F2B23E] text-[#F2B23E]" />
                    {rev.rating}
                  </span>
                  <span className="text-xs font-bold text-stone-900">
                    {rev.title}
                  </span>
                </div>
                <Link
                  to={`/product-detail/${rev.productId}`}
                  className="text-xs font-semibold text-[#3B1D0E] hover:underline"
                >
                  {rev.productTitle}
                </Link>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                {rev.comment}
              </p>
              <p className="text-[11px] text-stone-400">
                By {rev.author || "Verified Shopper"}
                {rev.createdAt
                  ? ` • ${new Date(rev.createdAt).toLocaleDateString("en-IN")}`
                  : ""}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SellerReviewsTab;
