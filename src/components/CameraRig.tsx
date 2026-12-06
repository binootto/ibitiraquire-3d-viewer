import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PeakPOI } from '../types/terrain';

export type CameraActionType =
  | 'reset'
  | 'rotate-left'
  | 'rotate-right'
  | 'top-view'
  | 'side-view';

export interface CameraActionCommand {
  type: CameraActionType;
  seq: number;
}

interface CameraRigProps {
  selectedPeak: PeakPOI | null;
  resetTrigger: number;
  cameraAction: CameraActionCommand | null;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 9.5, 13.5);
const DEFAULT_TARGET = new THREE.Vector3(0, 1.2, 0);

export const CameraRig: React.FC<CameraRigProps> = ({
  selectedPeak,
  resetTrigger,
  cameraAction,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const desiredPos = useRef<THREE.Vector3>(DEFAULT_CAMERA_POS.clone());
  const desiredTarget = useRef<THREE.Vector3>(DEFAULT_TARGET.clone());
  const isAnimating = useRef<boolean>(false);

  useEffect(() => {
    if (!selectedPeak) return;

    const [px, py, pz] = selectedPeak.position;
    const [ox, oy, oz] = selectedPeak.cameraOffset;

    desiredTarget.current.set(px, py, pz);
    desiredPos.current.set(px + ox * 0.55, py + oy * 0.55, pz + oz * 0.55);
    isAnimating.current = true;
  }, [selectedPeak]);

  useEffect(() => {
    if (resetTrigger === 0) return;
    desiredPos.current.copy(DEFAULT_CAMERA_POS);
    desiredTarget.current.copy(DEFAULT_TARGET);
    isAnimating.current = true;
  }, [resetTrigger]);

  useEffect(() => {
    if (!cameraAction) return;
    const controls = controlsRef.current;
    if (!controls) return;

    const target = controls.target.clone();
    const offset = camera.position.clone().sub(target);

    if (cameraAction.type === 'rotate-left') {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
      desiredTarget.current.copy(target);
      desiredPos.current.copy(target).add(offset);
      isAnimating.current = true;
    } else if (cameraAction.type === 'rotate-right') {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 4);
      desiredTarget.current.copy(target);
      desiredPos.current.copy(target).add(offset);
      isAnimating.current = true;
    } else if (cameraAction.type === 'top-view') {
      const dist = Math.max(offset.length(), 10);
      desiredTarget.current.set(0, 1.0, 0);
      desiredPos.current.set(0, dist * 1.15, 0.01);
      isAnimating.current = true;
    } else if (cameraAction.type === 'side-view') {
      const dist = Math.max(offset.length(), 12);
      desiredTarget.current.set(0, 1.2, 0);
      desiredPos.current.set(dist, 3.2, 0);
      isAnimating.current = true;
    } else if (cameraAction.type === 'reset') {
      desiredPos.current.copy(DEFAULT_CAMERA_POS);
      desiredTarget.current.copy(DEFAULT_TARGET);
      isAnimating.current = true;
    }
  }, [cameraAction, camera]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (controls.target.y < 0.1) {
      controls.target.y = 0.1;
    }

    if (isAnimating.current) {
      const step = 1 - Math.exp(-5.0 * delta);
      camera.position.lerp(desiredPos.current, step);
      controls.target.lerp(desiredTarget.current, step);
      controls.update();

      const posDist = camera.position.distanceTo(desiredPos.current);
      const tgtDist = controls.target.distanceTo(desiredTarget.current);

      if (posDist < 0.03 && tgtDist < 0.03) {
        isAnimating.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minDistance={1.8}
      maxDistance={28}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI / 2 - 0.04}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
};
