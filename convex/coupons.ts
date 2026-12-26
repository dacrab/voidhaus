import { v } from "convex/values";
import { query } from "./_generated/server";

interface CouponLike {
  active: boolean;
  expiresAt?: number;
  maxUses?: number;
  usedCount: number;
  minOrder?: number;
}

/** Why a coupon cannot be used, or null when it is still valid. */
export function couponRejection(coupon: CouponLike | null, orderTotal?: number): string | null {
  if (!coupon) return "Invalid code";
  if (!coupon.active) return "Code expired";
  if (coupon.expiresAt && Date.now() > coupon.expiresAt) return "Code expired";
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) return "Code fully redeemed";
  if (orderTotal !== undefined && coupon.minOrder && orderTotal < coupon.minOrder) {
    return `Minimum order €${coupon.minOrder}`;
  }
  return null;
}

export const validate = query({
  args: { code: v.string(), orderTotal: v.number() },
  handler: async (ctx, args) => {
    const coupon = await ctx.db
      .query("coupons")
      .withIndex("by_code", (q) => q.eq("code", args.code.toUpperCase()))
      .first();

    const rejection = couponRejection(coupon, args.orderTotal);
    if (rejection) return { valid: false, error: rejection };
    if (!coupon) return { valid: false, error: "Invalid code" };

    const discount = coupon.type === "percent" ? Math.round(args.orderTotal * (coupon.value / 100)) : coupon.value;
    if (discount <= 0 || discount >= args.orderTotal) {
      return { valid: false, error: "Discount exceeds order total" };
    }

    return { valid: true, type: coupon.type, value: coupon.value, couponId: coupon._id };
  },
});
// Note: coupon consumption (usedCount increment) lives in orders.fulfill, guarded by the
// order's paid status, so a webhook retry can never double-consume a coupon. Keep it there.
