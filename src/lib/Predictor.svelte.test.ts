import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, unmount } from "svelte";
import { findPolymerByName, type Polymer } from "./polymers";
import Predictor from "./Predictor.svelte";

// Would start workers, which do not exist in the test environment
vi.mock("./workerApi", () => ({ asyncRun: vi.fn(), startWorkerPool: vi.fn() }));

let component: Record<string, unknown> | undefined;
let props: { polymer?: Polymer; onPolymerSelect: (polymer: Polymer) => void };

function render(polymerName?: string) {
  // Like the page, which navigates to the polymer and thereby sets it
  const state: typeof props = $state({
    polymer: polymerName ? findPolymerByName(polymerName) : undefined,
    onPolymerSelect: (polymer) => (state.polymer = polymer),
  });
  props = state;
  component = mount(Predictor, { target: document.body, props });
  flushSync();
}

const heading = () =>
  document.querySelector("h1")!.textContent!.replace(/\s+/g, " ").trim();
const polymerSelect = () => document.querySelector("select")!;
const input = (title: string) =>
  document.querySelector<HTMLInputElement>(`input[title^="${title}"]`)!;
const bifunctionalWeight = () =>
  input("Molecular weight of bifunctional chains");
const crosslinkWeight = () =>
  input("Molecular weight of cross-linking molecules");

function change(element: HTMLInputElement | HTMLSelectElement, value: string) {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  flushSync();
}

afterEach(async () => {
  if (component) await unmount(component);
  component = undefined;
});

describe("Predictor", () => {
  it("starts with PDMS on the generic page", () => {
    render();
    expect(polymerSelect().value).toBe("PDMS");
    expect(polymerSelect().matches(":disabled")).toBe(false);
    expect(bifunctionalWeight().valueAsNumber).toBe(7.8758);
    expect(crosslinkWeight().valueAsNumber).toBe(0.2625);
    expect(heading()).toBe("Predict the modulus of a polymer network");
    expect(document.querySelector("#polymer-info-heading")).toBeNull();
  });

  it("preselects the polymer of the page", () => {
    render("PIB(413)");
    expect(polymerSelect().value).toBe("PIB(413)");
    expect(bifunctionalWeight().valueAsNumber).toBe(6.822);
    expect(heading()).toBe("Predict the modulus of PIB networks at 413 K");
    expect(document.body.textContent).toContain("0.849 g/cm³");
  });

  it("updates the heading and chain weights on selection, but keeps other inputs", () => {
    render();
    change(input("Ratio of functional groups"), "1.1");
    change(bifunctionalWeight(), "20");
    change(polymerSelect(), "PI-50");

    expect(polymerSelect().value).toBe("PI-50");
    expect(heading()).toBe("Predict the modulus of PI-50 networks");
    expect(bifunctionalWeight().valueAsNumber).toBe(3.7331);
    expect(crosslinkWeight().valueAsNumber).toBe(0.1244);
    expect(input("Ratio of functional groups").valueAsNumber).toBe(1.1);
  });

  it("follows changes of the polymer, e.g. by links", () => {
    render("PDMS");
    change(bifunctionalWeight(), "20");

    props.polymer = findPolymerByName("PI-50");
    flushSync();
    expect(polymerSelect().value).toBe("PI-50");
    expect(bifunctionalWeight().valueAsNumber).toBe(3.7331);

    props.polymer = undefined;
    flushSync();
    expect(polymerSelect().value).toBe("PDMS");
    expect(bifunctionalWeight().valueAsNumber).toBe(7.8758);
    expect(heading()).toBe("Predict the modulus of a polymer network");
  });
});
