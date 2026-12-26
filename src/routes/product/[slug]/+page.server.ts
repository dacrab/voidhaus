import { error } from "@sveltejs/kit";
import { api } from "#convex/api.js";
import { getProduct } from "#lib/data/products.js";
import { getConvex } from "#lib/utils/api.js";
import type { PageServerLoad } from "./$types";

export const prerender = false;

export const load: PageServerLoad = async ({ params }) => {
  const product = getProduct(params.slug);
  if (!product) error(404, "Product not found");

  let stock: Record<string, number> | null = null;
  try {
    const stocks = await getConvex().query(api.products.getStockBySlugs, { slugs: [product.slug] });
    stock = stocks[product.slug] ?? {};
  } catch {
    // Live availability is an enhancement; checkout re-validates stock.
  }

  return { product, stock };
};
