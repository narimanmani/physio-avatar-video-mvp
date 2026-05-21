"use client";

import { Html, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Group, Object3D } from "three";
import { PlaceholderAvatar } from "@/components/avatar/PlaceholderAvatar";
import { defaultBoneMapping } from "@/lib/avatar/boneMapping";
import { ExerciseMotionController } from "@/lib/avatar/motionEngine";
import type { AvatarBoneMapping, PlaybackSnapshot } from "@/types/avatar";
import type { CameraView, Exercise } from "@/types/exercise";

type PlaybackMode = "playing" | "paused";

interface AvatarSceneProps {
  exercise: Exercise;
  cameraView: CameraView;
  playbackMode: PlaybackMode;
  resetKey: number;
  tempoScale: number;
  avatarUrl?: string;
  boneMapping?: AvatarBoneMapping;
  onPlaybackUpdate: (snapshot: PlaybackSnapshot) => void;
}

interface AvatarLoadBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

class AvatarLoadBoundary extends Component<
  AvatarLoadBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const cameraTargets: Record<CameraView, { position: [number, number, number]; target: [number, number, number] }> = {
  front: {
    position: [0, 1.45, 4.15],
    target: [0, 1.05, 0]
  },
  side: {
    position: [4.15, 1.45, 0],
    target: [0, 1.05, 0]
  }
};

function CameraViewController({ cameraView }: { cameraView: CameraView }) {
  const { camera } = useThree();

  useEffect(() => {
    const config = cameraTargets[cameraView];
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateProjectionMatrix();
  }, [camera, cameraView]);

  return null;
}

function LoadingMessage() {
  return (
    <Html center>
      <div className="avatar-message">Loading avatar rig...</div>
    </Html>
  );
}

function MissingAvatarMessage() {
  return (
    <Html position={[0, 2.05, 0]} center>
      <div className="avatar-message">
        No GLB avatar found at <strong>/public/avatars/physio-avatar.glb</strong>.
        Using the built-in placeholder rig.
      </div>
    </Html>
  );
}

function ModelErrorMessage() {
  return (
    <Html position={[0, 2.05, 0]} center>
      <div className="avatar-message">
        The avatar file could not be loaded. Check the GLB path and bone mapping.
      </div>
    </Html>
  );
}

function LoadedAvatarRig({
  avatarUrl,
  onRootReady
}: {
  avatarUrl: string;
  onRootReady: (root: Object3D) => void;
}) {
  const { scene } = useGLTF(avatarUrl);
  const avatarScene = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    onRootReady(avatarScene);
  }, [avatarScene, onRootReady]);

  return <primitive object={avatarScene} />;
}

