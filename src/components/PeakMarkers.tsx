import React from 'react';
import { Html } from '@react-three/drei';
import { MapPin } from 'lucide-react';
import { PeakPOI, CalibratedPoint } from '../types/terrain';

interface PeakMarkersProps {
  peaks: PeakPOI[];
  selectedPeakId: string | null;
  showLabels: boolean;
  calibratedPoint: CalibratedPoint | null;
  onSelectPeak: (peak: PeakPOI) => void;
}

export const PeakMarkers: React.FC<PeakMarkersProps> = ({
  peaks,
  selectedPeakId,
  showLabels,
  calibratedPoint,
  onSelectPeak,
}) => {
  return (
    <group>
      {peaks.map((peak) => {
        const isSelected = peak.id === selectedPeakId;

        return (
          <group key={peak.id} position={peak.position}>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
              <meshBasicMaterial
                color={isSelected ? '#34d399' : '#38bdf8'}
                transparent
                opacity={0.85}
              />
            </mesh>

            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[isSelected ? 0.09 : 0.06, 16, 16]} />
              <meshBasicMaterial color={isSelected ? '#34d399' : '#f8fafc'} />
            </mesh>

            {showLabels && (
              <Html
                position={[0, 0.62, 0]}
                center
                distanceFactor={14}
                zIndexRange={[20, 0]}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPeak(peak);
                  }}
                  className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full border backdrop-blur-md transition-all duration-200 whitespace-nowrap shadow-lg cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 scale-110 shadow-emerald-950/60'
                      : 'bg-slate-950/80 border-slate-700/80 text-slate-200 hover:border-sky-400 hover:bg-slate-900/90'
                  }`}
                >
                  <MapPin
                    className={`w-3 h-3 ${
                      isSelected ? 'text-emerald-300' : 'text-sky-400'
                    }`}
                  />
                  <span className="text-xs font-semibold tracking-tight">
                    {peak.name}
                  </span>
                  {typeof peak.altitude === 'number' && (
                    <span className="text-[10px] font-mono opacity-75">
                      {peak.altitude}m
                    </span>
                  )}
                </button>
              </Html>
            )}
          </group>
        );
      })}

      {calibratedPoint && (
        <group position={[calibratedPoint.x, calibratedPoint.y, calibratedPoint.z]}>
          <mesh position={[0, 0.25, 0]}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          <Html position={[0, 0.55, 0]} center>
            <div className="px-2.5 py-1 rounded-md bg-amber-950/90 border border-amber-400/80 text-amber-200 font-mono text-[11px] whitespace-nowrap shadow-xl backdrop-blur-md">
              [{calibratedPoint.x}, {calibratedPoint.y}, {calibratedPoint.z}]
            </div>
          </Html>
        </group>
      )}
    </group>
  );
};
