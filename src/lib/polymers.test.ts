import { describe, expect, it } from "vitest";
import { pages, resolvePage } from "./pages";
import metadata from "./polymer-metadata.json";
import presets from "./polymer-presets.json";
import { polymers } from "./polymers";

function expectUnique(values: string[]) {
  expect(values.filter((v, i) => values.indexOf(v) !== i)).toEqual([]);
}

describe("polymer metadata", () => {
  it("covers exactly the presets", () => {
    expect(Object.keys(metadata).sort()).toEqual(Object.keys(presets).sort());
  });

  it("has unique and URL-safe slugs", () => {
    expectUnique(polymers.map((p) => p.slug));
    for (const { slug } of polymers) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });
});

describe("pages", () => {
  it.each(["path", "title", "description"] as const)("have a unique %s", (key) => {
    expectUnique(pages.map((page) => page[key]));
  });

  it("resolve from their own path", () => {
    for (const page of pages) {
      expect(resolvePage(page.path)).toEqual(page);
    }
  });

  it.each([
    ["", ""],
    ["index.html", ""],
    ["Predictor", "predictor/"],
    ["predictor/PDMS/", "predictor/pdms/"],
    ["predictor/pdms", "predictor/pdms/"],
    ["predictor/pdms/index.html", "predictor/pdms/"],
  ])("resolves %j to %j", (path, expected) => {
    expect(resolvePage(path)?.path).toBe(expected);
  });

  it.each(["unknown/", "predictor/unknown/", "predictor/pdms/unknown/"])(
    "does not find %j",
    (path) => {
      expect(resolvePage(path)).toBeUndefined();
    }
  );
});
