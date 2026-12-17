<script lang="ts">
  import {
    Chart,
    Legend,
    LineController,
    LineElement,
    LogarithmicScale,
    PointElement,
    Title,
    Tooltip,
  } from "chart.js";
  import { onDestroy, untrack } from "svelte";
  import type { DynamicModulusPredictorOutput } from "../entity/PredictionOutput";
  import BaseResultCard from "./BaseResultCard.svelte";

  Chart.register(
    LogarithmicScale,
    PointElement,
    LineController,
    LineElement,
    Title,
    Tooltip,
    Legend
  );

  interface Props {
    result: DynamicModulusPredictorOutput | null;
    loading: boolean;
    dirty: boolean;
    error?: string | null;
  }

  let { result, loading, dirty, error = null }: Props = $props();

  /**
   * Langevin time ζ/k [ps] per polymer, obtained by mapping the model onto
   * MD simulations (Gusev & Bernhard 2024: ζ/k = 432 ps for PDMS Kuhn segments).
   */
  const KNOWN_LANGEVIN_TIMES_PS: Record<string, number> = { PDMS: 432 };

  // ζ/k in ps; null → reduced time units
  let langevinTimePs = $state<number | null>(null);
  // vertical correction factor (paper: 0.757 when mapping onto MD for PDMS)
  let stressFactor = $state(1);
  // axis limits; null → automatic
  let xMin = $state<number | null>(null);
  let xMax = $state<number | null>(null);
  let yMin = $state<number | null>(null);
  let yMax = $state<number | null>(null);

  let knownLangevinTime = $derived(
    result ? KNOWN_LANGEVIN_TIMES_PS[result.polymer_name] : undefined
  );

  // Pre-fill the time scale when a new result arrives for a polymer with a known estimate
  $effect(() => {
    const r = result;
    if (!r) return;
    untrack(() => {
      langevinTimePs = KNOWN_LANGEVIN_TIMES_PS[r.polymer_name] ?? null;
      stressFactor = 1;
      resetLimits();
    });
  });

  let hasPhysicalModulus = $derived(
    !!result && Number.isFinite(result.modulus_scale_mpa) && result.modulus_scale_mpa > 0
  );
  let hasPhysicalTime = $derived(langevinTimePs != null && langevinTimePs > 0);

  let xLabel = $derived(
    hasPhysicalTime ? "Angular frequency ω [rad/s]" : "Reduced frequency ω·ζ/k [–]"
  );
  let yLabel = $derived(
    hasPhysicalModulus ? "Modulus [MPa]" : "Reduced modulus G·V/(k_B T) [–]"
  );

  function toPoints(values: number[]) {
    if (!result) return [];
    const xFactor = hasPhysicalTime ? 1 / (langevinTimePs! * 1e-12) : 1;
    const yFactor = (hasPhysicalModulus ? result.modulus_scale_mpa : 1) * (stressFactor ?? 1);
    return values
      .map((v, i) => ({ x: result!.frequencies[i] * xFactor, y: v * yFactor }))
      .filter((p) => p.x > 0 && p.y > 0 && Number.isFinite(p.x) && Number.isFinite(p.y))
      .sort((a, b) => a.x - b.x);
  }

  // Changing ζ/k rescales the frequency axis, so manual x limits no longer apply
  function resetFrequencyLimits() {
    xMin = xMax = null;
  }

  function setLangevinTime(value: number | null) {
    langevinTimePs = value;
    resetFrequencyLimits();
  }

  let storageData = $derived(result ? toPoints(result.g_prime) : []);
  let lossData = $derived(result ? toPoints(result.g_double_prime) : []);

  const SUPERSCRIPT: Record<string, string> = {
    "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
    "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  };
  /** Label only the decades of a log axis, as 10ⁿ. */
  function decadeTick(value: number | string) {
    const exponent = Math.log10(Number(value));
    const rounded = Math.round(exponent);
    if (Math.abs(exponent - rounded) > 1e-6) return "";
    if (rounded === 0) return "1";
    return "10" + String(rounded).replace(/./g, (c) => SUPERSCRIPT[c] ?? c);
  }

  function resetLimits() {
    xMin = xMax = yMin = yMax = null;
  }

  let chartCanvas = $state<HTMLCanvasElement | undefined>();
  let chart: Chart | null = null;

  function setLimit(axis: { min?: number; max?: number }, min: number | null, max: number | null) {
    if (min != null && min > 0) axis.min = min;
    else delete axis.min;
    if (max != null && max > 0) axis.max = max;
    else delete axis.max;
  }

  $effect(() => {
    // dependencies
    const s = storageData;
    const l = lossData;
    const limits = [xMin, xMax, yMin, yMax];
    const labels = [xLabel, yLabel];
    if (!chartCanvas || !result) return;

    untrack(() => {
      if (!chart) {
        chart = new Chart(chartCanvas!, {
          type: "line",
          data: {
            datasets: [
              {
                label: "Storage modulus G′",
                data: [],
                backgroundColor: "#1f77b4",
                borderColor: "#1f77b4",
                pointRadius: 0,
                fill: false,
              },
              {
                label: "Loss modulus G″",
                data: [],
                backgroundColor: "#ff7f0e",
                borderColor: "#ff7f0e",
                pointRadius: 0,
                fill: false,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            interaction: { mode: "nearest", axis: "x", intersect: false },
            plugins: {
              tooltip: {
                callbacks: {
                  title: (items) =>
                    items.length ? `ω = ${Number(items[0].parsed.x).toExponential(2)}` : "",
                  label: (item) =>
                    `${item.dataset.label}: ${Number(item.parsed.y).toExponential(2)}`,
                },
              },
            },
            scales: {
              x: {
                type: "logarithmic",
                title: { display: true, text: "" },
                ticks: { callback: decadeTick, autoSkip: false, maxRotation: 0 },
              },
              y: {
                type: "logarithmic",
                title: { display: true, text: "" },
                ticks: { callback: decadeTick, autoSkip: false },
              },
            },
          },
        });
      }
      chart.data.datasets[0].data = s;
      chart.data.datasets[1].data = l;
      const scales = chart.options.scales as any;
      scales.x.title.text = labels[0];
      scales.y.title.text = labels[1];
      setLimit(scales.x, limits[0], limits[1]);
      setLimit(scales.y, limits[2], limits[3]);
      chart.update();
    });
  });

  // Chart must be re-created if the canvas is replaced (e.g. after an error/loading state)
  $effect(() => {
    if (!chartCanvas && chart) {
      chart.destroy();
      chart = null;
    }
  });

  onDestroy(() => chart?.destroy());
</script>

<BaseResultCard
  id="nma-results"
  title="Normal Mode Analysis"
  {loading}
  {dirty}
  {error}
  loadingText="Computing NMA..."
  emptyText="NMA result will appear here."
  hasResult={!!result}
>
  {#snippet info()}
    <p>
      The linear viscoelastic response of the generated network (without
      entanglements), modelled as beads connected by Gaussian springs that
      relax in a viscous medium. The storage (G′) and loss (G″) moduli follow
      from the eigenvalues of the network's connectivity matrix.
    </p>
    <p>
      <strong>Units.</strong> The model only knows the network topology, so it
      yields moduli in units of k<sub>B</sub>T/V and frequencies in units of
      the inverse Langevin time k/ζ.
    </p>
    <ul>
      <li>
        The modulus axis is converted to MPa using the polymer's temperature,
        density and bead mass. The paper found only a small additional
        correction (factor 0.757) for PDMS, which you can apply below.
      </li>
      <li>
        The time scale ζ/k is a free parameter of the model and has to be
        fitted to experiment or MD simulations. For PDMS, ζ/k ≈ 432 ps was
        obtained by mapping onto MD simulations and is pre-filled; for other
        polymers the frequency stays in reduced units unless you enter a value.
      </li>
    </ul>
    <p>
      Reference:
      <a href="https://doi.org/10.1021/acs.macromol.4c01429" target="_blank" rel="noopener"
        >Gusev &amp; Bernhard, Macromolecules (2024)</a
      >.
    </p>
  {/snippet}

  {#if result}
    <div class="row g-2 mb-3">
      <div class="col-sm-6">
        <label for="nma-langevin-time" class="form-label mb-1">
          Langevin time ζ/k [ps]
        </label>
        <div class="input-group">
          <input
            id="nma-langevin-time"
            type="number"
            class="form-control"
            bind:value={langevinTimePs}
            oninput={resetFrequencyLimits}
            min="0"
            step="any"
            placeholder="unknown – reduced units"
          />
          {#if langevinTimePs != null}
            <button
              type="button"
              class="btn btn-outline-secondary"
              title="Show frequency in reduced units"
              onclick={() => setLangevinTime(null)}>Clear</button
            >
          {:else if knownLangevinTime}
            <button
              type="button"
              class="btn btn-outline-secondary"
              onclick={() => setLangevinTime(knownLangevinTime!)}
              >Use {knownLangevinTime} ps</button
            >
          {/if}
        </div>
        <div class="form-text">
          {#if knownLangevinTime && langevinTimePs === knownLangevinTime}
            Estimate for {result.polymer_name} from MD (Gusev &amp; Bernhard 2024).
          {:else if !hasPhysicalTime && knownLangevinTime}
            Frequency is shown in reduced units.
          {:else if !hasPhysicalTime}
            Not known for {result.polymer_name}; enter a value to get ω in rad/s.
          {:else}
            Custom value.
          {/if}
        </div>
      </div>
      <div class="col-sm-6">
        <label for="nma-stress-factor" class="form-label mb-1">
          Modulus correction factor [–]
        </label>
        <input
          id="nma-stress-factor"
          type="number"
          class="form-control"
          bind:value={stressFactor}
          min="0"
          step="0.01"
        />
        <div class="form-text">
          {#if hasPhysicalModulus}
            k<sub>B</sub>T/V = {result.modulus_scale_mpa.toExponential(2)} MPa per mode
            is applied automatically.
          {:else}
            Modulus shown in reduced units.
          {/if}
        </div>
      </div>
    </div>

    <details class="mb-3">
      <summary class="small text-muted">Axis limits</summary>
      <div class="row g-2 mt-1">
        <div class="col-3">
          <label for="nma-xmin" class="form-label small mb-1">ω min</label>
          <input id="nma-xmin" type="number" class="form-control form-control-sm" bind:value={xMin} step="any" placeholder="auto" />
        </div>
        <div class="col-3">
          <label for="nma-xmax" class="form-label small mb-1">ω max</label>
          <input id="nma-xmax" type="number" class="form-control form-control-sm" bind:value={xMax} step="any" placeholder="auto" />
        </div>
        <div class="col-3">
          <label for="nma-ymin" class="form-label small mb-1">G min</label>
          <input id="nma-ymin" type="number" class="form-control form-control-sm" bind:value={yMin} step="any" placeholder="auto" />
        </div>
        <div class="col-3">
          <label for="nma-ymax" class="form-label small mb-1">G max</label>
          <input id="nma-ymax" type="number" class="form-control form-control-sm" bind:value={yMax} step="any" placeholder="auto" />
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-link px-0" onclick={resetLimits}>
        Reset to automatic
      </button>
    </details>

    <div class="chart-container">
      <canvas bind:this={chartCanvas}></canvas>
    </div>
  {/if}
</BaseResultCard>

<style>
  .chart-container {
    position: relative;
    height: 420px;
    width: 100%;
  }
  details summary {
    cursor: pointer;
  }
</style>
