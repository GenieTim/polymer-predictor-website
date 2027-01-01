<script lang="ts">
  import newGithubIssueUrl from "new-github-issue-url";
  import type { Snippet } from "svelte";

  interface Props {
    title: string;
    loading: boolean;
    dirty: boolean;
    loadingText?: string;
    emptyText?: string;
    hasResult: boolean;
    error?: string | null;
    id?: string;
    children: Snippet;
    /** Optional explanation of the method, shown when the info icon is toggled. */
    info?: Snippet;
    /** Optional footer (e.g. actions), rendered below the result. */
    footer?: Snippet;
  }

  let {
    title,
    loading,
    dirty,
    loadingText = "Computing...",
    emptyText = "Results will appear here.",
    hasResult,
    error = null,
    id,
    children,
    info,
    footer,
  }: Props = $props();

  let showInfo = $state(false);

  let errorUrl = $derived(
    newGithubIssueUrl({
      user: "GenieTim",
      repo: "polymer-predictor-website",
      title: `Error in ${title}`,
      body: `An error occurred:\n\n\`\`\`\n${error}\n\`\`\``,
    })
  );
</script>

<div {id} class:not-current={dirty} class="prediction">
  <div class="card">
    <div class="card-header">
      <div class="d-flex align-items-center gap-2">
        <h3 class="h5 card-title mb-0">{title}</h3>
        {#if info}
          <button
            type="button"
            class="info-toggle btn btn-link p-0"
            class:active={showInfo}
            aria-expanded={showInfo}
            aria-controls={id ? `${id}-info` : undefined}
            title={showInfo ? "Hide explanation" : `What is “${title}”?`}
            aria-label={`About ${title}`}
            onclick={() => (showInfo = !showInfo)}
          >
            <svg
              viewBox="0 0 16 16"
              width="1em"
              height="1em"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16"
              />
              <path
                d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533zM9 4.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0"
              />
            </svg>
          </button>
        {/if}
        {#if loading && hasResult}
          <small class="ms-auto text-muted badge badge-warning">Refining...</small>
        {/if}
      </div>
    </div>
    <div class="card-body">
      {#if info && showInfo}
        <div
          id={id ? `${id}-info` : undefined}
          class="info-panel alert alert-info small mb-3"
        >
          {@render info()}
        </div>
      {/if}
      {#if error}
        <div class="alert alert-danger">
          <i class="fas fa-exclamation-triangle"></i>
          <strong>Error:</strong>
          {error}
          <a href={errorUrl} class="btn btn-link">Report Issue</a>
        </div>
      {:else if loading && !hasResult}
        <p>{loadingText}</p>
      {:else if hasResult}
        {@render children()}
      {:else}
        <p>{emptyText}</p>
      {/if}
    </div>
    {#if footer}
      <div class="card-footer">
        {@render footer()}
      </div>
    {/if}
  </div>
</div>

<style>
  .not-current {
    opacity: 0.5;
    filter: grayscale(40%);
  }
  .info-toggle {
    line-height: 1;
    opacity: 0.6;
    text-decoration: none;
  }
  .info-toggle:hover,
  .info-toggle:focus-visible,
  .info-toggle.active {
    opacity: 1;
  }
  .info-panel :global(p:last-child) {
    margin-bottom: 0;
  }
</style>
