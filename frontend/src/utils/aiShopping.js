import {
  PROMO_CODES,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from "./pricing";

const CATEGORY_KEYWORDS = {
  Fashion: [
    "fashion", "shirt", "overshirt", "tee", "tshirt", "t-shirt",
    "trouser", "trousers", "pant", "pants", "sweater", "knit",
    "clothes", "clothing", "apparel", "outfit",
  ],
  Electronics: [
    "electronics", "electronic", "tech", "audio", "headphone",
    "headphones", "earphone", "earphones", "keyboard", "speaker",
    "gadget", "gadgets",
  ],
  Accessories: [
    "accessories", "accessory", "watch", "watches", "bag", "bags",
    "tote", "weekender", "sunglass", "sunglasses", "glasses", "shades",
  ],
  Home: [
    "home", "lamp", "carafe", "blanket", "throw", "decor", "coffee",
  ],
  Beauty: [
    "beauty", "skincare", "serum", "diffuser", "scent", "fragrance", "perfume",
  ],
  Lifestyle: [
    "lifestyle", "flask", "bottle", "hydration", "gym", "fitness",
  ],
};

const SYNONYM_GROUPS = [
  ["tee", "tshirt", "t-shirt", "shirt", "overshirt"],
  ["sweater", "knit", "pullover", "merino", "crewneck"],
  ["trouser", "trousers", "pant", "pants", "linen"],
  ["headphone", "headphones", "earphone", "earphones", "anc"],
  ["speaker", "sound", "audio"],
  ["keyboard", "mechanical", "keycaps"],
  ["watch", "timepiece", "chronograph"],
  ["bag", "weekender", "tote", "duffel", "luggage"],
  ["sunglass", "sunglasses", "glasses", "shades", "eyewear"],
  ["lamp", "light", "lighting"],
  ["coffee", "brewer", "carafe", "maker", "pour-over"],
  ["blanket", "throw"],
  ["diffuser", "scent", "fragrance", "perfume", "aroma", "cedarwood"],
  ["serum", "skincare", "skin", "facial", "ceramide"],
  ["flask", "bottle", "tumbler", "hydration", "water"],
];

const STOP_WORDS = new Set([
  "show", "me", "find", "suggest", "recommend", "best", "top", "good",
  "under", "below", "above", "over", "less", "more", "than", "for", "a",
  "an", "the", "with", "and", "or", "in", "on", "of", "to", "is", "are",
  "do", "you", "have", "any", "items", "products", "product", "something",
  "gift", "gifts", "rs", "inr", "price", "budget", "cost", "how", "much",
  "what", "which", "please", "want", "need", "looking", "buy", "get",
  "cheapest", "cheap", "affordable", "expensive", "luxury", "premium",
  "rated", "popular", "trending", "new", "arrival", "arrivals", "stock",
  "available", "only", "between", "from", "around", "about", "near",
  "within", "upto", "max", "min", "tell", "details", "detail", "info",
  "check", "ones", "else", "other", "another", "gear", "picks", "pick",
  "stuff", "things", "collection", "essentials", "minimalist",
]);

const normalizeWord = (word = "") => {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (clean.length <= 3) return clean;
  if (clean.endsWith("ies") && clean.length > 4) {
    return `${clean.slice(0, -3)}y`;
  }
  if (clean.endsWith("ses") || clean.endsWith("xes") || clean.endsWith("ches") || clean.endsWith("shes")) {
    return clean.slice(0, -2);
  }
  if (clean.endsWith("s") && !clean.endsWith("ss")) {
    return clean.slice(0, -1);
  }
  return clean;
};

const tokenizeText = (text = "") =>
  text
    .toLowerCase()
    .replace(/₹|,|\./g, " ")
    .split(/[^a-z0-9-]+/)
    .map((w) => w.trim())
    .filter(Boolean);

const isFuzzyMatch = (a, b) => {
  if (!a || !b || a.length < 5 || b.length < 5) return false;
  if (Math.abs(a.length - b.length) > 1) return false;

  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
};

const parseAmountToken = (numStr, kSuffix) => {
  const num = parseFloat(String(numStr).replace(/,/g, ""));
  if (Number.isNaN(num)) return null;
  return kSuffix ? Math.round(num * 1000) : Math.round(num);
};

const parsePriceRange = (raw) => {
  let minPrice = null;
  let maxPrice = null;

  const betweenMatch = raw.match(
    /(?:between|from)?\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?\s*(?:and|to|-)\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?/i
  );
  if (betweenMatch) {
    const first = parseAmountToken(betweenMatch[1], betweenMatch[2]);
    const second = parseAmountToken(betweenMatch[3], betweenMatch[4]);
    if (first !== null && second !== null) {
      minPrice = Math.min(first, second);
      maxPrice = Math.max(first, second);
    }
  }

  const underMatch = raw.match(
    /(?:under|below|less than|max|within|up to|upto)\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?/i
  );
  if (underMatch) {
    maxPrice = parseAmountToken(underMatch[1], underMatch[2]);
  }

  const aboveMatch = raw.match(
    /(?:above|over|more than|min|at least)\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?/i
  );
  if (aboveMatch) {
    minPrice = parseAmountToken(aboveMatch[1], aboveMatch[2]);
  }

  const aroundMatch = raw.match(
    /(?:around|about|near|approx)\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?/i
  );
  if (aroundMatch && minPrice === null && maxPrice === null) {
    const center = parseAmountToken(aroundMatch[1], aroundMatch[2]);
    if (center !== null) {
      minPrice = Math.round(center * 0.75);
      maxPrice = Math.round(center * 1.25);
    }
  }

  return { minPrice, maxPrice };
};

const expandToken = (token) => {
  const norm = normalizeWord(token);
  const forms = new Set([token.toLowerCase(), norm]);

  for (const group of SYNONYM_GROUPS) {
    const normalizedGroup = group.map(normalizeWord);
    if (group.includes(token.toLowerCase()) || normalizedGroup.includes(norm)) {
      group.forEach((item) => {
        forms.add(item);
        forms.add(normalizeWord(item));
      });
    }
  }

  return Array.from(forms).filter(Boolean);
};

const detectCategories = (rawWords, products) => {
  const normalizedWords = new Set(rawWords.map(normalizeWord));
  const matched = new Set();

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const hasMatch = keywords.some(
      (kw) => rawWords.includes(kw) || normalizedWords.has(normalizeWord(kw))
    );
    if (hasMatch) matched.add(cat);
  }

  for (const p of products) {
    if (!p?.category) continue;
    const catNorm = normalizeWord(p.category);
    if (normalizedWords.has(catNorm)) {
      matched.add(p.category);
    }
  }

  return Array.from(matched);
};

