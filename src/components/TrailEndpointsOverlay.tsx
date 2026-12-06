import React from 'react';
import { Html } from '@react-three/drei';
import { RoutePoint } from '../types/terrain';

interface TrailEndpointsOverlayProps {
  origin: RoutePoint | null;
  destination: RoutePoint | null;
  showLabels: boolean;
}

export const TrailEndpointsOverlay: React.FC<TrailEndpointsOverlayProps> = ({
  origin,
  destination,
  showLabels,
}) => {
  return (
    <group>
      {origin && (
        <group position={[origin.x, origin.y + 0.06, origin.z]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.28, 12]} />
            <meshStandardMaterial color="#facc15" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.1, 14, 14]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#f59e0b"
              emissiveIntensity={0.45}
              roughness={0.3}
            />
          </mesh>
          {showLabels && (
            <Html position={[0, 0.52, 0]} center zIndexRange={[16, 0]}>
              <div className="px-2 py-0.5 rounded-full bg-amber-950/90 border border-amber-400 text-[10px] font-mono font-bold text-amber-200 whitespace-nowrap shadow">
                Origem
              </div>
            </Html>
          )}
        </group>
      )}

      {destination && (
        <group position={[destination.x, destination.y + 0.06, destination.z]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.28, 12]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.1, 14, 14]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.45}
              roughness={0.3}
            />
          </mesh>
          {showLabels && (
            <Html position={[0, 0.52, 0]} center zIndexRange={[16, 0]}>
              <div className="px-2 py-0.5 rounded-full bg-sky-950/90 border border-sky-400 text-[10px] font-mono font-bold text-sky-200 whitespace-nowrap shadow">
                Destino
              </div>
            </Html>
          )}
        </group>
      )}
    </group>
  );
};
