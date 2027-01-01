<script lang="ts">
  import { goto } from "$app/navigation";
  import PageHead from "#lib/components/PageHead.svelte";
  import { getPagePath, polymerPage } from "#lib/pages.ts";
  import type { Polymer } from "#lib/polymers.ts";
  import Predictor from "#lib/Predictor.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // The component stays mounted, and with it the other inputs
  function showPolymer(polymer: Polymer) {
    goto(getPagePath(polymerPage(polymer)), { replace: true, reset: false });
  }
</script>

<PageHead page={data.page} />
<Predictor polymer={data.page.polymer} onPolymerSelect={showPolymer} />
