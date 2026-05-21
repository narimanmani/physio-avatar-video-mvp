import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  BoxGeometry,
  CapsuleGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry
} from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

const outputPath = resolve("public/avatars/physio-avatar.glb");

globalThis.FileReader ??= class NodeFileReader {
  result = null;

  onloadend = null;

  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }

  async readAsDataURL(blob) {
    const buffer = Buffer.from(await blob.arrayBuffer());
    this.result = `data:${blob.type};base64,${buffer.toString("base64")}`;
    this.onloadend?.();
  }
};

function material(color) {
  return new MeshStandardMaterial({
    color,
    roughness: 0.62
  });
}

function mesh(geometry, color, position = [0, 0, 0]) {
  const object = new Mesh(geometry, material(color));
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function namedGroup(name, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const group = new Group();
  group.name = name;
  group.position.set(...position);
  group.rotation.set(...rotation);
  return group;
}

function limb(length, radius, color) {
  return mesh(
    new CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 8, 16),
    color,
    [0, -length / 2, 0]
  );
}

function foot(color = "#35534d") {
  return mesh(new BoxGeometry(0.16, 0.08, 0.28), color, [0, -0.05, 0.09]);
}

function jointMarker(color = "#203b35") {
  return mesh(new SphereGeometry(0.075, 16, 16), color);
}

function addArm(spine, side) {
  const isRight = side === "Right";
  const upperArm = namedGroup(`${side}Arm`, [isRight ? -0.28 : 0.28, 0.49, 0]);
  upperArm.add(jointMarker("#244c45"));
  upperArm.add(limb(0.42, 0.055, "#6fa49a"));

  const lowerArm = namedGroup(`${side}ForeArm`, [0, -0.42, 0]);
  lowerArm.add(jointMarker("#315f56"));
  lowerArm.add(limb(0.38, 0.052, "#86b3ab"));

  const hand = namedGroup(`${side}Hand`, [0, -0.4, 0]);
  hand.add(mesh(new SphereGeometry(0.065, 16, 16), "#c9b596"));

  lowerArm.add(hand);
  upperArm.add(lowerArm);
  spine.add(upperArm);
}

function addLeg(hips, side) {
  const isRight = side === "Right";
  const upperLeg = namedGroup(`${side}UpLeg`, [isRight ? -0.16 : 0.16, -0.08, 0]);
  upperLeg.add(jointMarker("#203b35"));
  upperLeg.add(limb(0.52, 0.065, "#476f68"));

  const lowerLeg = namedGroup(`${side}Leg`, [0, -0.52, 0]);
  lowerLeg.add(jointMarker("#315f56"));
  lowerLeg.add(limb(0.5, 0.06, "#6f958d"));

  const footGroup = namedGroup(`${side}Foot`, [0, -0.5, 0]);
  footGroup.add(jointMarker("#23443e"));
  footGroup.add(foot());

  lowerLeg.add(footGroup);
  upperLeg.add(lowerLeg);
  hips.add(upperLeg);
}

function createAvatar() {
  const root = namedGroup("PhysioAvatarDefault");

  const hips = namedGroup("Hips", [0, 1.02, 0]);
  hips.add(jointMarker("#203b35"));
  hips.add(mesh(new BoxGeometry(0.5, 0.2, 0.22), "#35534d"));

  const spine = namedGroup("Spine", [0, 0.15, 0]);
  spine.add(
    mesh(new CapsuleGeometry(0.18, 0.38, 8, 18), "#5b8d84", [0, 0.32, 0])
  );

  const neck = namedGroup("Neck", [0, 0.66, 0]);
  neck.add(mesh(new CapsuleGeometry(0.06, 0.05, 6, 12), "#6e8e88", [0, 0.06, 0]));

  const head = namedGroup("Head", [0, 0.22, 0]);
  head.add(mesh(new SphereGeometry(0.16, 24, 24), "#c9b596"));

  neck.add(head);
  spine.add(neck);
  addArm(spine, "Right");
  addArm(spine, "Left");
  hips.add(spine);
  addLeg(hips, "Right");
  addLeg(hips, "Left");
  root.add(hips);

  return root;
}

function exportGlb(scene) {
  const exporter = new GLTFExporter();

  return new Promise((resolveExport, rejectExport) => {
    exporter.parse(
      scene,
      (result) => resolveExport(result),
      (error) => rejectExport(error),
      { binary: true }
    );
  });
}

const glb = await exportGlb(createAvatar());
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, Buffer.from(glb));
console.log(`Wrote ${outputPath}`);