function ExerciseEnvironment({ exerciseId }: { exerciseId: string }) {
  if (exerciseId === "seated_knee_extension") {
    return (
      <group position={[0, 0, -0.08]}>
        <mesh receiveShadow position={[0, 0.72, 0.04]}>
          <boxGeometry args={[0.78, 0.08, 0.58]} />
          <meshStandardMaterial color="#d7c49f" roughness={0.72} />
        </mesh>
        <mesh receiveShadow position={[0, 1.08, -0.26]}>
          <boxGeometry args={[0.78, 0.78, 0.08]} />
          <meshStandardMaterial color="#c5b289" roughness={0.72} />
        </mesh>
        <mesh receiveShadow position={[0, 0.44, -0.16]}>
          <boxGeometry args={[0.68, 0.08, 0.16]} />
          <meshStandardMaterial color="#bda87f" roughness={0.72} />
        </mesh>
      </group>
    );
  }

  if (exerciseId === "wall_pushup") {
    return (
      <group>
        <mesh receiveShadow position={[0, 1.18, 1.18]}>
          <boxGeometry args={[2.7, 2.35, 0.06]} />
          <meshStandardMaterial color="#dfe8e6" transparent opacity={0.46} roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.18, 1.145]}>
          <boxGeometry args={[2.7, 0.03, 0.04]} />
          <meshStandardMaterial color="#9db7b0" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  if (exerciseId === "calf_raise" || exerciseId === "standing_hip_abduction") {
    return (
      <group position={[0.72, 0, 0.16]}>
        <mesh receiveShadow position={[0, 0.62, 0]}>
          <boxGeometry args={[0.08, 1.24, 0.08]} />
          <meshStandardMaterial color="#9a8664" roughness={0.7} />
        </mesh>
        <mesh receiveShadow position={[0, 1.18, 0]}>
          <boxGeometry args={[0.12, 0.08, 1.12]} />
          <meshStandardMaterial color="#c1ae87" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  return null;
}

function MotionDrivenAvatar({
  exercise,
  playbackMode,
  resetKey,
  tempoScale,
  avatarUrl,
  boneMapping,
  onPlaybackUpdate
}: Omit<AvatarSceneProps, "cameraView"> & { avatarUrl: string }) {
  const [availability, setAvailability] = useState<"checking" | "available" | "missing">(
    "checking"
  );
  const lastTickTime = useRef<number | null>(null);
  const controller = useMemo(
    () => new ExerciseMotionController(exercise, boneMapping ?? defaultBoneMapping),
    [boneMapping, exercise.exerciseId]
  );

  useEffect(() => {
    let isMounted = true;

    fetch(avatarUrl, { method: "HEAD" })
      .then((response) => {
        if (isMounted) {
          setAvailability(response.ok ? "available" : "missing");
        }
      })
      .catch(() => {
        if (isMounted) {
          setAvailability("missing");
        }
      });

    return () => {
      isMounted = false;
    };
  }, [avatarUrl]);

  useEffect(() => {
    controller.setTempoScale(tempoScale);
  }, [controller, tempoScale]);

  useEffect(() => {
    controller.reset();
    onPlaybackUpdate(controller.getSnapshot());
  }, [controller, onPlaybackUpdate, resetKey]);

  useEffect(() => {
    if (playbackMode === "playing") {
      controller.play();
    } else {
      controller.pause();
    }

    onPlaybackUpdate(controller.getSnapshot());
  }, [controller, onPlaybackUpdate, playbackMode]);

  useEffect(() => {
    if (playbackMode !== "playing") {
      lastTickTime.current = null;
      return;
    }

    controller.play();
    lastTickTime.current = Date.now();

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const previous = lastTickTime.current ?? now;
      lastTickTime.current = now;
      const deltaSeconds = Math.min(0.12, (now - previous) / 1000);
      const snapshot = controller.update(deltaSeconds);

      onPlaybackUpdate(snapshot);

      if (snapshot.isComplete) {
        window.clearInterval(intervalId);
      }
    }, 50);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [controller, onPlaybackUpdate, playbackMode]);

  const handleRootReady = useCallback(
    (root: Object3D | Group) => {
      controller.attachAvatar(root);
      onPlaybackUpdate(controller.getSnapshot());
    },
    [controller, onPlaybackUpdate]
  );

  if (availability === "available") {
    return (
      <AvatarLoadBoundary
        fallback={
          <>
            <PlaceholderAvatar
              exercise={exercise}
              onRootReady={handleRootReady}
            />
            <ModelErrorMessage />
          </>
        }
      >
        <Suspense fallback={<LoadingMessage />}>
          <LoadedAvatarRig avatarUrl={avatarUrl} onRootReady={handleRootReady} />
        </Suspense>
      </AvatarLoadBoundary>
    );
  }

  return (
    <>
      <PlaceholderAvatar
        exercise={exercise}
        message="Missing avatar"
        onRootReady={handleRootReady}
      />
      {availability === "missing" ? <MissingAvatarMessage /> : <LoadingMessage />}
    </>
  );
}

export function AvatarScene({
  exercise,
  cameraView,
  playbackMode,
  resetKey,
  tempoScale,
  avatarUrl = "/avatars/physio-avatar.glb",
  boneMapping = defaultBoneMapping,
  onPlaybackUpdate
}: AvatarSceneProps) {
  return (
    <div className="avatar-scene" data-playback-mode={playbackMode}>
      <Canvas
        camera={{ position: cameraTargets[cameraView].position, fov: 38 }}
        dpr={[1, 2]}
        shadows="percentage"
      >
        <color attach="background" args={["#eef4f1"]} />
        <ambientLight intensity={0.68} />
        <directionalLight
          castShadow
          intensity={2.4}
          position={[3, 4, 3]}
          shadow-mapSize-height={1024}
          shadow-mapSize-width={1024}
        />
        <hemisphereLight args={["#f7fbfa", "#9aac9f", 0.7]} />
        <CameraViewController cameraView={cameraView} />
        <MotionDrivenAvatar
          exercise={exercise}
          playbackMode={playbackMode}
          resetKey={resetKey}
          tempoScale={tempoScale}
          avatarUrl={avatarUrl}
          boneMapping={boneMapping}
          onPlaybackUpdate={onPlaybackUpdate}
        />
        <ExerciseEnvironment exerciseId={exercise.exerciseId} />
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <planeGeometry args={[7, 7]} />
          <shadowMaterial color="#1d2a26" opacity={0.13} />
        </mesh>
        <gridHelper args={[5, 10, "#9eb8b1", "#d6e4df"]} position={[0, 0, 0]} />
        <OrbitControls
          enablePan={false}
          maxDistance={6}
          minDistance={2.2}
          target={cameraTargets[cameraView].target}
        />
      </Canvas>
    </div>
  );
}
