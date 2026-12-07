const RECENT_KEY = "zafirah_recently_viewed";
const MAX_RECENT = 4;

export const getRecentlyViewed = () => {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const addRecentlyViewed = (product) => {
  if (!product?._id) return getRecentlyViewed();
  const existing = getRecentlyViewed().filter((item) => item._id !== product._id);
  const next = [product, ...existing].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
};
