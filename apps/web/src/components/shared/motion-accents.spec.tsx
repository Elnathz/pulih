import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LottieAnimation } from "./lottie-animation";
import pulihEmptyCalm from "./lottie-assets/pulih-empty-calm.json";
import pulihJedaBreath from "./lottie-assets/pulih-jeda-breath.json";
import pulihSuccessCheck from "./lottie-assets/pulih-success-check.json";
import { RoughHighlight } from "./rough-highlight";
import { VantaFogCanvas } from "./vanta-fog-canvas";
import { HeroHeadlineTypewriter } from "@/features/public/hero-headline";

afterEach(() => {
  cleanup();
});

describe("Motion accents (RoughHighlight, LottieAnimation, VantaFogCanvas)", () => {
  it("renders RoughHighlight children cleanly as inline text", () => {
    render(
      <p>
        Masa depan <RoughHighlight>bukan taruhan</RoughHighlight>.
      </p>,
    );
    expect(screen.getByText("bukan taruhan")).toBeTruthy();
  });

  it("exposes valid Pulih Lottie JSON assets and decorative aria-hidden by default", () => {
    for (const asset of [pulihJedaBreath, pulihSuccessCheck, pulihEmptyCalm]) {
      expect(asset.v).toBe("5.9.6");
      expect(asset.layers.length).toBeGreaterThanOrEqual(3);
    }

    const { container } = render(
      <LottieAnimation animationData={pulihJedaBreath} className="size-14" />,
    );
    const host = container.firstElementChild;
    expect(host?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders VantaFogCanvas as a decorative non-interactive layer", () => {
    const { container } = render(<VantaFogCanvas intensity={0.8} />);
    const host = container.firstElementChild;
    expect(host?.getAttribute("aria-hidden")).toBe("true");
    expect(host?.className).toContain("pointer-events-none");
  });

  it("renders the full HeroHeadlineTypewriter heading immediately without hiding text", () => {
    const { container } = render(<HeroHeadlineTypewriter />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain("Masa depan bukan taruhan.");
    expect(heading.textContent).toContain("Pulih tenang, satu langkah setiap hari.");
    expect(container.querySelector(".opacity-0")).toBeNull();
  });
});