export const recommendClothingSize = ({ heightCm, weightKg, fit = "regular" }) => {
  const h = Number(heightCm || 170);
  const w = Number(weightKg || 68);
  const bmi = w / Math.pow(h / 100, 2);

  let index = 1; // 0:S, 1:M, 2:L, 3:XL, 4:XXL
  if (w < 58 && h < 170) index = 0;
  else if (w <= 70 && bmi < 23.5) index = 1;
  else if (w <= 82 && bmi < 26.5) index = 2;
  else if (w <= 95 && bmi < 30) index = 3;
  else index = 4;

  if (fit === "slim" && index > 0 && bmi < 25) index -= 1;
  if (fit === "oversized" && index < 4) index += 1;

  const sizes = ["S", "M", "L", "XL", "XXL"];
  return sizes[Math.max(0, Math.min(4, index))];
};

const handlePolicyOrUtilityIntent = (raw, products) => {
  const words = tokenizeText(raw);

  // Greeting
  if (/^(hi|hello|hey|hii|hola|namaste|good morning|good evening|good afternoon)[!.\s]*$/i.test(raw)) {
    return {
      matches: [],
      summary:
        "Hi! Ask me for products by budget (e.g. 'under ₹2,000'), category (Fashion, Electronics, Accessories, Home, Beauty, Lifestyle), stock status, clothing size, or shipping & promo codes.",
    };
  }

  // Help / capabilities
  if (/\b(help|what can you do|how to use)\b/i.test(raw)) {
    return {
      matches: [],
      summary:
        "I can search the live catalog by keyword, category, or price range (e.g. 'headphones under 9000', 'between 1500 and 3000', 'cheapest fashion'), check stock, recommend clothing sizes, and answer shipping or promo questions.",
    };
  }

  // Size recommendation
  if (/\b(size|sizing|fit|height|weight|cm|kg)\b/i.test(raw)) {
    const heightMatch = raw.match(/(\d{3})\s*cm/i) || raw.match(/height\s*:?\s*(\d{2,3})/i);
    const weightMatch = raw.match(/(\d{2,3})\s*kg/i) || raw.match(/weight\s*:?\s*(\d{2,3})/i);
    const fit = raw.includes("slim")
      ? "slim"
      : raw.includes("oversized") || raw.includes("loose")
      ? "oversized"
      : "regular";

    if (heightMatch && weightMatch) {
      const size = recommendClothingSize({
        heightCm: Number(heightMatch[1]),
        weightKg: Number(weightMatch[1]),
        fit,
      });
      const fashionPicks = products
        .filter((p) => (p.category || "").toLowerCase() === "fashion" && (p.stock || 0) > 0)
        .slice(0, 3);
      return {
        matches: fashionPicks,
        summary: `For ${heightMatch[1]}cm and ${weightMatch[1]}kg (${fit} fit), I recommend size ${size}.${
          fashionPicks.length ? " Here are some in-stock Fashion pieces:" : ""
        }`,
      };
    }

    return {
      matches: [],
      summary:
        "Share your height in cm, weight in kg, and fit preference (slim, regular, or oversized) — for example: 'size for 175cm 72kg slim'.",
    };
  }

  // Promo / coupon
  if (/\b(promo|coupon|discount|code|offer|voucher)\b/i.test(raw) && !words.some((w) => ["shirt", "watch", "lamp", "bag"].includes(w))) {
    const codes = Object.entries(PROMO_CODES)
      .map(([code, rate]) => `${code} (${Math.round(rate * 100)}% off)`)
      .join(", ");
    return {
      matches: [],
      summary: `Active promo code at checkout: ${codes}. Free shipping also applies automatically on orders of ₹${FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN")}+.`,
    };
  }

  // Shipping / delivery
  if (/\b(shipping|delivery|ship|courier|freight)\b/i.test(raw) && !raw.includes("free shipping items")) {
    return {
      matches: [],
      summary: `Orders of ₹${FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN")} or more qualify for free shipping; orders below that have a standard shipping fee of ₹${STANDARD_SHIPPING_FEE}.`,
    };
  }

  // Payment methods
  if (/\b(payment|pay|razorpay|upi|card|cod|cash on delivery)\b/i.test(raw)) {
    return {
      matches: [],
      summary:
        "Checkout uses Razorpay for online payments (UPI, cards, netbanking, and wallets). Cash on delivery is not configured in checkout.",
    };
  }

  // Catalog / category overview
  if (/\b(categories|category list|what do you sell|all categories)\b/i.test(raw)) {
    const categories = Array.from(
      new Set(products.map((p) => p?.category).filter(Boolean))
    );
    const prices = products.map((p) => Number(p?.price?.amount || 0)).filter((n) => n > 0);
    const minP = prices.length ? Math.min(...prices) : 0;
    const maxP = prices.length ? Math.max(...prices) : 0;
    return {
      matches: products.slice(0, 4),
      summary: categories.length
        ? `We currently have ${products.length} products across ${categories.join(", ")} (₹${minP.toLocaleString("en-IN")} – ₹${maxP.toLocaleString("en-IN")}).`
        : "The catalog is currently empty.",
    };
  }

  return null;
};

