<script lang="ts">
  import "./app.css";
  // Import Halfmoon CSS
  import "halfmoon/css/halfmoon.min.css";
  import { afterNavigate } from "$app/navigation";
  import { asset } from "$app/paths";
  import ThemeToggle from "#lib/components/ThemeToggle.svelte";
  import { getPagePath, HOME, POLYMERS, PREDICTOR } from "#lib/pages.ts";
  import { onMount, type Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();

  let isMenuOpen = $state(false);
  afterNavigate(() => {
    isMenuOpen = false;
  });

  // See app.html
  onMount(() => {
    document.documentElement.dataset.hydrated = "";
  });
</script>

<nav class="navbar navbar-expand-lg navbar-dark border-bottom border-light p-3">
  <div class="container-fluid">
    <a
      class="navbar-brand d-flex align-items-center gap-2"
      href={getPagePath(HOME)}
    >
      <img src={asset("icon.svg")} alt="" width="28" height="28" />
      <span>Polymer Predictor</span>
    </a>

    <button
      class="navbar-toggler"
      type="button"
      aria-controls="navbarNav"
      aria-expanded={isMenuOpen}
      aria-label="Toggle navigation"
      onclick={() => (isMenuOpen = !isMenuOpen)}
    >
      <span class="navbar-toggler-icon"></span>
    </button>

    <div
      class={["collapse", "navbar-collapse", { show: isMenuOpen }]}
      id="navbarNav"
    >
      <ul class="navbar-nav me-auto">
        <li class="nav-item">
          <a class="nav-link" href={getPagePath(HOME)}>Home</a>
        </li>
        <li class="nav-item">
          <a class="nav-link" href={getPagePath(PREDICTOR)}>Prediction</a>
        </li>
        <li class="nav-item">
          <a class="nav-link" href={getPagePath(POLYMERS)}>Polymers</a>
        </li>
      </ul>

      <ul class="navbar-nav">
        <ThemeToggle />
      </ul>
    </div>
  </div>
</nav>

<main class="container mt-4">
  {@render children()}
</main>
