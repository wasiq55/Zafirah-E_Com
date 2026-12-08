import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { fetchAllProducts } from "../api/ProductApi";
import * as CartApi from "../api/CartApi";
import {
  addToCart as addToCartAction,
  openCartDrawer,
} from "../store/features/cartSlice";
import { parseShoppingIntent } from "../utils/aiShopping";
import { toast } from "react-toastify";
import { Sparkles, X, Send, ShoppingBag, ArrowRight } from "lucide-react";

const STARTER_PROMPTS = [
  "Gifts under ₹2,000",
  "Best tech & audio gear",
  "Minimalist fashion picks",
  "Top rated home decor",
];

const AiShoppingAssistant = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoggedIn } = useSelector((state) => state.auth);

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [catalogCache, setCatalogCache] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Hi! I'm Zafirah AI. Tell me your budget, style, or what you're shopping for and I'll curate matching picks from our catalog.",
      products: [],
    },
  ]);

  const scrollRef = useRef(null);
  const intentContextRef = useRef({});

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const ensureCatalogLoaded = async () => {
    if (catalogCache.length > 0) return { list: catalogCache, failed: false };
    try {
      const allProducts = [];
      let page = 1;
      let hasNext = true;

      while (hasNext && page <= 5) {
        const res = await fetchAllProducts("", page, 50, "");
        const batch = res?.products || [];
        allProducts.push(...batch);
        hasNext = Boolean(res?.pagination?.hasNext);
        page += 1;
      }

      setCatalogCache(allProducts);
      return { list: allProducts, failed: false };
    } catch {
      return { list: [], failed: true };
    }
  };

  const handleSend = async (promptText) => {
    const query = (promptText ?? input).trim();
    if (!query || isThinking) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query,
      products: [],
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput("");
    setIsThinking(true);

    const { list: catalog, failed } = await ensureCatalogLoaded();
    let matches = [];
    let summary = "";

    if (failed) {
      summary = "I couldn't reach the product catalog right now. Please try again in a moment.";
    } else {
      const result = parseShoppingIntent(query, catalog, intentContextRef.current);
      matches = result.matches;
      summary = result.summary;
      if (result.nextContext) {
        intentContextRef.current = result.nextContext;
      }
    }

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: summary,
          products: matches,
        },
      ]);
      setIsThinking(false);
    }, 280);
  };

  const handleQuickAdd = async (product) => {
    if (!isLoggedIn) {
      toast.info("Please sign in to add items to your bag");
      setIsOpen(false);
      navigate("/auth");
      return;
    }
    if ((product.stock || 0) <= 0) {
      toast.error("This item is out of stock");
      return;
    }

    try {
      await CartApi.addToCart(product._id, 1);
      dispatch(addToCartAction({ product, quantity: 1 }));
      dispatch(openCartDrawer());
      toast.success(`Added ${product.title} to bag!`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add to bag");
    }
  };

  return (
    <>
      {/* Floating Ask Zafirah AI Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Zafirah AI shopping assistant"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-4 py-3 text-xs font-semibold text-white shadow-xl ring-1 ring-white/15 transition hover:bg-[#3B1D0E] hover:scale-105 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#F2B23E]" />
          <span>Ask Zafirah AI</span>
        </button>
      )}

      {/* AI Assistant Drawer / Window */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#1C1917] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2B23E] text-[#2C1810]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold tracking-wide">
                  Zafirah AI Stylist
                </h3>
                <p className="text-[10px] text-stone-300">
                  Instant catalog recommendations
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI assistant"
              className="rounded-full p-1.5 text-stone-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-[#FAF9F7] p-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#3B1D0E] text-white"
                      : "border border-stone-200 bg-white text-stone-800"
                  }`}
                >
                  {msg.text}
                </div>

                {msg.products?.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {msg.products.map((prod) => (
                      <div
                        key={prod._id}
                        className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white p-2 shadow-xs"
                      >
                        <img
                          src={prod.images?.[0]}
                          alt={prod.title}
                          onClick={() => {
                            setIsOpen(false);
                            navigate(`/product-detail/${prod._id}`);
                          }}
                          className="h-12 w-12 shrink-0 cursor-pointer rounded-lg bg-[#F3F2F0] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            onClick={() => {
                              setIsOpen(false);
                              navigate(`/product-detail/${prod._id}`);
                            }}
                            className="cursor-pointer truncate text-xs font-bold text-stone-900 hover:underline"
                          >
                            {prod.title}
                          </p>
                          <p className="text-[11px] font-semibold text-stone-600">
                            ₹{Number(prod?.price?.amount || 0).toLocaleString("en-IN")}
                            <span className="ml-1.5 font-normal text-stone-400">
                              • ★ {prod.rating || 4.8} •{" "}
                              {(prod.stock || 0) > 0 ? "In stock" : "Out of stock"}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(prod)}
                          disabled={(prod.stock || 0) <= 0}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-stone-800 disabled:bg-stone-300 cursor-pointer"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isThinking && (
              <div className="inline-block rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-stone-500">
                Finding best matches...
              </div>
            )}

            {/* Starter Prompt Chips */}
            {messages.length <= 2 && (
              <div className="pt-1">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Try asking
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:border-stone-900 cursor-pointer"
                    >
                      {prompt}
                      <ArrowRight className="h-2.5 w-2.5" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-stone-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. 'gifts under ₹2000'..."
              className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-[#F7F6F4] px-3 py-2 text-xs text-stone-900 outline-none focus:border-stone-900 focus:bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3B1D0E] text-white transition hover:bg-[#2A1409] disabled:opacity-40 cursor-pointer"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AiShoppingAssistant;
