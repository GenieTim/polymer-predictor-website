<script lang="ts">
  /**
   * Port of the legacy Django template (old.html) to Svelte.
   * Replaces server POST endpoints with local web‑worker predictors.
   */
  import Qty from "js-quantities";
  import { onMount, untrack } from "svelte";
  import { ANTResults, MMTResults, NMAResults, NNResults } from "./components";
  import FeatureWarning from "./components/FeatureWarning.svelte";
  import PolymerInfo from "./components/PolymerInfo.svelte";
  import { PredictionInput } from "./entity/PredictionInput";
  import {
    DynamicModulusPredictorOutput,
    ModulusPredictionOutput,
  } from "./entity/PredictionOutput";
  import { hasUniqueSymbol } from "./pages";
  import {
    DEFAULT_POLYMER_NAME,
    findPolymerByName,
    polymers,
    type Polymer,
  } from "./polymers";
  import { startWorkerPool } from "./workerApi";
  import { ANTPredictor } from "./worker_predictor/ant/ant_predictor";
  import { MMTPredictor } from "./worker_predictor/mmt/mmt_predictor";
  import { NMAPredictor } from "./worker_predictor/nma/nma_predictor";
  import { NNPredictor } from "./worker_predictor/nn/nn_predictor";

  interface Props {
    /** Set on the pages of specific polymers. */
    polymer?: Polymer;
    /** Should update `polymer` to the one the user selected. */
    onPolymerSelect: (polymer: Polymer) => void;
  }

  let { polymer, onPolymerSelect }: Props = $props();

  // Keeps the prerendered form disabled, since it only works once mounted
  let isInteractive = $state(false);
  onMount(() => {
    isInteractive = true;
    startWorkerPool();
  });

  // config
  const n_rep_ANT = 5;

  // Helper to ensure numbers comply with input step (e.g. 0.0001)
  function roundToStep(value: number, step = 0.0001) {
    // toFixed avoids floating point artifacts like 7.875800000000001
    const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
    return Number((Math.round(value / step) * step).toFixed(decimals));
  }

  function defaultChainWeights(polymer: Polymer) {
    return {
      bifunctional: roundToStep(30 * polymer.bead_mass),
      xlinks: roundToStep(polymer.bead_mass),
    };
  }

  // Selected polymer
  let selectedPolymer = $derived(
    polymer ?? findPolymerByName(DEFAULT_POLYMER_NAME)!
  );

  // ---- Network parameter inputs (user editable) ----
  let stoichiometric_imbalance = $state(1.0); // r
  let crosslink_functionality = $state(4); // f
  let crosslink_conversion = $state(0.95); // p (will be clamped by reactive min/max)
  let b2_molar_fraction = $state(1.0); // b2

  // Molecular weights (user editable, converted to bead counts) - rounded to step
  const initialWeights = untrack(() => defaultChainWeights(selectedPolymer));
  let mw_bifunctional = $state(initialWeights.bifunctional);
  let mw_monofunctional = $state(0); // already valid
  let mw_xlinks = $state(initialWeights.xlinks);
  let mw_zerofunctional = 0; // hidden

  // Additional synthesis parameters (booleans)
  let extract_solvent_before_measurement = $state(false);
  let disable_primary_loops = $state(false);
  let disable_secondary_loops = $state(false);
  let functionalize_discrete = $state(false);

  // Metadata
  let description = $state("");

  // Derived chain counts from b2 fraction
  const TOTAL_CHAINS = 25000;
  function computeChainNumbers(b2: number) {
    if (b2 <= 0)
      return {
        n_bifunctional_chains: 0,
        n_monofunctional_chains: TOTAL_CHAINS,
      };
    const n_bifunctional_chains = Math.round((b2 * TOTAL_CHAINS) / (2 - b2));
    const n_monofunctional_chains = TOTAL_CHAINS - n_bifunctional_chains;
    return { n_bifunctional_chains, n_monofunctional_chains };
  }
  const n_zerofunctional_chains = 0; // hidden & fixed

  // Reactive min/max for crosslink conversion p (computed from other parameters)
  let pMin = $derived.by(() => {
    // p_gel = sqrt( 1 / (r*(f-1)*b2) )
    const denom =
      stoichiometric_imbalance *
      (crosslink_functionality - 1) *
      b2_molar_fraction;
    let pgel = denom > 0 ? Math.sqrt(1 / denom) : 1;
    if (!isFinite(pgel)) pgel = 1;
    return clamp(toStep(pgel, 0.01, "up"), 0, 1);
  });

  let pMax = $derived.by(() => {
    // p_max logic from legacy JS:
    const max_possible_bonds =
      n_bifunctional_chains * 2 + n_monofunctional_chains;
    const n_xlinks =
      (max_possible_bonds * stoichiometric_imbalance) / crosslink_functionality;
    const p_max_calc =
      n_xlinks > 0
        ? max_possible_bonds / (n_xlinks * crosslink_functionality)
        : 1;
    return clamp(toStep(Math.min(1, p_max_calc), 0.01, "down"), 0, 1);
  });

  function toStep(value: number, step: number, dir: "up" | "down") {
    // Snap away float noise first (e.g. 0.95/0.01 = 95.00000000000001),
    // otherwise ceil/floor land one step off.
    const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
    const q = Number((value / step).toFixed(8));
    const steps = dir === "up" ? Math.ceil(q) : Math.floor(q);
    return Number((steps * step).toFixed(decimals));
  }
  function clamp(v: number, min: number, max: number) {
    return Math.min(Math.max(v, min), max);
  }

  // Form dirtiness / stale results marker
  let dirty = $state(false);
  function markDirty() {
    dirty = true;
  }

  // Predictor instances (lazily created on first run to avoid spawning workers unnecessarily)
  let antPredictor: ANTPredictor | null = null;
  let mmtPredictor: MMTPredictor | null = null;
  let nmaPredictor: NMAPredictor | null = null;
  let nnPredictor: NNPredictor | null = null;

  // Results & loading flags
  let antSamples: ModulusPredictionOutput[] = $state([]);
  let antLoading = $state(false);
  let antError = $state<string | null>(null);
  let mmtResult: ModulusPredictionOutput | null = $state(null);
  let mmtLoading = $state(false);
  let mmtError = $state<string | null>(null);
  let nmaResult: DynamicModulusPredictorOutput | null = $state(null);
  let nmaLoading = $state(false);
  let nmaError = $state<string | null>(null);
  let nnResult: ModulusPredictionOutput | null = $state(null);
  let nnLoading = $state(false);
  let nnError = $state<string | null>(null);

  // Incremented on every Predict; samples of older runs are discarded
  let antRun = 0;

  // Progress tracking
  let progressValue = $state(0);
  let isAnyLoading = $derived(antLoading || mmtLoading || nmaLoading || nnLoading);

  let predictionInput: PredictionInput = $derived.by(() => {
    // Build quantity helper
    const q = (value: number, unit: string): Qty => Qty(value, unit);
    return new PredictionInput({
      stoichiometric_imbalance,
      crosslink_conversion,
      crosslink_functionality,
      extract_solvent_before_measurement,
      disable_primary_loops,
      disable_secondary_loops,
      functionalize_discrete,
      n_zerofunctional_chains,
      n_monofunctional_chains,
      n_bifunctional_chains,
      n_beads_zerofunctional,
      n_beads_monofunctional,
      n_beads_bifunctional,
      n_beads_xlinks,
      temperature: q(selectedPolymer.temperature, "tempK"),
      density: q(selectedPolymer.density, "kg/cm^3"),
      bead_mass: q(selectedPolymer.bead_mass, "kg/mol"),
      mean_squared_bead_distance: q(
        selectedPolymer.mean_squared_bead_distance,
        "nm^2"
      ),
      plateau_modulus: q(selectedPolymer.plateau_modulus, "MPa"),
      entanglement_sampling_cutoff: q(
        selectedPolymer.entanglement_sampling_cutoff,
        "nm"
      ),
      description,
      polymer_name: selectedPolymer.name,
    });
  });

  async function runMMT(input: PredictionInput) {
    mmtLoading = true;
    mmtResult = null;
    mmtError = null;
    mmtPredictor ||= new MMTPredictor();
    try {
      mmtResult = await mmtPredictor.predict(input);
      if (mmtResult.hasOwnProperty("error")) {
        mmtError = `Prediction failed: ${(mmtResult as any).error}`;
        mmtResult = null;
        console.error("Error occurred while predicting MMT result:", mmtResult);
      }
    } catch (error) {
      mmtError =
        error instanceof Error ? error.message : "An unexpected error occurred";
      console.error("Error occurred while predicting MMT result:", error);
    } finally {
      mmtLoading = false;
      incrementProgress();
    }
  }

  async function runNMA(input: PredictionInput) {
    nmaLoading = true;
    nmaResult = null;
    nmaError = null;
    nmaPredictor ||= new NMAPredictor();
    try {
      nmaResult = await nmaPredictor.predict(input);
      if (nmaResult.hasOwnProperty("error")) {
        nmaError = `Prediction failed: ${(nmaResult as any).error}`;
        nmaResult = null;
        console.error("Error occurred while predicting NMA result:", nmaResult);
      }
    } catch (error) {
      nmaError =
        error instanceof Error ? error.message : "An unexpected error occurred";
      console.error("Error occurred while predicting NMA result:", error);
    } finally {
      nmaLoading = false;
      incrementProgress();
    }
  }

  async function runNN(input: PredictionInput) {
    nnLoading = true;
    nnResult = null;
    nnError = null;
    nnPredictor ||= new NNPredictor();
    try {
      nnResult = await nnPredictor.predict(input);
      if (nnResult.hasOwnProperty("error")) {
        nnError = `Prediction failed: ${(nnResult as any).error}`;
        nnResult = null;
        console.error("Error occurred while predicting NN result:", nnResult);
      }
    } catch (error) {
      nnError =
        error instanceof Error ? error.message : "An unexpected error occurred";
      console.error("Error occurred while predicting NN result:", error);
    } finally {
      nnLoading = false;
      incrementProgress();
    }
  }

  async function runANTSample(input: PredictionInput) {
    antPredictor ||= new ANTPredictor();
    const run = antRun;
    try {
      const sample = await antPredictor.predict(input);
      if (run !== antRun) return;
      if (sample.hasOwnProperty("error")) {
        console.error("Error occurred while predicting ANT sample:", sample);
        throw new Error(`ANT prediction failed: ${(sample as any).error}`);
      } else {
        // Use functional update to avoid race conditions with concurrent samples
        antSamples = [...antSamples, sample];
      }
    } catch (error) {
      if (run !== antRun) return;
      console.error("Error occurred while predicting ANT sample:", error);
      throw error; // Re-throw to be caught by caller
    }
  }

  async function runMultipleANTSamples(input: PredictionInput) {
    antLoading = true;
    antError = null;
    const run = antRun;

    try {
      // Run multiple samples in parallel
      const promises = Array.from({ length: n_rep_ANT }, () =>
        runANTSample(input).finally(() => {
          if (run === antRun) incrementProgress();
        })
      );
      await Promise.all(promises);
    } catch (error) {
      if (run !== antRun) return;
      antError =
        error instanceof Error ? error.message : "An unexpected error occurred";
      console.error(
        "Error occurred while running multiple ANT samples:",
        error
      );
    } finally {
      if (run === antRun) antLoading = false;
    }
  }

  function incrementProgress() {
    const total = 3 + n_rep_ANT; // ANT, MMT, NMA, NN

    progressValue += Math.round((1 / total) * 100);
  }

  async function onSubmit(ev: Event) {
    ev.preventDefault();
    dirty = false;

    // Clear previous errors
    antError = null;
    mmtError = null;
    nmaError = null;
    nnError = null;

    // Reset progress
    progressValue = 0;
    antRun++;
    antSamples = [];
    mmtResult = null;
    nmaResult = null;
    nnResult = null;

    let promises = [
      runMMT(predictionInput),
      runMultipleANTSamples(predictionInput),
      runNMA(predictionInput),
      runNN(predictionInput),
    ];
    // Launch all predictors in parallel
    await Promise.all(promises);
  }

  async function refineANT() {
    if (dirty) return; // avoid refining outdated input

    // Set loading state for progress tracking
    const run = antRun;
    antError = null;
    antLoading = true;
    progressValue = 0; // Reset progress for single refinement

    try {
      await runANTSample(predictionInput);
    } catch (error) {
      antError =
        error instanceof Error ? error.message : "An unexpected error occurred";
    } finally {
      if (run === antRun) {
        antLoading = false;
        progressValue = 100; // Complete the progress for single operation
      }
    }
  }

  function format2(v?: number) {
    return v == null || !isFinite(v) ? "-" : v.toFixed(2);
  }

  let { n_bifunctional_chains, n_monofunctional_chains } = $derived(
    computeChainNumbers(b2_molar_fraction)
  );
  // Adjust crosslink functionality max based on n_beads_xlinks (legacy behavior)
  let bead_mass = $derived(selectedPolymer.bead_mass);
  let n_beads_xlinks = $derived(Math.max(1, Math.round(mw_xlinks / bead_mass)));
  let max_crosslink_functionality = $derived(Math.max(6, n_beads_xlinks * 6));
  $effect(() => {
    crosslink_functionality = Math.min(
      crosslink_functionality,
      max_crosslink_functionality
    );
  });
  
  // Clamp crosslink_conversion when pMin/pMax change
  $effect(() => {
    crosslink_conversion = roundToStep(
      clamp(crosslink_conversion, pMin, pMax),
      0.01
    );
  });
  
  // Convert molecular weights to bead numbers
  let n_beads_bifunctional = $derived(Math.round(mw_bifunctional / bead_mass));
  let n_beads_monofunctional = $derived(
    n_monofunctional_chains > 0 ? Math.round(mw_monofunctional / bead_mass) : 0
  );
  let n_beads_zerofunctional = $derived(
    Math.round(mw_zerofunctional / bead_mass)
  );

  // Chains need at least one bead to be simulated. Raise the visible inputs,
  // so that the prediction matches what the form shows. Called on change
  // rather than on input, to not interfere with typing.
  function ensureMinimumChainWeights() {
    if (n_bifunctional_chains > 0 && n_beads_bifunctional < 1) {
      mw_bifunctional = roundToStep(bead_mass);
    }
    if (n_monofunctional_chains > 0 && n_beads_monofunctional < 1) {
      mw_monofunctional = roundToStep(bead_mass);
    }
  }

  // The polymer changes with the URL, by selection, links or the back button
  let previousPolymer = untrack(() => selectedPolymer);
  $effect.pre(() => {
    if (selectedPolymer === previousPolymer) return;
    previousPolymer = selectedPolymer;
    untrack(() => {
      markDirty();
      /* update dependent defaults */
      const weights = defaultChainWeights(selectedPolymer);
      mw_bifunctional = weights.bifunctional;
      mw_xlinks = weights.xlinks;
      ensureMinimumChainWeights();
    });
  });
