import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { fetchStudioStorefront } from "../api/ProductApi";
import ProductCard from "../components/ProductCard";
import {
  MapPin,
  Mail,
  Star,
  Package,
  BadgeCheck,
  Search,
  ArrowLeft,
} from "lucide-react";

const StudioStorefront = () => {
  const { sellerId } = useParams();
  const navigate = useNavigate();
  const [studio, setStudio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    const loadStudio = async () => {
      try {
        setLoading(true);
        const data = await fetchStudioStorefront(sellerId);
        setStudio(data);
      } catch (err) {
        setError(err.response?.data?.message || "Studio storefront not found");
      } finally {
        setLoading(false);
      }
    };
    loadStudio();
  }, [sellerId]);

  const categories = useMemo(() => {
    const set = new Set((studio?.products || []).map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [studio]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (studio?.products || []).filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return `${p.title || ""} ${p.description || ""} ${p.category || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [studio, searchTerm, categoryFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-stone-200 border-t-stone-900" />
      </div>
    );
  }

  if (error || !studio) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="rounded-2xl bg-[#FAF9F7] border border-stone-200 p-8 text-center max-w-md">
          <h2 className="text-lg font-bold text-stone-900 mb-2">
            {error || "Studio unavailable"}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-4 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Back to Catalog
          </button>
        </div>
      </div>
    );
  }

  const { seller, stats } = studio;
  const profile = seller?.sellerProfile || {};
  const studioName =
    profile.storeName ||
    [seller?.fullname?.firstName, seller?.fullname?.lastName]
      .filter(Boolean)
      .join(" ") ||
    seller?.username ||
    "Zafirah Studio";

  return (
    <main className="min-h-screen w-full bg-white">
      {/* Studio Banner */}
      <section className="border-b border-stone-200 bg-[#FAF7F2] px-4 py-10 sm:px-8 lg:px-14 xl:px-20">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-950 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3B1D0E] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F2B23E]">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified Studio Seller
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#2C1810]">
              {studioName}
            </h1>
            {profile.tagline && (
              <p className="text-sm font-medium text-stone-700">{profile.tagline}</p>
            )}
            {profile.bio && (
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                {profile.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-stone-600">
              {(profile.city || profile.state) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#3B1D0E]" />
                  {[profile.city, profile.state].filter(Boolean).join(", ")}
                </span>
              )}
              {profile.supportEmail && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#3B1D0E]" />
                  {profile.supportEmail}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-center">
              <p className="text-xl font-bold text-stone-900 flex items-center justify-center gap-1">
                {stats?.avgRating || 4.8}
                <Star className="h-4 w-4 fill-[#F2B23E] text-[#F2B23E]" />
              </p>
              <p className="text-[11px] text-stone-500">Avg Rating</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-center">
              <p className="text-xl font-bold text-stone-900">
                {stats?.totalProducts || 0}
              </p>
              <p className="text-[11px] text-stone-500">Products</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-center">
              <p className="text-xl font-bold text-stone-900">
                {stats?.totalReviews || 0}
              </p>
              <p className="text-[11px] text-stone-500">Reviews</p>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Products */}
      <section className="px-4 py-8 sm:px-8 lg:px-14 xl:px-20 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search inside ${studioName}...`}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F7] pl-9 pr-3 py-2 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-stone-900 text-white"
                    : "bg-[#FAF9F7] text-stone-600 hover:bg-stone-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF9F7] p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-stone-300 mb-3" />
            <p className="text-sm font-semibold text-stone-900">
              No matching products in this studio
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product._id}
                id={product._id}
                title={product.title}
                description={product.description}
                images={product.images?.[0]}
                secondaryImage={product.images?.[1]}
                price={product.price}
                stock={product.stock}
                category={product.category}
                rating={product.rating}
                badge={product.badge}
                compareAtPrice={product.compareAtPrice}
                flashSaleEndsAt={product.flashSaleEndsAt}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default StudioStorefront;
