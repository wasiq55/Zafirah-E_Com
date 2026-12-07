export const PROMO_CODES = {
  ZAFIRAH15: 0.15,
};

export const FREE_SHIPPING_THRESHOLD = 1499;
export const STANDARD_SHIPPING_FEE = 99;

export const calculateOrderPricing = (subtotal = 0, couponCode = "") => {
  const safeSubtotal = Math.max(0, Number(subtotal || 0));
  const normalized = (couponCode || "").trim().toUpperCase();
  const discountRate = PROMO_CODES[normalized] || 0;
  const discountAmount = Math.round(safeSubtotal * discountRate);
  const discountedSubtotal = Math.max(0, safeSubtotal - discountAmount);
  const shippingFee =
    discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const finalTotal = discountedSubtotal + shippingFee;

  return {
    subtotal: safeSubtotal,
    couponCode: discountRate > 0 ? normalized : "",
    discountAmount,
    discountedSubtotal,
    shippingFee,
    finalTotal,
    isValidCoupon: discountRate > 0,
  };
};
