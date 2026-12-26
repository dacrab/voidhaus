import { api } from "#convex/api.js";
import { isRateLimited } from "#lib/server/rate-limit.js";
import { getConvex } from "#lib/utils/api.js";
import type { PageServerLoad } from "./$types";

export const prerender = false;

// Order lookup is capability-gated: callers must present the Stripe checkout
// session id, which is only revealed to the payer on the post-payment redirect.
export const load: PageServerLoad = async ({ request, url }) => {
  const sessionId = url.searchParams.get("session_id")?.trim() ?? "";
  if (!sessionId) return { sessionId, order: null, lookedUp: false, error: "" };

  if (sessionId.length < 10) {
    return { sessionId, order: null, lookedUp: false, error: "A checkout session id is required" };
  }
  if (await isRateLimited(request, "orders", 30)) {
    return { sessionId, order: null, lookedUp: false, error: "Too many requests" };
  }

  try {
    const order = await getConvex().query(api.orders.getBySession, { sessionId });
    return { sessionId, order, lookedUp: true, error: "" };
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: order lookup failures surface in server logs
    console.error("Order lookup failed:", error);
    return { sessionId, order: null, lookedUp: false, error: "Something went wrong" };
  }
};
