import "@/test/lab-components-mock";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LivePreview } from "./live-preview";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

let callback: Callback | undefined;
const disconnect = vi.fn();

beforeEach(() => {
  callback = undefined;
  disconnect.mockReset();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: Callback) {
        callback = cb;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("LivePreview", () => {
  it("waits until it is near the viewport before mounting the effect", () => {
    render(<LivePreview slug="ink-cursor" />);
    expect(screen.queryByTestId("effect")).not.toBeInTheDocument();

    act(() => callback?.([{ isIntersecting: true }]));
    expect(screen.getByTestId("effect")).toHaveTextContent("ink-cursor");
  });

  it("unmounts the effect again once it is far away", () => {
    render(<LivePreview slug="ink-cursor" />);
    act(() => callback?.([{ isIntersecting: true }]));
    act(() => callback?.([{ isIntersecting: false }]));
    expect(screen.queryByTestId("effect")).not.toBeInTheDocument();
  });

  it("mounts immediately when eager, without observing", () => {
    render(<LivePreview slug="tilt-card" eager />);
    expect(screen.getByTestId("effect")).toHaveTextContent("tilt-card");
    expect(callback).toBeUndefined();
  });

  it("stops observing on unmount", () => {
    const { unmount } = render(<LivePreview slug="ink-cursor" />);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
