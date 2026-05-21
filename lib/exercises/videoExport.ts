import type { VideoRenderConfig } from "@/types/video";

export async function exportExerciseVideo(
  _config: VideoRenderConfig
): Promise<{ status: "not-implemented" }> {
  /*
    Future video export integration point:
    - Remotion can render the same JSON exercise timeline as deterministic React frames.
    - FFmpeg can encode rendered image sequences or browser captures into MP4/WebM.
    - A server-side renderer can load a reviewed avatar, lock camera settings, run the
      motion engine at fixed FPS, and attach approved voiceover/audio tracks.
  */
  return { status: "not-implemented" };
}
