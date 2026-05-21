import type { JointName } from "@/types/exercise";

export type AvatarBoneMapping = Partial<Record<JointName, string | string[]>>;

export interface PlaybackSnapshot {
  isPlaying: boolean;
  isComplete: boolean;
  currentRep: number;
  totalReps: number;
  phase: string;
  cue?: string;
  elapsedSeconds: number;
  progress: number;
}
