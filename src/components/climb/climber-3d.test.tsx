import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const advance = vi.fn();
const frames: (() => void)[] = [];

/** A stand-in for a loaded model: a mesh for each part name, as the real files have. */
async function model(...names: string[]) {
  const THREE = await import("three");
  const scene = new THREE.Group();
  for (const name of names)
    scene.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()), { name }));
  return { scene };
}

const models: Record<string, unknown> = {
  "/character.glb": await model("Torso", "Neck", "Head", "Shoulder", "UpperArm", "ElbowJoint", "Forearm", "Hand"),
  "/jar.glb": await model("CauldronJar"),
  "/hammer.glb": await model("Handle", "EyeCollar", "HandleTopEye", "ForgedHammerHead"),
  "/hold-1-jug.glb": await model("HoldMesh", "Bolts"),
  "/hold-2-sloper.glb": await model("HoldMesh", "Bolts"),
  "/hold-3-pinch.glb": await model("HoldMesh", "Bolts"),
  "/hold-4-crimp.glb": await model("HoldMesh", "Bolts"),
  "/hold-5-volume.glb": await model("HoldMesh", "Bolts"),
};
const loaded: string[][] = [];
const preloaded: string[][] = [];

vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children, frameloop, ...props }: { children: ReactNode; frameloop?: string; "aria-hidden"?: boolean }) => (
    <div data-testid="canvas" data-frameloop={frameloop} aria-hidden={props["aria-hidden"]}>
      {children}
    </div>
  ),
  useThree: (pick: (state: object) => unknown) =>
    pick({ advance, size: { width: 800, height: 600 }, get: () => ({ gl: {}, scene }) }),
  useFrame: (frame: () => void) => frames.push(frame),
  useLoader: Object.assign(
    (_loader: unknown, urls: string[]) => {
      loaded.push(urls);
      return urls.map((url) => models[url]);
    },
    { preload: (_loader: unknown, urls: string[]) => preloaded.push(urls) },
  ),
}));

const environment = { dispose: vi.fn() };
const scene: { environment: unknown; environmentIntensity?: number } = { environment: null };

// Building the room's light needs a real WebGL renderer.
vi.mock("three", async (actual) => ({
  ...(await actual<typeof import("three")>()),
  PMREMGenerator: class {
    fromScene = () => ({ texture: environment });
    dispose() {}
  },
}));

const { default: Climber3D, find, holdKind, placeHolds, preloadClimber } = await import("./climber-3d");

afterEach(() => {
  cleanup();
  frames.length = 0;
  advance.mockClear();
});

describe("Climber3D", () => {
  it("is decoration, hidden from assistive tech, and draws only when asked", () => {
    const { getByTestId } = render(<Climber3D pose={{ current: null }} onRender={() => {}} />);
    const canvas = getByTestId("canvas");
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    expect(canvas.dataset.frameloop).toBe("never");
  });

  it("draws the figure, jar, hammer and holds from their model files, and can fetch them ahead", () => {
    render(<Climber3D pose={{ current: null }} onRender={() => {}} />);
    expect(loaded.at(-1)).toEqual([
      "/character.glb",
      "/jar.glb",
      "/hammer.glb",
      "/hold-1-jug.glb",
      "/hold-2-sloper.glb",
      "/hold-3-pinch.glb",
      "/hold-4-crimp.glb",
      "/hold-5-volume.glb",
    ]);
    preloadClimber();
    expect(preloaded.at(-1)).toEqual([
      "/character.glb",
      "/jar.glb",
      "/hammer.glb",
      "/hold-1-jug.glb",
      "/hold-2-sloper.glb",
      "/hold-3-pinch.glb",
      "/hold-4-crimp.glb",
      "/hold-5-volume.glb",
    ]);
  });

  it("lights the scene with a room it builds itself, and takes the light back on unmount", () => {
    const { unmount } = render(<Climber3D pose={{ current: null }} onRender={() => {}} />);
    expect(scene.environment).toBe(environment);
    unmount();
    expect(scene.environment).toBeNull();
    expect(environment.dispose).toHaveBeenCalled();
  });

  it("hands the game loop a renderer, and takes it back on unmount", () => {
    const onRender = vi.fn();
    const { unmount } = render(<Climber3D pose={{ current: null }} onRender={onRender} />);
    const renderFrame = onRender.mock.calls[0][0] as () => void;
    renderFrame();
    expect(advance).toHaveBeenCalledTimes(1);
    unmount();
    expect(onRender).toHaveBeenLastCalledWith(null);
  });

  it("reads a compressed part at its full size, though its integers only reach ±1", async () => {
    const THREE = await import("three");
    const geometry = new THREE.BufferGeometry();
    const positions = new Int16Array([-32767, -32767, 0, 32767, -32767, 0, 0, 32767, 0]);
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3, true));
    const mesh = Object.assign(new THREE.Mesh(geometry), { name: "Hand_1" });
    mesh.scale.setScalar(3);
    mesh.position.y = 2;
    const part = find(new THREE.Group().add(mesh), "Hand");
    expect(part.box.min.toArray()).toEqual([-3, -1, 0]);
    expect(part.box.max.toArray()).toEqual([3, 5, 0]);
  });

  it("turns a tall hold to lie wide, and sizes it to 1 across with its top and front at its origin", async () => {
    const THREE = await import("three");
    const tall = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 1).translate(0, 0, 0.5), new THREE.MeshStandardMaterial());
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial());
    const kind = holdKind(new THREE.Group().add(tall, bolt));
    expect(kind).toHaveLength(2);
    kind[0].geometry.computeBoundingBox();
    const box = kind[0].geometry.boundingBox!;
    expect(box.min.x).toBeCloseTo(-0.5);
    expect(box.max.x).toBeCloseTo(0.5);
    expect(box.max.y).toBeCloseTo(0);
    expect(box.min.y).toBeCloseTo(-0.5);
    expect(box.max.z).toBeCloseTo(0);
    expect(kind.every((mesh) => mesh.count === 0)).toBe(true);
  });

  it("draws the hold each one picks, as wide as it, its top on the ledge, behind the climber", async () => {
    const THREE = await import("three");
    const kinds = [0, 1].map(() =>
      holdKind(new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(2, 1, 1), new THREE.MeshStandardMaterial()))),
    );
    const view = { width: 400, height: 600 };
    const holds = [
      { left: 100, top: 50, right: 140, bottom: 56, variety: 0.2 },
      { left: 0, top: 300, right: 40, bottom: 306, variety: 0.9 },
      { left: 200, top: 400, right: 240, bottom: 406, variety: 0.7 },
    ];
    placeHolds(kinds, holds, view.width, view.height, 40);
    expect(kinds[0][0].count).toBe(1);
    expect(kinds[1][0].count).toBe(2);
    const placed = (mesh: (typeof kinds)[0][0], i: number) => {
      const at = new THREE.Matrix4();
      mesh.getMatrixAt(i, at);
      mesh.geometry.computeBoundingBox();
      return mesh.geometry.boundingBox!.clone().applyMatrix4(at);
    };
    for (const [box, hold] of [
      [placed(kinds[0][0], 0), holds[0]],
      [placed(kinds[1][0], 0), holds[1]],
      [placed(kinds[1][0], 1), holds[2]],
    ] as const) {
      expect(box.min.x).toBeCloseTo(hold.left - view.width / 2);
      expect(box.max.x).toBeCloseTo(hold.right - view.width / 2);
      expect(box.max.y).toBeCloseTo(view.height / 2 - hold.top);
      expect(box.max.z).toBeCloseTo(-40);
    }
  });
});
