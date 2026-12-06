import { RoutePoint } from '../types/terrain';

export interface RouteComputedMetrics {
  totalDistance3D: number;
  totalHorizontal: number;
  netDeltaY: number;
  ascentGain: number;
  descentLoss: number;
  maxSlopePercent: number;
  steepSegmentsCount: number;
}

export function computeRouteMetrics(
  points: RoutePoint[],
  safeSlopeThresholdPercent = 28
): RouteComputedMetrics {
  if (points.length < 2) {
    return {
      totalDistance3D: 0,
      totalHorizontal: 0,
      netDeltaY: 0,
      ascentGain: 0,
      descentLoss: 0,
      maxSlopePercent: 0,
      steepSegmentsCount: 0,
    };
  }

  let total3D = 0;
  let totalHoriz = 0;
  let ascentGain = 0;
  let descentLoss = 0;
  let maxSlope = 0;
  let steepSegmentsCount = 0;

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;

    const seg3D = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const segHoriz = Math.sqrt(dx * dx + dz * dz);
    const segSlope = segHoriz > 0.0001 ? (Math.abs(dy) / segHoriz) * 100 : 0;

    total3D += seg3D;
    totalHoriz += segHoriz;
    if (dy > 0) ascentGain += dy;
    if (dy < 0) descentLoss += Math.abs(dy);

    if (segSlope > maxSlope) {
      maxSlope = segSlope;
    }
    if (segSlope > safeSlopeThresholdPercent) {
      steepSegmentsCount += 1;
    }
  }

  const netDeltaY = points[points.length - 1].y - points[0].y;

  return {
    totalDistance3D: Number(total3D.toFixed(4)),
    totalHorizontal: Number(totalHoriz.toFixed(4)),
    netDeltaY: Number(netDeltaY.toFixed(4)),
    ascentGain: Number(ascentGain.toFixed(4)),
    descentLoss: Number(descentLoss.toFixed(4)),
    maxSlopePercent: Number(maxSlope.toFixed(1)),
    steepSegmentsCount,
  };
}
