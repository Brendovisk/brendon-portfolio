import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { media } from "@/test/media";
import { WebGLStage } from "./webgl-stage";

vi.mock("@react-three/fiber", () => ({
  Canvas: ({
    children,
    style,
    frameloop,
  }: {
    children: React.ReactNode;
    style?: React.CSSProperties;
    frameloop?: string;
  }) => (
    <div data-testid="webgl-stage" data-frameloop={frameloop} style={style}>
      {children}
    </div>
  ),
}));
vi.mock("./ink-trail", () => ({ InkTrail: () => <div data-testid="ink-trail" /> }));
vi.mock("./image-planes", () => ({ ImagePlanes: () => <div data-testid="image-planes" /> }));

describe("WebGLStage", () => {
  it("renders a fixed, non-interactive canvas behind the page", () => {
    render(<WebGLStage />);
    expect(screen.getByTestId("webgl-stage")).toHaveStyle({
      position: "fixed",
      zIndex: "-1",
      pointerEvents: "none",
    });
  });

  it("draws only when an effect asks for a frame, so an idle page costs nothing", () => {
    render(<WebGLStage />);
    expect(screen.getByTestId("webgl-stage")).toHaveAttribute("data-frameloop", "demand");
  });

  it("runs the ink trail and image planes on desktop pointers", () => {
    render(<WebGLStage />);
    expect(screen.getByTestId("ink-trail")).toBeInTheDocument();
    expect(screen.getByTestId("image-planes")).toBeInTheDocument();
  });

  it("skips the ink trail on touch devices", () => {
    media.finePointer = false;
    render(<WebGLStage />);
    expect(screen.queryByTestId("ink-trail")).not.toBeInTheDocument();
    expect(screen.getByTestId("image-planes")).toBeInTheDocument();
  });

  it("renders nothing with reduced motion", () => {
    media.reducedMotion = true;
    render(<WebGLStage />);
    expect(screen.queryByTestId("webgl-stage")).not.toBeInTheDocument();
  });
});
