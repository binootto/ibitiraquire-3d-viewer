import React from 'react';
import { Line, Html } from '@react-three/drei';
import { TrailRoute, RoutePoint, DistanceUnit } from '../types/terrain';

interface TrailRoutesOverlayProps {
  routes: TrailRoute[];
  draftPoints: RoutePoint[];
  draftColor: string;
  activeRouteId: string | null;
  showLabels: boolean;
  unitScale: number;
  distanceUnit: DistanceUnit;
  safeSlopeThreshold: number;
}

const STEEP_HIGHLIGHT_COLOR = '#ef4444';

function segmentSlopePercent(a: RoutePoint, b: RoutePoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const horiz = Math.hypot(dx, dz);
  if (horiz < 0.0001) return 0;
  return Number(((Math.abs(dy) / horiz) * 100).toFixed(1));
}

export const TrailRoutesOverlay: React.FC<TrailRoutesOverlayProps> = ({
  routes,
  draftPoints,
  draftColor,
  activeRouteId,
  showLabels,
  unitScale,
  distanceUnit,
  safeSlopeThreshold,
}) => {
  const renderSegmentedRouteLines = (
    pts: RoutePoint[],
    baseColor: string,
    lineWidth: number,
    opacity: number,
    keyPrefix: string
  ) => {
    const segments: React.ReactNode[] = [];
    for (let i = 1; i < pts.length; i++) {
      const pA = pts[i - 1];
      const pB = pts[i];
      const slopePct = segmentSlopePercent(pA, pB);
      const isSteep = slopePct > safeSlopeThreshold;
      const segColor = isSteep ? STEEP_HIGHLIGHT_COLOR : baseColor;
      const segWidth = isSteep ? Math.max(lineWidth + 1.5, 4.5) : lineWidth;

      segments.push(
        <Line
          key={`${keyPrefix}-seg-${i}`}
          points={[
            [pA.x, pA.y + 0.04, pA.z],
            [pB.x, pB.y + 0.04, pB.z],
          ]}
          color={segColor}
          lineWidth={segWidth}
          transparent
          opacity={opacity}
        />
      );
    }
    return segments;
  };

  return (
    <group>
      {routes.map((route) => {
        if (route.points.length < 2) return null;
        const isActive = route.id === activeRouteId;
        const midIdx = Math.floor(route.points.length / 2);
        const midPt = route.points[midIdx];

        let steepCount = 0;
        let maxSegSlope = 0;
        for (let i = 1; i < route.points.length; i++) {
          const s = segmentSlopePercent(route.points[i - 1], route.points[i]);
          if (s > maxSegSlope) maxSegSlope = s;
          if (s > safeSlopeThreshold) steepCount += 1;
        }

        return (
          <group key={route.id}>
            {renderSegmentedRouteLines(
              route.points,
              route.color,
              isActive ? 4.2 : 2.8,
              isActive ? 0.98 : 0.82,
              route.id
            )}

            {route.points.map((pt, idx) => {
              const isStart = idx === 0;
              const isEnd = idx === route.points.length - 1;
              const prevSteep =
                idx > 0 && segmentSlopePercent(route.points[idx - 1], pt) > safeSlopeThreshold;
              const nextSteep =
                idx < route.points.length - 1 &&
                segmentSlopePercent(pt, route.points[idx + 1]) > safeSlopeThreshold;
              const nodeIsSteep = prevSteep || nextSteep;

              if (!isStart && !isEnd && !isActive && !nodeIsSteep) return null;

              const nodeColor = isStart
                ? '#22c55e'
                : isEnd
                ? '#fb7185'
                : nodeIsSteep
                ? STEEP_HIGHLIGHT_COLOR
                : route.color;

              return (
                <mesh
                  key={`${route.id}-pt-${idx}`}
                  position={[pt.x, pt.y + 0.05, pt.z]}
                >
                  <sphereGeometry args={[isStart || isEnd || isActive ? 0.095 : 0.07, 12, 12]} />
                  <meshStandardMaterial color={nodeColor} roughness={0.4} />
                </mesh>
              );
            })}

            {showLabels && (
              <Html
                position={[midPt.x, midPt.y + 0.34, midPt.z]}
                center
                zIndexRange={[15, 0]}
              >
                <div
                  className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-semibold whitespace-nowrap shadow-md border ${
                    steepCount > 0
                      ? 'bg-slate-950/95 border-red-500/80 text-red-200'
                      : 'bg-slate-950/90 border-slate-700 text-slate-200'
                  }`}
                >
                  <div>{route.name}</div>
                  <div className="text-[9px] font-normal opacity-90">
                    {(route.totalDistance3D * unitScale).toFixed(2)} {distanceUnit} · Máx {route.maxSlopePercent.toFixed(1)}%
                    {steepCount > 0 ? ` · ${steepCount} íngreme(s)` : ''}
                  </div>
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {draftPoints.length >= 2 &&
        renderSegmentedRouteLines(draftPoints, draftColor, 3.2, 0.9, 'draft')}

      {draftPoints.map((pt, idx) => (
        <mesh key={`draft-pt-${idx}`} position={[pt.x, pt.y + 0.05, pt.z]}>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color={draftColor} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
};
