import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BODY, elbow, pose, turn, type Vec3 } from "./climber-rig";

const distance = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("elbow", () => {
  const shoulder = { x: 0, y: 0, z: 0 };

  it("keeps both bones their length when the target is in reach", () => {
    const target = { x: 30, y: -10, z: 5 };
    const e = elbow(shoulder, target, 25, 25, { x: 0, y: -1, z: 0 });
    expect(distance(shoulder, e)).toBeCloseTo(25);
    expect(distance(e, target)).toBeCloseTo(25);
  });

  it("bends towards the pole", () => {
    const e = elbow(shoulder, { x: 40, y: 0, z: 0 }, 25, 25, { x: 0, y: -1, z: 0 });
    expect(e.y).toBeLessThan(0);
  });

  it("straightens towards a target out of reach", () => {
    const e = elbow(shoulder, { x: 100, y: 0, z: 0 }, 25, 25, { x: 0, y: -1, z: 0 });
    expect(e.x).toBeCloseTo(25);
    expect(e.y).toBeCloseTo(0, 2);
  });
});

describe("turn", () => {
  it("yaws about y, then leans about z, as three.js does in ZYX order", () => {
    const yawed = turn({ x: 1, y: 0, z: 0 }, Math.PI / 2, 0);
    expect(yawed.x).toBeCloseTo(0);
    expect(yawed.z).toBeCloseTo(-1);
    const leaned = turn({ x: 0, y: 1, z: 0 }, 0, Math.PI / 2);
    expect(leaned.x).toBeCloseTo(-1);
    expect(leaned.y).toBeCloseTo(0);
  });
});

describe("pose", () => {
  const r = 34;
  const pot = { x: 100, y: 200, z: 0 };
  const handle = 170;

  it("stands the body up out of the pot", () => {
    const p = pose(pot, { x: 250, y: 260, z: 0 }, r, handle);
    expect(p.hips.y).toBeGreaterThan(pot.y);
    for (const arm of p.arms) expect(arm.shoulder.y).toBeGreaterThan(pot.y + r);
  });

  it("leans towards the hammer, never past the limit", () => {
    expect(pose(pot, { x: 400, y: 200, z: 0 }, r, handle).lean).toBeCloseTo(-BODY.leanMax);
    expect(pose(pot, { x: -400, y: 200, z: 0 }, r, handle, -1).lean).toBeCloseTo(BODY.leanMax);
  });

  it("keeps both hands on the handle and in reach, wherever the hammer is", () => {
    for (const [x, y] of [
      [250, 260],
      [140, 210],
      [100, 400],
      [-60, 120],
      [300, 120],
    ]) {
      const p = pose(pot, { x, y, z: 0 }, r, handle);
      const axis = { x: p.tip.x - p.butt.x, y: p.tip.y - p.butt.y, z: p.tip.z - p.butt.z };
      for (const arm of p.arms) {
        const t = ((arm.hand.x - p.butt.x) * axis.x + (arm.hand.y - p.butt.y) * axis.y) / (axis.x ** 2 + axis.y ** 2);
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(1);
        const onAxis = { x: p.butt.x + axis.x * t, y: p.butt.y + axis.y * t, z: p.butt.z + axis.z * t };
        expect(distance(arm.hand, onAxis)).toBeLessThan(0.5);
        expect(distance(arm.shoulder, arm.hand)).toBeLessThanOrEqual((BODY.upperArm + BODY.forearm) * r + 0.5);
      }
    }
  });

  it("slides the handle through the hands: with the head close in, the butt sticks out behind", () => {
    const close = pose(pot, { x: 160, y: 240, z: 0 }, r, handle);
    expect(distance(close.butt, close.tip)).toBeCloseTo(handle);
    expect(close.butt.x).toBeLessThan(pot.x - r);
  });

  it("never stretches the handle: the hands slide up it, then the head stops at its end", () => {
    const length = (q: { butt: Vec3; tip: Vec3 }) => distance(q.butt, q.tip);
    const comfortable = pose(pot, { x: 200, y: 260, z: 0 }, r, handle);
    const out = pose(pot, { x: 100 + handle, y: 260, z: 0 }, r, handle);
    const beyond = pose(pot, { x: 100 + handle * 2, y: 260, z: 0 }, r, handle);
    for (const q of [comfortable, out, beyond]) expect(length(q)).toBeCloseTo(handle);
    expect(out.arms[1].hand.x).toBeGreaterThan(comfortable.arms[1].hand.x);
    expect(beyond.tip.x).toBeLessThan(100 + handle * 2);
    for (const arm of beyond.arms)
      expect(distance(arm.shoulder, arm.hand)).toBeLessThanOrEqual((BODY.upperArm + BODY.forearm) * r + 0.5);
  });

  it("holds the handle by its butt at full reach, the hands side by side", () => {
    for (const toward of [
      { x: 0, y: 1 },
      { x: 1, y: 0.3 },
      { x: -1, y: 0.5 },
    ]) {
      const l = Math.hypot(toward.x, toward.y);
      const head = { x: pot.x + (toward.x / l) * 200, y: pot.y + (toward.y / l) * 200, z: 0 };
      const p = pose(pot, head, r, handle, toward.x >= 0 ? 1 : -1);
      const [a, b] = p.arms.map((arm) => arm.hand);
      expect(distance(a, b)).toBeCloseTo(0.24 * r, 1);
      const nearest = Math.min(distance(a, p.butt), distance(b, p.butt));
      expect(nearest).toBeLessThan(0.6 * r);
    }
  });

  it("turns, a little each frame, to face the hammer", () => {
    const left = { x: -100, y: 200, z: 0 };
    const once = pose(pot, left, r, handle, 1).facing;
    expect(once).toBeLessThan(1);
    expect(once).toBeGreaterThan(-1);
    let facing = 1;
    for (let i = 0; i < 80; i++) facing = pose(pot, left, r, handle, facing).facing;
    expect(facing).toBeCloseTo(-1, 2);
  });
});

describe("BODY", () => {
  it("bends the arms where character.glb has its joints", async () => {
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
    const { Box3, Vector3 } = await import("three");
    const file = readFileSync("src/assets/3d-models/character.glb");
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    // Copied into this realm's ArrayBuffer: the loader tells binary from JSON with instanceof.
    const data = new ArrayBuffer(file.length);
    new Uint8Array(data).set(file);
    const { scene } = await loader.parseAsync(data, "");
    scene.updateMatrixWorld(true);
    const arm = scene.getObjectByName("RightArm")!;
    const joint = (name: string) => {
      let centre = new Vector3();
      arm.traverse((o) => {
        if (o.name.replace(/_\d+$/, "") === name) centre = new Box3().setFromObject(o).getCenter(new Vector3());
      });
      return centre;
    };
    const [shoulder, elbow, hand] = ["Shoulder", "ElbowJoint", "Hand"].map(joint);
    const unit = BODY.figure;
    expect(shoulder.x).toBeCloseTo(BODY.shoulder.x / unit, 2);
    expect(shoulder.y).toBeCloseTo(BODY.shoulder.y / unit, 2);
    expect(shoulder.distanceTo(elbow)).toBeCloseTo(BODY.upperArm / unit, 2);
    expect(elbow.distanceTo(hand)).toBeCloseTo(BODY.forearm / unit, 2);
  });
});
