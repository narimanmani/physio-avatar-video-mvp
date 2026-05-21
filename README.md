# Physio Avatar Video MVP

A Next.js + React + TypeScript prototype for a code-controlled 3D physiotherapy
avatar video system. Structured JSON exercise scripts drive the exercise
metadata, safety text, camera views, voiceover cues, and timed avatar motion.

The current MVP runs even without a real GLB model by using a small placeholder
humanoid rig. Drop in a compatible humanoid GLB later to test real avatar bones.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Useful checks:

```bash
npm run typecheck
npm run build
```

## Deploy To Heroku

This repo is ready for Heroku's Node.js buildpack:

- `package.json` declares Node `22.x` and npm `10.x`.
- Heroku runs `npm run build` automatically during deployment.
- `Procfile` starts Next.js on Heroku's `$PORT` and binds to `0.0.0.0`.
- `package-lock.json` is committed so npm installs are reproducible.

Deploy from the Heroku CLI:

```bash
heroku create your-app-name
git push heroku main
heroku open
```

If deploying from GitHub in the Heroku dashboard, connect this repository and
enable automatic deploys from the `main` branch.

## Folder Structure

```text
app/                       Next.js app shell and global styles
components/avatar/         AvatarScene and placeholder humanoid rig
components/exercises/      ExercisePlayer UI
data/exercises/            JSON physiotherapy exercise scripts
lib/avatar/                Bone mapping and motion engine
lib/exercises/             Exercise catalog, validation, video export placeholder
public/avatars/            Optional GLB avatar location
types/                     Exercise, avatar, and video TypeScript types
```

## Add A GLB Avatar

1. Put the model at `public/avatars/physio-avatar.glb`.
2. Start the app with `npm run dev`.
3. If the avatar appears but does not move correctly, update
   `defaultBoneMapping` in `lib/avatar/boneMapping.ts`.

Different GLB and VRM-compatible humanoid rigs use different bone names. The
mapping accepts one name or a list of aliases per logical joint:

```ts
rightLowerLeg: ["RightLeg", "mixamorigRightLeg", "J_Bip_R_LowerLeg"]
```

## Add A New Exercise

1. Create a JSON file under `data/exercises/`.
2. Follow the `Exercise` shape in `types/exercise.ts`.
3. Include required clinical fields: `safetyNotes`, `stopConditions`, `reps`,
   `tempo`, `cameraViews`, `voiceoverText`, and `motionFrames`.
4. Add the universal stop condition:
   `Stop if pain increases, dizziness occurs, numbness appears, or balance becomes unstable.`
5. Import the JSON file in `lib/exercises/catalog.ts`.

Each `motionFrames` entry is a timestamped pose. Rotations are degrees, keyed by
logical joint names such as `rightUpperLeg`, `rightLowerLeg`, `rightFoot`,
`rightUpperArm`, and `spine`. Frames may also include `rootPosition` offsets for
whole-body motion such as rising during a calf raise or moving toward the wall
during a wall push-up.

## Motion Engine

`ExerciseMotionController` reads an `Exercise`, resolves logical joints through
the avatar bone mapping, samples the current motion frame, interpolates joint
rotations over time, and applies those rotations to the matching avatar bones.
It supports play, pause, reset, replay, repeated reps, rest between reps, and a
tempo multiplier.

The engine is intentionally data-driven: exercise scripts do not know about
specific GLB bone names, and avatar models do not know about clinical exercise
definitions.

## Validation

`validateExercise` checks:

- required fields
- valid joint names
- valid camera views
- non-empty safety notes
- non-empty stop conditions
- tempo ranges
- chronological motion frame timing

Validation errors are shown in the UI during development and logged from the
catalog loader.

## Clinical Review Workflow

Draft → Clinical Review → Approved → Published

The MVP includes a visible disclaimer and per-exercise safety text, but exercise
content and avatar demonstrations must be clinically reviewed before patient use.

## Video Export Roadmap

Video export is not implemented yet. `lib/exercises/videoExport.ts` contains the
placeholder API and integration notes.

Likely next steps:

- render deterministic frames with Remotion
- capture fixed-FPS avatar playback server-side
- encode image sequences with FFmpeg
- attach approved voiceover audio
- version rendered videos against approved exercise JSON
- store review status and reviewer sign-off metadata

## Known MVP Limits

- The fallback humanoid is a simple placeholder rig, not a clinical-quality body
  model.
- Real GLB animation depends on correct avatar bone names and rest pose.
- Rotations are simple Euler offsets and do not yet enforce joint constraints.
- No patient account, approval workflow persistence, audio rendering, or video
  export is included yet.
