<script lang="ts">
  import { getPagePath, polymerLabel, polymerPage, POLYMERS } from "../pages";
  import { KNOWN_LANGEVIN_TIMES_PS, polymers, type Polymer } from "../polymers";
  import { roundSignificant } from "../utils/utils";
  import PresetSource from "./PresetSource.svelte";

  interface Props {
    polymer: Polymer;
  }

  let { polymer }: Props = $props();

  let label = $derived(polymerLabel(polymer));
  let related = $derived(
    polymers.filter(
      (p) => p.family === polymer.family && p.name !== polymer.name
    )
  );
  let langevinTime = $derived(KNOWN_LANGEVIN_TIMES_PS[polymer.name]);
</script>

<section class="mt-5" aria-labelledby="polymer-info-heading">
  <h2 id="polymer-info-heading" class="h4">
    About the {label} preset
  </h2>
  <p>
    {polymer.symbol} stands for {polymer.fullName}.
    {polymer.note}
  </p>

  <div class="row">
    <div class="col-lg-6">
      <div class="table-responsive">
        <table class="table table-sm">
          <caption>
            Parameters of {label}, based on
            <PresetSource />
          </caption>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Temperature T</th>
              <td>{polymer.temperature} K</td>
            </tr>
            <tr>
              <th scope="row">Density ρ</th>
              <!-- presets are in kg/cm³ -->
              <td>{roundSignificant(polymer.density * 1000)} g/cm³</td>
            </tr>
            <tr>
              <th scope="row">Plateau modulus G<sub>e</sub>(1)</th>
              <td>{polymer.plateau_modulus} MPa</td>
            </tr>
            <tr>
              <th scope="row">Molar mass per bead</th>
              <td>{roundSignificant(polymer.bead_mass * 1000)} g/mol</td>
            </tr>
            <tr>
              <th scope="row">Mean squared bead distance ⟨b²⟩</th>
              <td>{roundSignificant(polymer.mean_squared_bead_distance)} nm²</td>
            </tr>
            <tr>
              <th scope="row">Entanglement sampling cutoff s<sub>c</sub></th>
              <td>
                {roundSignificant(polymer.entanglement_sampling_cutoff)} nm
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="col-lg-6">
      <h3 class="h5">What is predicted</h3>
      <ul>
        <li>
          The equilibrium shear modulus, split into phantom and entanglement
          contributions, and the soluble, dangling and backbone weight
          fractions. They are estimated in three ways: with a force-balance
          procedure on generated networks (ANT), with Miller–Macosko theory
          (MMT) and with a neural network.
        </li>
        <li>
          The storage modulus G′(ω), loss modulus G″(ω) and relaxation modulus
          G(t) from normal mode analysis, without entanglements.
          {#if langevinTime}
            For {polymer.symbol}, a Langevin time of {langevinTime} ps from molecular dynamics
            simulations is pre-filled to convert to physical frequencies and
            times.
          {:else}
            No Langevin time is preset for {polymer.symbol}, so frequencies and
            times are in reduced units unless you enter one.
          {/if}
        </li>
      </ul>
      {#if polymer.name === "PDMS"}
        <p>
          For PDMS, the neural network estimate uses one of three models trained
          specifically on PDMS networks, chosen by the length of the
          cross-linkers and whether there are monofunctional chains. The general
          model steps in if the solvent is extracted, or if long cross-linkers
          are functionalized discretely.
        </p>
      {:else}
        <p>
          For {polymer.symbol}, the neural network estimate comes from a general
          model shared by all polymers, which takes the polymer's
          parameters as inputs.
        </p>
      {/if}
    </div>
  </div>

  <p>
    {#if related.length}
      Related presets:
      {#each related as p, i}{i ? ", " : ""}<a href={getPagePath(polymerPage(p))}
          >{polymerLabel(p)}</a
        >{/each}.
    {/if}
    <a href={getPagePath(POLYMERS)}>All polymers</a>
  </p>
</section>
