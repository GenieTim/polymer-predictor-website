import { error } from "@sveltejs/kit";
import { polymerPage, PREDICTOR } from "#lib/pages.ts";
import { findPolymerBySlug, polymers } from "#lib/polymers.ts";
import type { EntryGenerator, PageLoad } from "./$types";

export const entries: EntryGenerator = () => [
  {},
  ...polymers.map(({ slug }) => ({ slug })),
];

export const load: PageLoad = ({ params }) => {
  if (!params.slug) return { page: PREDICTOR };

  const polymer = findPolymerBySlug(params.slug);
  if (!polymer) error(404, "Unknown polymer");
  return { page: polymerPage(polymer) };
};
