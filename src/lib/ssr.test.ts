// @vitest-environment node
import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Benchmark from "../routes/benchmark/+page.svelte";
import Home from "../routes/+page.svelte";
import PolymerList from "../routes/polymers/+page.svelte";
import PredictorPage from "../routes/predictor/[[slug]]/+page.svelte";
import { entries, load } from "../routes/predictor/[[slug]]/+page";
import { BENCHMARK, canonicalUrl, HOME, pages, POLYMERS, type Page } from "./pages";

const components = new Map<Page, Component<any>>([
  [HOME, Home],
  [POLYMERS, PolymerList],
  [BENCHMARK, Benchmark],
]);

async function renderPath(path: string) {
  const page = pages.find((p) => p.path === path)!;
  const PageComponent = components.get(page);
  if (PageComponent) return render(PageComponent);

  const slug = path.split("/")[1] || undefined;
  const data = await load({ params: { slug } } as Parameters<typeof load>[0]);
  return render(PredictorPage, { props: { data, params: { slug } } as any });
}

describe("server-side rendering", () => {
  it.each(pages.map((page) => page.path))("renders /%s", async (path) => {
    const page = pages.find((p) => p.path === path)!;
    const { body, head } = await renderPath(path);
    expect(body.match(/<h1[ >]/g)).toHaveLength(1);
    expect(body).not.toMatch(/undefined|NaN/);
    expect(head).toContain(`<link rel="canonical" href="${canonicalUrl(page)}"`);
  });

  it("prerenders all predictor pages", async () => {
    const paths = (await entries()).map(({ slug }) =>
      slug ? `predictor/${slug}/` : "predictor/"
    );
    expect(paths.sort()).toEqual(
      pages.map((p) => p.path).filter((p) => p.startsWith("predictor/")).sort()
    );
  });

  it("fills in the chain weights of the polymer", async () => {
    expect((await renderPath("predictor/pdms/")).body).toContain('value="7.8758"');
  });

  it("disables the form until the component is mounted", async () => {
    expect((await renderPath("predictor/")).body).toMatch(/<fieldset[^>]* disabled/);
  });
});
