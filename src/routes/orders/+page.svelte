<script lang="ts">
  import PageHeader from "#lib/components/PageHeader.svelte";
  import { formatPrice } from "#lib/format.js";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Orders — VOIDHAUS</title>
</svelte:head>

<PageHeader label="Archive" title="Orders" />

<div class="wrap py-2xl" data-anim="scroll">
  <form method="GET" action="/orders" role="search" aria-label="Look up your orders">
    <label for="order-session" class="label muted block mb-sm">
      Paste the checkout session ID from your payment redirect.
    </label>
    <div class="flex flex-col sm:flex-row gap-sm items-stretch sm:items-start">
      <input
        id="order-session"
        name="session_id"
        type="text"
        value={data.sessionId}
        class="field sm:max-w-[28rem]"
        placeholder="cs_live_…"
        autocomplete="off"
      />
      <button type="submit" class="btn-outline label justify-center sm:max-w-[10rem]">Look up</button>
    </div>
  </form>

  {#if data.error}
    <p class="label text-error mt-lg" role="alert">{data.error}</p>
  {/if}

  {#if data.lookedUp}
    {#if !data.order}
      <p class="label muted mt-lg">No orders found for that session.</p>
    {:else}
      {@const order = data.order}
      <div class="flex flex-col gap-lg mt-lg">
        <div class="order-card">
          <div class="flex justify-between items-center mb-sm">
            <span class="label"
              >{new Date(order.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}</span
            >
            <span class="label" class:status-paid={order.status === "paid"}>{order.status}</span>
          </div>
          <div class="flex flex-col gap-xs mb-sm">
            {#each order.items as item (item.name + item.size)}
              <div class="flex justify-between text-sm">
                <span>{item.name} <span class="muted">({item.size})</span> &times;{item.quantity}</span>
                <span class="muted">{formatPrice(item.price * item.quantity)}</span>
              </div>
            {/each}
          </div>
          <div class="rule"></div>
          {#if order.discount > 0}
            <div class="flex justify-between pt-xs">
              <span class="label muted">Discount applied</span>
              <span class="label muted">&minus;{formatPrice(order.discount)}</span>
            </div>
          {/if}
          <div class="flex justify-between pt-xs">
            <span class="label">Total</span>
            <span class="label">{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>
    {/if}
  {/if}
</div>

<style>
  .order-card {
    border: 1px solid var(--color-rule);
    padding: var(--spacing-lg);
    max-width: 36rem;
  }
  .status-paid {
    color: var(--color-ink);
  }
</style>
