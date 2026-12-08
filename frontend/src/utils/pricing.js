export const PROMO_CODES = {
  ZAFIRAH15: 0.15,
  BUNDLE10: 0.1,
};

export const FREE_SHIPPING_THRESHOLD = 1499;
export const STANDARD_SHIPPING_FEE = 99;

export const calculateOrderPricing = (
  subtotal = 0,
  couponCode = "",
  couponMeta = null
) => {
  const safeSubtotal = Math.max(0, Number(subtotal || 0));
  const normalized = (couponCode || "").trim().toUpperCase();

  let discountAmount = 0;
  let isValidCoupon = false;

  if (PROMO_CODES[normalized]) {
    discountAmount = Math.round(safeSubtotal * PROMO_CODES[normalized]);
    isValidCoupon = safeSubtotal > 0;
  } else if (normalized && couponMeta && couponMeta.code === normalized) {
    const minReq = Number(couponMeta.minOrderAmount || 0);
    if (safeSubtotal >= minReq && safeSubtotal > 0) {
      if (couponMeta.discountType === "flat") {
        discountAmount = Math.round(Number(couponMeta.discountValue || 0));
      } else {
        discountAmount = Math.round(
          (safeSubtotal * Number(couponMeta.discountValue || 0)) / 100
        );
        if (couponMeta.maxDiscount) {
          discountAmount = Math.min(
            discountAmount,
            Math.round(Number(couponMeta.maxDiscount))
          );
        }
      }
      discountAmount = Math.min(discountAmount, Math.max(0, safeSubtotal - 1));
      isValidCoupon = discountAmount > 0;
    }
  }

  const discountedSubtotal = Math.max(0, safeSubtotal - discountAmount);
  const shippingFee =
    discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const finalTotal = discountedSubtotal + shippingFee;

  return {
    subtotal: safeSubtotal,
    couponCode: isValidCoupon ? normalized : "",
    discountAmount,
    discountedSubtotal,
    shippingFee,
    finalTotal,
    isValidCoupon,
  };
};
