import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { getTabPanelProps, Tabs } from "./tabs";

const ITEMS = [
  { id: "satu", label: "Satu" },
  { id: "dua", label: "Dua" },
  { id: "tiga", label: "Tiga" },
] as const;

afterEach(() => {
  cleanup();
});

function Harness() {
  const [value, setValue] = useState<string>("satu");
  return (
    <Tabs items={ITEMS} value={value} onValueChange={setValue} idPrefix="t">
      <div {...getTabPanelProps("t", "satu", value === "satu")}>Panel satu</div>
      <div {...getTabPanelProps("t", "dua", value === "dua")}>Panel dua</div>
      <div {...getTabPanelProps("t", "tiga", value === "tiga")}>Panel tiga</div>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("marks only the active tab as selected and focusable", () => {
    render(<Harness />);
    const [first, second] = screen.getAllByRole("tab");
    expect(first.getAttribute("aria-selected")).toBe("true");
    expect(first.getAttribute("tabindex")).toBe("0");
    expect(second.getAttribute("aria-selected")).toBe("false");
    expect(second.getAttribute("tabindex")).toBe("-1");
  });

  it("moves selection with ArrowRight and wraps at the end", () => {
    render(<Harness />);
    const list = screen.getByRole("tablist");
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(screen.getAllByRole("tab")[1].getAttribute("aria-selected")).toBe(
      "true",
    );
    fireEvent.keyDown(list, { key: "End" });
    expect(screen.getAllByRole("tab")[2].getAttribute("aria-selected")).toBe(
      "true",
    );
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(screen.getAllByRole("tab")[0].getAttribute("aria-selected")).toBe(
      "true",
    );
  });

  it("hides inactive panels and links each panel to its tab", () => {
    render(<Harness />);
    const panels = screen.getAllByRole("tabpanel", { hidden: true });
    expect(panels).toHaveLength(3);
    expect(panels[0].hasAttribute("hidden")).toBe(false);
    expect(panels[1].hasAttribute("hidden")).toBe(true);
    expect(panels[2].hasAttribute("hidden")).toBe(true);
    const visible = screen.getByText("Panel satu");
    expect(visible.getAttribute("aria-labelledby")).toBe("t-tab-satu");
  });

  it("wraps tabs cleanly on mobile without horizontal overflow scrollbars", () => {
    render(<Harness />);
    const list = screen.getByRole("tablist");
    expect(list.className).toContain("flex-wrap");
    expect(list.className).not.toContain("overflow-x-auto");
  });
});