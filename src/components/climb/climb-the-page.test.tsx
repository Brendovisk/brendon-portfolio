import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { media } from "@/test/media";
import { ClimbThePage } from "./climb-the-page";

const preloadClimber = vi.fn();
vi.mock("./climber-3d", () => ({ preloadClimber }));
vi.mock("./climb-stage", () => ({
  default: ({ onQuit }: { onQuit: () => void }) => (
    <button type="button" onClick={onQuit}>
      Quit the stage
    </button>
  ),
}));

beforeAll(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
});

describe("ClimbThePage", () => {
  it("asks before starting, and starts loading the climber while it asks", async () => {
    render(<ClimbThePage />);
    const climb = screen.getByRole("button", { name: "Climb" });
    expect(climb).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(climb);
    expect(screen.getByRole("dialog", { name: "Climb the page?" })).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Start climbing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not now" })).toBeInTheDocument();
    await vi.waitFor(() => expect(preloadClimber).toHaveBeenCalled());
  });

  it("plays over the whole page once confirmed, and goes away when it quits", async () => {
    render(<ClimbThePage />);
    fireEvent.click(screen.getByRole("button", { name: "Climb" }));
    fireEvent.click(screen.getByRole("button", { name: "Start climbing" }));
    const quit = await screen.findByRole("button", { name: "Quit the stage" });
    expect(quit.parentElement).toBe(document.body);
    fireEvent.click(quit);
    expect(screen.queryByRole("button", { name: "Quit the stage" })).not.toBeInTheDocument();
  });

  it("keeps the dialog out of the terrain, and out of the footer's line of text", () => {
    render(<ClimbThePage />);
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveAttribute("data-climb-ignore");
    expect(dialog.parentElement).toBe(document.body);
  });

  it("isn't offered with reduced motion", () => {
    media.reducedMotion = true;
    render(<ClimbThePage />);
    expect(screen.queryByRole("button", { name: "Climb" })).not.toBeInTheDocument();
  });

  it("isn't offered without a mouse", () => {
    media.finePointer = false;
    render(<ClimbThePage />);
    expect(screen.queryByRole("button", { name: "Climb" })).not.toBeInTheDocument();
  });
});
