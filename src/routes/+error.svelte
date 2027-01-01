<script lang="ts">
  import { page } from "$app/state";
  import NotFound from "#lib/NotFound.svelte";
  import { SITE_NAME } from "#lib/pages.ts";

  let isNotFound = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{isNotFound ? "Page Not Found" : "Error"} | {SITE_NAME}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

{#if isNotFound}
  <NotFound />
{:else}
  <h1>Something went wrong</h1>
  <p>This page could not be loaded. Please reload it to try again.</p>
{/if}
