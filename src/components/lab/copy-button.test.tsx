import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "./copy-button";

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset().mockResolvedValue();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});
afterEach(() => vi.useRealTimers());

const click = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button"));
  });
};

describe("CopyButton", () => {
  it("names itself after its label and subject, keeping the visible label in the name", () => {
    render(<CopyButton text="x" label="Copy .tsx" subject="Ink cursor" />);
    expect(screen.getByRole("button", { name: "Copy .tsx for Ink cursor" })).toHaveTextContent("Copy .tsx");
  });

  it("copies its text, confirms, then resets", async () => {
    render(<CopyButton text="source code" label="Copy .tsx" />);
    await click();

    expect(writeText).toHaveBeenCalledWith("source code");
    expect(screen.getByRole("button")).toHaveTextContent("Copied");
    expect(screen.getByRole("status")).toHaveTextContent("Copy .tsx: copied");

    act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByRole("button")).toHaveTextContent("Copy .tsx");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("says so when the clipboard refuses", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<CopyButton text="x" label="Copy prompt" />);
    await click();

    expect(screen.getByRole("button")).toHaveTextContent("Copy failed");
    expect(screen.getByRole("status")).toHaveTextContent("Copy prompt: copy failed");
  });

  it("clears its reset timer on unmount", async () => {
    const clear = vi.spyOn(globalThis, "clearTimeout");
    const { unmount } = render(<CopyButton text="x" label="Copy" />);
    await click();
    clear.mockClear();

    unmount();

    expect(clear).toHaveBeenCalled();
  });
});