const scoreProduct = (product, { searchTokens, detectedCategories, minPrice, maxPrice, wantsInStock, wantsTopRated, wantsGift, wantsNewest }) => {
  const price = Number(product?.price?.amount || 0);
  if (maxPrice !== null && price > maxPrice) return null;
  if (minPrice !== null && price < minPrice) return null;
  if (wantsInStock && (product.stock || 0) <= 0) return null;

  const titleWords = tokenizeText(product.title || "").map(normalizeWord);
  const categoryNorm = normalizeWord(product.category || "");
  const badgeWords = tokenizeText(product.badge || "").map(normalizeWord);
  const descWords = tokenizeText(product.description || "").map(normalizeWord);
  const allProductWords = new Set([...titleWords, categoryNorm, ...badgeWords, ...descWords]);

  const categoryMatched =
    detectedCategories.length > 0 &&
    detectedCategories.some((cat) => normalizeWord(cat) === categoryNorm);

  let matchedTokenCount = 0;
  let score = 0;

  for (const rawToken of searchTokens) {
    const variants = expandToken(rawToken);
    let tokenScore = 0;

    if (variants.some((v) => titleWords.includes(v))) {
      tokenScore = 8;
    } else if (variants.some((v) => v === categoryNorm)) {
      tokenScore = 6;
    } else if (variants.some((v) => badgeWords.includes(v))) {
      tokenScore = 4;
    } else if (variants.some((v) => descWords.includes(v))) {
      tokenScore = 3;
    } else {
      const norm = normalizeWord(rawToken);
      const fuzzyHit = Array.from(allProductWords).some((pw) => isFuzzyMatch(norm, pw));
      if (fuzzyHit) tokenScore = 2;
    }

    if (tokenScore > 0) {
      matchedTokenCount += 1;
      score += tokenScore;
    }
  }

  // Require an actual match whenever the user asked for specific keywords or categories
  if (searchTokens.length > 0 || detectedCategories.length > 0) {
    const hasKeywordHit = matchedTokenCount > 0;
    if (!hasKeywordHit && !categoryMatched) {
      return null;
    }
    // If the user only named a category (all tokens were category words), categoryMatched handles it;
    // otherwise require at least one keyword hit or category match
  }

  if (categoryMatched) score += 6;
  if (wantsTopRated) score += Number(product.rating || 4.5) * 1.5;
  if (wantsNewest && /new/i.test(product.badge || "")) score += 3;
  if (wantsGift && price > 0 && price <= 4000) score += 2;
  if ((product.stock || 0) > 0) score += 1;

  // Strongly prefer products that match more of the user's query terms
  score += matchedTokenCount * 4;

  return { product, score, matchedTokenCount };
};

