import { type Infer, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, query } from "./_generated/server";
import { couponRejection } from "./coupons";

const orderItemValidator = v.object({
  slug: v.string(),
  name: v.string(),
  price: v.number(),
  size: v.string(),
  quantity: v.number(),
});

const shippingAddressValidator = v.object({
  name: v.string(),
  line1: v.string(),
  line2: v.optional(v.string()),
  city: v.string(),
  state: v.optional(v.string()),
  postalCode: v.string(),
  country: v.string(),
});

type OrderItem = Infer<typeof orderItemValidator>;

export interface FulfillArgs {
  stripeSessionId: string;
  stripePaymentIntentId: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  discount: number;
  couponId?: Id<"coupons">;
  shippingAddress?: Infer<typeof shippingAddressValidator>;
}

const fulfillmentArgs = {
  stripeSessionId: v.string(),
  stripePaymentIntentId: v.string(),
  customerEmail: v.string(),
  items: v.array(orderItemValidator),
  total: v.number(),
  discount: v.number(),
  couponId: v.optional(v.id("coupons")),
  shippingAddress: v.optional(shippingAddressValidator),
};

async function findProduct(ctx: MutationCtx, slug: string) {
  return ctx.db
    .query("products")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .first();
}

type ProductDoc = NonNullable<Awaited<ReturnType<typeof findProduct>>>;

async function loadProducts(ctx: MutationCtx, items: OrderItem[]): Promise<Map<string, ProductDoc | null>> {
  const slugs = [...new Set(items.map((item) => item.slug))];
  const docs = await Promise.all(slugs.map((slug) => findProduct(ctx, slug)));
  return new Map(slugs.map((slug, index) => [slug, docs[index] ?? null]));
}

async function decrementStock(
  ctx: MutationCtx,
  items: OrderItem[],
  products: Map<string, ProductDoc | null>,
): Promise<void> {
  for (const [slug, product] of products) {
    if (!product) continue;

    const sizeStock = { ...product.sizeStock };
    for (const item of items) {
      if (item.slug === slug) sizeStock[item.size] = (sizeStock[item.size] ?? 0) - item.quantity;
    }
    await ctx.db.patch(product._id, { sizeStock });
  }
}

async function consumeCoupon(ctx: MutationCtx, couponId: Id<"coupons"> | undefined): Promise<void> {
  if (!couponId) return;

  const coupon = await ctx.db.get(couponId);
  if (!coupon || couponRejection(coupon) !== null) return;

  await ctx.db.patch(coupon._id, { usedCount: coupon.usedCount + 1 });
}

/**
 * Internal: only callable from the Stripe webhook pipeline, which is gated by a
 * signature-verified server route and a shared secret. Idempotent per checkout
 * session. On oversell the order is recorded as `failed` instead of throwing,
 * so Stripe retries stop and the payment can be refunded against a durable record.
 */
export const fulfill = internalMutation({
  args: fulfillmentArgs,
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("orders")
      .withIndex("by_session", (q) => q.eq("stripeSessionId", args.stripeSessionId))
      .first();
    if (existing) return existing._id;

    const customerEmail = args.customerEmail.trim();

    const order = {
      stripeSessionId: args.stripeSessionId,
      stripePaymentIntentId: args.stripePaymentIntentId,
      customerEmail,
      ...(args.couponId ? { couponId: args.couponId } : {}),
      items: args.items,
      total: args.total,
      discount: args.discount,
      currency: "eur" as const,
      ...(args.shippingAddress ? { shippingAddress: args.shippingAddress } : {}),
    };

    const products = await loadProducts(ctx, args.items);
    const soldOut = args.items
      .filter((item) => {
        const product = products.get(item.slug);
        return (product?.sizeStock[item.size] ?? 0) < item.quantity;
      })
      .map((item) => `${item.name} (${item.size})`);
    if (soldOut.length > 0) {
      // biome-ignore lint/suspicious/noConsole: oversell refunds need a durable record in server logs
      console.error(`Order ${args.stripeSessionId} failed, oversell — refund required: ${soldOut.join(", ")}`);
      return ctx.db.insert("orders", { ...order, status: "failed" });
    }

    await decrementStock(ctx, args.items, products);
    await consumeCoupon(ctx, args.couponId);

    const orderId = await ctx.db.insert("orders", { ...order, status: "paid" });

    await ctx.scheduler.runAfter(0, internal.emails.sendOrderConfirmation, {
      customerEmail,
      orderItems: args.items.map((item) => ({
        name: item.name,
        size: item.size,
        price: item.price,
        quantity: item.quantity,
      })),
      // Item prices are already net of the checkout-time discount, so this is
      // exactly what the customer paid.
      total: args.total,
    });

    return orderId;
  },
});

// Public but capability-gated: callers must know the Stripe checkout session id,
// which is only revealed to the payer post-redirect. One order per session.
export const getBySession = query({
  args: { sessionId: v.string() },
  handler: async (ctx, args) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_session", (q) => q.eq("stripeSessionId", args.sessionId))
      .first();
    if (!order) return null;

    return {
      id: order._id,
      items: order.items,
      total: order.total,
      discount: order.discount,
      currency: order.currency,
      status: order.status,
      createdAt: order._creationTime,
    };
  },
});
