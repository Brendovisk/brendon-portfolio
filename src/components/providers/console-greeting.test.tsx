import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleGreeting } from "./console-greeting";

describe("ConsoleGreeting", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete window.brendon;
  });

  it("renders nothing and installs the console API once", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { container, unmount } = render(<ConsoleGreeting />);
    render(<ConsoleGreeting />);
    expect(container).toBeEmptyDOMElement();
    expect(window.brendon).toBeDefined();
    expect(log).toHaveBeenCalledOnce();
    unmount();
  });
});