</script>

<div class="container">
  <h1 class="h2 mb-3">
    {#if !polymer}
      Predict the modulus of a polymer network
    {:else if hasUniqueSymbol(selectedPolymer)}
      Predict the modulus of {selectedPolymer.symbol} networks
    {:else}
      Predict the modulus of {selectedPolymer.symbol} networks at {selectedPolymer.temperature}&nbsp;K
    {/if}
  </h1>

  <FeatureWarning />

  <div class="row">
    <div class="column col-sm-6 mb-4">
      <h2>Input</h2>
      <form onsubmit={onSubmit} id="prediction-form">
        <fieldset disabled={!isInteractive}>
          <section>
            <h3>Polymer Properties</h3>
            <label
              >Polymer
              <select
                value={selectedPolymer.name}
                class="form-select"
                onchange={(ev) =>
                  onPolymerSelect(findPolymerByName(ev.currentTarget.value)!)}
              >
                {#each polymers as p}
                  <option value={p.name}>{p.name}</option>
                {/each}
              </select>
            </label>

            <details>
              <summary>Details</summary>
              <div class="row g-2 mt-2">
                <div class="col-6">
                  <label class="w-100"
                    >T [K]
                    <input
                      class="form-control"
                      value={selectedPolymer.temperature}
                      readonly
                      title="Temperature in Kelvin"
                    />
                  </label>
                </div>
                <div class="col-6">
                  <label class="w-100"
                    >ρ [kg/cm³]
                    <input
                      class="form-control"
                      value={selectedPolymer.density}
                      readonly
                      title="Polymer density"
                    />
                  </label>
                </div>
                <div class="col-6">
                  <label class="w-100"
                    >G<sub>e</sub>(1) [MPa]
                    <input
                      class="form-control"
                      value={selectedPolymer.plateau_modulus}
                      readonly
                      title="Plateau modulus - elastic modulus in the entangled regime"
                    />
                  </label>
                </div>
                <div class="col-6">
                  <label class="w-100"
                    >M<sub>w</sub> [kg/mol]
                    <input
                      class="form-control"
                      value={selectedPolymer.bead_mass}
                      readonly
                      title="Molecular weight per bead"
                    />
                  </label>
                </div>
                <div class="col-6">
                  <label class="w-100"
                    >⟨b²⟩ [nm²]
                    <input
                      class="form-control"
                      value={selectedPolymer.mean_squared_bead_distance}
                      readonly
                      title="Mean squared end-to-end distance between beads"
                    />
                  </label>
                </div>
                <div class="col-6">
                  <label class="w-100"
                    >s<sub>c</sub> [nm]
                    <input
                      class="form-control"
                      value={selectedPolymer.entanglement_sampling_cutoff}
                      readonly
                      title="Entanglement sampling cutoff distance"
                    />
                  </label>
                </div>
              </div>
            </details>
          </section>

          <hr />

          <section>
            <h3>Network Parameters</h3>
            <label class="w-100"
              >Stoichiometric imbalance (r)
              <input
                type="number"
                step="0.01"
                min="0.5"
                max="2"
                bind:value={stoichiometric_imbalance}
                class="form-control"
                oninput={markDirty}
                title="Ratio of functional groups in the reaction mixture"
              />
            </label>
            <label class="w-100"
              >Cross-link functionality (f) (≤ {max_crosslink_functionality})
              <input
                type="number"
                min="3"
                max={max_crosslink_functionality}
                bind:value={crosslink_functionality}
                class="form-control"
                oninput={markDirty}
                title="Number of reactive sites per cross-linking molecule"
              />
            </label>
            <label class="w-100"
              >Cross-link conversion (p) [{format2(pMin)} – {format2(pMax)}]
              <input
                type="number"
                step="0.01"
                min={format2(pMin)}
                max={format2(pMax)}
                bind:value={crosslink_conversion}
                class="form-control"
                oninput={markDirty}
                title="Fraction of functional groups that have reacted"
              />
            </label>
            <label class="w-100"
              >b<sub>2</sub> molar fraction
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                bind:value={b2_molar_fraction}
                class="form-control"
                oninput={markDirty}
                onchange={ensureMinimumChainWeights}
                title="Molar fraction of bifunctional chains in the polymer mixture"
              />
            </label>
            <label class="w-100"
              >M<sub>w</sub><sup>B<sub>2</sub></sup> [kg/mol]
              <input
                type="number"
                step="any"
                min="0"
                bind:value={mw_bifunctional}
                class="form-control"
                oninput={markDirty}
                onchange={ensureMinimumChainWeights}
                title="Molecular weight of bifunctional chains; at least one bead if there are any"
              />
            </label>
            <label class="w-100"
              >M<sub>w</sub><sup>B<sub>1</sub></sup> [kg/mol]
              <input
                type="number"
                step="any"
                min="0"
                bind:value={mw_monofunctional}
                class="form-control"
                oninput={markDirty}
                onchange={ensureMinimumChainWeights}
                title="Molecular weight of monofunctional chains; at least one bead if there are any"
              />
            </label>
            <label class="w-100"
              >M<sub>w</sub><sup>X</sup> [kg/mol]
              <input
                type="number"
                step="any"
                min="0.1"
                bind:value={mw_xlinks}
                class="form-control"
                oninput={markDirty}
                title="Molecular weight of cross-linking molecules"
              />
            </label>
          </section>

          <hr />

          <section>
            <h3>Additional Synthesis Parameters</h3>
            <label class="form-check d-block">
              <input
                type="checkbox"
                class="form-check-input"
                bind:checked={extract_solvent_before_measurement}
                onchange={markDirty}
              />
              Extract solvent before measurement
            </label>
            <label class="form-check d-block">
              <input
                type="checkbox"
                class="form-check-input"
                bind:checked={disable_primary_loops}
                onchange={markDirty}
              />
              Disable primary loops
            </label>
            <label class="form-check d-block">
              <input
                type="checkbox"
                class="form-check-input"
                bind:checked={disable_secondary_loops}
                onchange={markDirty}
              />
              Disable secondary loops
            </label>
            <label class="form-check d-block">
              <input
                type="checkbox"
                class="form-check-input"
                bind:checked={functionalize_discrete}
                onchange={markDirty}
              />
              Functionalize discrete
            </label>
          </section>

          <hr />

          <section>
            <label class="w-100"
              >Description
              <textarea
                rows="3"
                class="form-control"
                bind:value={description}
                oninput={markDirty}
                placeholder="Optional description"
              ></textarea>
            </label>
          </section>

          <hr />
          <div class="d-flex align-items-center gap-2">
            <button type="submit" class="btn btn-primary btn-lg">Predict</button>
          </div>
        </fieldset>
      </form>
    </div>

    <div class="column col-12 col-sm-6">
      <h2>Prediction</h2>

      <!-- Progress Bar -->
      {#if isAnyLoading}
        <div
          class="progress mb-3"
          role="progressbar"
          aria-label="Prediction progress"
          aria-valuenow={progressValue}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="progress-bar" style="width: {progressValue}%"></div>
        </div>
        <p class="text-muted small mb-3">
          Running predictions... {progressValue}% complete
        </p>
      {/if}

      <p>
        Choose parameters and click on "Predict". Results are computed locally
        in your browser.
      </p>
      <p class="text-muted">
        Predictions are model-based; validate critical decisions independently.
      </p>

      <div
        id="prediction-output"
        class="prediction-cards d-flex flex-column gap-3"
      >
        <!-- ANT Results -->
        <ANTResults
          samples={antSamples}
          loading={antLoading}
          {dirty}
          error={antError}
          onRefine={refineANT}
        />

        <!-- MMT Results -->
        <MMTResults
          result={mmtResult}
          loading={mmtLoading}
          {dirty}
          error={mmtError}
          {predictionInput}
        />

        <!-- Neural Network Results -->
        <NNResults
          result={nnResult}
          loading={nnLoading}
          {dirty}
          error={nnError}
        />

        <!-- NMA (Dynamic Modulus) Results -->
        <NMAResults
          result={nmaResult}
          loading={nmaLoading}
          {dirty}
          error={nmaError}
        />
      </div>
    </div>
  </div>

  {#if polymer}
    <PolymerInfo {polymer} />
  {/if}
</div>

<style>
  details summary {
    cursor: pointer;
  }
  form h3 {
    margin-top: 1.5rem;
  }
</style>
