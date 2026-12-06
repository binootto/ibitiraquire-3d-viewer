import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import {
  RenderMode,
  CalibratedPoint,
  MeasurementPoint,
  CampPropType,
  RoutePoint,
} from '../types/terrain';

export interface TerrainSurfaceSample {
  position: [number, number, number];
  slopePercent: number;
  slopeDegrees: number;
}

export type TrailTargetPickMode = 'origin' | 'destination' | null;

interface TerrainMeshProps {
  meshRef?: React.Ref<THREE.Mesh>;
  geometry: THREE.BufferGeometry;
  minY: number;
  maxY: number;
  surfaceMinY: number;
  renderMode: RenderMode;
  safeSlopeThreshold: number;
  calibrationMode: boolean;
  measureMode: boolean;
  routeRecording: boolean;
  trailPickMode: TrailTargetPickMode;
  campPlaceType: CampPropType | null;
  movingCampPropId: string | null;
  draggingCampPropId: string | null;
  heightCutEnabled: boolean;
  heightCutY: number;
  onCalibratePoint: (point: CalibratedPoint) => void;
  onMeasurePoint: (point: MeasurementPoint) => void;
  onAddRoutePoint: (point: RoutePoint) => void;
  onPickTrailTargetPoint: (mode: 'origin' | 'destination', point: RoutePoint) => void;
  onPlaceCampProp: (type: CampPropType, sample: TerrainSurfaceSample) => void;
  onMoveCampPropTo: (id: string, sample: TerrainSurfaceSample) => void;
}

