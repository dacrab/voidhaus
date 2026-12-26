import { api } from "#convex/api.js";
import { getConvex } from "#lib/utils/api.js";
import type { PageServerLoad } from "./$types";

export const prerender = false;

export const load: PageServerLoad = async ({ url }) => {
  const sessionId = url.searchParams.get("session_id")?.trim() ?? "";
  if (!sessionId) return { sessionId, confirmed: false };

  try {
    const order = await getConvex().query(api.orders.getBySession, { sessionId });
    return { sessionId, confirmed: order?.status === "paid" };
  } catch {
    return { sessionId, confirmed: false };
  }
};
