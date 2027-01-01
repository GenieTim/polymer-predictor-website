<script lang="ts">
  import { canonicalUrl, SITE_NAME, SITE_URL, type Page } from "../pages";
  import { structuredDataHtml } from "../structuredData";

  let { page }: { page: Page } = $props();

  let url = $derived(canonicalUrl(page));
</script>

<svelte:head>
  <title>{page.title}</title>
  <meta name="description" content={page.description} />
  {#if !page.indexed}
    <meta name="robots" content="noindex" />
  {/if}
  <link rel="canonical" href={url} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:title" content={page.title} />
  <meta property="og:description" content={page.description} />
  <meta property="og:url" content={url} />
  <meta property="og:image" content="{SITE_URL}icon-512.png" />
  <!-- Twitter falls back to the Open Graph tags for everything else -->
  <meta name="twitter:card" content="summary" />
  {@html structuredDataHtml(page)}
</svelte:head>
