import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ParallaxLayer } from "./parallax-layer";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ParallaxLayer", () => {
  it("applies GPU translate3d on desktop viewports when motion is allowed", () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 1280,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      top: 0,
      bottom: 200,
      height: 200,
      left: 0,
      right: 400,
      width: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const { container } = render(
      <ParallaxLayer speed={20}>
        <span>Konten</span>
      </ParallaxLayer>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.transform).toMatch(
      /^translate3d\(0(?:px)?,\s*-?\d+(?:\.\d+)?px,\s*0(?:px)?\)$/,
    );
  });

  it("stays static on narrow mobile viewports", () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 360,
    });

    const { container } = render(
      <ParallaxLayer speed={20}>
        <span>Konten mobile</span>
      </ParallaxLayer>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.transform).toBe("");
  });

  it("respects prefers-reduced-motion: reduce", () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 1440,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });

    const { container } = render(
      <ParallaxLayer speed={24}>
        <span>Konten tenang</span>
      </ParallaxLayer>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.transform).toBe("");
  });
});
