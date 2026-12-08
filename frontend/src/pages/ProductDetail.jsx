import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router";
import {
  Heart,
  Minus,
  Plus,
  Share2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Star,
  X,
  Check,
  Copy,
  Tag,
  MapPin,
  Truck,
  RotateCcw,
  ShieldCheck,
  MessageSquare,
  Sparkles,
  Ruler,
  ShoppingBag,
  Scale,
  Bell,
  Store,
  Clock,
} from "lucide-react";
import { recommendClothingSize } from "../utils/aiShopping";
import {
  addProductReview,
  askProductQuestion,
  fetchAllProducts,
  fetchProductDetail,
  subscribeStockAlert,
} from "../api/ProductApi";
import ProductCard from "../components/ProductCard";
import { createOrder } from "../api/PaymentAPI";
import * as CartApi from "../api/CartApi";
import { axiosInstance } from "../config/axiosInstance";
import { useDispatch, useSelector } from "react-redux";
import {
  addToCart as addToCartAction,
  applyCoupon,
  openCartDrawer,
  setLoading as setCartLoading,
} from "../store/features/cartSlice";
import { toggleWishlist } from "../store/features/wishlistSlice";
import { toggleCompare } from "../store/features/compareSlice";
import { addRecentlyViewed } from "../utils/recentlyViewed";
import { toast } from "react-toastify";

const COLOR_OPTIONS = [
  { name: "Espresso", hex: "#4A2511" },
  { name: "Ivory", hex: "#F5F5F4" },
  { name: "Forest", hex: "#15803D" },
  { name: "Crimson", hex: "#DC2626" },
  { name: "Cobalt", hex: "#0369A1" },
];

const SIZE_OPTIONS = ["S", "M", "L", "XL", "XXL", "XXXL"];

const DEFAULT_REVIEWS = [
  {
    id: "rev-1",
    author: "Aarav Sharma",
    verified: true,
    date: "1 month ago",
    rating: 5,
    title: "Love It: Exactly as Shown & Great Quality",
    comment:
      "Recently ordered this from Zafirah and the finish is spot-on. Packaging was neat, delivery arrived ahead of schedule, and the material feels genuinely premium.",
    images: [],
  },
  {
    id: "rev-2",
    author: "Meera Nair",
    verified: true,
    date: "2 months ago",
    rating: 5,
    title: "Excellent Product, Worth Every Rupee!",
    comment:
      "Tried a few similar options elsewhere before landing on this one. Clean craftsmanship, accurate sizing/specs, and smooth Razorpay checkout experience.",
    images: [],
  },
  {
    id: "rev-3",
    author: "Rohan Verma",
    verified: true,
    date: "3 months ago",
    rating: 4,
    title: "Clean Minimalist Look & Reliable Delivery",
    comment:
      "Very happy with the overall build and presentation. Took one star off only because I wished there were even more colorways available.",
    images: [],
  },
];

const getReviewStorageKey = (productId) => `zafirah_reviews_${productId}`;
const getQnaStorageKey = (productId) => `zafirah_qna_${productId}`;