export const TerrainMesh: React.FC<TerrainMeshProps> = ({
  meshRef,
  geometry,
  minY,
  maxY,
  surfaceMinY,
  renderMode,
  safeSlopeThreshold,
  calibrationMode,
  measureMode,
  routeRecording,
  trailPickMode,
  campPlaceType,
  movingCampPropId,
  draggingCampPropId,
  heightCutEnabled,
  heightCutY,
  onCalibratePoint,
  onMeasurePoint,
  onAddRoutePoint,
  onPickTrailTargetPoint,
  onPlaceCampProp,
  onMoveCampPropTo,
}) => {
  const customMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.88,
      metalness: 0.04,
      flatShading: false,
      side: THREE.DoubleSide,
    });

    mat.userData.uMinY = { value: surfaceMinY };
    mat.userData.uMaxY = { value: maxY };
    mat.userData.uMode = { value: 0 };
    mat.userData.uSafeSlopePct = { value: safeSlopeThreshold };
    mat.userData.uCutEnabled = { value: 0 };
    mat.userData.uCutY = { value: maxY };

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMinY = mat.userData.uMinY;
      shader.uniforms.uMaxY = mat.userData.uMaxY;
      shader.uniforms.uMode = mat.userData.uMode;
      shader.uniforms.uSafeSlopePct = mat.userData.uSafeSlopePct;
      shader.uniforms.uCutEnabled = mat.userData.uCutEnabled;
      shader.uniforms.uCutY = mat.userData.uCutY;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform float uMinY;
          uniform float uMaxY;
          uniform int uMode;
          uniform float uSafeSlopePct;
          uniform int uCutEnabled;
          uniform float uCutY;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          `
        )
        .replace(
          '#include <clipping_planes_fragment>',
          `
          #include <clipping_planes_fragment>
          if (uCutEnabled == 1 && vWorldPos.y > uCutY) {
            discard;
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float span = max(uMaxY - uMinY, 0.001);
          float h = clamp((vWorldPos.y - uMinY) / span, 0.0, 1.0);
          vec3 nrm = normalize(vWorldNormal);
          float isWall = step(abs(nrm.y), 0.12);
          float slope = 1.0 - clamp(abs(nrm.y), 0.0, 1.0);

          vec3 deepValley = vec3(0.05, 0.16, 0.10);
          vec3 forestMid  = vec3(0.12, 0.29, 0.15);
          vec3 cloudElf   = vec3(0.25, 0.34, 0.18);
          vec3 graniteLow = vec3(0.34, 0.33, 0.31);
          vec3 peakRock   = vec3(0.52, 0.50, 0.46);
          vec3 baseWall   = vec3(0.08, 0.10, 0.13);

          vec3 topoColor = mix(deepValley, forestMid, smoothstep(0.0, 0.35, h));
          topoColor = mix(topoColor, cloudElf, smoothstep(0.35, 0.62, h));
          topoColor = mix(topoColor, graniteLow, smoothstep(0.60, 0.84, h));
          topoColor = mix(topoColor, peakRock, smoothstep(0.84, 1.0, h));

          topoColor = mix(topoColor, graniteLow, smoothstep(0.38, 0.72, slope) * 0.65);
          topoColor = mix(topoColor, baseWall, isWall * 0.85);

          if (uMode == 1) {
            float interval = span / 26.0;
            float coord = vWorldPos.y / interval;
            float dist = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), 0.0001);
            float minorLine = 1.0 - min(dist, 1.0);

            float majorCoord = vWorldPos.y / (interval * 5.0);
            float majorDist = abs(fract(majorCoord - 0.5) - 0.5) / max(fwidth(majorCoord), 0.0001);
            float majorLine = 1.0 - min(majorDist, 1.0);

            vec3 baseDark = mix(vec3(0.03, 0.06, 0.09), topoColor * 0.45, 0.65);
            vec3 lineColor = mix(vec3(0.12, 0.72, 0.58), vec3(0.92, 0.70, 0.24), h);

            vec3 contourFinal = mix(baseDark, lineColor, minorLine * 0.55 * (1.0 - isWall));
            contourFinal = mix(contourFinal, vec3(0.94, 0.90, 0.80), majorLine * 0.88 * (1.0 - isWall));
            diffuseColor.rgb = contourFinal;
          } else if (uMode == 2) {
            float slopePct = (sqrt(max(1.0 - nrm.y * nrm.y, 0.0)) / max(abs(nrm.y), 0.0001)) * 100.0;
            float safeLimit = max(uSafeSlopePct, 5.0);
            float ratio = slopePct / safeLimit;

            vec3 gentleGreen = vec3(0.10, 0.68, 0.36);
            vec3 cautionAmber = vec3(0.95, 0.68, 0.12);
            vec3 steepRed = vec3(0.93, 0.20, 0.20);
            vec3 extremeCrimson = vec3(0.62, 0.05, 0.14);

            vec3 heatColor = mix(gentleGreen, cautionAmber, smoothstep(0.35, 0.85, ratio));
            heatColor = mix(heatColor, steepRed, smoothstep(0.85, 1.15, ratio));
            heatColor = mix(heatColor, extremeCrimson, smoothstep(1.15, 2.0, ratio));

            float reliefShade = mix(0.72, 1.12, clamp(abs(nrm.y), 0.0, 1.0));
            diffuseColor.rgb = heatColor * reliefShade;
          } else {
            diffuseColor.rgb = topoColor;
          }

          if (uCutEnabled == 1 && abs(vWorldPos.y - uCutY) < max(span * 0.012, 0.025)) {
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.75, 0.14), 0.75);
          }
          `
        );
    };

    mat.customProgramCacheKey = () => 'ibitiraquire-topo-shader-v15';
    return mat;
  }, []);

  useEffect(() => {
    customMaterial.userData.uMinY.value = surfaceMinY;
    customMaterial.userData.uMaxY.value = maxY;
    customMaterial.userData.uMode.value =
      renderMode === 'contours' ? 1 : renderMode === 'slope' ? 2 : 0;
    customMaterial.userData.uSafeSlopePct.value = safeSlopeThreshold;
    customMaterial.userData.uCutEnabled.value = heightCutEnabled ? 1 : 0;
    customMaterial.userData.uCutY.value = heightCutY;
    customMaterial.wireframe = renderMode === 'wireframe';
    customMaterial.needsUpdate = true;
  }, [
    customMaterial,
    surfaceMinY,
    maxY,
    renderMode,
    safeSlopeThreshold,
    heightCutEnabled,
    heightCutY,
  ]);

  useEffect(() => {
    return () => {
      customMaterial.dispose();
    };
  }, [customMaterial]);

  const computeSlopeFromNormal = (normal?: THREE.Vector3) => {
    if (!normal) {
      return { slopePercent: 0, slopeDegrees: 0 };
    }
    const n = normal.clone().normalize();
    const horiz = Math.sqrt(n.x * n.x + n.z * n.z);
    const absY = Math.max(Math.abs(n.y), 0.0001);
    const slopePercent = (horiz / absY) * 100;
    const slopeDegrees = (Math.atan(horiz / absY) * 180) / Math.PI;
    return {
      slopePercent: Number(slopePercent.toFixed(1)),
      slopeDegrees: Number(slopeDegrees.toFixed(1)),
    };
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (draggingCampPropId) return;
    if (
      !calibrationMode &&
      !measureMode &&
      !routeRecording &&
      !trailPickMode &&
      !campPlaceType &&
      !movingCampPropId
    ) {
      return;
    }
    e.stopPropagation();

    const pt = e.point;
    const rounded: [number, number, number] = [
      Number(pt.x.toFixed(3)),
      Number(pt.y.toFixed(3)),
      Number(pt.z.toFixed(3)),
    ];

    if (movingCampPropId || campPlaceType) {
      const worldNormal = e.face
        ? e.face.normal.clone().transformDirection(e.object.matrixWorld)
        : undefined;
      const { slopePercent, slopeDegrees } = computeSlopeFromNormal(worldNormal);
      const sample: TerrainSurfaceSample = {
        position: rounded,
        slopePercent,
        slopeDegrees,
      };

      if (movingCampPropId) {
        onMoveCampPropTo(movingCampPropId, sample);
      } else if (campPlaceType) {
        onPlaceCampProp(campPlaceType, sample);
      }
      return;
    }

    if (trailPickMode) {
      onPickTrailTargetPoint(trailPickMode, {
        x: rounded[0],
        y: rounded[1],
        z: rounded[2],
      });
      return;
    }

    if (routeRecording) {
      onAddRoutePoint({
        x: rounded[0],
        y: rounded[1],
        z: rounded[2],
      });
      return;
    }

    if (measureMode) {
      onMeasurePoint({
        x: rounded[0],
        y: rounded[1],
        z: rounded[2],
      });
      return;
    }

    if (calibrationMode) {
      const baseRef = surfaceMinY || minY;
      const span = Math.max(maxY - baseRef, 0.001);
      const normH = Math.max(0, Math.min(1, (pt.y - baseRef) / span));
      const estimatedAltitude = Math.round(900 + normH * (1877 - 900));

      onCalibratePoint({
        x: rounded[0],
        y: rounded[1],
        z: rounded[2],
        estimatedAltitude,
      });
    }
  };

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={customMaterial}
      castShadow
      receiveShadow
      onPointerDown={handlePointerDown}
    />
  );
};
