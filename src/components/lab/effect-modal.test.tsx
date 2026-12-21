import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import { EffectModal } from "./effect-modal";

const back = vi.fn();
const lenis = { stop: vi.fn(), start: vi.fn() };

vi.mock("next/navigation", () => ({ useRouter: () => ({ back }) }));
vi.mock("lenis/react", () => ({ useLenis: () => lenis }));

// jsdom has no modal dialog support.
beforeEach(() => {
  back.mockReset();
  lenis.stop.mockReset();
  lenis.start.mockReset();
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
  // Like browsers, fire close from a queued task rather than synchronously.
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    setTimeout(() => this.dispatchEvent(new Event("close")));
  });
});
afterEach(() => vi.restoreAllMocks());

const renderModal = () =>
  render(
    <EffectModal labelledBy="title">
      <h2 id="title">Ink cursor</h2>
    </EffectModal>,
  );

describe("EffectModal", () => {
  it("opens as a modal dialog named by its title", () => {
    renderModal();
    const dialog = screen.getByRole("dialog", { name: "Ink cursor" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("data-lenis-prevent");
  });

  it("pauses smooth scroll behind it, and resumes on unmount", () => {
    const { unmount } = renderModal();
    expect(lenis.stop).toHaveBeenCalled();
    unmount();
    expect(lenis.start).toHaveBeenCalled();
  });

  it("goes back to the gallery when closed", async () => {
    // The panel is still mid-rise (hidden) in jsdom, where tweens don't advance.
    renderModal();
    fireEvent.click(screen.getByText("Close"));
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
  });

  it("closes without navigating when the route leaves first", async () => {
    const { unmount } = renderModal();
    const dialog = screen.getByRole<HTMLDialogElement>("dialog");
    unmount();
    expect(dialog.open).toBe(false);
    await new Promise((resolve) => setTimeout(resolve));
    expect(back).not.toHaveBeenCalled();
  });

  it("stays open when effects run twice, as in StrictMode", async () => {
    render(
      <StrictMode>
        <EffectModal labelledBy="title">
          <h2 id="title">Ink cursor</h2>
        </EffectModal>
      </StrictMode>,
    );
    await new Promise((resolve) => setTimeout(resolve));

    expect(screen.getByRole<HTMLDialogElement>("dialog", { hidden: true }).open).toBe(true);
    expect(back).not.toHaveBeenCalled();
  });

  it("rises in with motion and appears at once with reduced motion", () => {
    const from = vi.spyOn(gsap, "from");
    const { unmount } = renderModal();
    expect(from).toHaveBeenCalledTimes(1);
    unmount();

    from.mockClear();
    media.reducedMotion = true;
    renderModal();
    expect(from).not.toHaveBeenCalled();
  });
});
