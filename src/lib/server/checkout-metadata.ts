import { getProduct } from "#lib/data/products.js";

// Stripe caps each metadata value at 500 characters. Encoding items as
// [slug, size, quantity, unitPrice] keeps the whole catalog inside one value.
export const STRIPE_METADATA_MAX = 500;

export interface CheckoutOrderItem {
  slug: string;
  name: string;
  price: number;
  size: string;
  quantity: number;
}

export function encodeOrderItems(items: readonly CheckoutOrderItem[]): string {
  return JSON.stringify(items.map((item) => [item.slug, item.size, item.quantity, item.price]));
}

export function decodeOrderItems(raw: string): CheckoutOrderItem[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Invalid order items metadata");
  }

  return parsed.map((entry) => {
    const [slug, size, quantity, price] = entry as [string, string, number, number];
    const product = getProduct(slug);
    if (!product) throw new Error(`Unknown product in checkout metadata: ${slug}`);
    return { slug, name: product.name, price, size, quantity };
  });
}
