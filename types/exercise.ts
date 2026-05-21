export const jointNames = [
  "hips",
  "spine",
  "neck",
  "head",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand"
] as const;

export type JointName = (typeof jointNames)[number];

export const cameraViews = ["front", "side"] as const;

export type CameraView = (typeof cameraViews)[number];

export type ExerciseDifficulty = "beginner" | "intermediate" | "advanced";

export type SafetyNoteLevel = "general" | "caution" | "stop";

export interface JointRotation {
  x?: number;
  y?: number;
  z?: number;
  order?: "XYZ" | "XZY" | "YXZ" | "YZX" | "ZXY" | "ZYX";
}

export interface RootPosition {
  x?: number;
  y?: number;
  z?: number;
}

export interface MotionFrame {
  timeSeconds: number;
  phase: string;
  cue?: string;
  rootPosition?: RootPosition;
  jointRotations: Partial<Record<JointName, JointRotation>>;
}

export interface ExerciseTempo {
  secondsPerRep: number;
  holdSeconds: number;
  restBetweenRepsSeconds: number;
  speedMultiplier: number;
  cadence: string;
}

export interface SafetyNote {
  id: string;
  text: string;
  level: SafetyNoteLevel;
}

export interface Exercise {
  exerciseId: string;
  title: string;
  description: string;
  bodyPart: string;
  startingPosition: string;
  difficulty: ExerciseDifficulty;
  equipment: string[];
  safetyNotes: SafetyNote[];
  stopConditions: string[];
  reps: number;
  tempo: ExerciseTempo;
  cameraViews: CameraView[];
  voiceoverText: string;
  motionFrames: MotionFrame[];
}
