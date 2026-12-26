<script lang="ts">
  import { onMount } from "svelte";
  import { cart } from "#lib/stores/cart.svelte.js";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  const confirmed = $derived(data.confirmed);
  const ordersHref = $derived(
    data.sessionId ? `/orders?session_id=${encodeURIComponent(data.sessionId)}` : "/orders",
  );

  onMount(() => {
    if (confirmed) cart.clear();
  });
</script>

<svelte:head>
  <title>{confirmed ? "Order Confirmed" : "Order Status"} — VOIDHAUS</title>
</svelte:head>

<div
  class="wrap flex min-h-[calc(100svh-14rem)] flex-col items-center justify-center text-center py-5xl"
  aria-live="polite"
>
  <span class="label muted" data-anim="hero">
    {confirmed ? "Order confirmed" : "Processing payment"}
  </span>
  <h1 class="display text-3xl md:text-5xl fw-light py-md" data-anim="hero" data-delay="0.08">
    {confirmed ? "Thank you" : "Almost there"}
  </h1>
  <p class="text-soft leading-[1.85] max-w-[48ch]" data-anim="hero" data-delay="0.16">
    {#if confirmed}
      Your order is confirmed. Keep the reference from your payment redirect to look it up under My orders.
    {:else}
      Your payment is still processing. Refresh this page in a moment, or look it up under My orders.
    {/if}
  </p>
  <div class="flex flex-col sm:flex-row items-center justify-center gap-md pt-xl" data-anim="hero" data-delay="0.24">
    <a href="/collection" class="btn-outline justify-center w-full sm:w-auto px-xl">
      <span class="label">Return to the index</span>
    </a>
    <a href={ordersHref} class="label muted muted-link self-center py-sm px-md whitespace-nowrap">My orders →</a>
  </div>
  <p class="text-sm text-soft pt-xl" data-anim="hero" data-delay="0.32">
    Questions — <a href="/contact" class="muted-link">write to the studio</a>.
  </p>
</div>
