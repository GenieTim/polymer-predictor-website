import { afterEach, describe, expect, it } from "vitest";
import Qty from "js-quantities";
import { flushSync, mount, unmount, type ComponentProps } from "svelte";
import FormattedNumber from "./FormattedNumber.svelte";

// Renders the real component into the DOM provided by the test environment.
let component: Record<string, unknown> | undefined;

function render(props: ComponentProps<typeof FormattedNumber>): HTMLElement {
  component = mount(FormattedNumber, { target: document.body, props });
  flushSync();
  return document.querySelector<HTMLElement>(".formatted-number")!;
}

afterEach(async () => {
  if (component) await unmount(component);
  component = undefined;
});

describe("FormattedNumber component", () => {
  it("renders value, error and unit", () => {
    const el = render({ value: 12.34, std_deviation: 3, unit: "MPa" });
    expect(el.querySelector("strong")?.textContent).toBe("12");
    expect(el.querySelector(".error")?.textContent?.trim()).toBe("± 3");
    expect(el.querySelector(".unit")?.textContent).toBe("MPa");
  });

  it("renders a quantity with its own unit", () => {
    const el = render({ value_with_unit: new Qty(5, "MPa") });
    expect(parseFloat(el.querySelector("strong")!.textContent!)).toBe(5);
    expect(el.querySelector(".unit")?.textContent).toContain("MPa");
    expect(el.querySelector(".error")).toBeNull();
  });

  it("renders a placeholder without a value and cleans up on unmount", async () => {
    const el = render({});
    expect(el.textContent?.trim()).toBe("N/A");
    expect(el.querySelector(".unit")).toBeNull();
    await unmount(component!);
    component = undefined;
    expect(document.querySelector(".formatted-number")).toBeNull();
  });
});
