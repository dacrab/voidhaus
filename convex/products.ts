import { v } from "convex/values";
import { query } from "./_generated/server";

// Runtime read required by the checkout endpoint for live inventory checks.
export const getStockBySlugs = query({
  args: { slugs: v.array(v.string()) },
  handler: async (ctx, args) => {
    const entries = await Promise.all(
      args.slugs.map(async (slug) => {
        const product = await ctx.db
          .query("products")
          .withIndex("by_slug", (q) => q.eq("slug", slug))
          .first();
        return product ? ([slug, product.sizeStock] as const) : null;
      }),
    );

    return Object.fromEntries(entries.filter((entry) => entry !== null));
  },
});
