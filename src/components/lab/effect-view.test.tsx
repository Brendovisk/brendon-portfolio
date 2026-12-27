import "@/test/lab-components-mock";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getEffect } from "@/lab/registry";
import { EffectView } from "./effect-view";

const effect = getEffect("ink-cursor")!;
const renderView = (props: Partial<Parameters<typeof EffectView>[0]> = {}) =>
  render(
    <EffectView
      effect={effect}
      source="export default 1;"
      highlightedSource={
        <code>
          <span style={{ color: "#e8412e" }}>export</span> default 1;
        </code>
      }
      prompt="# Ink cursor"
      {...props}
    />,
  );

describe("EffectView", () => {
  it("titles the page with the effect", () => {
    renderView();
    expect(screen.getByRole("heading", { level: 1, name: "Ink cursor" })).toBeInTheDocument();
  });

  it("lists react and the effect's own packages", () => {
    renderView();
    expect(screen.getByText("Uses react")).toBeInTheDocument();
  });

  it("starts on the live preview", () => {
    renderView();
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Preview" })).toContainElement(screen.getByTestId("effect"));
    expect(screen.getByText(effect.interaction)).toBeInTheDocument();
  });

  it("shows the source and the prompt in their tabs, unmounting the preview", () => {
    renderView();
    fireEvent.click(screen.getByRole("tab", { name: "Code" }));
    const code = screen.getByRole("tabpanel", { name: "Code" });
    expect(code).toHaveTextContent("export default 1;");
    expect(code.querySelector("span")).toHaveStyle({ color: "#e8412e" });
    expect(screen.queryByTestId("effect")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Prompt" }));
    expect(screen.getByRole("tabpanel", { name: "Prompt" })).toHaveTextContent("# Ink cursor");
  });

  it("moves between tabs with the arrow, Home and End keys", () => {
    renderView();
    const tablist = screen.getByRole("tablist");

    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Code" })).toHaveFocus();
    fireEvent.keyDown(tablist, { key: "ArrowLeft" });
    fireEvent.keyDown(tablist, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Prompt" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tablist, { key: "Home" });
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveFocus();
    fireEvent.keyDown(tablist, { key: "End" });
    expect(screen.getByRole("tab", { name: "Prompt" })).toHaveFocus();
  });

  it("keeps only the selected tab in the tab order", () => {
    renderView();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  });

  it("offers both copies", () => {
    renderView();
    expect(screen.getByRole("button", { name: "Copy .tsx for Ink cursor" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy prompt for Ink cursor" })).toBeInTheDocument();
  });
});
