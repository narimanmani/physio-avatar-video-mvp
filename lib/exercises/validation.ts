import { cameraViews, jointNames } from "@/types/exercise";
import type { Exercise } from "@/types/exercise";

export interface ExerciseValidationResult {
  exerciseId: string;
  isValid: boolean;
  errors: string[];
}

const requiredExerciseFields = [
  "exerciseId",
  "title",
  "description",
  "bodyPart",
  "startingPosition",
  "difficulty",
  "equipment",
  "safetyNotes",
  "stopConditions",
  "reps",
  "tempo",
  "cameraViews",
  "voiceoverText",
  "motionFrames"
] as const;

const stopCondition =
  "Stop if pain increases, dizziness occurs, numbness appears, or balance becomes unstable.";

const validJointNames = new Set<string>(jointNames);
const validCameraViews = new Set<string>(cameraViews);

function hasValue(value: unknown) {
  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return value !== null && value !== undefined;
}

export function validateExercise(rawExercise: unknown): ExerciseValidationResult {
  const exercise = rawExercise as Partial<Exercise>;
  const errors: string[] = [];
  const exerciseId = exercise.exerciseId ?? "unknown-exercise";

  for (const field of requiredExerciseFields) {
    if (field === "equipment") {
      if (!Array.isArray(exercise.equipment)) {
        errors.push("equipment must be an array.");
      }

      continue;
    }

    if (!hasValue(exercise[field])) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (typeof exercise.reps !== "number" || exercise.reps <= 0) {
    errors.push("reps must be a positive number.");
  }

  if (!exercise.tempo) {
    errors.push("tempo is required.");
  } else {
    if (exercise.tempo.secondsPerRep <= 0) {
      errors.push("tempo.secondsPerRep must be greater than 0.");
    }

    if (exercise.tempo.holdSeconds < 0) {
      errors.push("tempo.holdSeconds cannot be negative.");
    }

    if (exercise.tempo.restBetweenRepsSeconds < 0) {
      errors.push("tempo.restBetweenRepsSeconds cannot be negative.");
    }

    if (exercise.tempo.speedMultiplier <= 0 || exercise.tempo.speedMultiplier > 3) {
      errors.push("tempo.speedMultiplier must be between 0 and 3.");
    }
  }

  if (!Array.isArray(exercise.cameraViews)) {
    errors.push("cameraViews must be an array.");
  } else {
    for (const view of exercise.cameraViews) {
      if (!validCameraViews.has(view)) {
        errors.push(`Invalid camera view: ${view}`);
      }
    }
  }

  if (!Array.isArray(exercise.safetyNotes) || exercise.safetyNotes.length === 0) {
    errors.push("safetyNotes must contain at least one entry.");
  } else {
    exercise.safetyNotes.forEach((note, index) => {
      if (!note?.text?.trim()) {
        errors.push(`safetyNotes[${index}] must include text.`);
      }
    });
  }

  if (!Array.isArray(exercise.stopConditions) || exercise.stopConditions.length === 0) {
    errors.push("stopConditions must contain at least one entry.");
  } else {
    if (!exercise.stopConditions.includes(stopCondition)) {
      errors.push("stopConditions must include the required universal stop condition.");
    }
  }

  if (!Array.isArray(exercise.motionFrames) || exercise.motionFrames.length < 2) {
    errors.push("motionFrames must contain at least two frames.");
  } else {
    let previousTime = -Infinity;

    exercise.motionFrames.forEach((frame, frameIndex) => {
      if (typeof frame.timeSeconds !== "number" || frame.timeSeconds < 0) {
        errors.push(`motionFrames[${frameIndex}].timeSeconds must be a non-negative number.`);
      }

      if (frame.timeSeconds < previousTime) {
        errors.push("motionFrames must be chronological by timeSeconds.");
      }

      previousTime = frame.timeSeconds;

      if (!frame.phase?.trim()) {
        errors.push(`motionFrames[${frameIndex}] must include a phase label.`);
      }

      const jointRotations = frame.jointRotations ?? {};

      if (frame.rootPosition) {
        for (const axis of ["x", "y", "z"] as const) {
          const value = frame.rootPosition[axis];

          if (value !== undefined && typeof value !== "number") {
            errors.push(`motionFrames[${frameIndex}].rootPosition.${axis} must be a number.`);
          }
        }
      }

      for (const jointName of Object.keys(jointRotations)) {
        if (!validJointNames.has(jointName)) {
          errors.push(`motionFrames[${frameIndex}] uses invalid joint name: ${jointName}`);
        }
      }
    });
  }

  return {
    exerciseId,
    isValid: errors.length === 0,
    errors
  };
}
