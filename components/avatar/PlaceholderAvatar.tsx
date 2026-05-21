"use client";

import { useEffect, useRef } from "react";
import type { Group } from "three";
import type { Exercise } from "@/types/exercise";

interface PlaceholderAvatarProps {
  exercise: Exercise;
  message?: string;
  onRootReady: (root: Group) => void;
}

function Limb({
  length,
  radius = 0.055,
  color = "#7fa69e"
}: {
  length: number;
  radius?: number;
  color?: string;
}) {
  return (
    <mesh castShadow position={[0, -length / 2, 0]}>
      <capsuleGeometry args={[radius, Math.max(0.01, length - radius * 2), 8, 16]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

function Foot({ color = "#46635d" }: { color?: string }) {
  return (
    <mesh castShadow position={[0, -0.05, 0.09]}>
      <boxGeometry args={[0.16, 0.08, 0.28]} />
      <meshStandardMaterial color={color} roughness={0.58} />
    </mesh>
  );
}

export function PlaceholderAvatar({
  exercise,
  message,
  onRootReady
}: PlaceholderAvatarProps) {
  const rootRef = useRef<Group>(null);
  const isSeated = exercise.startingPosition.toLowerCase().includes("seated");

  useEffect(() => {
    if (rootRef.current) {
      onRootReady(rootRef.current);
    }
  }, [onRootReady]);

  return (
    <group>
      {isSeated ? (
        <group position={[0, 0.44, -0.12]}>
          <mesh receiveShadow position={[0, 0.08, 0]}>
            <boxGeometry args={[0.72, 0.08, 0.58]} />
            <meshStandardMaterial color="#d9c7a3" roughness={0.72} />
          </mesh>
          <mesh receiveShadow position={[0, 0.58, 0.25]}>
            <boxGeometry args={[0.72, 0.8, 0.08]} />
            <meshStandardMaterial color="#c8b58f" roughness={0.72} />
          </mesh>
        </group>
      ) : null}

      <group ref={rootRef} name="AvatarPlaceholder" position={[0, isSeated ? 0.54 : 0.08, 0]}>
        <group name="Hips" position={[0, 1.02, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.5, 0.2, 0.22]} />
            <meshStandardMaterial color="#35534d" roughness={0.55} />
          </mesh>

          <group name="Spine" position={[0, 0.15, 0]}>
            <mesh castShadow position={[0, 0.32, 0]}>
              <capsuleGeometry args={[0.18, 0.38, 8, 18]} />
              <meshStandardMaterial color="#5b8d84" roughness={0.55} />
            </mesh>

            <group name="Neck" position={[0, 0.66, 0]}>
              <mesh castShadow position={[0, 0.06, 0]}>
                <capsuleGeometry args={[0.06, 0.05, 6, 12]} />
                <meshStandardMaterial color="#6e8e88" roughness={0.55} />
              </mesh>
              <group name="Head" position={[0, 0.22, 0]}>
                <mesh castShadow>
                  <sphereGeometry args={[0.16, 24, 24]} />
                  <meshStandardMaterial color="#c9b596" roughness={0.62} />
                </mesh>
              </group>
            </group>

            <group name="RightArm" position={[-0.28, 0.49, 0]} rotation={[0, 0, 0.05]}>
              <Limb length={0.42} color="#6fa49a" />
              <group name="RightForeArm" position={[0, -0.42, 0]}>
                <Limb length={0.38} color="#86b3ab" />
                <group name="RightHand" position={[0, -0.4, 0]}>
                  <mesh castShadow>
                    <sphereGeometry args={[0.065, 16, 16]} />
                    <meshStandardMaterial color="#c9b596" roughness={0.62} />
                  </mesh>
                </group>
              </group>
            </group>

            <group name="LeftArm" position={[0.28, 0.49, 0]} rotation={[0, 0, -0.05]}>
              <Limb length={0.42} color="#6fa49a" />
              <group name="LeftForeArm" position={[0, -0.42, 0]}>
                <Limb length={0.38} color="#86b3ab" />
                <group name="LeftHand" position={[0, -0.4, 0]}>
                  <mesh castShadow>
                    <sphereGeometry args={[0.065, 16, 16]} />
                    <meshStandardMaterial color="#c9b596" roughness={0.62} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>

          <group name="RightUpLeg" position={[-0.16, -0.08, 0]}>
            <Limb length={0.52} color="#476f68" />
            <group name="RightLeg" position={[0, -0.52, 0]}>
              <Limb length={0.5} color="#6f958d" />
              <group name="RightFoot" position={[0, -0.5, 0]}>
                <Foot />
              </group>
            </group>
          </group>

          <group name="LeftUpLeg" position={[0.16, -0.08, 0]}>
            <Limb length={0.52} color="#476f68" />
            <group name="LeftLeg" position={[0, -0.52, 0]}>
              <Limb length={0.5} color="#6f958d" />
              <group name="LeftFoot" position={[0, -0.5, 0]}>
                <Foot />
              </group>
            </group>
          </group>
        </group>
      </group>

      {message ? (
        <group position={[0, 2.25, 0]}>
          <mesh>
            <boxGeometry args={[0.02, 0.02, 0.02]} />
            <meshStandardMaterial transparent opacity={0} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}
