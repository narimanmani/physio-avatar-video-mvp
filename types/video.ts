import type { CameraView, Exercise } from "@/types/exercise";

export interface VideoRenderConfig {
  exercise: Exercise;
  avatarUrl: string;
  cameraView: CameraView;
  width: number;
  height: number;
  fps: number;
  outputFormat: "mp4" | "webm" | "image-sequence";
  includeVoiceover: boolean;
}
