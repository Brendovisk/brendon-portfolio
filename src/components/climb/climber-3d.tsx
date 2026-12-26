"use client";

import characterUrl from "@/assets/3d-models/character.glb";
import hammerUrl from "@/assets/3d-models/hammer.glb";
import jarUrl from "@/assets/3d-models/jar.glb";
import jugUrl from "@/assets/3d-models/hold-1-jug.glb";
import sloperUrl from "@/assets/3d-models/hold-2-sloper.glb";
import pinchUrl from "@/assets/3d-models/hold-3-pinch.glb";
import crimpUrl from "@/assets/3d-models/hold-4-crimp.glb";
import volumeUrl from "@/assets/3d-models/hold-5-volume.glb";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Box, Vec } from "./climb-math";
import { MOST_HOLDS } from "./climb-route";
import { BODY, pose as rig, type Vec3 } from "./climber-rig";

/** A hold the game added, and a number from 0 to 1 that picks which climbing hold is drawn on it. */
export type Hold = Box & { variety: number };

/** In CSS px from the viewport's top left; null hides the climber. */
export type ClimberPose = {
  pot: Vec;
  hammer: Vec;
  potRadius: number;
  headRadius: number;
  handle: number;
  holds: readonly Hold[];
  /** Only while the climber makes its way in. */
  entrance?: { tilt: number; squash: number; sink: number };
} | null;

type Props = {
  pose: { readonly current: ClimberPose };
  /** Hands over a function that draws one frame, for the game loop to call right after each physics step. */
  onRender: (render: (() => void) | null) => void;
};

const HOLDS = [jugUrl, sloperUrl, pinchUrl, crimpUrl, volumeUrl];
const MODELS = [characterUrl, jarUrl, hammerUrl, ...HOLDS];
// The files are meshopt-compressed (gltf-transform meshopt), and decoded here without fetching a decoder.
const withMeshopt = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};

export function preloadClimber() {
  useLoader.preload(GLTFLoader, MODELS, withMeshopt);
}

const UP = new THREE.Vector3(0, 1, 0);
const scratch = new THREE.Vector3();
const basis = new THREE.Matrix4();
const axisX = new THREE.Vector3();
const axisY = new THREE.Vector3();
const axisZ = new THREE.Vector3();

// The jar tips its mouth a little towards the viewer, so the rim reads as a ring and not a line.
const TIP = 0.16;
/** In physics-head radii. */
const HEAD_WIDTH = 2.6;
// A clipping plane this far up cuts nothing.
const NO_CLIP = 1e6;

function clipWith(materials: readonly THREE.Material[], plane: THREE.Plane | null) {
  for (const material of materials) material.clippingPlanes = plane && [plane];
}

function clipBelow(plane: THREE.Plane, y: number | null) {
  plane.constant = y === null ? NO_CLIP : -y;
}

/**
 * A copy of the first mesh called `name` under `root`, in its parent's space. Compression stores a mesh
 * shrunk to fit and its node scaled back up, so sizes and places come from the copy, not the node.
 */
export function find(root: THREE.Object3D, name: string) {
  let found: THREE.Mesh | undefined;
  // The loader numbers repeated names, as the two arms' parts have.
  root.traverse((object) => {
    if (!found && object instanceof THREE.Mesh && object.name.replace(/_\d+$/, "") === name) found = object;
  });
  if (!found) throw new Error(`The climber's model has no ${name}`);
  return bake(found);
}

function bake(found: THREE.Mesh) {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(found.geometry.index);
  // Compressed positions are integers that only reach ±1, so they're read out as floats before they're scaled.
  for (const [key, attribute] of Object.entries(found.geometry.attributes)) {
    const floats = new Float32Array(attribute.count * attribute.itemSize);
    for (let i = 0; i < attribute.count; i++)
      for (let c = 0; c < attribute.itemSize; c++) floats[i * attribute.itemSize + c] = attribute.getComponent(i, c);
    geometry.setAttribute(key, new THREE.BufferAttribute(floats, attribute.itemSize));
  }
  found.updateMatrix();
  geometry.applyMatrix4(found.matrix);
  geometry.computeBoundingBox();
  return { geometry, box: geometry.boundingBox!, material: found.material as THREE.Material };
}

type Part = ReturnType<typeof find>;

function centre(part: Part, point = part.box.getCenter(new THREE.Vector3())) {
  part.geometry.translate(-point.x, -point.y, -point.z);
  return point;
}