export const parseShoppingIntent = (query = "", products = [], context = {}) => {
  const raw = query.trim().toLowerCase();
  if (!raw) {
    return { matches: [], summary: "Please enter a question or product name.", nextContext: context };
  }

  const utilityReply = handlePolicyOrUtilityIntent(raw, products);
  if (utilityReply) {
    return {
      ...utilityReply,
      detectedCategory: "",
      maxPrice: null,
      nextContext: context,
    };
  }

  const rawWords = tokenizeText(raw);
  const { minPrice: parsedMin, maxPrice: parsedMax } = parsePriceRange(raw);

  const wantsInStock = /\b(in stock|available|ready)\b/i.test(raw);
  const wantsTopRated = /\b(best|top|popular|rated|bestseller|trending|featured)\b/i.test(raw);
  const wantsCheapest = /\b(cheapest|cheap|lowest|affordable|budget|low to high)\b/i.test(raw);
  const wantsExpensive = /\b(expensive|luxury|premium|highest|high to low)\b/i.test(raw);
  const wantsNewest = /\b(new|newest|latest|new arrival|arrivals)\b/i.test(raw);
  const wantsGift = /\b(gift|gifts|present)\b/i.test(raw);
  const wantsMore = /\b(more|other|another|else|next)\b/i.test(raw);
  const isDetailQuestion = /\b(price|cost|how much|stock|available|rating|review|tell me about)\b/i.test(raw);

  let detectedCategories = detectCategories(rawWords, products);

  // Tokens excluding stop words, numbers, and pure category names already handled by detectedCategories
  let searchTokens = rawWords.filter((t) => {
    if (t.length <= 1 || STOP_WORDS.has(t) || /^\d+k?$/.test(t)) return false;
    const isExactCategoryName = detectedCategories.some(
      (c) => normalizeWord(c) === normalizeWord(t)
    );
    return !isExactCategoryName;
  });

  // Drop generic broad words (like "tech") when they already mapped to a category
  searchTokens = searchTokens.filter((t) => {
    const norm = normalizeWord(t);
    return !["tech", "electronic", "electronics", "fashion", "home", "beauty", "lifestyle", "accessory", "accessories"].includes(norm);
  });

  let minPrice = parsedMin;
  let maxPrice = parsedMax;

  // Follow-up refinement only when user enters a short refinement modifier without a full new range
  const hasPreviousContext =
    context.searchTokens?.length > 0 || context.detectedCategories?.length > 0;
  const isFollowUpModifier =
    searchTokens.length === 0 &&
    detectedCategories.length === 0 &&
    hasPreviousContext &&
    !wantsGift &&
    !wantsTopRated &&
    !wantsNewest &&
    !wantsExpensive &&
    !/\b(between|all|everything|anything)\b/i.test(raw) &&
    (wantsMore || wantsCheapest || wantsInStock || (maxPrice !== null && minPrice === null));

  if (isFollowUpModifier) {
    searchTokens = context.searchTokens || [];
    detectedCategories = context.detectedCategories || [];
    if (minPrice === null && maxPrice === null) {
      minPrice = context.minPrice ?? null;
      maxPrice = context.maxPrice ?? null;
    }
  }

  // If user asked "cheaper" after seeing results, cap below previous top match price
  if (wantsCheapest && maxPrice === null && context.lastTopPrice && isFollowUpModifier) {
    maxPrice = Math.max(0, context.lastTopPrice - 1);
  }

  const isOpenDiscovery =
    searchTokens.length === 0 &&
    detectedCategories.length === 0 &&
    (minPrice !== null ||
      maxPrice !== null ||
      wantsTopRated ||
      wantsCheapest ||
      wantsExpensive ||
      wantsNewest ||
      wantsGift ||
      wantsInStock ||
      /\b(all|everything|anything|picks|recommendations)\b/i.test(raw));

  let matches = [];
  let totalMatches = 0;

  if (isOpenDiscovery || searchTokens.length > 0 || detectedCategories.length > 0) {
    let scored = products
      .map((product) =>
        scoreProduct(product, {
          searchTokens,
          detectedCategories,
          minPrice,
          maxPrice,
          wantsInStock,
          wantsTopRated,
          wantsGift,
          wantsNewest,
        })
      )
      .filter(Boolean);

    // For multi-keyword product queries (e.g. "wireless mouse"), require all specific tokens to match
    if (searchTokens.length >= 2) {
      scored = scored.filter((item) => item.matchedTokenCount === searchTokens.length);
    }

    scored.sort((a, b) => {
      if (wantsCheapest) {
        return (
          Number(a.product?.price?.amount || 0) - Number(b.product?.price?.amount || 0) ||
          b.score - a.score
        );
      }
      if (wantsExpensive) {
        return (
          Number(b.product?.price?.amount || 0) - Number(a.product?.price?.amount || 0) ||
          b.score - a.score
        );
      }
      return (
        b.score - a.score ||
        Number(b.product?.rating || 0) - Number(a.product?.rating || 0)
      );
    });

    totalMatches = scored.length;
    const shownIds = wantsMore && context.shownIds ? new Set(context.shownIds) : new Set();
    const unseen = shownIds.size
      ? scored.filter((item) => !shownIds.has(item.product._id))
      : scored;

    matches = (unseen.length > 0 ? unseen : scored).slice(0, 4).map((item) => item.product);
  }

  let summary = "";
  if (matches.length > 0) {
    if (matches.length === 1 || (isDetailQuestion && matches.length > 0 && searchTokens.length > 0)) {
      const top = matches[0];
      const stockText =
        (top.stock || 0) > 0 ? `In stock (${top.stock} left)` : "Currently out of stock";
      summary = `${top.title} is ₹${Number(top?.price?.amount || 0).toLocaleString("en-IN")} (★ ${
        top.rating || 4.8
      }, ${stockText}).${
        matches.length > 1 ? ` Plus ${matches.length - 1} related match${matches.length > 2 ? "es" : ""}:` : ""
      }`;
    } else {
      const filters = [];
      if (detectedCategories.length) filters.push(detectedCategories.join(" / "));
      if (minPrice !== null && maxPrice !== null) {
        filters.push(`₹${minPrice.toLocaleString("en-IN")}–₹${maxPrice.toLocaleString("en-IN")}`);
      } else if (maxPrice !== null) {
        filters.push(`under ₹${maxPrice.toLocaleString("en-IN")}`);
      } else if (minPrice !== null) {
        filters.push(`above ₹${minPrice.toLocaleString("en-IN")}`);
      }
      if (wantsCheapest) filters.push("lowest price first");
      if (wantsExpensive) filters.push("highest price first");
      if (wantsInStock) filters.push("in stock");

      summary = filters.length
        ? `Showing ${matches.length} of ${totalMatches} ${filters.join(", ")} pick${
            matches.length > 1 ? "s" : ""
          }:`
        : `Found ${totalMatches} matching pick${totalMatches > 1 ? "s" : ""} for "${query.trim()}":`;
    }
  } else {
    const categories = Array.from(new Set(products.map((p) => p?.category).filter(Boolean)));
    const catHint = categories.length ? `Available categories: ${categories.join(", ")}.` : "";
    if (maxPrice !== null || minPrice !== null || detectedCategories.length > 0) {
      summary = `No products matched those filters. ${catHint} Try widening your budget or clearing a filter.`;
    } else {
      summary = `I couldn't find any product matching "${query.trim()}". ${catHint}`;
    }
  }

  const nextShown = [
    ...(wantsMore && context.shownIds ? context.shownIds : []),
    ...matches.map((m) => m._id),
  ];

  return {
    matches,
    summary,
    detectedCategory: detectedCategories[0] || "",
    detectedCategories,
    maxPrice,
    minPrice,
    nextContext: {
      searchTokens,
      detectedCategories,
      minPrice,
      maxPrice,
      shownIds: nextShown,
      lastTopPrice: matches[0] ? Number(matches[0]?.price?.amount || 0) : null,
    },
  };
};
