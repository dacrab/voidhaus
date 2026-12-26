import { PUBLIC_SITE_URL as SITE_URL } from "$app/env/public";
import type { RequestHandler } from "./$types";

export const prerender = true;

export const GET: RequestHandler = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap.xml", SITE_URL).href}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