/** Makes a rod's part 1 long and 1 thick about its middle, for `span` to stretch between two points. */
function rod(part: Part) {
  const extent = part.box.getSize(new THREE.Vector3());
  centre(part);
  part.geometry.scale(2 / extent.x, 1 / extent.y, 2 / extent.z);
  return { ...part, radius: extent.x / 2 };
}

// The hammer and the hands draw after everything else, over the jar: in a side view, a handle cutting into
// the pot reads as a glitch, not as depth.
function drawnOver(part: Part) {
  const material = part.material.clone();
  material.depthTest = false;
  return material;
}

/** One kind of hold, lying wide, 1 wide with its top front centre at the origin: one instanced mesh per material. */
export function holdKind(root: THREE.Object3D) {
  const parts: Part[] = [];
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) parts.push(bake(object));
  });
  const outline = () => parts.reduce((box, part) => box.union(part.geometry.boundingBox!), new THREE.Box3());
  const size = outline().getSize(new THREE.Vector3());
  if (size.y > size.x) for (const { geometry } of parts) geometry.rotateZ(Math.PI / 2);
  for (const { geometry } of parts) geometry.computeBoundingBox();
  const box = outline();
  const width = box.max.x - box.min.x;
  for (const { geometry } of parts) {
    geometry.translate(-(box.min.x + box.max.x) / 2, -box.max.y, -box.max.z);
    geometry.scale(1 / width, 1 / width, 1 / width);
  }
  return parts.map(({ geometry, material }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, MOST_HOLDS);
    // Instances cover the whole screen; the mesh's own bounds are one hold's.
    mesh.frustumCulled = false;
    mesh.count = 0;
    return mesh;
  });
}

const holdAt = new THREE.Matrix4();
const holdScale = new THREE.Vector3();
const holdPlace = new THREE.Vector3();
const holdTurn = new THREE.Quaternion();

/** `holds` in CSS px from the view's top left; each hold's front sits `back` px behind the climber. */
export function placeHolds(
  kinds: readonly THREE.InstancedMesh[][],
  holds: readonly Hold[],
  width: number,
  height: number,
  back: number,
) {
  for (const meshes of kinds) for (const mesh of meshes) mesh.count = 0;
  for (const hold of holds) {
    const meshes = kinds[Math.min(kinds.length - 1, Math.floor(hold.variety * kinds.length))];
    const across = hold.right - hold.left;
    holdPlace.set((hold.left + hold.right) / 2 - width / 2, height / 2 - hold.top, -back);
    holdAt.compose(holdPlace, holdTurn, holdScale.setScalar(across));
    for (const mesh of meshes) if (mesh.count < MOST_HOLDS) mesh.setMatrixAt(mesh.count++, holdAt);
  }
  for (const meshes of kinds) for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
}

function useModel() {
  // The loader caches what it loaded, so this is the same list every render.
  const loaded = useLoader(GLTFLoader, MODELS, withMeshopt);
  const model = useMemo(() => {
    const [character, jar, sledgehammer, ...holds] = loaded;
    const body = (name: string) => find(character.scene, name);
    const tool = (name: string) => find(sledgehammer.scene, name);

    const head = body("Head");
    // The head turns about the top of the neck: the bottom of the head, at its middle.
    const neckTop = centre(head, new THREE.Vector3(0, head.box.min.y, head.box.getCenter(new THREE.Vector3()).z));
    const joints = ["Shoulder", "ElbowJoint", "Hand"].map(body);
    for (const joint of joints) centre(joint);

    const sledge = tool("ForgedHammerHead");
    const headWidth = sledge.box.getSize(new THREE.Vector3()).x;
    const hammerHead = sledge.box.getCenter(new THREE.Vector3());
    const hammerParts = [sledge, tool("EyeCollar"), tool("HandleTopEye")];
    for (const part of hammerParts) centre(part, hammerHead);

    const pot = find(jar.scene, "CauldronJar");
    const potScale = 1 / pot.box.max.x;
    const hand = { ...joints[2], material: drawnOver(joints[2]) };
    const handle = rod(tool("Handle"));
    const drawnHandle = { ...handle, material: drawnOver(handle) };
    const hammer = hammerParts.map((part) => ({ ...part, material: drawnOver(part) }));
    const limbs = {
      torso: body("Torso"),
      neck: body("Neck"),
      head,
      shoulder: joints[0],
      elbow: joints[1],
      hand,
      upper: rod(body("UpperArm")),
      fore: rod(body("Forearm")),
      handle: drawnHandle,
    };
    const figure = [...Object.values(limbs), ...hammer];
    return {
      ...limbs,
      hammer,
      neckTop,
      // Coming out of the jar, the figure is cut off at its mouth: whatever is still below it is inside.
      rim: new THREE.Plane(new THREE.Vector3(0, 1, 0), NO_CLIP),
      figure,
      clones: [hand.material, drawnHandle.material, ...hammer.map((part) => part.material)],
      headWidth,
      // Made a pot of radius 1 with its bottom on the physics circle's, as the game measures the pot.
      pot: {
        ...pot,
        scale: potScale,
        base: pot.box.min.y,
        // How far above its centre the jar's mouth is, in pot radii.
        mouth: -1 + (pot.box.max.y - pot.box.min.y) * potScale,
      },
      holds: holds.map((hold) => holdKind(hold.scene)),
    };
  }, [loaded]);

  useEffect(() => {
    const materials = model.figure.map((part) => part.material);
    clipWith(materials, model.rim);
    return () => {
      // The body's own materials are the loader's, kept for the next game; only the clones are ours.
      clipWith(materials, null);
      for (const { geometry } of [...model.figure, model.pot]) geometry.dispose();
      for (const material of model.clones) material.dispose();
      for (const mesh of model.holds.flat()) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    };
  }, [model]);
  return model;
}

