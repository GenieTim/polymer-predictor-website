<script lang="ts">
  import FeatureWarning from "#lib/components/FeatureWarning.svelte";
  import PageHead from "#lib/components/PageHead.svelte";
  import {
    getPagePath,
    HOME,
    polymerLabel,
    polymerPage,
    POLYMERS,
    PREDICTOR,
  } from "#lib/pages.ts";
  import { findPolymerBySlug, polymers } from "#lib/polymers.ts";

  const predictorLink = getPagePath(PREDICTOR);
  const popularPolymers = ["pdms", "cis-pi", "pi-7", "cis-pbd", "sbr", "pib", "peo"]
    .map(findPolymerBySlug)
    .filter((p) => p !== undefined);
</script>

<PageHead page={HOME} />

<div class="container-fluid">
  <!-- Hero Section -->
  <div class="row">
    <div class="col-lg-8">
      <div class="card">
        <div class="card-body">
          <h1 class="card-title">
            Predict the modulus of cross-linked polymer networks
          </h1>
          <p class="card-text lead">
            Polymer Predictor estimates the equilibrium and dynamic modulus of a
            polymer network from its composition and cross-link conversion, with
            physics-based and machine learning models.
          </p>

          <a href={predictorLink} class="btn btn-primary btn-lg">
            <i class="fas fa-chart-line"></i>
            Start Predictions
          </a>

          <p class="card-text mt-3">
            Free to use, without registration. All predictions are computed in
            your browser.
          </p>
        </div>
      </div>
    </div>

    <div class="col-lg-4">
      <div class="card">
        <div class="card-header">
          <h2 class="h5 mb-0">Key Features</h2>
        </div>
        <div class="card-body">
          <ul class="list-group list-group-flush">
            <li class="list-group-item d-flex align-items-center">
              <i class="fas fa-brain text-primary me-2"></i>
              Neural Network Predictions
            </li>
            <li class="list-group-item d-flex align-items-center">
              <i class="fas fa-chart-bar text-success me-2"></i>
              <a
                href="https://doi.org/10.1021/acs.macromol.3c02544"
                class="text-decoration-none"
              >
                MMT Property Analysis
              </a>
            </li>
            <li class="list-group-item d-flex align-items-center">
              <i class="fas fa-balance-scale text-info me-2"></i>
              <a
                href="https://doi.org/10.1021/acspolymersau.5c00036"
                class="text-decoration-none"
              >
                Force Balance Procedure
              </a>
            </li>
            <li class="list-group-item d-flex align-items-center">
              <i class="fas fa-wave-square text-warning me-2"></i>
              <a
                href="https://doi.org/10.1021/acs.macromol.4c01429"
                class="text-decoration-none"
              >
                Normal Mode Analysis
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>

  <!-- Feature Warning Section -->
  <FeatureWarning />

  <!-- About Section -->
  <div class="row mt-4">
    <div class="col-12">
      <div class="card">
        <div class="card-header">
          <h2 class="mb-0">About Polymer Predictor</h2>
        </div>
        <div class="card-body">
          <p class="card-text">
            Polymer Predictor is made for researchers and industry professionals
            who want to estimate how the composition of a polymer network affects
            its modulus before synthesizing it. It compares several models: a
            force-balance procedure on computer-generated networks,
            Miller–Macosko theory (MMT) and neural networks for the equilibrium
            modulus and the soluble and dangling fractions, and normal mode
            analysis for the storage, loss and relaxation modulus.
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Polymers Section -->
  <div class="row mt-4">
    <div class="col-12">
      <div class="card">
        <div class="card-header">
          <h2 class="h3 mb-0">Polymers</h2>
        </div>
        <div class="card-body">
          <p class="card-text">
            Start with the preset parameters of a common polymer, or see
            <a href={getPagePath(POLYMERS)}
              >all {polymers.length} polymer presets</a
            >.
          </p>
          <ul class="mb-0">
            {#each popularPolymers as p}
              <li>
                <a href={getPagePath(polymerPage(p))}>{polymerLabel(p)}</a>
                ({p.fullName})
              </li>
            {/each}
          </ul>
        </div>
      </div>
    </div>
  </div>

  <!-- Explanation & Contact Section -->
  <div class="row mt-4">
    <div class="col-lg-6">
      <div class="card h-100">
        <div class="card-header">
          <h2 class="h3 mb-0">How It Works</h2>
        </div>
        <div class="card-body">
          <p class="card-text">
            This tool utilizes a WebAssembly version of the
            <a
              href="https://github.com/GenieTim/pylimer-tools"
              class="text-decoration-none"
              title="GitHub Repository of pylimer-tools"
            >
              pylimer-tools
            </a>
            library, enabling fast and efficient execution of polymer property predictions
            directly in your browser.
          </p>

          <div class="alert alert-warning" role="alert">
            <h3 class="h6 alert-heading">
              <i class="fas fa-exclamation-triangle"></i>
              Important Notes
            </h3>
            <ul class="mb-0">
              <li>Requires a modern browser with WebAssembly support</li>
              <li>All computations run locally - no data sent to servers</li>
              <li>Ensures complete privacy and data security</li>
              <li>No automatic error reporting or usage analytics</li>
            </ul>
          </div>

          <p class="card-text">
            <small class="text-muted">
              Please consider providing feedback or contributing to the
              <a
                href="https://github.com/GenieTim/polymer-predictor-website"
                class="text-decoration-none"
                title="GitHub Repository of polymer-predictor-website"
                >polymer-predictor-website</a
              >
              repository to help improve the tool.
            </small>
          </p>
        </div>
      </div>
    </div>

    <div class="col-lg-6">
      <div class="card">
        <div class="card-header">
          <h2 class="h3 mb-0">Contact & Support</h2>
        </div>
        <div class="card-body">
          <p class="card-text">
            Have questions or need assistance (again, we don't get automatic
            error reports)? We're here to help! Reach out to us at
            <a
              href="mailto:support@bernhard-webstudio.ch"
              class="text-decoration-none"
              title="Email Support"
            >
              <i class="fas fa-envelope"></i>
              support@bernhard-webstudio.ch
            </a>
            or open an issue on the
            <a
              href="https://github.com/GenieTim/polymer-predictor-website"
              class="text-decoration-none"
              title="GitHub Repository of polymer-predictor-website"
              >GitHub repository</a
            > of this site.
          </p>
        </div>
      </div>
    </div>
  </div>
</div>
