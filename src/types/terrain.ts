export type RenderMode = 'relief' | 'contours' | 'slope' | 'wireframe';

export type DifficultyLevel = 'Moderada' | 'Difícil' | 'Muito Difícil' | 'Extrema';

export type UpAxis = 'z-up' | 'z-down' | 'y-up';

export type DistanceUnit = 'u' | 'm' | 'km';

export type CampPropType = 'tent' | 'camper';

export type RouteProfileMode = 'fastest' | 'safest' | 'manual';

export type CelestialMode = 'sun' | 'moon';

export interface CampProp {
  id: string;
  type: CampPropType;
  label: string;
  position: [number, number, number];
  rotationY: number;
  slopePercent: number;
  slopeDegrees: number;
  color: string;
}

export interface RoutePoint {
  x: number;
  y: number;
  z: number;
}

export interface TrailRoute {
  id: string;
  name: string;
  color: string;
  profile?: RouteProfileMode;
  points: RoutePoint[];
  totalDistance3D: number;
  totalHorizontal: number;
  netDeltaY: number;
  ascentGain?: number;
  descentLoss?: number;
  maxSlopePercent: number;
  steepSegmentsCount?: number;
}

export interface PeakPOI {
  id: string;
  name: string;
  altitude?: number;
  difficulty?: DifficultyLevel;
  avgAscentTime?: string;
  trailDistance?: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
  summary?: string;
  curiosities?: string;
}

export interface CalibratedPoint {
  x: number;
  y: number;
  z: number;
  estimatedAltitude: number;
}

export interface MeasurementPoint {
  x: number;
  y: number;
  z: number;
}

export interface SavedMeasurement {
  id: string;
  label: string;
  pointA: MeasurementPoint;
  pointB: MeasurementPoint;
  rawDistance3D: number;
  rawHorizontal: number;
  rawDeltaY: number;
  slopePercent: number;
  slopeDegrees: number;
}
