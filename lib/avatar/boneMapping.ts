import type { Object3D } from "three";
import type { JointName } from "@/types/exercise";
import { jointNames } from "@/types/exercise";
import type { AvatarBoneMapping } from "@/types/avatar";

export const defaultBoneMapping: AvatarBoneMapping = {
  hips: ["Hips", "mixamorigHips", "J_Bip_C_Hips"],
  spine: ["Spine", "mixamorigSpine", "J_Bip_C_Spine"],
  neck: ["Neck", "mixamorigNeck", "J_Bip_C_Neck"],
  head: ["Head", "mixamorigHead", "J_Bip_C_Head"],
  rightUpperLeg: ["RightUpLeg", "mixamorigRightUpLeg", "J_Bip_R_UpperLeg"],
  rightLowerLeg: ["RightLeg", "mixamorigRightLeg", "J_Bip_R_LowerLeg"],
  rightFoot: ["RightFoot", "mixamorigRightFoot", "J_Bip_R_Foot"],
  leftUpperLeg: ["LeftUpLeg", "mixamorigLeftUpLeg", "J_Bip_L_UpperLeg"],
  leftLowerLeg: ["LeftLeg", "mixamorigLeftLeg", "J_Bip_L_LowerLeg"],
  leftFoot: ["LeftFoot", "mixamorigLeftFoot", "J_Bip_L_Foot"],
  rightUpperArm: ["RightArm", "mixamorigRightArm", "J_Bip_R_UpperArm"],
  rightLowerArm: ["RightForeArm", "mixamorigRightForeArm", "J_Bip_R_LowerArm"],
  rightHand: ["RightHand", "mixamorigRightHand", "J_Bip_R_Hand"],
  leftUpperArm: ["LeftArm", "mixamorigLeftArm", "J_Bip_L_UpperArm"],
  leftLowerArm: ["LeftForeArm", "mixamorigLeftForeArm", "J_Bip_L_LowerArm"],
  leftHand: ["LeftHand", "mixamorigLeftHand", "J_Bip_L_Hand"]
};

export function normalizeBoneNames(value: string | string[] | undefined) {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

export function resolveMappedBones(
  root: Object3D,
  mapping: AvatarBoneMapping
): Map<JointName, Object3D> {
  const objectsByName = new Map<string, Object3D>();

  root.traverse((object) => {
    if (object.name) {
      objectsByName.set(object.name, object);
    }
  });

  const resolvedBones = new Map<JointName, Object3D>();

  for (const jointName of jointNames) {
    const aliases = normalizeBoneNames(mapping[jointName]);
    const bone = aliases.map((alias) => objectsByName.get(alias)).find(Boolean);

    if (bone) {
      resolvedBones.set(jointName, bone);
    }
  }

  return resolvedBones;
}
