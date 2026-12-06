import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { ThreeEvent } from '@react-three/fiber';
import { CampProp, DistanceUnit } from '../types/terrain';
import { TerrainSurfaceSample } from './TerrainMesh';

interface CampPropsOverlayProps {
  props: CampProp[];
  showLabels: boolean;
  unitScale: number;
  distanceUnit: DistanceUnit;
  selectedCampPropId: string | null;
  movingCampPropId: string | null;
  draggingCampPropId: string | null;
  terrainMeshRef: React.RefObject<THREE.Mesh | null>;
  onSelectCampProp: (id: string | null) => void;
  onStartDragCampProp: (id: string) => void;
  onDragCampProp: (id: string, sample: TerrainSurfaceSample) => void;
  onEndDragCampProp: () => void;
}

function computeSlopeFromNormal(normal?: THREE.Vector3) {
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
}

export const CampPropsOverlay: React.FC<CampPropsOverlayProps> = ({
  props,
  showLabels,
  unitScale,
  distanceUnit,
  selectedCampPropId,
  movingCampPropId,
  draggingCampPropId,
  terrainMeshRef,
  onSelectCampProp,
  onStartDragCampProp,
  onDragCampProp,
  onEndDragCampProp,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { camera, gl, controls } = useThree();
  const raycasterRef = useRef(new THREE.Raycaster());
  const downRaycasterRef = useRef(new THREE.Raycaster());
  const pointerNdcRef = useRef(new THREE.Vector2());
  const lastValidSampleRef = useRef<TerrainSurfaceSample | null>(null);

  useEffect(() => {
    const orbit = controls as { enabled?: boolean } | null;
    if (orbit && typeof orbit.enabled === 'boolean') {
      orbit.enabled = !draggingCampPropId;
    }
    return () => {
      if (orbit && typeof orbit.enabled === 'boolean') {
        orbit.enabled = true;
      }
    };
  }, [draggingCampPropId, controls]);

  useEffect(() => {
    if (!draggingCampPropId) {
      lastValidSampleRef.current = null;
      return;
    }

    const activeProp = props.find((p) => p.id === draggingCampPropId);
    if (activeProp) {
      lastValidSampleRef.current = {
        position: activeProp.position,
        slopePercent: activeProp.slopePercent,
        slopeDegrees: activeProp.slopeDegrees,
      };
    }

    const dom = gl.domElement;

    const sampleClampedTerrainPoint = (
      clampedX: number,
      clampedZ: number,
      box: THREE.Box3,
      mesh: THREE.Mesh
    ): TerrainSurfaceSample => {
      const topY = box.max.y + 50;
      const origin = new THREE.Vector3(clampedX, topY, clampedZ);
      const downDir = new THREE.Vector3(0, -1, 0);
      downRaycasterRef.current.set(origin, downDir);
      downRaycasterRef.current.near = 0;
      downRaycasterRef.current.far = Math.max(100, (box.max.y - box.min.y) + 120);

      const hits = downRaycasterRef.current.intersectObject(mesh, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const worldNormal = hit.face
          ? hit.face.normal.clone().transformDirection(mesh.matrixWorld)
          : undefined;
        const { slopePercent, slopeDegrees } = computeSlopeFromNormal(worldNormal);
        return {
          position: [
            Number(clampedX.toFixed(3)),
            Number(hit.point.y.toFixed(3)),
            Number(clampedZ.toFixed(3)),
          ],
          slopePercent,
          slopeDegrees,
        };
      }

      const fallbackY = lastValidSampleRef.current?.position[1] ?? box.max.y;
      const fallbackSlopePct = lastValidSampleRef.current?.slopePercent ?? 0;
      const fallbackSlopeDeg = lastValidSampleRef.current?.slopeDegrees ?? 0;

      return {
        position: [
          Number(clampedX.toFixed(3)),
          Number(fallbackY.toFixed(3)),
          Number(clampedZ.toFixed(3)),
        ],
        slopePercent: fallbackSlopePct,
        slopeDegrees: fallbackSlopeDeg,
      };
    };

    const sampleTerrainAtClientXY = (
      clientX: number,
      clientY: number
    ): TerrainSurfaceSample | null => {
      const mesh = terrainMeshRef.current;
      if (!mesh) return null;

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      pointerNdcRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdcRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(pointerNdcRef.current, camera);
      const hits = raycasterRef.current.intersectObject(mesh, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const pt = hit.point;
        const worldNormal = hit.face
          ? hit.face.normal.clone().transformDirection(mesh.matrixWorld)
          : undefined;
        const { slopePercent, slopeDegrees } = computeSlopeFromNormal(worldNormal);

        const sample: TerrainSurfaceSample = {
          position: [
            Number(pt.x.toFixed(3)),
            Number(pt.y.toFixed(3)),
            Number(pt.z.toFixed(3)),
          ],
          slopePercent,
          slopeDegrees,
        };
        lastValidSampleRef.current = sample;
        return sample;
      }

      // Cursor saiu da malha STL: projeta no plano horizontal da última cota conhecida
      // e limita X e Z às bordas do bounding box do terreno.
      const box = new THREE.Box3().setFromObject(mesh);
      if (box.isEmpty()) return lastValidSampleRef.current;

      const planeY =
        lastValidSampleRef.current?.position[1] ??
        (box.min.y + box.max.y) * 0.5;
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
      const planeHit = new THREE.Vector3();
      const intersectedPlane = raycasterRef.current.ray.intersectPlane(plane, planeHit);

      const candidateX = intersectedPlane
        ? planeHit.x
        : lastValidSampleRef.current?.position[0] ?? 0;
      const candidateZ = intersectedPlane
        ? planeHit.z
        : lastValidSampleRef.current?.position[2] ?? 0;

      const clampedX = Math.max(box.min.x, Math.min(box.max.x, candidateX));
      const clampedZ = Math.max(box.min.z, Math.min(box.max.z, candidateZ));

      const clampedSample = sampleClampedTerrainPoint(clampedX, clampedZ, box, mesh);
      lastValidSampleRef.current = clampedSample;
      return clampedSample;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const sample = sampleTerrainAtClientXY(e.clientX, e.clientY);
      if (sample) {
        onDragCampProp(draggingCampPropId, sample);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const sample = sampleTerrainAtClientXY(e.clientX, e.clientY);
      if (sample) {
        onDragCampProp(draggingCampPropId, sample);
      }
      onEndDragCampProp();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingCampPropId, gl, camera, terrainMeshRef, onDragCampProp, onEndDragCampProp, props]);

  const handleItemPointerDown = (e: ThreeEvent<PointerEvent>, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelectCampProp(id);
    onStartDragCampProp(id);
  };

  return (
    <group>
      {props.map((item) => {
        const [x, y, z] = item.position;
        const isSelected = item.id === selectedCampPropId;
        const isMoving = item.id === movingCampPropId || item.id === draggingCampPropId;
        const isHovered = item.id === hoveredId;
        const elevScaled = (y * unitScale).toFixed(2);
        const showDetail = isSelected || isMoving || isHovered;

        const labelBox = showLabels ? (
          <Html
            position={[0, item.type === 'tent' ? 0.38 : 0.42, 0]}
            center
            zIndexRange={[16, 0]}
          >
            <div
              className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-semibold whitespace-nowrap shadow-md ${
                isMoving
                  ? 'bg-sky-950/95 border border-sky-400 text-sky-200'
                  : isSelected
                  ? 'bg-amber-900/95 border border-amber-300 text-amber-100'
                  : item.type === 'tent'
                  ? 'bg-amber-950/90 border border-amber-400/75 text-amber-200'
                  : 'bg-sky-950/90 border border-sky-400/75 text-sky-200'
              }`}
            >
              <div>{item.label}</div>
              {showDetail && (
                <div className="text-[9px] font-normal opacity-90">
                  Cota: {elevScaled} {distanceUnit} · Decl.: {item.slopePercent.toFixed(1)}% ({item.slopeDegrees.toFixed(1)}°)
                </div>
              )}
            </div>
          </Html>
        ) : null;

        if (item.type === 'tent') {
          return (
            <group
              key={item.id}
              position={[x, y, z]}
              rotation={[0, item.rotationY, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(item.id);
              }}
              onPointerOut={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
              onPointerDown={(e) => handleItemPointerDown(e, item.id)}
            >
              {(isSelected || isMoving) && (
                <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.24, 0.29, 24]} />
                  <meshBasicMaterial color={isMoving ? '#38bdf8' : '#fbbf24'} />
                </mesh>
              )}
              <mesh position={[0, 0.11, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[0.24, 0.24, 4]} />
                <meshStandardMaterial color={item.color} roughness={0.65} metalness={0.05} />
              </mesh>
              <mesh position={[0, 0.015, 0]} castShadow>
                <boxGeometry args={[0.3, 0.03, 0.3]} />
                <meshStandardMaterial color="#0f172a" roughness={0.8} />
              </mesh>
              {labelBox}
            </group>
          );
        }

        return (
          <group
            key={item.id}
            position={[x, y, z]}
            rotation={[0, item.rotationY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(item.id);
            }}
            onPointerOut={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
            onPointerDown={(e) => handleItemPointerDown(e, item.id)}
          >
            {(isSelected || isMoving) && (
              <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.12, 0.16, 24]} />
                <meshBasicMaterial color={isMoving ? '#38bdf8' : '#fbbf24'} />
              </mesh>
            )}
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.06, 0.08, 10]} />
              <meshStandardMaterial color="#1e293b" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.06, 0.14, 12]} />
              <meshStandardMaterial color={item.color} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.15, -0.055]} castShadow>
              <boxGeometry args={[0.08, 0.11, 0.045]} />
              <meshStandardMaterial color="#334155" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.255, 0]} castShadow>
              <sphereGeometry args={[0.055, 14, 14]} />
              <meshStandardMaterial color="#fde68a" roughness={0.5} />
            </mesh>
            {labelBox}
          </group>
        );
      })}
    </group>
  );
};
