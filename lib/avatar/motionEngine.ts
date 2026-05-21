import { Euler, MathUtils, Object3D, Vector3 } from "three";
import { defaultBoneMapping, resolveMappedBones } from "@/lib/avatar/boneMapping";
import type { AvatarBoneMapping, PlaybackSnapshot } from "@/types/avatar";
import type {
  Exercise,
  JointName,
  JointRotation,
  MotionFrame,
  RootPosition
} from "@/types/exercise";

const rotationAxes = ["x", "y", "z"] as const;

export function getExerciseDurationSeconds(exercise: Exercise) {
  return Math.max(...exercise.motionFrames.map((frame) => frame.timeSeconds));
}

export function getExerciseTotalDurationSeconds(exercise: Exercise) {
  const repDuration = getExerciseDurationSeconds(exercise);
  const rests = Math.max(0, exercise.reps - 1) * exercise.tempo.restBetweenRepsSeconds;

  return repDuration * exercise.reps + rests;
}

function getSortedFrames(exercise: Exercise) {
  return [...exercise.motionFrames].sort((a, b) => a.timeSeconds - b.timeSeconds);
}

function getFramePair(frames: MotionFrame[], timeSeconds: number) {
  if (timeSeconds <= frames[0].timeSeconds) {
    return { previous: frames[0], next: frames[0], amount: 0 };
  }

  for (let index = 0; index < frames.length - 1; index += 1) {
    const previous = frames[index];
    const next = frames[index + 1];

    if (timeSeconds >= previous.timeSeconds && timeSeconds <= next.timeSeconds) {
      const duration = Math.max(0.001, next.timeSeconds - previous.timeSeconds);
      return {
        previous,
        next,
        amount: (timeSeconds - previous.timeSeconds) / duration
      };
    }
  }

  const lastFrame = frames[frames.length - 1];
  return { previous: lastFrame, next: lastFrame, amount: 0 };
}

function readAxis(rotation: JointRotation | undefined, axis: "x" | "y" | "z") {
  return rotation?.[axis] ?? 0;
}

function readPositionAxis(position: RootPosition | undefined, axis: "x" | "y" | "z") {
  return position?.[axis] ?? 0;
}

function interpolateRotation(
  previous: JointRotation | undefined,
  next: JointRotation | undefined,
  amount: number
): JointRotation {
  const rotation: JointRotation = {
    order: next?.order ?? previous?.order
  };

  for (const axis of rotationAxes) {
    rotation[axis] = MathUtils.lerp(readAxis(previous, axis), readAxis(next, axis), amount);
  }

  return rotation;
}

function interpolateRootPosition(
  previous: RootPosition | undefined,
  next: RootPosition | undefined,
  amount: number
): RootPosition {
  return {
    x: MathUtils.lerp(readPositionAxis(previous, "x"), readPositionAxis(next, "x"), amount),
    y: MathUtils.lerp(readPositionAxis(previous, "y"), readPositionAxis(next, "y"), amount),
    z: MathUtils.lerp(readPositionAxis(previous, "z"), readPositionAxis(next, "z"), amount)
  };
}

export function sampleMotionFrame(exercise: Exercise, timeSeconds: number) {
  const frames = getSortedFrames(exercise);
  const { previous, next, amount } = getFramePair(frames, timeSeconds);
  const joints = new Set<JointName>([
    ...(Object.keys(previous.jointRotations) as JointName[]),
    ...(Object.keys(next.jointRotations) as JointName[])
  ]);
  const jointRotations = new Map<JointName, JointRotation>();

  for (const jointName of joints) {
    jointRotations.set(
      jointName,
      interpolateRotation(
        previous.jointRotations[jointName],
        next.jointRotations[jointName],
        amount
      )
    );
  }

  return {
    phase: amount > 0.7 ? next.phase : previous.phase,
    cue: amount > 0.7 ? next.cue : previous.cue,
    rootPosition: interpolateRootPosition(
      previous.rootPosition,
      next.rootPosition,
      amount
    ),
    jointRotations
  };
}

export class ExerciseMotionController {
  private root: Object3D | null = null;

  private neutralRootPosition = new Vector3();

  private bones = new Map<JointName, Object3D>();

  private neutralRotations = new Map<Object3D, Euler>();

  private elapsedSeconds = 0;

  private isPlaying = false;

  private isComplete = false;

  private tempoScale: number;

  private repDurationSeconds: number;

  private totalDurationSeconds: number;

