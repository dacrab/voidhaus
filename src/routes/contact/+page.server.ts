import { fail } from "@sveltejs/kit";
import { z } from "zod";
import { api } from "#convex/api.js";
import { LIMITS } from "#lib/data/limits.js";
import { isRateLimited } from "#lib/server/rate-limit.js";
import { getConvex } from "#lib/utils/api.js";
import type { Actions } from "./$types";

export const prerender = false;

const ContactSchema = z.object({
  name: z.string().min(1).max(LIMITS.nameMax),
  email: z.email().max(LIMITS.emailMax),
  message: z.string().min(1).max(LIMITS.messageMax),
});

export const actions = {
  default: async ({ request }) => {
    if (await isRateLimited(request, "contact", 5)) {
      return fail(429, { error: "Too many requests. Please try again soon." });
    }

    const form = await request.formData();
    const parsed = ContactSchema.safeParse({
      name: form.get("name"),
      email: form.get("email"),
      message: form.get("message"),
    });
    if (!parsed.success) {
      return fail(400, { error: "Invalid fields" });
    }

    try {
      const { name, email, message } = parsed.data;
      await getConvex().mutation(api.messages.create, {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      return { sent: true };
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: contact submission failures surface in server logs
      console.error("Contact submission failed:", error);
      return fail(500, { error: "Something went wrong. Please try again." });
    }
  },
} satisfies Actions;
