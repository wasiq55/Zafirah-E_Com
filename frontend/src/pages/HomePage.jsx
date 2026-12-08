import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router";
import ProductCard from "../components/ProductCard";
import { fetchAllProducts } from "../api/ProductApi";
import * as CartApi from "../api/CartApi";
import {
  addToCart as addToCartAction,
  openCartDrawer,
  setLoading as setCartLoading,
} from "../store/features/cartSlice";
import { toggleWishlist } from "../store/features/wishlistSlice";
import { addRecentlyViewed, getRecentlyViewed } from "../utils/recentlyViewed";
import { toast } from "react-toastify";
import {
  FiSearch,
  FiTruck,
  FiRotateCcw,
  FiShield,
  FiHeadphones,
  FiSliders,
  FiX,
  FiMinus,
  FiPlus,
  FiHeart,
  FiShoppingBag,
  FiStar,
  FiArrowRight,
  FiCopy,
  FiClock,
  FiMail,
  FiZap,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

const sliderData = [
  {
    id: 1,
    title: "Wardrobe Refresh Sale · Beauty & Makeup",
    category: "Beauty",
    image: "/banners/banner-1.jpg",
  },
  {
    id: 2,
    title: "Men's Clothing Under ₹299",
    category: "Fashion",
    image: "/banners/banner-2.jpg",
  },
  {
    id: 3,
    title: "Latest Footwear Under ₹649",
    category: "Fashion",
    image: "/banners/banner-3.jpg",
  },
  {
    id: 4,
    title: "Must-Have Beauty Under ₹499",
    category: "Beauty",
    image: "/banners/banner-4.jpg",
  },
  {
    id: 5,
    title: "Trendy Jewellery Under ₹499",
    category: "Accessories",
    image: "/banners/banner-5.jpg",
  },
];

const categoryCards = [
  {
    name: "Fashion",
    subtitle: "Apparel & Footwear",
    image: "/categories/fashion.png",
  },
  {
    name: "Electronics",
    subtitle: "Audio & Gaming",
    image: "/categories/electronics.jpg",
  },
  {
    name: "Accessories",
    subtitle: "Stand & Carry",
    image: "/categories/accessories.jpg",
  },
  {
    name: "Lifestyle",
    subtitle: "Hair & Daily Care",
    image: "/categories/lifestyle.jpg",
  },
  {
    name: "Beauty",
    subtitle: "Makeup & Scents",
    image: "/categories/beauty.jpg",
  },
  {
    name: "Home",
    subtitle: "Lighting & Decor",
    image: "/categories/home.jpg",
  },
];

const categoryPills = [
  "All Products",
  ...categoryCards.map((item) => item.name),
];

const testimonials = [
  {
    id: 1,
    name: "Ananya Kapoor",
    city: "Bengaluru",
    item: "Merino Ribbed Crewneck Knit",
    quote:
      "The fabric weight and finishing feel far better than standard fast fashion. Arrived neatly packed in two days.",
  },
  {
    id: 2,
    name: "Kabir Mehta",
    city: "Mumbai",
    item: "Aether Wireless ANC Headphones",
    quote:
      "Super clean checkout with Razorpay and genuine product quality. Easily one of the smoothest online stores I've used.",
  },
  {
    id: 3,
    name: "Diya Chatterjee",
    city: "Delhi",
    item: "Sculpted Matte Ceramic Lamp",
    quote:
      "Looks straight out of a design studio. The warm ambient glow completely elevated my reading corner.",
  },
  {
    id: 4,
    name: "Vikram Malhotra",
    city: "Pune",
    item: "Chronos Minimalist Sapphire Watch",
    quote:
      "Minimalist dial, comfortable strap, and prompt delivery. Looks even sharper in person than in the photos.",
  },
  {
    id: 5,
    name: "Neha Deshmukh",
    city: "Hyderabad",
    item: "Botanical Cedarwood Diffuser",
    quote:
      "Subtle natural fragrance without being overpowering. Packaging felt super thoughtful and gift-ready.",
  },
  {
    id: 6,
    name: "Arjun Verma",
    city: "Jaipur",
    item: "Kinetix 75% Mechanical Keyboard",
    quote:
      "Solid aluminum chassis and satisfying tactile feel. Best desk upgrade I picked up this year.",
  },
];

const formatCountdown = (totalSeconds) => {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return { hrs, mins, secs };
};

const marqueeAds = [
  "NEW SEASON DROP LIVE",
  "FLAT 15% OFF FIRST ORDER · CODE: ZAFIRAH15",
  "FREE EXPRESS DELIVERY OVER ₹1,499",
  "7-DAY EASY RETURNS",
  "VERIFIED STUDIO SELLERS",
  "RAZORPAY SECURED CHECKOUT",
];

const featuredBrandAds = [
  {
    id: "ad-salman",
    label: "Salman Khan",
    tag: "Refreshment Spot",
    category: "Lifestyle",
    image: "/campaigns/salman.jpg",
  },
  {
    id: "ad-khabib",
    label: "Khabib Nurmagomedov",
    tag: "Fighter Edition",
    category: "Accessories",
    image: "/campaigns/khabib.jpg",
  },
  {
    id: "ad-virat",
    label: "Virat Kohli",
    tag: "Snack & Fitness",
    category: "Lifestyle",
    image: "/campaigns/virat.jpg",
  },
];

const HomePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") || "";

  const { isLoggedIn, user } = useSelector((state) => state.auth);
  const wishlistItems = useSelector((state) => state.wishlist.items);

  const [showPromoBar, setShowPromoBar] = useState(true);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [pagination, setPagination] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSlide, setActiveSlide] = useState(0);

  // Client-side catalog filters
  const [sortBy, setSortBy] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [maxPriceLimit, setMaxPriceLimit] = useState(null);
  const [minRating, setMinRating] = useState(0);
  const [activeIntent, setActiveIntent] = useState("all");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Quick View, Recently Viewed, Flash Countdown & Newsletter
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [quickViewQty, setQuickViewQty] = useState(1);
  const [quickViewAdding, setQuickViewAdding] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState(() => getRecentlyViewed());
  const [dealSecondsLeft, setDealSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  const fetchProducts = async (
    search = "",
    page = 1,
    category = "All Products"
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetchAllProducts(search, page, 20, category);
      setProducts(response?.products || []);
      setPagination(response?.pagination || {});
      setCurrentPage(page);
    } catch (err) {
      console.error("Products fetch error:", err);
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearchQuery(urlSearch);
    fetchProducts(urlSearch, 1, activeCategory);
  }, [urlSearch]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((previous) => (previous + 1) % sliderData.length);
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setDealSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const highestProductPrice = useMemo(() => {
    const prices = products.map((item) => Number(item?.price?.amount || 0));
    const maxFound = prices.length ? Math.max(...prices) : 0;
    return maxFound > 0 ? Math.ceil(maxFound / 500) * 500 : 15000;
  }, [products]);

  const effectiveMaxPrice =
    maxPriceLimit !== null
      ? Math.min(maxPriceLimit, highestProductPrice)
      : highestProductPrice;

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (inStockOnly) {
      list = list.filter((item) => (item.stock || 0) > 0);
    }
    if (lowStockOnly) {
      list = list.filter((item) => (item.stock || 0) > 0 && item.stock <= 5);
    }
    if (maxPriceLimit !== null) {
      list = list.filter(
        (item) => Number(item?.price?.amount || 0) <= effectiveMaxPrice
      );
    }
    if (minRating > 0) {
      list = list.filter((item) => Number(item.rating || 4.8) >= minRating);
    }

    if (sortBy === "price-asc") {
      list.sort(
        (a, b) => Number(a?.price?.amount || 0) - Number(b?.price?.amount || 0)
      );
    } else if (sortBy === "price-desc") {
      list.sort(
        (a, b) => Number(b?.price?.amount || 0) - Number(a?.price?.amount || 0)
      );
    } else if (sortBy === "name-asc") {
      list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    }

    return list;
  }, [
    products,
    inStockOnly,
    lowStockOnly,
    maxPriceLimit,
    effectiveMaxPrice,
    minRating,
    sortBy,
  ]);

  const trendingProducts = useMemo(() => {
    if (!products.length) return [];
    const sorted = [...products].sort((a, b) => {
      const aBest = a.badge?.toLowerCase().includes("best") ? 1 : 0;
      const bBest = b.badge?.toLowerCase().includes("best") ? 1 : 0;
      if (aBest !== bBest) return bBest - aBest;
      return Number(b.rating || 4.5) - Number(a.rating || 4.5);
    });
    return sorted.slice(0, 4);
  }, [products]);

  const dealProduct = trendingProducts[0] || products[0] || null;
  const countdown = formatCountdown(dealSecondsLeft);

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      setSearchParams({ search: trimmed });
    } else {
      setSearchParams({});
      fetchProducts("", 1, activeCategory);
    }
  };

  const handleCategorySelect = (category, shouldScroll = false) => {
    setActiveCategory(category);
    fetchProducts(searchQuery.trim(), 1, category);
    if (shouldScroll) {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleClearFilters = () => {
    setActiveCategory("All Products");
    setSearchQuery("");
    setSearchParams({});
    setInStockOnly(false);
    setLowStockOnly(false);
    setMaxPriceLimit(null);
    setMinRating(0);
    setActiveIntent("all");
    setSortBy("featured");
    fetchProducts("", 1, "All Products");
  };

  const applySmartIntent = (intentId) => {
    setActiveIntent(intentId);
    if (intentId === "all") {
      handleClearFilters();
      return;
    }
    if (intentId === "gifts-under-2k") {
      setActiveCategory("All Products");
      setMaxPriceLimit(2000);
      setInStockOnly(true);
      setMinRating(0);
      setSortBy("price-asc");
      fetchProducts("", 1, "All Products");
    } else if (intentId === "top-rated") {
      setActiveCategory("All Products");
      setMaxPriceLimit(null);
      setMinRating(4.8);
      setSortBy("featured");
      fetchProducts("", 1, "All Products");
    } else if (intentId === "desk-tech") {
      setActiveCategory("Electronics");
      setMaxPriceLimit(null);
      setMinRating(0);
      fetchProducts("", 1, "Electronics");
    } else if (intentId === "weekend-wardrobe") {
      setActiveCategory("Fashion");
      setMaxPriceLimit(null);
      setMinRating(0);
      fetchProducts("", 1, "Fashion");
    } else if (intentId === "ready-ship") {
      setActiveCategory("All Products");
      setInStockOnly(true);
      setLowStockOnly(false);
      fetchProducts("", 1, "All Products");
    }
  };

  const handlePageChange = (page) => {
    fetchProducts(searchQuery.trim(), page, activeCategory);
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleOpenQuickView = (product) => {
    setQuickViewProduct(product);
    setQuickViewQty(1);
    setRecentlyViewed(addRecentlyViewed(product));
  };

  const handleQuickViewAddToBag = async () => {
    if (!quickViewProduct) return;
    if (!isLoggedIn) {
      toast.info("Please login to add items to bag");
      setQuickViewProduct(null);
      navigate("/auth");
      return;
    }
    if (quickViewProduct.stock <= 0) return;

    try {
      setQuickViewAdding(true);
      dispatch(setCartLoading(true));
      await CartApi.addToCart(quickViewProduct._id, quickViewQty);
      dispatch(
        addToCartAction({
          product: quickViewProduct,
          quantity: quickViewQty,
        })
      );
      setQuickViewProduct(null);
      dispatch(openCartDrawer());
      toast.success("Added to bag!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add to bag");
    } finally {
      setQuickViewAdding(false);
      dispatch(setCartLoading(false));
    }
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.success("Subscribed! Welcome to Zafirah Studio early drops.");
    setNewsletterEmail("");
  };

  const copyPromoCode = () => {
    navigator.clipboard?.writeText("ZAFIRAH15");
    toast.success("Promo code ZAFIRAH15 copied!");
  };

  const totalPages =
    pagination?.totalPages ||
    Math.ceil((pagination?.totalProducts || 0) / (pagination?.limit || 20));

  const visibleBanners = [
    sliderData[activeSlide],
    sliderData[(activeSlide + 1) % sliderData.length],
  ];
  const isQuickViewWishlisted =
    quickViewProduct &&
    wishlistItems.some((item) => item._id === quickViewProduct._id);

  const renderProductGrid = (items) => (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-6 sm:gap-y-8 lg:grid-cols-3 2xl:grid-cols-4">
      {items.map((product) => (
        <ProductCard
          key={product._id}
          id={product._id}
          title={product.title}
          images={product.images?.[0]}
          secondaryImage={product.images?.[1]}
          description={product.description}
          price={product.price}
          stock={product.stock}
          category={product.category}
          rating={product.rating}
          badge={product.badge}
          compareAtPrice={product.compareAtPrice}
          flashSaleEndsAt={product.flashSaleEndsAt}
          onQuickView={() => handleOpenQuickView(product)}
        />
      ))}
    </div>
  );

  return (
    <main className="min-h-screen w-full bg-white text-stone-900">
      {/* 1. Top Announcement Bar */}
      {showPromoBar && (
        <div className="relative flex w-full items-center justify-center gap-2 bg-[#1C1917] px-10 py-2 text-center text-[11px] font-medium tracking-wide text-stone-200">
          <span>
            Flat 15% off your first order with code{" "}
            <button
              type="button"
              onClick={copyPromoCode}
              className="inline-flex items-center gap-1 font-bold text-[#F2B23E] underline underline-offset-2 cursor-pointer"
            >
              ZAFIRAH15
              <FiCopy className="h-3 w-3" />
            </button>{" "}
            &middot; Complimentary delivery over ₹1,499
          </span>
          <button
            type="button"
            onClick={() => setShowPromoBar(false)}
            aria-label="Dismiss announcement"
            className="absolute right-4 text-stone-400 hover:text-white cursor-pointer"
          >
            <FiX className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 2. Dual Full-Container Homepage Campaign Banners */}
      <section className="w-full px-3 py-4 sm:px-6 lg:px-8">
        <div className="relative w-full">
          <div className="grid w-full grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            {visibleBanners.map((banner, idx) => (
              <button
                key={`${banner.id}-${idx}`}
                type="button"
                onClick={() =>
                  handleCategorySelect(banner.category || "All Products", true)
                }
                aria-label={banner.title}
                className="group relative block w-full overflow-hidden rounded-2xl border border-stone-200/80 shadow-md transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer focus:outline-none"
              >
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </button>
            ))}
          </div>

          {/* Prev / Next Controls */}
          <button
            type="button"
            onClick={() =>
              setActiveSlide(
                (prev) => (prev - 1 + sliderData.length) % sliderData.length
              )
            }
            aria-label="Previous banners"
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/80 cursor-pointer"
          >
            <FiChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveSlide((prev) => (prev + 1) % sliderData.length)
            }
            aria-label="Next banners"
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/80 cursor-pointer"
          >
            <FiChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Slide Indicator Dots */}
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {sliderData.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveSlide(index)}
              aria-label={`Show banner ${index + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                activeSlide === index
                  ? "w-6 bg-[#3B1D0E]"
                  : "w-1.5 bg-stone-300 hover:bg-stone-500"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Continuous Single-Strip Moving Ad Banner */}
      <section
        aria-label="Promotions ticker"
        className="marquee-wrapper w-full overflow-hidden border-y border-stone-800 bg-[#1C1917] py-3 text-white"
      >
        <div className="animate-marquee">
          {[0, 1].map((dupIndex) => (
            <div key={dupIndex} className="flex shrink-0 items-center">
              {marqueeAds.map((text, idx) => (
                <button
                  key={`${dupIndex}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (text.includes("ZAFIRAH15")) {
                      copyPromoCode();
                    } else {
                      document
                        .getElementById("products")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="inline-flex items-center gap-6 px-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-200 transition hover:text-[#F2B23E] cursor-pointer"
                >
                  <span>{text}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F2B23E]" />
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 3. Shop by Category Photo Cards */}
      <section className="w-full px-4 pt-10 sm:px-8 lg:px-12">
        <div className="mb-5 flex items-baseline justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
              Departments
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-stone-900">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleCategorySelect("All Products", true)}
            className="text-xs font-semibold text-stone-600 underline-offset-4 hover:text-stone-950 hover:underline cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categoryCards.map((cat) => {
            const isSelected = activeCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => handleCategorySelect(cat.name, true)}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer ${
                  isSelected
                    ? "border-[#3B1D0E] ring-2 ring-[#3B1D0E] ring-offset-2"
                    : "border-stone-200/90 hover:border-stone-300"
                }`}
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-white">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="w-full border-t border-stone-100 bg-[#FAF7F2] px-3.5 py-2.5">
                  <p className="text-xs font-bold tracking-wide text-[#2C1810]">
                    {cat.name}
                  </p>
                  <p className="text-[10px] text-stone-500">{cat.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Bestsellers / Trending Showcase */}
      {trendingProducts.length > 0 && (
        <section className="w-full border-t border-stone-200/70 bg-[#FAF9F7] px-4 py-10 mt-10 sm:px-8 lg:px-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                Most Loved
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-stone-900">
                Trending &amp; Bestsellers
              </h2>
            </div>
            <a
              href="#products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-stone-950"
            >
              Browse Full Catalog
              <FiArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {trendingProducts.map((product) => (
              <ProductCard
                key={`trending-${product._id}`}
                id={product._id}
                title={product.title}
                images={product.images?.[0]}
                secondaryImage={product.images?.[1]}
                description={product.description}
                price={product.price}
                stock={product.stock}
                category={product.category}
                rating={product.rating}
                badge="Bestseller"
                compareAtPrice={product.compareAtPrice}
                flashSaleEndsAt={product.flashSaleEndsAt}
                onQuickView={() => handleOpenQuickView(product)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. Centered Category Pill Strip */}
      <section className="w-full px-4 py-8 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {categoryPills.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleCategorySelect(category)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-stone-900 text-white"
                    : "bg-[#F4F3F1] text-stone-700 hover:bg-stone-200"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Main Catalog: Left Filter Sidebar + Full-Width Product Grid */}
      <section
        id="products"
        className="w-full px-4 pb-12 sm:px-8 lg:px-12"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
          {/* Mobile Filter Toggle */}
          <div className="flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-[#F7F6F4] px-4 py-2 text-xs font-semibold text-stone-800"
            >
              <FiSliders className="h-3.5 w-3.5" />
              {showMobileFilters ? "Hide Filters" : "Show Filters"}
            </button>

            <span className="text-xs text-stone-500">
              {filteredProducts.length} items
            </span>
          </div>

          {/* Left Filter & Discovery Sidebar */}
          <aside
            className={`${
              showMobileFilters ? "block" : "hidden"
            } space-y-5 lg:sticky lg:top-20 lg:block lg:self-start`}
          >
            {/* Card 1: Filters */}
            <div className="rounded-2xl bg-[#F7F6F4] p-5">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-900">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-xs font-medium text-stone-500 underline-offset-2 hover:text-stone-900 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>

              {/* Category Radios */}
              <div className="border-b border-stone-200 py-4">
                <h3 className="mb-3 text-xs font-semibold text-stone-900">
                  Category
                </h3>
                <div className="space-y-2">
                  {categoryPills.map((category) => (
                    <label
                      key={category}
                      className="flex cursor-pointer items-center gap-2.5 text-xs text-stone-700 hover:text-stone-950"
                    >
                      <input
                        type="radio"
                        name="sidebar-category"
                        checked={activeCategory === category}
                        onChange={() => handleCategorySelect(category)}
                        className="h-3.5 w-3.5 accent-stone-900 cursor-pointer"
                      />
                      <span>{category}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="border-b border-stone-200 py-4">
                <h3 className="mb-3 text-xs font-semibold text-stone-900">
                  Availability
                </h3>
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-stone-700">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-stone-900 cursor-pointer"
                    />
                    <span>In stock only</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-stone-700">
                    <input
                      type="checkbox"
                      checked={lowStockOnly}
                      onChange={(e) => setLowStockOnly(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-stone-900 cursor-pointer"
                    />
                    <span>Low stock (5 or less)</span>
                  </label>
                </div>
              </div>

              {/* Rating Filter */}
              <div className="border-b border-stone-200 py-4">
                <h3 className="mb-3 text-xs font-semibold text-stone-900">
                  Customer Rating
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "All", val: 0 },
                    { label: "4.5★+", val: 4.5 },
                    { label: "4.8★+", val: 4.8 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setMinRating(opt.val)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        minRating === opt.val
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-400"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range Slider + Quick Presets */}
              <div className="pt-4">
                <h3 className="mb-3 text-xs font-semibold text-stone-900">
                  Max Price
                </h3>
                <input
                  type="range"
                  min={0}
                  max={highestProductPrice}
                  step={100}
                  value={effectiveMaxPrice}
                  onChange={(e) => setMaxPriceLimit(Number(e.target.value))}
                  className="w-full accent-stone-900 cursor-pointer"
                />
                <div className="mt-2 flex items-center justify-between text-xs font-medium text-stone-600">
                  <span>₹0</span>
                  <span>₹{effectiveMaxPrice.toLocaleString("en-IN")}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    { label: "Under ₹1.5k", val: 1500 },
                    { label: "Under ₹3k", val: 3000 },
                    { label: "Under ₹6k", val: 6000 },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => setMaxPriceLimit(preset.val)}
                      className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold transition cursor-pointer ${
                        maxPriceLimit === preset.val
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-200 bg-white text-stone-600 hover:border-stone-400"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Card 2: Featured Brand Ads (Salman, Khabib, Virat) right after Filters */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-900">
                  Featured Ads
                </h3>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Sponsored
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
                {featuredBrandAds.map((ad) => (
                  <article
                    key={`sidebar-${ad.id}`}
                    onClick={() => handleCategorySelect(ad.category, true)}
                    className="group cursor-pointer overflow-hidden rounded-xl border border-stone-200 bg-[#FAF9F7] transition hover:shadow-sm"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3F2F0]">
                      <img
                        src={ad.image}
                        alt={ad.label}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-stone-400">
                          {ad.tag}
                        </p>
                        <h4 className="truncate text-xs font-bold text-stone-900">
                          {ad.label}
                        </h4>
                      </div>
                      <FiArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-500 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-900" />
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Card 3: Top Rated Mini Picks */}
            {trendingProducts.length > 0 && (
              <div className="hidden rounded-2xl border border-stone-200 bg-white p-5 lg:block">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-900">
                    Top Rated Picks
                  </h3>
                  <span className="text-[10px] font-semibold text-stone-400">
                    Studio
                  </span>
                </div>
                <div className="space-y-3">
                  {trendingProducts.slice(0, 3).map((item) => (
                    <button
                      key={`sidebar-pick-${item._id}`}
                      type="button"
                      onClick={() => navigate(`/product-detail/${item._id}`)}
                      className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition hover:bg-[#F7F6F4] cursor-pointer"
                    >
                      <img
                        src={item.images?.[0]}
                        alt={item.title}
                        className="h-12 w-12 shrink-0 rounded-lg bg-[#F3F2F0] object-cover"
                        loading="lazy"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-stone-900">
                          {item.title}
                        </p>
                        <div className="mt-0.5 flex items-center justify-between text-[11px] text-stone-500">
                          <span className="font-bold text-stone-800">
                            ₹{Number(item?.price?.amount || 0).toLocaleString("en-IN")}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <FiStar className="h-2.5 w-2.5 fill-stone-800 text-stone-800" />
                            {Number(item.rating || 4.8).toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Card 3: Studio Promo Offer */}
            <div className="hidden rounded-2xl bg-[#2C1810] p-5 text-white lg:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F2B23E]">
                Member Perk
              </p>
              <h3 className="mt-1.5 text-base font-bold leading-snug">
                Flat 15% Off First Order
              </h3>
              <p className="mt-1 text-xs text-stone-300">
                Apply code <strong className="text-white">ZAFIRAH15</strong> in your bag + get free delivery above ₹1,499.
              </p>
              <button
                type="button"
                onClick={copyPromoCode}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F2B23E] py-2 text-xs font-bold text-[#2C1810] transition hover:bg-[#E5A42F] cursor-pointer"
              >
                <FiCopy className="h-3.5 w-3.5" />
                Copy ZAFIRAH15
              </button>
            </div>

            {/* Card 4: Saved & Quick Links */}
            <div className="hidden rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4 lg:block space-y-2 text-xs">
              <Link
                to="/wishlist"
                className="flex items-center justify-between rounded-lg px-2 py-1.5 font-medium text-stone-700 hover:bg-white hover:text-stone-950"
              >
                <span className="inline-flex items-center gap-2">
                  <FiHeart className="h-3.5 w-3.5" />
                  Saved Wishlist
                </span>
                <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-800">
                  {wishlistItems.length}
                </span>
              </Link>
              <Link
                to="/orders"
                className="flex items-center justify-between rounded-lg px-2 py-1.5 font-medium text-stone-700 hover:bg-white hover:text-stone-950"
              >
                <span className="inline-flex items-center gap-2">
                  <FiTruck className="h-3.5 w-3.5" />
                  Track Your Orders
                </span>
                <FiArrowRight className="h-3.5 w-3.5 text-stone-400" />
              </Link>
            </div>
          </aside>

          {/* Right Product Area */}
          <div className="min-w-0">
            {/* Top Catalog Header + Search & Sort */}
            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-gradient-to-r from-[#FAF7F2] via-white to-[#FAF7F2] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A6B3B]">
                  Zafirah Curated Catalog
                </p>
                <div className="mt-0.5 flex items-baseline gap-2.5">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#2C1810]">
                    {activeCategory}
                  </h2>
                  <span className="rounded-full bg-[#3B1D0E] px-2.5 py-0.5 text-[10px] font-bold text-[#F2B23E]">
                    {filteredProducts.length} items
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <form
                  onSubmit={handleSearch}
                  className="relative flex-1 sm:flex-initial"
                >
                  <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search items..."
                    className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-8 pr-3 text-xs text-stone-900 outline-none transition focus:border-[#3B1D0E] sm:w-52"
                  />
                </form>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 outline-none focus:border-[#3B1D0E] cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
              </div>
            </div>

            {/* AI Shop by Intent Prompt Chips */}
            <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3B1D0E]">
                <FiZap className="h-3.5 w-3.5 text-[#D97706]" />
                Shop by Intent:
              </span>
              {[
                { id: "all", label: "Everything" },
                { id: "gifts-under-2k", label: "Gifts under ₹2,000" },
                { id: "top-rated", label: "Top Rated 4.8★+" },
                { id: "desk-tech", label: "Desk & Tech Upgrade" },
                { id: "weekend-wardrobe", label: "Weekend Wardrobe" },
                { id: "ready-ship", label: "In Stock & Ready" },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => applySmartIntent(chip.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    activeIntent === chip.id
                      ? "bg-[#3B1D0E] text-white"
                      : "border border-stone-200 bg-white text-stone-700 hover:border-stone-900"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Product Grid States */}
            {loading ? (
              <div>
                <p className="mb-4 text-xs text-stone-500">
                  Loading products... This may take a few seconds if the server is waking up.
                </p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-3 2xl:grid-cols-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                    <div key={item} className="space-y-2.5 sm:space-y-3">
                      <div className="aspect-square sm:aspect-[4/5] animate-pulse rounded-xl sm:rounded-2xl bg-[#F3F2F0]" />
                      <div className="h-3 w-16 animate-pulse rounded bg-stone-200" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-stone-200" />
                      <div className="h-4 w-20 animate-pulse rounded bg-stone-200" />
                    </div>
                  ))}
                </div>
              </div>
            ) : error ? (
              <div className="rounded-2xl bg-[#F7F6F4] p-10 text-center">
                <h3 className="text-base font-semibold text-stone-900">
                  Unable to load products
                </h3>
                <p className="mt-1.5 text-xs text-stone-500">{error}</p>
                <button
                  type="button"
                  onClick={() =>
                    fetchProducts(searchQuery.trim(), currentPage, activeCategory)
                  }
                  className="mt-5 rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl bg-[#F7F6F4] px-6 py-16 text-center">
                <h3 className="text-base font-semibold text-stone-900">
                  No matching products
                </h3>
                <p className="mt-1.5 text-xs text-stone-500">
                  Try adjusting your search or clearing the active filters.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-5 rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
                >
                  Show All Products
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Batch 1: First 6 Products */}
                {renderProductGrid(filteredProducts.slice(0, 6))}

                {/* Mid-Showcase Banner 1: Dual Deal Banners */}
                {filteredProducts.length > 6 && (
                  <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
                    {[
                      {
                        title: "Latest Footwear Under ₹649",
                        category: "Fashion",
                        image: "/banners/banner-3.jpg",
                      },
                      {
                        title: "Trendy Jewellery Under ₹499",
                        category: "Accessories",
                        image: "/banners/banner-5.jpg",
                      },
                    ].map((midBanner) => (
                      <button
                        key={midBanner.title}
                        type="button"
                        onClick={() =>
                          handleCategorySelect(midBanner.category, true)
                        }
                        aria-label={midBanner.title}
                        className="group relative block w-full overflow-hidden rounded-2xl border border-stone-200/80 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
                      >
                        <img
                          src={midBanner.image}
                          alt={midBanner.title}
                          loading="lazy"
                          className="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Batch 2: Products 7 to 12 */}
                {filteredProducts.length > 6 &&
                  renderProductGrid(filteredProducts.slice(6, 12))}

                {/* Mid-Showcase Banner 2: Style Board + Bundle10 Promo */}
                {filteredProducts.length > 12 && (
                  <div className="overflow-hidden rounded-2xl border border-stone-200 bg-gradient-to-r from-[#2C1810] via-[#3B1D0E] to-[#5C2E14] text-white shadow-md">
                    <div className="grid grid-cols-1 items-center gap-5 p-5 sm:p-7 md:grid-cols-12">
                      <div className="md:col-span-7 space-y-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B23E]/15 border border-[#F2B23E]/40 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2B23E]">
                          <FiZap className="h-3 w-3" />
                          Zafirah Bundle Perk
                        </span>
                        <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                          Curate Your Look &amp; Save 10% Automatically
                        </h3>
                        <p className="text-xs sm:text-sm text-stone-300 max-w-xl">
                          Pair 2+ fashion, home, or lifestyle pieces on our interactive Style Board or use{" "}
                          <strong className="text-[#F2B23E]">ZAFIRAH15</strong> for 15% off + free express shipping over ₹1,499.
                        </p>
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          <Link
                            to="/moodboard"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2B23E] px-4 py-2 text-xs font-bold text-[#2C1810] transition hover:bg-[#E5A42F]"
                          >
                            Open Style Board
                            <FiArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={copyPromoCode}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
                          >
                            <FiCopy className="h-3.5 w-3.5" />
                            Copy ZAFIRAH15
                          </button>
                        </div>
                      </div>

                      <div className="md:col-span-5">
                        <button
                          type="button"
                          onClick={() => handleCategorySelect("Beauty", true)}
                          className="block w-full overflow-hidden rounded-xl border border-white/15 shadow-lg cursor-pointer"
                        >
                          <img
                            src="/banners/banner-4.jpg"
                            alt="Must-Have Beauty Under ₹499"
                            loading="lazy"
                            className="block h-full w-full object-cover"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Batch 3: Remaining Products */}
                {filteredProducts.length > 12 &&
                  renderProductGrid(filteredProducts.slice(12))}
              </div>
            )}

            {/* Minimal Pagination */}
            {totalPages > 1 && !loading && !error && (
              <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-900 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>

                {[...Array(totalPages)].map((_, index) => {
                  const page = index + 1;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => handlePageChange(page)}
                      className={`h-9 w-9 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        currentPage === page
                          ? "bg-stone-900 text-white"
                          : "border border-stone-200 bg-white text-stone-700 hover:border-stone-900"
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-900 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Flash Deal / Featured Drop Banner with Live Countdown */}
      <section className="w-full px-4 py-8 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center overflow-hidden rounded-2xl bg-[#2C1810] text-white lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-8">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F2B23E]">
              <FiClock className="h-3 w-3" />
              Limited Studio Drop
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              {dealProduct ? dealProduct.title : "Seasonal Studio Spotlight"}
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-stone-300 line-clamp-2">
              {dealProduct
                ? dealProduct.description
                : "Handpicked signature piece at a limited-time studio price with express delivery."}
            </p>

            {/* Countdown Timer */}
            <div className="mt-4 flex items-center gap-2.5">
              {[
                { label: "Hours", val: countdown.hrs },
                { label: "Mins", val: countdown.mins },
                { label: "Secs", val: countdown.secs },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="flex min-w-[54px] flex-col items-center rounded-lg bg-white/10 px-2.5 py-2"
                >
                  <span className="text-base font-bold tabular-nums text-[#F2B23E]">
                    {unit.val}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-stone-300">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  dealProduct
                    ? navigate(`/product-detail/${dealProduct._id}`)
                    : document
                        .getElementById("products")
                        ?.scrollIntoView({ behavior: "smooth" })
                }
                className="rounded-lg bg-[#F2B23E] px-5 py-2.5 text-xs font-bold text-[#2C1810] transition hover:bg-[#E5A42F] cursor-pointer"
              >
                {dealProduct
                  ? `Shop Deal · ₹${Number(
                      dealProduct?.price?.amount || 0
                    ).toLocaleString("en-IN")}`
                  : "Shop Flash Deals"}
              </button>
              <button
                type="button"
                onClick={copyPromoCode}
                className="rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 cursor-pointer"
              >
                Copy Code: ZAFIRAH15
              </button>
            </div>
          </div>

          <div className="h-52 bg-[#3B1D0E] sm:h-64 lg:col-span-4 lg:h-[290px]">
            <img
              src={
                dealProduct?.images?.[0] ||
                "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85"
              }
              alt={dealProduct?.title || "Featured Deal"}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* 8. Dual Lookbook / Collection Split */}
      <section className="w-full px-4 pb-12 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="group relative overflow-hidden rounded-2xl bg-[#ECE8E1]">
            <div className="grid grid-cols-1 items-center sm:grid-cols-2">
              <div className="p-7 sm:p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">
                  Editorial Lookbook
                </p>
                <h3 className="mt-2 text-2xl font-bold text-stone-900">
                  Wardrobe Essentials
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  Breathable organic cotton overshirts, linen trousers, and knitwear.
                </p>
                <button
                  type="button"
                  onClick={() => handleCategorySelect("Fashion", true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
                >
                  Shop Fashion
                  <FiArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="h-60 overflow-hidden sm:h-72">
                <img
                  src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80"
                  alt="Wardrobe Essentials"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-2xl bg-[#F4F3F1]">
            <div className="grid grid-cols-1 items-center sm:grid-cols-2">
              <div className="p-7 sm:p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">
                  Workspace &amp; Sound
                </p>
                <h3 className="mt-2 text-2xl font-bold text-stone-900">
                  Desk &amp; Audio Setup
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  Tactile keyboards, studio speakers, and noise-cancelling headphones.
                </p>
                <button
                  type="button"
                  onClick={() => handleCategorySelect("Electronics", true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
                >
                  Shop Electronics
                  <FiArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="h-60 overflow-hidden sm:h-72">
                <img
                  src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80"
                  alt="Desk & Audio Setup"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Recently Viewed Strip */}
      {recentlyViewed.length > 0 && (
        <section className="w-full border-t border-stone-200 bg-[#FAF9F7] px-4 py-10 sm:px-8 lg:px-12">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="text-base font-bold tracking-tight text-stone-900">
              Recently Viewed
            </h2>
            <span className="text-xs text-stone-400">
              Picked up where you left off
            </span>
          </div>

          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {recentlyViewed.map((item) => (
              <ProductCard
                key={item._id}
                id={item._id}
                title={item.title}
                images={Array.isArray(item.images) ? item.images[0] : item.images}
                description={item.description}
                price={item.price}
                stock={item.stock}
                category={item.category}
                rating={item.rating}
                badge={item.badge}
                compareAtPrice={item.compareAtPrice}
                flashSaleEndsAt={item.flashSaleEndsAt}
                onQuickView={() => handleOpenQuickView(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 10. Customer Reviews / Moving Social Proof */}
      <section className="w-full border-t border-stone-200 bg-white py-12">
        <div className="mb-8 px-4 text-center sm:px-8 lg:px-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
            Verified Buyers
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
            Loved Across India
          </h2>
        </div>

        <div className="marquee-wrapper w-full overflow-hidden">
          <div className="animate-marquee-slow">
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                className="flex shrink-0 items-stretch gap-5 pr-5"
              >
                {testimonials.map((t) => (
                  <article
                    key={`${dupIndex}-${t.id}`}
                    className="flex w-[310px] shrink-0 flex-col justify-between rounded-2xl bg-[#F7F6F4] p-6 sm:w-[360px]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-[#F2B23E]">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <FiStar
                              key={star}
                              className="h-3.5 w-3.5 fill-[#F2B23E]"
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Verified
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-stone-700 sm:text-sm">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <div className="mt-5 border-t border-stone-200 pt-3">
                      <p className="text-xs font-bold text-stone-900">
                        {t.name}{" "}
                        <span className="font-normal text-stone-400">
                          &middot; {t.city}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-stone-500">
                        Purchased: {t.item}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Newsletter Signup Band */}
      <section className="w-full px-4 pb-12 sm:px-8 lg:px-12">
        <div className="flex flex-col items-center justify-between gap-6 rounded-2xl bg-[#ECE8E1] px-6 py-10 text-center md:flex-row md:px-12 md:text-left">
          <div className="max-w-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">
              Early Access
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              Join Zafirah Studio Drops
            </h2>
            <p className="mt-1.5 text-xs text-stone-600 sm:text-sm">
              Get notified on restocks, seasonal lookbooks, and subscriber-only offers.
            </p>
          </div>

          <form
            onSubmit={handleNewsletterSubmit}
            className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <FiMail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full rounded-lg border border-stone-300 bg-white py-3 pl-10 pr-4 text-xs text-stone-900 outline-none focus:border-stone-900"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-stone-900 px-6 py-3 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-2xl grid-cols-1 overflow-y-auto rounded-2xl bg-white shadow-2xl sm:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close quick view"
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow-xs transition hover:bg-stone-900 hover:text-white cursor-pointer"
            >
              <FiX className="h-4 w-4" />
            </button>

            <div className="aspect-[4/5] bg-[#F3F2F0] sm:aspect-auto sm:h-full">
              {quickViewProduct.images?.[0] && (
                <img
                  src={quickViewProduct.images[0]}
                  alt={quickViewProduct.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                    {quickViewProduct.category || "Curated"}
                  </span>
                  {quickViewProduct.rating && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600">
                      <FiStar className="h-3.5 w-3.5 fill-stone-900 text-stone-900" />
                      {Number(quickViewProduct.rating).toFixed(1)}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-xl font-bold text-stone-900">
                  {quickViewProduct.title}
                </h3>

                <p className="mt-2 text-lg font-bold text-stone-950">
                  ₹
                  {Number(quickViewProduct?.price?.amount || 0).toLocaleString(
                    "en-IN"
                  )}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-stone-600">
                  {quickViewProduct.description}
                </p>

                <p className="mt-4 text-xs font-medium text-stone-500">
                  {quickViewProduct.stock > 0
                    ? `${quickViewProduct.stock} in stock — ships within 24h`
                    : "Currently out of stock"}
                </p>
              </div>

              <div className="mt-6 space-y-3">
                {quickViewProduct.stock > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-xl border border-stone-200">
                      <button
                        type="button"
                        onClick={() =>
                          setQuickViewQty((q) => Math.max(1, q - 1))
                        }
                        className="p-2.5 text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <FiMinus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-4 text-xs font-semibold text-stone-900">
                        {quickViewQty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuickViewQty((q) =>
                            Math.min(quickViewProduct.stock, q + 1)
                          )
                        }
                        className="p-2.5 text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <FiPlus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={quickViewAdding}
                      onClick={handleQuickViewAddToBag}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                    >
                      <FiShoppingBag className="h-3.5 w-3.5" />
                      {quickViewAdding ? "Adding..." : "Add to Bag"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        dispatch(toggleWishlist(quickViewProduct));
                        toast.success(
                          isQuickViewWishlisted
                            ? "Removed from saved"
                            : "Saved to wishlist"
                        );
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:border-stone-900 cursor-pointer"
                      aria-label="Toggle wishlist"
                    >
                      <FiHeart
                        className={`h-4 w-4 ${
                          isQuickViewWishlisted
                            ? "fill-stone-950 text-stone-950"
                            : ""
                        }`}
                      />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const id = quickViewProduct._id;
                    setQuickViewProduct(null);
                    navigate(`/product-detail/${id}`);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-950 cursor-pointer"
                >
                  View Full Details
                  <FiArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 12. Trust Guarantees + Multi-Column Site Footer */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="grid w-full grid-cols-1 gap-6 border-b border-stone-200 px-4 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-12">
          <div className="flex items-start gap-3">
            <FiTruck className="mt-0.5 h-5 w-5 shrink-0 text-stone-700" />
            <div>
              <h3 className="text-xs font-semibold text-stone-900">
                Free Delivery
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                On orders over ₹1,499
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <FiRotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-stone-700" />
            <div>
              <h3 className="text-xs font-semibold text-stone-900">
                Easy Returns
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                7-day hassle-free returns
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <FiShield className="mt-0.5 h-5 w-5 shrink-0 text-stone-700" />
            <div>
              <h3 className="text-xs font-semibold text-stone-900">
                Quality Assured
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Verified sellers &amp; Razorpay checkout
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <FiHeadphones className="mt-0.5 h-5 w-5 shrink-0 text-stone-700" />
            <div>
              <h3 className="text-xs font-semibold text-stone-900">
                24/7 Support
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Always here when you need help
              </p>
            </div>
          </div>
        </div>

        {/* Multi-Column Footer Links */}
        <div className="grid w-full grid-cols-2 gap-8 bg-[#FAF9F7] px-4 py-12 sm:px-8 md:grid-cols-4 lg:px-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <img
                src="/brandlogo.png"
                alt="Zafirah logo"
                className="h-8 w-8 rounded-xl object-cover shadow-xs ring-1 ring-stone-200"
              />
              <span className="text-base font-extrabold uppercase tracking-[0.2em] text-stone-950">
                Zafirah
              </span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-stone-500">
              Modern curated storefront for everyday apparel, electronics, home
              objects, and lifestyle essentials.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Shop
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-stone-600">
              {["Fashion", "Electronics", "Accessories", "Home", "Beauty"].map(
                (cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => handleCategorySelect(cat, true)}
                      className="hover:text-stone-950 cursor-pointer"
                    >
                      {cat}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Account
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-stone-600">
              <li>
                <Link to="/cart" className="hover:text-stone-950">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-stone-950">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-stone-950">
                  Track Orders
                </Link>
              </li>
              <li>
                <Link
                  to={user?.role === "seller" ? "/seller" : "/auth"}
                  className="hover:text-stone-950"
                >
                  {user?.role === "seller" ? "Seller Studio" : "Sign In / Seller"}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Payments &amp; Support
            </h4>
            <p className="mt-3 text-xs leading-relaxed text-stone-600">
              Secured by Razorpay (UPI, Cards, Netbanking). Dispatch within 24h
              across India.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold text-stone-700">
              {["UPI", "VISA", "MASTERCARD", "RAZORPAY"].map((badge) => (
                <span
                  key={badge}
                  className="rounded border border-stone-300 bg-white px-2 py-0.5"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-stone-200 bg-[#FAF9F7] px-4 py-4 text-center text-[11px] text-stone-500 sm:px-8 lg:px-12">
          &copy; {new Date().getFullYear()} Zafirah Studio. All rights reserved.
        </div>
      </footer>
    </main>
  );
};

export default HomePage;
