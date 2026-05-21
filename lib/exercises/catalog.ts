import calfRaise from "@/data/exercises/calf_raise.json";
import seatedKneeExtension from "@/data/exercises/seated_knee_extension.json";
import shoulderFlexion from "@/data/exercises/shoulder_flexion.json";
import standingHipAbduction from "@/data/exercises/standing_hip_abduction.json";
import wallPushup from "@/data/exercises/wall_pushup.json";
import { validateExercise } from "@/lib/exercises/validation";
import type { Exercise } from "@/types/exercise";

const rawExercises = [
  seatedKneeExtension,
  shoulderFlexion,
  wallPushup,
  calfRaise,
  standingHipAbduction
];

export const exerciseCatalog = rawExercises as Exercise[];

export const exerciseValidationResults = rawExercises.map(validateExercise);

if (process.env.NODE_ENV !== "production") {
  for (const result of exerciseValidationResults) {
    if (!result.isValid) {
      console.warn(
        `Exercise validation failed for ${result.exerciseId}:\n${result.errors.join("\n")}`
      );
    }
  }
}