  constructor(
    private exercise: Exercise,
    private boneMapping: AvatarBoneMapping = defaultBoneMapping
  ) {
    this.tempoScale = exercise.tempo.speedMultiplier;
    this.repDurationSeconds = getExerciseDurationSeconds(exercise);
    this.totalDurationSeconds = getExerciseTotalDurationSeconds(exercise);
  }

  attachAvatar(root: Object3D) {
    this.root = root;
    this.neutralRootPosition = getNeutralPosition(root);
    this.bones = resolveMappedBones(root, this.boneMapping);
    this.neutralRotations.clear();

    for (const bone of this.bones.values()) {
      this.neutralRotations.set(bone, getNeutralRotation(bone));
    }

    this.applyCurrentPose();
  }

  play() {
    if (this.isComplete) {
      this.reset();
    }

    this.isPlaying = true;
  }

  pause() {
    this.isPlaying = false;
  }

  reset() {
    this.elapsedSeconds = 0;
    this.isComplete = false;
    this.isPlaying = false;
    this.applyCurrentPose();
  }

  replay() {
    this.reset();
    this.play();
  }

  setTempoScale(tempoScale: number) {
    this.tempoScale = MathUtils.clamp(tempoScale, 0.25, 3);
  }

  update(deltaSeconds: number): PlaybackSnapshot {
    if (this.isPlaying && !this.isComplete) {
      this.elapsedSeconds += deltaSeconds * this.tempoScale;

      if (this.elapsedSeconds >= this.totalDurationSeconds) {
        this.elapsedSeconds = this.totalDurationSeconds;
        this.isPlaying = false;
        this.isComplete = true;
      }

      this.applyCurrentPose();
    }

    return this.getSnapshot();
  }

  getSnapshot(): PlaybackSnapshot {
    const localTime = this.getLocalRepTime();
    const sample = sampleMotionFrame(this.exercise, localTime);
    const repCycle = this.repDurationSeconds + this.exercise.tempo.restBetweenRepsSeconds;
    const repIndex = Math.min(
      this.exercise.reps - 1,
      Math.floor(this.elapsedSeconds / Math.max(0.001, repCycle))
    );

    return {
      isPlaying: this.isPlaying,
      isComplete: this.isComplete,
      currentRep: this.isComplete ? this.exercise.reps : repIndex + 1,
      totalReps: this.exercise.reps,
      phase: this.isComplete ? "Complete" : sample.phase,
      cue: this.isComplete ? "Exercise complete." : sample.cue,
      elapsedSeconds: this.elapsedSeconds,
      progress: MathUtils.clamp(this.elapsedSeconds / this.totalDurationSeconds, 0, 1)
    };
  }

  private applyCurrentPose() {
    const localTime = this.getLocalRepTime();
    const sample = sampleMotionFrame(this.exercise, localTime);

    for (const [bone, neutralRotation] of this.neutralRotations) {
      bone.rotation.copy(neutralRotation);
    }

    if (this.root) {
      this.root.position.set(
        this.neutralRootPosition.x + (sample.rootPosition.x ?? 0),
        this.neutralRootPosition.y + (sample.rootPosition.y ?? 0),
        this.neutralRootPosition.z + (sample.rootPosition.z ?? 0)
      );
    }

    for (const [jointName, rotation] of sample.jointRotations) {
      const bone = this.bones.get(jointName);

      if (!bone) {
        continue;
      }

      const neutralRotation = this.neutralRotations.get(bone) ?? bone.rotation;
      bone.rotation.set(
        neutralRotation.x + MathUtils.degToRad(rotation.x ?? 0),
        neutralRotation.y + MathUtils.degToRad(rotation.y ?? 0),
        neutralRotation.z + MathUtils.degToRad(rotation.z ?? 0),
        rotation.order ?? bone.rotation.order
      );
    }
  }

  private getLocalRepTime() {
    const restSeconds = this.exercise.tempo.restBetweenRepsSeconds;
    const repCycle = this.repDurationSeconds + restSeconds;
    const cycleTime = this.elapsedSeconds % Math.max(0.001, repCycle);

    return Math.min(cycleTime, this.repDurationSeconds);
  }
}

function getNeutralRotation(object: Object3D) {
  const userData = object.userData as { physioNeutralRotation?: Euler };

  if (!userData.physioNeutralRotation) {
    userData.physioNeutralRotation = object.rotation.clone();
  }

  return userData.physioNeutralRotation.clone();
}

function getNeutralPosition(object: Object3D) {
  const userData = object.userData as { physioNeutralPosition?: Vector3 };

  if (!userData.physioNeutralPosition) {
    userData.physioNeutralPosition = object.position.clone();
  }

  return userData.physioNeutralPosition.clone();
}
