<script lang="ts">
  import PageHead from "#lib/components/PageHead.svelte";
  import PresetSource from "#lib/components/PresetSource.svelte";
  import {
    getPagePath,
    polymerLabel,
    polymerPage,
    POLYMERS,
  } from "#lib/pages.ts";
  import { polymers, polymersByFamily, type Polymer } from "#lib/polymers.ts";
  import { roundSignificant } from "#lib/utils/utils.ts";

  // Numeric, so that PI-7 comes before PI-20
  const bySymbol = (a: Polymer, b: Polymer) =>
    a.symbol.localeCompare(b.symbol, "en", { numeric: true }) ||
    a.temperature - b.temperature;
</script>

<PageHead page={POLYMERS} />

<div class="container">
  <h1 class="h2">Polymers with preset parameters</h1>
  <p>
    The predictor comes with parameters for {polymers.length} polymer melts, based
    on
    <PresetSource />. Select one to predict the modulus of its networks.
  </p>

  {#each polymersByFamily() as [family, members]}
    <h2 class="h5 mt-4">{family}</h2>
    <div class="table-responsive">
      <table class="table table-sm">
        <thead>
          <tr>
            <th scope="col">Polymer</th>
            <th scope="col">Name</th>
            <th scope="col">T [K]</th>
            <th scope="col">Density [g/cm³]</th>
            <th scope="col">Plateau modulus [MPa]</th>
          </tr>
        </thead>
        <tbody>
          {#each [...members].sort(bySymbol) as p}
            <tr>
              <th scope="row">
                <a href={getPagePath(polymerPage(p))}>{polymerLabel(p)}</a>
              </th>
              <td>{p.fullName}</td>
              <td>{p.temperature}</td>
              <!-- presets are in kg/cm³ -->
              <td>{roundSignificant(p.density * 1000)}</td>
              <td>{p.plateau_modulus}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/each}
</div>

<style>
  /* Align the columns across the tables of all families */
  table {
    table-layout: fixed;
    min-width: 42rem;
  }
  th:nth-child(2) {
    width: 32%;
  }
</style>