function span(mesh: THREE.Object3D | null, a: Vec3, b: Vec3, r: number) {
  if (!mesh) return;
  scratch.set(b.x - a.x, b.y - a.y, b.z - a.z);
  const len = scratch.length();
  mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  mesh.quaternion.setFromUnitVectors(UP, len > 1e-6 ? scratch.divideScalar(len) : UP);
  mesh.scale.set(r, len, r);
}

function place(mesh: THREE.Object3D | null, p: Vec3, r: number) {
  if (!mesh) return;
  mesh.position.set(p.x, p.y, p.z);
  mesh.scale.setScalar(r);
}

/** Turns `group` so its y runs along `along` and its x towards `toward`, as far as that is square to it. */
function aim(group: THREE.Object3D, along: Vec3, toward: Vec3) {
  axisY.set(along.x, along.y, along.z).normalize();
  axisX.set(toward.x, toward.y, toward.z);
  axisX.addScaledVector(axisY, -axisX.dot(axisY));
  if (axisX.lengthSq() < 1e-9) axisX.set(0, 0, 1).cross(axisY);
  axisX.normalize();
  axisZ.crossVectors(axisX, axisY);
  group.quaternion.setFromRotationMatrix(basis.makeBasis(axisX, axisY, axisZ));
}

/** Image-based light from a neutral room, made here rather than fetched, so metal has something to reflect. */
function Lighting() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      env.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return (
    <>
      <hemisphereLight args={["#f4f1ec", "#3a3631", 0.8]} />
      <directionalLight position={[-500, 800, 700]} intensity={2.4} color="#fff8f0" />
      <directionalLight position={[700, 200, -600]} intensity={1.4} color="#e9eef5" />
    </>
  );
}

