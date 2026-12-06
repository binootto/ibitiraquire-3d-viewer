import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import {
  MeasurementPoint,
  SavedMeasurement,
  DistanceUnit,
} from '../types/terrain';

interface DistanceOverlayProps {
  pointA: MeasurementPoint | null;
  pointB: MeasurementPoint | null;
  savedMeasurements: SavedMeasurement[];
  unitScale: number;
  distanceUnit: DistanceUnit;
}

export const DistanceOverlay: React.FC<DistanceOverlayProps> = ({
  pointA,
  pointB,
  savedMeasurements,
  unitScale,
  distanceUnit,
}) => {
  const activeLine = useMemo(() => {
    if (!pointA || !pointB) return null;
    const pts = [
      new THREE.Vector3(pointA.x, pointA.y, pointA.z),
      new THREE.Vector3(pointB.x, pointB.y, pointB.z),
    ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: '#38bdf8' });
    return new THREE.Line(geom, mat);
  }, [pointA, pointB]);

  useEffect(() => {
    return () => {
      activeLine?.geometry.dispose();
      if (activeLine?.material instanceof THREE.Material) {
        activeLine.material.dispose();
      }
    };
  }, [activeLine]);

  const savedLines = useMemo(() => {
    return savedMeasurements.map((m) => {
      const pts = [
        new THREE.Vector3(m.pointA.x, m.pointA.y, m.pointA.z),
        new THREE.Vector3(m.pointB.x, m.pointB.y, m.pointB.z),
      ];
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: '#34d399' });
      return { id: m.id, line: new THREE.Line(geom, mat) };
    });
  }, [savedMeasurements]);

  useEffect(() => {
    return () => {
      savedLines.forEach((item) => {
        item.line.geometry.dispose();
        if (item.line.material instanceof THREE.Material) {
          item.line.material.dispose();
        }
      });
    };
  }, [savedLines]);

  const activeMidpoint = useMemo<[number, number, number] | null>(() => {
    if (!pointA || !pointB) return null;
    return [
      (pointA.x + pointB.x) / 2,
      (pointA.y + pointB.y) / 2 + 0.25,
      (pointA.z + pointB.z) / 2,
    ];
  }, [pointA, pointB]);

  const activeSummary = useMemo(() => {
    if (!pointA || !pointB) return null;
    const dx = pointB.x - pointA.x;
    const dy = pointB.y - pointA.y;
    const dz = pointB.z - pointA.z;
    const horiz = Math.sqrt(dx * dx + dz * dz);
    const dist3D = Math.sqrt(dx * dx + dy * dy + dz * dz) * unitScale;
    const slopePercent = horiz > 0.0001 ? (Math.abs(dy) / horiz) * 100 : 0;
    return {
      dist3D: dist3D.toFixed(2),
      slopePercent: slopePercent.toFixed(1),
    };
  }, [pointA, pointB, unitScale]);

  return (
    <group>
      {pointA && (
        <group position={[pointA.x, pointA.y, pointA.z]}>
          <mesh>
            <sphereGeometry args={[0.095, 16, 16]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <Html position={[0, 0.35, 0]} center zIndexRange={[20, 0]}>
            <div className="px-2 py-0.5 rounded-full bg-sky-950/90 border border-sky-400/80 text-sky-200 font-mono text-[10px] font-bold whitespace-nowrap shadow-lg">
              A
            </div>
          </Html>
        </group>
      )}

      {pointB && (
        <group position={[pointB.x, pointB.y, pointB.z]}>
          <mesh>
            <sphereGeometry args={[0.095, 16, 16]} />
            <meshBasicMaterial color="#f43f5e" />
          </mesh>
          <Html position={[0, 0.35, 0]} center zIndexRange={[20, 0]}>
            <div className="px-2 py-0.5 rounded-full bg-rose-950/90 border border-rose-400/80 text-rose-200 font-mono text-[10px] font-bold whitespace-nowrap shadow-lg">
              B
            </div>
          </Html>
        </group>
      )}

      {activeLine && <primitive object={activeLine} />}

      {activeMidpoint && activeSummary && (
        <Html position={activeMidpoint} center zIndexRange={[25, 0]}>
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-sky-400/70 text-sky-200 font-mono text-[11px] whitespace-nowrap shadow-xl backdrop-blur-md">
            {activeSummary.dist3D} {distanceUnit} · {activeSummary.slopePercent}%
          </div>
        </Html>
      )}

      {savedLines.map(({ id, line }) => {
        const item = savedMeasurements.find((m) => m.id === id);
        if (!item) return null;
        const mid: [number, number, number] = [
          (item.pointA.x + item.pointB.x) / 2,
          (item.pointA.y + item.pointB.y) / 2 + 0.22,
          (item.pointA.z + item.pointB.z) / 2,
        ];
        const scaledDist = (item.rawDistance3D * unitScale).toFixed(2);
        return (
          <group key={id}>
            <primitive object={line} />
            <Html position={mid} center zIndexRange={[18, 0]}>
              <div className="px-2 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-400/70 text-emerald-200 font-mono text-[10px] whitespace-nowrap shadow-lg backdrop-blur-md">
                {item.label}: {scaledDist} {distanceUnit} ({item.slopePercent.toFixed(1)}%)
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
};
