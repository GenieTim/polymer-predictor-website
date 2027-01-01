import { resolve } from "$app/paths";
import type { Path } from "$app/types";
import { polymers, type Polymer } from "./polymers";

/** Where the site is published; canonical URLs always point here. */
export const SITE_URL = "https://genietim.github.io/polymer-predictor-website/";
export const SITE_NAME = "Polymer Predictor";

export interface Page {
  /** Relative to the base path, without leading but with trailing slash; "" for home. */
  path: Path | "";
  title: string;
  description: string;
  /** Excluded from search engines and the sitemap if false. */
  indexed: boolean;
  /** Set on the predictor pages of a specific polymer. */
  polymer?: Polymer;
}

export const HOME: Page = {
  path: "",
  title: `${SITE_NAME} – Modulus of Polymer Networks, Computed in Your Browser`,
  description:
    "Free online tool to predict the equilibrium and dynamic modulus of cross-linked polymer networks with physics-based and machine learning models.",
  indexed: true,
};

export const PREDICTOR: Page = {
  path: "predictor/",
  title: `Predict the Modulus of a Polymer Network | ${SITE_NAME}`,
  description:
    "Predict the shear modulus of a polymer network from stoichiometry, conversion, functionality and chain length. Runs locally in your browser.",
  indexed: true,
};

export const POLYMERS: Page = {
  path: "polymers/",
  title: `Polymers with Preset Parameters | ${SITE_NAME}`,
  description: `Density and plateau modulus of ${polymers.length} polymers, from PDMS and polyisoprene to PEO, each with preset parameters to predict the modulus of its networks.`,
  indexed: true,
};

export const BENCHMARK: Page = {
  path: "benchmark/",
  title: `Benchmark | ${SITE_NAME}`,
  description: "Performance benchmark of the in-browser computations.",
  indexed: false,
};

/** False if there are presets of the same polymer at other temperatures. */
export function hasUniqueSymbol(polymer: Polymer): boolean {
  return !polymers.some(
    (p) => p.name !== polymer.name && p.symbol === polymer.symbol
  );
}

/** Name that is unique among the presets, e.g. "a-PP at 413 K". */
export function polymerLabel(polymer: Polymer): string {
  return hasUniqueSymbol(polymer)
    ? polymer.symbol
    : `${polymer.symbol} at ${polymer.temperature} K`;
}

export function polymerPage(polymer: Polymer): Page {
  const networks = `${polymer.symbol} (${polymer.fullName}) networks`;
  return {
    path: `predictor/${polymer.slug}/`,
    title: `Predict the modulus of ${networks} at ${polymer.temperature} K`,
    description: `Predict the equilibrium and dynamic modulus of cross-linked ${networks} online, with preset parameters at ${polymer.temperature} K. Free, runs in your browser.`,
    indexed: true,
    polymer,
  };
}

/** All pages, as they are prerendered. */
export const pages: Page[] = [
  HOME,
  PREDICTOR,
  POLYMERS,
  BENCHMARK,
  ...polymers.map(polymerPage),
];

/** Resolves a path relative to the base path, tolerating case and slashes. */
export function resolvePage(path: string): Page | undefined {
  const segments = path.toLowerCase().split("/").filter(Boolean);
  if (segments.at(-1) === "index.html") segments.pop();
  const normalized = segments.map((s) => `${s}/`).join("");
  return pages.find((p) => p.path === normalized);
}

export function canonicalUrl(page: Page): string {
  return SITE_URL + page.path;
}

/** Creates the link to a page, e.g. '/predictor/pdms/' */
export function getPagePath(page: Page): string {
  return resolve(page.path || "/");
}
