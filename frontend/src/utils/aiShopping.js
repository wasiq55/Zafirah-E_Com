export const parseShoppingIntent = (query = "", products = []) => {
  const raw = query.trim().toLowerCase();
  let maxPrice = null;
  let minPrice = null;

  // Parse "under 3000", "below 2k", "under ₹1,500"
  const underMatch = raw.match(/(?:under|below|less than|max|within)\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?/i);
  if (underMatch) {
    const num = parseFloat(underMatch[1].replace(/,/g, ""));
    maxPrice = underMatch[2] ? num * 1000 : num;
  }

  const aboveMatch = raw.match(/(?:above|over|more than|min)\s*₹?\s*(\d+(?:[.,]\d+)?)\s*(k)?/i);
  if (aboveMatch) {
    const num = parseFloat(aboveMatch[1].replace(/,/g, ""));
    minPrice = aboveMatch[2] ? num * 1000 : num;
  }

  const categoryMap = {
    Fashion: ["fashion", "shirt", "overshirt", "tee", "tshirt", "trouser", "sweater", "knit", "outfit", "clothes", "wear", "apparel"],
    Electronics: ["electronics", "tech", "audio", "headphone", "keyboard", "speaker", "desk", "gadget"],
    Accessories: ["accessories", "watch", "bag", "tote", "sunglass", "travel", "carry"],
    Home: ["home", "lamp", "coffee", "carafe", "blanket", "throw", "room", "decor"],
    Beauty: ["beauty", "skin", "serum", "diffuser", "scent", "fragrance", "glow"],
    Lifestyle: ["lifestyle", "flask", "bottle", "hydration", "gym", "fitness", "daily"],
  };

  let detectedCategory = "";
  for (const [cat, keywords] of Object.entries(categoryMap)) {
    if (keywords.some((kw) => raw.includes(kw))) {
      detectedCategory = cat;
      break;
    }
  }

  const wantsInStock = raw.includes("in stock") || raw.includes("available") || raw.includes("ready");
  const wantsTopRated = raw.includes("best") || raw.includes("top") || raw.includes("popular") || raw.includes("rated");
  const wantsGift = raw.includes("gift");

  const stopWords = new Set([
    "show", "me", "find", "suggest", "recommend", "best", "top", "good",
    "under", "below", "above", "over", "less", "than", "for", "a", "an",
    "the", "with", "and", "or", "in", "on", "of", "to", "items", "products",
    "product", "something", "gift", "gifts", "rs", "inr", "price", "budget",
  ]);

  const tokens = raw
    .replace(/₹|,|\./g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !stopWords.has(t) && !/^\d+k?$/.test(t));

  let scored = products.map((product) => {
    const price = Number(product?.price?.amount || 0);
    if (maxPrice !== null && price > maxPrice) return { product, score: -1 };
    if (minPrice !== null && price < minPrice) return { product, score: -1 };
    if (wantsInStock && (product.stock || 0) <= 0) return { product, score: -1 };

    let score = 0;
    const hay = `${product.title || ""} ${product.description || ""} ${product.category || ""} ${product.badge || ""}`.toLowerCase();

    if (detectedCategory && (product.category || "").toLowerCase() === detectedCategory.toLowerCase()) {
      score += 5;
    }

    for (const token of tokens) {
      if (hay.includes(token)) score += 3;
    }

    if (wantsTopRated) {
      score += Number(product.rating || 4.5);
    }

    if (wantsGift && price > 0 && price <= 4000) {
      score += 2;
    }

    if ((product.stock || 0) > 0) score += 1;

    return { product, score };
  });

  scored = scored.filter((item) => item.score > 0);
  scored.sort((a, b) => b.score - a.score || Number(b.product.rating || 0) - Number(a.product.rating || 0));

  const matches = scored.slice(0, 4).map((item) => item.product);

  let summary = "";
  if (matches.length > 0) {
    const parts = [];
    if (detectedCategory) parts.push(detectedCategory);
    if (maxPrice !== null) parts.push(`under ₹${maxPrice.toLocaleString("en-IN")}`);
    if (minPrice !== null) parts.push(`above ₹${minPrice.toLocaleString("en-IN")}`);
    summary = parts.length
      ? `Here are the top ${parts.join(" ")} picks from Zafirah:`
      : `Found ${matches.length} matching picks for "${query.trim()}":`;
  } else {
    summary = `I couldn't find an exact match for "${query.trim()}". Try asking for Fashion, Electronics, Accessories, Home, or a budget like "under ₹3000".`;
  }

  return { matches, summary, detectedCategory, maxPrice };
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