const DEFAULT_FAQS = [
  {
    q: "How long does delivery take across India?",
    a: "Most orders are dispatched within 24 hours and arrive in 2–4 business days in metro cities (4–6 days for other pin codes).",
  },
  {
    q: "What is the return & exchange policy?",
    a: "We offer a 7-day hassle-free return or size/item exchange from the date of delivery for unused items with original packaging.",
  },
  {
    q: "Are payments and COD/UPI supported?",
    a: "All online payments are encrypted via Razorpay supporting UPI, Debit/Credit cards, Wallets, and Netbanking.",
  },
];

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);
  const [selectedSize, setSelectedSize] = useState("M");
  const [activeTab, setActiveTab] = useState("review");
  const [reviewSort, setReviewSort] = useState("newest");
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({
    author: "",
    rating: 5,
    title: "",
    comment: "",
  });
  const [customReviews, setCustomReviews] = useState([]);
  const [alertEmail, setAlertEmail] = useState("");
  const [subscribingAlert, setSubscribingAlert] = useState(false);

  const compareItems = useSelector((state) => state.compare.items);
  const isCompared = compareItems.some((item) => item._id === id);

  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryResult, setDeliveryResult] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [customQuestions, setCustomQuestions] = useState([]);
  const [questionInput, setQuestionInput] = useState("");
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [showFitFinder, setShowFitFinder] = useState(false);
  const [fitInputs, setFitInputs] = useState({
    heightCm: 172,
    weightKg: 68,
    fit: "regular",
  });
  const [bundleSelectedIds, setBundleSelectedIds] = useState([]);
  const [addingBundle, setAddingBundle] = useState(false);
  const [zoomState, setZoomState] = useState({
    active: false,
    xPx: 0,
    yPx: 0,
    width: 0,
    height: 0,
  });

  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const wishlistItems = useSelector((state) => state.wishlist.items);

  const isWishlisted = wishlistItems.some((item) => item._id === id);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        setSelectedImage(0);
        setQuantity(1);
        const res = await fetchProductDetail(id);
        setProduct(res);
        if (res?._id) {
          addRecentlyViewed(res);
          try {
            const relRes = await fetchAllProducts("", 1, 8, res.category || "");
            let rel = (relRes?.products || []).filter((p) => p._id !== res._id);
            if (rel.length < 4) {
              const allRes = await fetchAllProducts("", 1, 8, "");
              const extras = (allRes?.products || []).filter(
                (p) => p._id !== res._id && !rel.some((r) => r._id === p._id)
              );
              rel = [...rel, ...extras];
            }
            setRelatedProducts(rel.slice(0, 4));
            setBundleSelectedIds([res._id, ...rel.slice(0, 2).map((p) => p._id)]);
          } catch {
            setRelatedProducts([]);
          }
        }
      } catch (err) {
        console.error("Error in product detail:", err);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();

    try {
      const saved = localStorage.getItem(getReviewStorageKey(id));
      setCustomReviews(saved ? JSON.parse(saved) : []);
    } catch {
      setCustomReviews([]);
    }

    try {
      const savedQna = localStorage.getItem(getQnaStorageKey(id));
      setCustomQuestions(savedQna ? JSON.parse(savedQna) : []);
    } catch {
      setCustomQuestions([]);
    }
  }, [id]);

  useEffect(() => {
    const onScroll = () => {
      setShowStickyBar(window.scrollY > 480);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const galleryImages = useMemo(() => {
    const imgs = product?.images?.filter(Boolean) || [];
    return imgs;
  }, [product]);

  const allReviews = useMemo(() => {
    const dbReviews = Array.isArray(product?.reviews)
      ? product.reviews.map((r, idx) => ({
          id: r._id || `db-rev-${idx}`,
          author: r.author || "Verified Shopper",
          verified: r.verified !== false,
          date: r.createdAt
            ? new Date(r.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "Verified Purchase",
          rating: Number(r.rating || 5),
          title: r.title,
          comment: r.comment,
          images: [],
        }))
      : [];
    const base = DEFAULT_REVIEWS.map((r, index) => ({
      ...r,
      images: index === 0 ? galleryImages.slice(0, 3) : [],
    }));
    const combined = [...dbReviews, ...customReviews, ...base];
    if (reviewSort === "highest") {
      return [...combined].sort((a, b) => b.rating - a.rating);
    }
    if (reviewSort === "lowest") {
      return [...combined].sort((a, b) => a.rating - b.rating);
    }
    return combined;
  }, [product, customReviews, galleryImages, reviewSort]);

  const ratingStats = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    allReviews.forEach((rev) => {
      const star = Math.min(5, Math.max(1, Math.round(rev.rating)));
      counts[star] += 1;
    });
    const total = allReviews.length || 1;
    const average =
      allReviews.reduce((sum, rev) => sum + rev.rating, 0) / total;
    return {
      counts,
      total: allReviews.length,
      average: Number(product?.rating || average).toFixed(1),
    };
  }, [allReviews, product]);

  const aiReviewSummary = useMemo(() => {
    const positiveCount = allReviews.filter((r) => Number(r.rating) >= 4).length;
    const positivePct = allReviews.length
      ? Math.round((positiveCount / allReviews.length) * 100)
      : 96;
    const textBlob = allReviews
      .map((r) => `${r.title || ""} ${r.comment || ""}`.toLowerCase())
      .join(" ");

    const highlights = [];
    if (textBlob.includes("quality") || textBlob.includes("finish") || textBlob.includes("material") || textBlob.includes("build")) {
      highlights.push("Premium build & finish");
    }
    if (textBlob.includes("delivery") || textBlob.includes("pack") || textBlob.includes("dispatch")) {
      highlights.push("Fast, neat delivery");
    }
    if (textBlob.includes("comfort") || textBlob.includes("fit") || textBlob.includes("sizing")) {
      highlights.push("Accurate sizing & comfort");
    }
    if (textBlob.includes("worth") || textBlob.includes("rupee") || textBlob.includes("checkout")) {
      highlights.push("Strong value for price");
    }
    if (highlights.length === 0) {
      highlights.push("Verified craftsmanship", "Reliable shipping", "High buyer satisfaction");
    }

    return {
      positivePct,
      highlights: highlights.slice(0, 4),
      verdict:
        positivePct >= 85
          ? "Overwhelmingly recommended by verified buyers for build quality, presentation, and dependable delivery."
          : "Well-rated overall with buyers praising product finish and smooth checkout.",
    };
  }, [allReviews]);

  const bundleItems = useMemo(() => {
    if (!product?._id) return [];
    return [product, ...relatedProducts.slice(0, 2)];
  }, [product, relatedProducts]);

  const bundleTotal = useMemo(() => {
    return bundleItems
      .filter((item) => bundleSelectedIds.includes(item._id))
      .reduce((sum, item) => sum + Number(item?.price?.amount || 0), 0);
  }, [bundleItems, bundleSelectedIds]);

  const recommendedFitSize = useMemo(
    () => recommendClothingSize(fitInputs),
    [fitInputs]
  );

  const changeQuantity = (type) => {
    if (type === "inc" && quantity < (product?.stock || 1)) {
      setQuantity((q) => q + 1);
    }
    if (type === "dec" && quantity > 1) {
      setQuantity((q) => q - 1);
    }
  };

  const cycleImage = (direction) => {
    if (galleryImages.length <= 1) return;
    setSelectedImage((prev) =>
      direction === "next"
        ? (prev + 1) % galleryImages.length
        : (prev - 1 + galleryImages.length) % galleryImages.length
    );
  };

  const ZOOM_SCALE = 2.4;
  const LENS_SIZE = 160;
  const LENS_RADIUS = LENS_SIZE / 2;

  const handleImageMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const yPx = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setZoomState({
      active: true,
      xPx,
      yPx,
      width: rect.width,
      height: rect.height,
    });
  };

  const handleImageMouseLeave = () => {
    setZoomState((prev) => ({ ...prev, active: false }));
  };

  const formatPrice = (price) => {
    if (!price) return "";
    const symbol = price.currency === "USD" ? "$" : "₹";
    return `${symbol}${Number(price.amount || 0).toLocaleString("en-IN")}`;
  };

  const originalMrp = useMemo(() => {
    const amount = Number(product?.price?.amount || 0);
    if (!amount) return 0;
    if (Number(product?.compareAtPrice || 0) > amount) {
      return Number(product.compareAtPrice);
    }
    return Math.round((amount * 1.35) / 100) * 100 - 1;
  }, [product]);

  const isFlashSaleActive = useMemo(() => {
    return (
      product?.flashSaleEndsAt &&
      new Date(product.flashSaleEndsAt) > new Date()
    );
  }, [product]);

  const dbQuestionsList = useMemo(() => {
    return Array.isArray(product?.questions)
      ? product.questions.map((item) => ({
          id: item._id,
          q: item.question,
          a:
            item.answer ||
            "Awaiting seller reply — our studio usually responds within 24 hours.",
          author: item.author,
          answeredBy: item.answeredBy,
          isPending: !item.answer,
        }))
      : [];
  }, [product]);

  const skuCode = useMemo(() => {
    if (!product?._id) return "ZF-STUDIO-01";
    return `ZF${product._id.slice(-8).toUpperCase()}`;
  }, [product]);

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      toast.info("Please login to add items to your bag");
      navigate("/auth");
      return;
    }

    if (!product || product.stock <= 0) {
      toast.error("Product is out of stock.");
      return;
    }

    try {
      setAddingToCart(true);
      dispatch(setCartLoading(true));
      await CartApi.addToCart(product._id, quantity);
      dispatch(
        addToCartAction({
          product,
          quantity,
        })
      );
      dispatch(openCartDrawer());
      toast.success("Added to cart!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add to cart");
    } finally {
      setAddingToCart(false);
      dispatch(setCartLoading(false));
    }
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    dispatch(toggleWishlist(product));
    toast.success(isWishlisted ? "Removed from wishlist" : "Saved to wishlist");
  };

  const handleShare = async () => {
    if (!product) return;
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          text: product.description,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Product link copied!");
      }
    } catch {
      // User cancelled share
    }
  };

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      toast.error("Please enter a valid 6-digit Indian PIN code");
      return;
    }
    const metroPrefixes = ["11", "40", "56", "50", "60", "70", "41"];
    const isMetro = metroPrefixes.some((p) => cleaned.startsWith(p));
    setDeliveryResult({
      pincode: cleaned,
      window: isMetro ? "2–3 business days" : "4–5 business days",
      freeShipping: Number(product?.price?.amount || 0) >= 1499,
    });
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    const q = questionInput.trim();
    if (!q) {
      toast.error("Please enter your question first");
      return;
    }

    if (isLoggedIn) {
      try {
        const res = await askProductQuestion(id, q);
        setProduct((prev) =>
          prev ? { ...prev, questions: res.questions || prev.questions } : prev
        );
        setQuestionInput("");
        toast.success("Question sent to the seller!");
        return;
      } catch (err) {
        toast.error(err.response?.data?.message || "Could not submit question");
        return;
      }
    }

    const created = {
      id: `qna-${Date.now()}`,
      q,
      a: "Sign in to submit questions directly to the studio seller. Standard responses arrive within 24 hours.",
      author: "Shopper",
    };
    const updated = [created, ...customQuestions];
    setCustomQuestions(updated);
    try {
      localStorage.setItem(getQnaStorageKey(id), JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    setQuestionInput("");
    toast.success("Question posted!");
  };

  const handleStockAlertSubmit = async (e) => {
    e.preventDefault();
    const targetEmail = (alertEmail || user?.email || "").trim();
    if (!targetEmail) {
      toast.error("Please enter an email address");
      return;
    }
    try {
      setSubscribingAlert(true);
      const res = await subscribeStockAlert(id, targetEmail);
      toast.success(res.message || "Subscribed for back-in-stock alerts!");
      setAlertEmail("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not subscribe");
    } finally {
      setSubscribingAlert(false);
    }
  };

  const handleAddBundleToCart = async () => {
    if (!isLoggedIn) {
      toast.info("Please login to add bundle items to your bag");
      navigate("/auth");
      return;
    }

    const selected = bundleItems.filter(
      (item) => bundleSelectedIds.includes(item._id) && (item.stock || 0) > 0
    );
    if (selected.length === 0) {
      toast.error("Select at least one in-stock item for the bundle");
      return;
    }

    try {
      setAddingBundle(true);
      dispatch(setCartLoading(true));
      for (const item of selected) {
        await CartApi.addToCart(item._id, 1);
        dispatch(addToCartAction({ product: item, quantity: 1 }));
      }
      if (selected.length >= 2) {
        dispatch(applyCoupon("BUNDLE10"));
      }
      dispatch(openCartDrawer());
      toast.success(
        selected.length >= 2
          ? `Added ${selected.length} bundle items + applied BUNDLE10 (10% off)!`
          : `Added ${selected.length} bundle item(s) to bag!`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add bundle");
    } finally {
      setAddingBundle(false);
      dispatch(setCartLoading(false));
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!newReview.title.trim() || !newReview.comment.trim()) {
      toast.error("Please add a review title and comment");
      return;
    }

    if (isLoggedIn) {
      try {
        const res = await addProductReview(id, {
          author: newReview.author.trim() || user?.username,
          rating: Number(newReview.rating),
          title: newReview.title.trim(),
          comment: newReview.comment.trim(),
        });
        setProduct((prev) =>
          prev
            ? {
                ...prev,
                reviews: res.reviews || prev.reviews,
                rating: res.rating ?? prev.rating,
              }
            : prev
        );
        setNewReview({ author: "", rating: 5, title: "", comment: "" });
        setShowReviewForm(false);
        toast.success("Review saved to product page!");
        return;
      } catch (err) {
        toast.error(err.response?.data?.message || "Could not post review");
        return;
      }
    }

    const created = {
      id: `rev-${Date.now()}`,
      author: newReview.author.trim() || "Guest Shopper",
      verified: false,
      date: "Just now",
      rating: Number(newReview.rating),
      title: newReview.title.trim(),
      comment: newReview.comment.trim(),
      images: [],
    };
    const updated = [created, ...customReviews];
    setCustomReviews(updated);
    try {
      localStorage.setItem(getReviewStorageKey(id), JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    setNewReview({ author: "", rating: 5, title: "", comment: "" });
    setShowReviewForm(false);
    toast.success("Review posted!");
  };

  const handlePayment = async () => {
    if (!user || !user._id) {
      toast.error("Please login first to make a payment.");
      return;
    }

    if (!product || product.stock <= 0) {
      toast.error("Product is out of stock.");
      return;
    }

    try {
      const orderData = {
        amount: product.price.amount * quantity,
        currency: product.price.currency,
        product_id: id,
        user_id: user._id,
        quantity: quantity,
      };

      const res = await createOrder(orderData);

      if (!res?.data?.order?.order_id) {
        toast.error("Invalid order response from server.");
        console.error("Invalid order response:", res?.data);
        return;
      }

      const order_id = res.data.order.order_id;
      const razorpayKey = res.data.razorpay_key;

      if (!razorpayKey) {
        toast.error("Razorpay key is missing.");
        console.error("Razorpay key is missing:", res.data);
        return;
      }

      const options = {
        key: razorpayKey,
        order_id: order_id,
        name: "Zafirah",
        description: `Product purchasing - ${product.title}`,
        amount: product.price.amount * quantity * 100,
        currency: product.price.currency,

        handler: async (response) => {
          try {
            const verifyResponse = await axiosInstance.post(
              "/payment/verify-payment",
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                order_id: order_id,
              }
            );

            if (verifyResponse?.data) {
              toast.success("Payment Successful!");
            }
          } catch (error) {
            console.error(
              "Payment verification error:",
              error.response?.data || error.message
            );

            toast.error(
              error.response?.data?.message || "Payment verification failed."
            );
          }
        },

        prefill: {
          name: user.name || user.username || "Customer",
          contact: user.phone || "",
          email: user.email || "",
        },

        theme: {
          color: "#3B1D0E",
        },

        modal: {
          ondismiss: () => {
            toast.info("Payment cancelled.");
          },
        },
      };

      if (!window.Razorpay) {
        toast.error("Razorpay SDK is not loaded.");
        return;
      }

      const rzps = new window.Razorpay(options);

      rzps.on("payment.failed", (response) => {
        console.error("Razorpay payment failed:", response.error);
        toast.error(response.error?.description || "Payment failed.");
      });

      rzps.open();
    } catch (error) {
      console.error(
        "Error while generating order:",
        error.response?.data || error.message
      );

      toast.error(
        error.response?.data?.message || "Unable to create payment order."
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-white">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-stone-200 border-t-[#3B1D0E]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-white px-4">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-stone-900">
            Product not found
          </h2>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 rounded-lg bg-[#3B1D0E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A1409] cursor-pointer"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen w-full bg-white pb-20 text-stone-900">
      {/* Main 2-Column Product Showcase */}
      <section className="w-full px-4 py-8 sm:px-8 lg:px-14 xl:px-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Medium Image Carousel + 4-Thumbnail Strip */}
          <div className="mx-auto w-full max-w-md lg:col-span-5">
            <div
              onMouseMove={handleImageMouseMove}
              onMouseLeave={handleImageMouseLeave}
              className="relative aspect-[4/5] max-h-[460px] w-full overflow-hidden rounded-xl bg-[#F3F2F0] cursor-crosshair"
            >
              {galleryImages[selectedImage] ? (
                <>
                  <img
                    src={galleryImages[selectedImage]}
                    alt={product.title}
                    className="h-full w-full object-cover select-none"
                    draggable={false}
                  />

                  {/* Flipkart-style Circular Zoom Lens */}
                  {zoomState.active && (
                    <div
                      className="pointer-events-none absolute hidden overflow-hidden rounded-full border-2 border-white bg-[#F3F2F0] shadow-2xl ring-1 ring-black/15 md:block z-20"
                      style={{
                        width: `${LENS_SIZE}px`,
                        height: `${LENS_SIZE}px`,
                        left: `${zoomState.xPx - LENS_RADIUS}px`,
                        top: `${zoomState.yPx - LENS_RADIUS}px`,
                      }}
                    >
                      <img
                        src={galleryImages[selectedImage]}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute max-w-none object-cover select-none"
                        style={{
                          width: `${zoomState.width * ZOOM_SCALE}px`,
                          height: `${zoomState.height * ZOOM_SCALE}px`,
                          left: `${LENS_RADIUS - zoomState.xPx * ZOOM_SCALE}px`,
                          top: `${LENS_RADIUS - zoomState.yPx * ZOOM_SCALE}px`,
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-stone-400">
                  No product image
                </div>
              )}

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onMouseEnter={handleImageMouseLeave}
                    onClick={() => cycleImage("prev")}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-[#F2B23E] text-[#2C1810] shadow-md transition hover:bg-[#E5A42F] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onMouseEnter={handleImageMouseLeave}
                    onClick={() => cycleImage("next")}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/95 text-[#2C1810] shadow-md transition hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            {galleryImages.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {galleryImages.slice(0, 4).map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    className={`aspect-square overflow-hidden rounded-lg border-2 bg-[#F3F2F0] transition cursor-pointer ${
                      selectedImage === i
                        ? "border-[#3B1D0E]"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.title} thumbnail ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Info, Swatches, Sizes, Actions, SKU/Tags/Share */}
          <div className="flex flex-col justify-start lg:col-span-7">
            <p className="text-xs font-medium text-stone-500">
              {product.category || "Curated"}
            </p>

            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#2C1810] sm:text-3xl">
              {product.title}
            </h2>

            {/* Rating Summary Row */}
            <div className="mt-2.5 flex items-center gap-2">
              <div className="flex items-center gap-0.5 text-[#F2B23E]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(Number(ratingStats.average))
                        ? "fill-[#F2B23E]"
                        : "text-stone-300"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("review")}
                className="text-xs font-medium text-stone-600 hover:underline cursor-pointer"
              >
                {ratingStats.average} ({ratingStats.total} Reviews)
              </button>
            </div>

            {/* Price + MRP Strikethrough + Flash Sale */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-bold text-[#2C1810]">
                {formatPrice(product.price)}
              </span>
              {originalMrp > Number(product?.price?.amount || 0) && (
                <span className="text-base text-stone-400 line-through">
                  ₹{originalMrp.toLocaleString("en-IN")}
                </span>
              )}
              {isFlashSaleActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#3B1D0E] px-2.5 py-0.5 text-[11px] font-bold text-[#F2B23E]">
                  <Clock className="h-3 w-3" />
                  Flash Sale Ends{" "}
                  {new Date(product.flashSaleEndsAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              )}
            </div>

            {/* Studio Seller Link Card */}
            {product.seller?._id && (
              <Link
                to={`/studio/${product.seller._id}`}
                className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 transition hover:border-stone-400"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3B1D0E] text-[#F2B23E]">
                    <Store className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      Sold by Studio
                    </p>
                    <p className="truncate text-xs font-bold text-stone-900">
                      {product.seller?.sellerProfile?.storeName ||
                        product.seller?.username ||
                        "Zafirah Studio"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-[#3B1D0E] underline underline-offset-4">
                  Visit Store
                </span>
              </Link>
            )}

            {/* Short Description */}
            <p className="mt-4 text-sm leading-relaxed text-stone-600">
              {product.description}
            </p>

            {/* Available Offers Card */}
            <div className="mt-5 rounded-xl border border-stone-200 bg-[#FAF7F2] p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#2C1810]">
                <Tag className="h-3.5 w-3.5 text-[#B45309]" />
                Available Offers
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-700">
                <span>
                  Flat <strong>15% OFF</strong> on first order with code{" "}
                  <strong className="text-[#3B1D0E]">ZAFIRAH15</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText("ZAFIRAH15");
                    toast.success("Coupon ZAFIRAH15 copied!");
                  }}
                  className="rounded border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-800 hover:border-stone-900 cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs text-stone-600">
                Instant UPI &amp; Card checkout via Razorpay · Free shipping above ₹1,499
              </p>
            </div>

            {/* Color Swatches */}
            <div className="mt-6">
              <p className="text-xs font-medium text-stone-700">
                Color :{" "}
                <span className="font-semibold text-stone-900">
                  {selectedColor.name}
                </span>
              </p>
              <div className="mt-2.5 flex items-center gap-2.5">
                {COLOR_OPTIONS.map((color) => {
                  const active = selectedColor.name === color.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      aria-label={`Select color ${color.name}`}
                      className={`flex h-6 w-6 items-center justify-center rounded-full border transition cursor-pointer ${
                        active
                          ? "ring-2 ring-[#3B1D0E] ring-offset-2 border-stone-300"
                          : "border-stone-300 hover:scale-110"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Size Selector */}
            <div className="mt-6">
              <p className="text-xs font-medium text-stone-700">
                Size / Edition :{" "}
                <span className="font-semibold text-stone-900">
                  {selectedSize}
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SIZE_OPTIONS.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[46px] border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "border-[#F2B23E] bg-[#F2B23E] text-[#2C1810]"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-500"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowSizeGuide(true)}
                  className="text-xs font-medium text-stone-600 underline underline-offset-4 hover:text-stone-950 cursor-pointer"
                >
                  View Size Guide
                </button>
                <button
                  type="button"
                  onClick={() => setShowFitFinder(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] border border-stone-300 px-3 py-1 text-[11px] font-semibold text-[#3B1D0E] transition hover:border-[#3B1D0E] cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-[#B45309]" />
                  Find My Fit (AI)
                </button>
              </div>
            </div>

            {/* Clear + Stock Pill */}
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedColor(COLOR_OPTIONS[0]);
                  setSelectedSize("M");
                  setQuantity(1);
                }}
                className="text-xs font-medium text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                Clear &times;
              </button>

              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  In Stock ({product.stock})
                </span>
              ) : (
                <span className="inline-flex items-center rounded border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                  Out of Stock
                </span>
              )}
            </div>

            {/* Inline Action Row: Qty + Add To Cart + Buy Now + Wishlist */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex h-11 items-center border border-stone-300 bg-white">
                <button
                  type="button"
                  onClick={() => changeQuantity("dec")}
                  disabled={quantity <= 1}
                  className="px-3 text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer h-full"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-4 text-xs font-bold text-stone-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => changeQuantity("inc")}
                  disabled={quantity >= product.stock}
                  className="px-3 text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer h-full"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={addingToCart || product.stock <= 0}
                onClick={handleAddToCart}
                className="h-11 flex-1 min-w-[130px] bg-[#3B1D0E] px-5 text-xs font-semibold text-white transition hover:bg-[#2A1409] disabled:bg-stone-300 cursor-pointer"
              >
                {addingToCart ? "Adding..." : "Add To Cart"}
              </button>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handlePayment}
                className="h-11 flex-1 min-w-[130px] bg-[#F2B23E] px-5 text-xs font-semibold text-[#2C1810] transition hover:bg-[#E5A42F] disabled:opacity-50 cursor-pointer"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label="Toggle wishlist"
                className={`flex h-11 w-11 items-center justify-center border transition cursor-pointer ${
                  isWishlisted
                    ? "border-[#3B1D0E] bg-[#3B1D0E] text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:border-stone-900"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  dispatch(toggleCompare(product));
                  toast.info(
                    isCompared ? "Removed from comparison" : "Added to comparison"
                  );
                }}
                aria-label="Compare product"
                title={isCompared ? "Remove from compare" : "Compare product"}
                className={`flex h-11 w-11 items-center justify-center border transition cursor-pointer ${
                  isCompared
                    ? "border-[#3B1D0E] bg-[#3B1D0E] text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:border-stone-900"
                }`}
              >
                <Scale className="h-4 w-4" />
              </button>
            </div>

            {/* Back in Stock Alert when Sold Out */}
            {product.stock <= 0 && (
              <form
                onSubmit={handleStockAlertSubmit}
                className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2"
              >
                <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Bell className="h-3.5 w-3.5" />
                  Notify Me When Back in Stock
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={alertEmail || user?.email || ""}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="min-w-0 flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs outline-none focus:border-stone-900"
                  />
                  <button
                    type="submit"
                    disabled={subscribingAlert}
                    className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                  >
                    {subscribingAlert ? "Saving..." : "Notify Me"}
                  </button>
                </div>
              </form>
            )}

            {/* Pincode Delivery Checker & Trust Strip */}
            <div className="mt-6 rounded-xl border border-stone-200 bg-[#F7F6F4] p-4 space-y-3">
              <form
                onSubmit={handleCheckPincode}
                className="flex flex-wrap items-center gap-2"
              >
                <div className="relative flex-1 min-w-[160px]">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit PIN code"
                    className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-8 pr-3 text-xs text-stone-900 outline-none focus:border-[#3B1D0E]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 cursor-pointer"
                >
                  Check Delivery
                </button>
              </form>

              {deliveryResult && (
                <p className="text-xs font-medium text-emerald-700">
                  Delivery to <strong>{deliveryResult.pincode}</strong> in{" "}
                  <strong>{deliveryResult.window}</strong> &middot;{" "}
                  {deliveryResult.freeShipping
                    ? "Free Express Shipping"
                    : "Free delivery on orders ₹1,499+"}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2 border-t border-stone-200 pt-3 text-[11px] text-stone-600">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#3B1D0E]" />
                  <span>Fast Dispatch</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#3B1D0E]" />
                  <span>7-Day Returns</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3B1D0E]" />
                  <span>100% Authentic</span>
                </div>
              </div>
            </div>

            {/* SKU, Tags & Share */}
            <div className="mt-7 space-y-2 border-t border-stone-200 pt-5 text-xs text-stone-600">
              <p>
                <span className="font-semibold text-stone-800">SKU :</span>{" "}
                {skuCode}
              </p>
              <p>
                <span className="font-semibold text-stone-800">Tags :</span>{" "}
                {product.category || "Lifestyle"}, Zafirah Studio,{" "}
                {product.badge || "Featured"}
              </p>
              <div className="flex items-center gap-3 pt-1">
                <span className="font-semibold text-stone-800">Share :</span>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1 text-[11px] font-medium text-stone-700 hover:border-stone-900 hover:text-stone-950 cursor-pointer"
                >
                  <Share2 className="h-3 w-3" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    toast.success("Link copied to clipboard");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1 text-[11px] font-medium text-stone-700 hover:border-stone-900 hover:text-stone-950 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs: Description | Additional Information | Review */}
      <section className="w-full border-t border-stone-200 px-4 py-10 sm:px-8 lg:px-14 xl:px-20">
        {/* Centered Tab Header */}
        <div className="flex flex-wrap items-center justify-center gap-4 border-b border-stone-200 sm:gap-8">
          {[
            { id: "description", label: "Description" },
            { id: "info", label: "Additional Information" },
            { id: "review", label: `Review (${ratingStats.total})` },
            {
              id: "qna",
              label: `Q&A (${dbQuestionsList.length + DEFAULT_FAQS.length + customQuestions.length})`,
            },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`border-b-2 pb-3.5 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "border-[#3B1D0E] text-[#2C1810]"
                    : "border-transparent text-stone-400 hover:text-stone-700"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Description */}
        {activeTab === "description" && (
          <div className="mx-auto max-w-4xl py-8 space-y-4 text-sm leading-relaxed text-stone-600">
            <h3 className="text-base font-bold text-[#2C1810]">
              About {product.title}
            </h3>
            <p>{product.description}</p>
            <ul className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              {[
                "Quality-checked by verified Zafirah sellers before dispatch",
                "Complimentary express shipping on orders over ₹1,499",
                "7-day hassle-free returns and exchanges",
                "Encrypted Razorpay payments supporting UPI, cards & netbanking",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2 text-xs">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#3B1D0E]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tab 2: Additional Information */}
        {activeTab === "info" && (
          <div className="mx-auto max-w-3xl py-8">
            <div className="divide-y divide-stone-200 border border-stone-200 text-xs">
              {[
                ["SKU", skuCode],
                ["Category", product.category || "Lifestyle"],
                ["Selected Color", selectedColor.name],
                ["Selected Size / Edition", selectedSize],
                [
                  "Availability",
                  product.stock > 0
                    ? `In Stock (${product.stock} units)`
                    : "Out of Stock",
                ],
                ["Shipping", "Dispatched within 24 hours across India"],
                ["Returns", "7-day return & replacement window"],
              ].map(([label, val]) => (
                <div key={label} className="grid grid-cols-3 px-4 py-3">
                  <span className="font-semibold text-stone-800">{label}</span>
                  <span className="col-span-2 text-stone-600">{val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Review (Matches Reference Screenshot + AI Summary) */}
        {activeTab === "review" && (
          <div className="mx-auto max-w-5xl py-8">
            {/* AI Review Highlights Box */}
            <div className="mb-8 rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3B1D0E] text-[#F2B23E]">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#2C1810]">
                    AI Review Highlights
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  {aiReviewSummary.positivePct}% Positive
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-stone-700 sm:text-sm">
                <strong className="text-[#2C1810]">Customers say:</strong>{" "}
                {aiReviewSummary.verdict}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {aiReviewSummary.highlights.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] font-medium text-stone-700"
                  >
                    <Check className="h-3 w-3 text-emerald-700" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Overall Rating Summary + Star Bars */}
            <div className="grid grid-cols-1 items-center gap-8 border-b border-stone-200 pb-8 md:grid-cols-12">
              <div className="flex flex-col items-center justify-center text-center md:col-span-4 md:border-r md:border-stone-200 md:pr-6">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold text-[#2C1810]">
                    {ratingStats.average}
                  </span>
                  <span className="text-sm text-stone-500">out of 5</span>
                </div>
                <div className="mt-2 flex items-center gap-1 text-[#F2B23E]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-[#F2B23E]" />
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-stone-500">
                  ({ratingStats.total} Reviews)
                </p>
                <button
                  type="button"
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="mt-4 rounded-lg bg-[#3B1D0E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2A1409] cursor-pointer"
                >
                  {showReviewForm ? "Cancel Review" : "Write a Review"}
                </button>
              </div>

              <div className="space-y-2.5 md:col-span-8">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingStats.counts[star] || 0;
                  const pct = ratingStats.total
                    ? Math.round((count / ratingStats.total) * 100)
                    : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-medium text-stone-700">
                        {star} Star
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
                        <div
                          className="h-full rounded-full bg-[#F2B23E]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-stone-400">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Interactive Write-a-Review Form */}
            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="mt-6 space-y-4 rounded-xl border border-stone-200 bg-[#F7F6F4] p-5"
              >
                <h4 className="text-sm font-bold text-[#2C1810]">
                  Add Your Review
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Your name"
                    value={newReview.author}
                    onChange={(e) =>
                      setNewReview({ ...newReview, author: e.target.value })
                    }
                    className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B1D0E]"
                  />
                  <select
                    value={newReview.rating}
                    onChange={(e) =>
                      setNewReview({ ...newReview, rating: e.target.value })
                    }
                    className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B1D0E]"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Review headline"
                  value={newReview.title}
                  onChange={(e) =>
                    setNewReview({ ...newReview, title: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B1D0E]"
                />
                <textarea
                  rows={3}
                  placeholder="Share your experience with this product..."
                  value={newReview.comment}
                  onChange={(e) =>
                    setNewReview({ ...newReview, comment: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B1D0E]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#3B1D0E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A1409] cursor-pointer"
                >
                  Submit Review
                </button>
              </form>
            )}

            {/* Review List Header */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#2C1810]">
                  Review List
                </h3>
                <p className="text-xs text-stone-500">
                  Showing {allReviews.length} of {allReviews.length} results
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-stone-500">Sort by :</span>
                <select
                  value={reviewSort}
                  onChange={(e) => setReviewSort(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 outline-none cursor-pointer"
                >
                  <option value="newest">Newest</option>
                  <option value="highest">Highest Rated</option>
                  <option value="lowest">Lowest Rated</option>
                </select>
              </div>
            </div>

            {/* Individual Reviews */}
            <div className="mt-6 divide-y divide-stone-200">
              {allReviews.map((review) => (
                <article key={review.id} className="py-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ECE8E1] text-xs font-bold text-[#2C1810]">
                        {review.author.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#2C1810]">
                          {review.author}
                        </p>
                        {review.verified && (
                          <p className="text-[11px] text-stone-400">
                            (Verified)
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-stone-400">
                      {review.date}
                    </span>
                  </div>

                  <h4 className="mt-4 text-sm font-bold text-[#2C1810]">
                    {review.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                    {review.comment}
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center gap-0.5 text-[#F2B23E]">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= review.rating
                              ? "fill-[#F2B23E]"
                              : "text-stone-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-stone-700">
                      {Number(review.rating).toFixed(1)}
                    </span>
                  </div>

                  {review.images?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      {review.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img}
                          alt="Reviewer upload"
                          className="h-24 w-24 rounded-lg bg-[#F3F2F0] object-cover"
                        />
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Product FAQ & Q&A */}
        {activeTab === "qna" && (
          <div className="mx-auto max-w-4xl py-8 space-y-6">
            <form
              onSubmit={handleAskQuestion}
              className="flex flex-col gap-2.5 rounded-xl border border-stone-200 bg-[#F7F6F4] p-4 sm:flex-row"
            >
              <div className="relative flex-1">
                <MessageSquare className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Have a question about sizing, material, or shipping? Ask here..."
                  className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#3B1D0E]"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#3B1D0E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2A1409] cursor-pointer"
              >
                Ask Question
              </button>
            </form>

            <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
              {[...dbQuestionsList, ...customQuestions, ...DEFAULT_FAQS].map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.id || idx} className="p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenFaqIndex(isOpen ? -1 : idx)
                      }
                      className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-xs font-bold text-[#2C1810] sm:text-sm">
                        Q: {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-stone-500 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="mt-2.5 space-y-1">
                        <p className="text-xs leading-relaxed text-stone-600">
                          A: {item.a}
                        </p>
                        {item.answeredBy && (
                          <p className="text-[11px] font-semibold text-emerald-700">
                            Answered by {item.answeredBy}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Complete the Look / Frequently Bought Together Bundle */}
      {bundleItems.length > 1 && (
        <section className="w-full border-t border-stone-200 bg-white px-4 py-10 sm:px-8 lg:px-14 xl:px-20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B45309]">
                <Sparkles className="h-3.5 w-3.5" />
                Smart Pairing
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#2C1810]">
                Complete the Look · Frequently Bought Together
              </h2>
            </div>
            <span className="text-xs text-stone-500">
              Select items below &amp; use <strong>ZAFIRAH15</strong> at checkout for 15% off
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-stone-200 bg-[#FAF9F7] p-5 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-8">
              {bundleItems.map((item, idx) => {
                const checked = bundleSelectedIds.includes(item._id);
                return (
                  <label
                    key={`bundle-${item._id}`}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                      checked
                        ? "border-[#3B1D0E] bg-white shadow-xs"
                        : "border-stone-200 bg-white/60 opacity-70"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setBundleSelectedIds((prev) =>
                          prev.includes(item._id)
                            ? prev.filter((x) => x !== item._id)
                            : [...prev, item._id]
                        );
                      }}
                      className="h-4 w-4 shrink-0 accent-[#3B1D0E] cursor-pointer"
                    />
                    <img
                      src={item.images?.[0]}
                      alt={item.title}
                      className="h-14 w-14 shrink-0 rounded-lg bg-[#F3F2F0] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        {idx === 0 ? "This Item" : "Recommended Pair"}
                      </p>
                      <p className="truncate text-xs font-bold text-stone-900">
                        {item.title}
                      </p>
                      <p className="text-xs font-semibold text-[#3B1D0E]">
                        ₹{Number(item?.price?.amount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-stone-200 pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div>
                <p className="text-xs text-stone-500">
                  Bundle Total ({bundleSelectedIds.length} selected)
                </p>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-[#2C1810]">
                    ₹
                    {(bundleSelectedIds.length >= 2
                      ? Math.round(bundleTotal * 0.9)
                      : bundleTotal
                    ).toLocaleString("en-IN")}
                  </p>
                  {bundleSelectedIds.length >= 2 && (
                    <span className="text-xs text-stone-400 line-through">
                      ₹{bundleTotal.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-emerald-700 font-medium">
                  {bundleSelectedIds.length >= 2
                    ? "10% BUNDLE10 savings unlocked automatically!"
                    : "Select 2+ items for 10% BUNDLE10 discount"}
                </p>
              </div>
              <button
                type="button"
                disabled={addingBundle || bundleSelectedIds.length === 0}
                onClick={handleAddBundleToCart}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B1D0E] py-3 text-xs font-semibold text-white transition hover:bg-[#2A1409] disabled:bg-stone-300 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                {addingBundle
                  ? "Adding Bundle..."
                  : `Add ${bundleSelectedIds.length} Item(s) to Bag`}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Related / Similar Products */}
      {relatedProducts.length > 0 && (
        <section className="w-full border-t border-stone-200 bg-[#FAF9F7] px-4 py-12 sm:px-8 lg:px-14 xl:px-20">
          <div className="mb-6 flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                Curated For You
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#2C1810]">
                You May Also Like
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/#products")}
              className="text-xs font-semibold text-stone-600 underline-offset-4 hover:text-stone-950 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item._id}
                id={item._id}
                title={item.title}
                images={item.images?.[0]}
                secondaryImage={item.images?.[1]}
                description={item.description}
                price={item.price}
                stock={item.stock}
                category={item.category}
                rating={item.rating}
                badge={item.badge}
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Quick-Buy Bar */}
      {showStickyBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-4 py-2.5 shadow-2xl backdrop-blur-md sm:px-8 sm:py-3 lg:px-14 xl:px-20">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
              {galleryImages[0] && (
                <img
                  src={galleryImages[0]}
                  alt={product.title}
                  className="hidden h-11 w-11 shrink-0 rounded-lg bg-[#F3F2F0] object-cover sm:block"
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#2C1810] sm:text-sm">
                  {product.title}
                </p>
                <p className="text-xs font-semibold text-stone-600">
                  {formatPrice(product.price)} &middot; {selectedSize}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
              <button
                type="button"
                disabled={addingToCart || product.stock <= 0}
                onClick={handleAddToCart}
                className="rounded-lg bg-[#3B1D0E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2A1409] disabled:bg-stone-300 cursor-pointer sm:px-6"
              >
                {addingToCart ? "Adding..." : "Add To Cart"}
              </button>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handlePayment}
                className="rounded-lg bg-[#F2B23E] px-4 py-2.5 text-xs font-semibold text-[#2C1810] transition hover:bg-[#E5A42F] disabled:opacity-50 cursor-pointer sm:px-6"
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowSizeGuide(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowSizeGuide(false)}
              className="absolute right-4 top-4 rounded-full p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-base font-bold text-[#2C1810]">
              Size &amp; Fit Guide
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              Standard measurements (in inches) for apparel &amp; studio fits.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-stone-200 text-xs">
              <div className="grid grid-cols-3 bg-[#F7F6F4] px-4 py-2.5 font-semibold text-stone-800">
                <span>Size</span>
                <span>Chest</span>
                <span>Length</span>
              </div>
              {[
                ["S", '36 - 38"', '27"'],
                ["M", '38 - 40"', '28"'],
                ["L", '40 - 42"', '29"'],
                ["XL", '42 - 44"', '30"'],
                ["XXL", '44 - 46"', '31"'],
              ].map(([sz, chest, len]) => (
                <div
                  key={sz}
                  className="grid grid-cols-3 border-t border-stone-100 px-4 py-2 text-stone-600"
                >
                  <span className="font-semibold text-stone-900">{sz}</span>
                  <span>{chest}</span>
                  <span>{len}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Find My Fit Modal */}
      {showFitFinder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowFitFinder(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowFitFinder(false)}
              className="absolute right-4 top-4 rounded-full p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-[#B45309]" />
              <h3 className="text-base font-bold text-[#2C1810]">
                AI Size &amp; Fit Predictor
              </h3>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Enter your measurements to get a tailored size recommendation.
            </p>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={140}
                    max={215}
                    value={fitInputs.heightCm}
                    onChange={(e) =>
                      setFitInputs((prev) => ({
                        ...prev,
                        heightCm: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#3B1D0E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={38}
                    max={150}
                    value={fitInputs.weightKg}
                    onChange={(e) =>
                      setFitInputs((prev) => ({
                        ...prev,
                        weightKg: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#3B1D0E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Fit Preference
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { id: "slim", label: "Slim" },
                    { id: "regular", label: "Regular" },
                    { id: "oversized", label: "Relaxed" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setFitInputs((prev) => ({ ...prev, fit: opt.id }))
                      }
                      className={`rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${
                        fitInputs.fit === opt.id
                          ? "border-[#3B1D0E] bg-[#3B1D0E] text-white"
                          : "border-stone-200 bg-[#FAF9F7] text-stone-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Recommended Size
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#3B1D0E]">
                  {recommendedFitSize}
                </p>
                <p className="mt-1 text-[11px] text-stone-500">
                  Based on {fitInputs.heightCm} cm, {fitInputs.weightKg} kg &amp;{" "}
                  {fitInputs.fit} fit
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedSize(recommendedFitSize);
                  setShowFitFinder(false);
                  toast.success(`Selected size ${recommendedFitSize}`);
                }}
                className="w-full rounded-xl bg-[#F2B23E] py-3 text-xs font-bold text-[#2C1810] transition hover:bg-[#E5A42F] cursor-pointer"
              >
                Apply Size {recommendedFitSize}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default ProductDetail;
