import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import type { FulfillArgs } from "./orders";

// Called only by our own server route (/api/webhook) after it has verified the
// Stripe signature. This shared-secret gate keeps order writes unreachable from
// the public Convex API surface; the mutation's Convex validators check the shape.
const fulfill = httpAction(async (ctx, request) => {
  const secret = process.env.INTERNAL_WEBHOOK_SECRET;
  const provided = request.headers.get("x-internal-secret");
  if (!(secret && provided) || provided !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  let payload: FulfillArgs;
  try {
    payload = (await request.json()) as FulfillArgs;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  if (!payload || typeof payload !== "object") {
    return new Response("Invalid payload", { status: 400 });
  }

  try {
    await ctx.runMutation(internal.orders.fulfill, payload);
  } catch {
    return new Response("Invalid payload", { status: 400 });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

const http = httpRouter();

http.route({ path: "/fulfill", method: "POST", handler: fulfill });

export default http;