function Climber({ pose, onRender }: Props) {
  const advance = useThree((state) => state.advance);
  const view = useThree((state) => state.size);
  const facing = useRef(1);
  const root = useRef<THREE.Group>(null);
  const parts = useRef<Map<string, THREE.Object3D | null>>(null);
  const m = useModel();

  useEffect(() => {
    onRender(() => advance(performance.now()));
    return () => onRender(null);
  }, [advance, onRender]);

  useFrame(() => {
    const group = root.current;
    const now = pose.current;
    if (!group) return;
    group.visible = !!now;
    if (!now) return;
    const found = (parts.current ??= new Map<string, THREE.Object3D | null>());
    const part = (name: string) => {
      if (!found.has(name)) found.set(name, group.getObjectByName(name) ?? null);
      return found.get(name) ?? null;
    };
    const R = now.potRadius;
    const F = R * BODY.figure;
    const toWorld = (p: Vec): Vec3 => ({ x: p.x - view.width / 2, y: view.height / 2 - p.y, z: 0 });
    const pot = toWorld(now.pot);
    const p = rig(pot, toWorld(now.hammer), R, now.handle, facing.current);
    facing.current = p.facing;

    placeHolds(m.holds, now.holds, view.width, view.height, R * 1.2);

    const jar = part("jar");
    if (jar) {
      const { tilt = 0, squash = 1 } = now.entrance ?? {};
      place(jar, pot, R);
      // Squashed about its base, which stays on the ground, and a little wider for it.
      jar.scale.set(R * (1 + (1 - squash) * 0.5), R * squash, R);
      jar.position.y -= R * (1 - squash);
      jar.rotation.z = -tilt;
    }
    const sink = now.entrance?.sink ?? 0;
    const figure = part("figure");
    if (figure) figure.position.y = -sink;
    clipBelow(m.rim, sink > 0 ? pot.y + R * m.pot.mouth * Math.cos(TIP) : null);
    const torso = part("torso");
    if (torso) {
      place(torso, p.hips, F);
      torso.rotation.set(0, p.yaw, p.lean, "ZYX");
    }
    part("head")?.rotation.set(-p.headPitch, p.headYaw, 0, "YXZ");

    p.arms.forEach((arm, i) => {
      span(part(`upper${i}`), arm.shoulder, arm.elbow, F * m.upper.radius);
      span(part(`fore${i}`), arm.elbow, arm.hand, F * m.fore.radius);
      place(part(`shoulder${i}`), arm.shoulder, F);
      place(part(`elbow${i}`), arm.elbow, F);
      const hand = part(`hand${i}`);
      if (hand) {
        place(hand, arm.hand, F);
        scratch.set(arm.hand.x - arm.elbow.x, arm.hand.y - arm.elbow.y, arm.hand.z - arm.elbow.z).normalize();
        hand.quaternion.setFromUnitVectors(UP, scratch);
      }
    });

    const head = (HEAD_WIDTH * now.headRadius) / m.headWidth;
    const along = { x: p.tip.x - p.butt.x, y: p.tip.y - p.butt.y, z: p.tip.z - p.butt.z };
    span(part("handle"), p.butt, p.tip, head * m.handle.radius);
    // The head lies across the handle, in the screen's plane, centred on the physics head.
    const sledge = part("sledge");
    if (sledge) {
      place(sledge, p.tip, head);
      aim(sledge, along, { x: -along.y, y: along.x, z: 0 });
    }
  });

  return (
    <group ref={root}>
      {m.holds.flat().map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <group name="jar">
        <group rotation={[TIP, 0, 0]}>
          <mesh
            geometry={m.pot.geometry}
            material={m.pot.material}
            scale={m.pot.scale}
            position={[0, -1 - m.pot.base * m.pot.scale, 0]}
          />
        </group>
      </group>

      <group name="figure">
        <group name="torso">
          <mesh geometry={m.torso.geometry} material={m.torso.material} />
          <mesh geometry={m.neck.geometry} material={m.neck.material} />
          <group name="head" position={m.neckTop}>
            <mesh geometry={m.head.geometry} material={m.head.material} />
          </group>
        </group>

        {[0, 1].map((i) => (
          <group key={i}>
            <mesh name={`shoulder${i}`} geometry={m.shoulder.geometry} material={m.shoulder.material} />
            <mesh name={`upper${i}`} geometry={m.upper.geometry} material={m.upper.material} />
            <mesh name={`elbow${i}`} geometry={m.elbow.geometry} material={m.elbow.material} />
            <mesh name={`fore${i}`} geometry={m.fore.geometry} material={m.fore.material} />
            <mesh name={`hand${i}`} geometry={m.hand.geometry} material={m.hand.material} renderOrder={3} />
          </group>
        ))}

        <mesh name="handle" geometry={m.handle.geometry} material={m.handle.material} renderOrder={1} />
        <group name="sledge">
          {m.hammer.map(({ geometry, material }) => (
            <mesh key={geometry.uuid} geometry={geometry} material={material} renderOrder={2} />
          ))}
        </group>
      </group>
    </group>
  );
}

/**
 * The climber in 3D, posed every frame from the 2D physics, and the climbing holds the game adds. It draws only
 * when the game loop asks, on a transparent canvas under the game's own.
 */
export default function Climber3D({ pose, onRender }: Props) {
  return (
    <Canvas
      aria-hidden
      orthographic
      frameloop="never"
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0, 1000], zoom: 1, near: 1, far: 4000 }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
    >
      <Lighting />
      <Suspense fallback={null}>
        <Climber pose={pose} onRender={onRender} />
      </Suspense>
    </Canvas>
  );
}
