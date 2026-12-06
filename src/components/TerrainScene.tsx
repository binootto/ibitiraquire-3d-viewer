import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Grid } from '@react-three/drei';
import { TerrainMesh, TerrainSurfaceSample, TrailTargetPickMode } from './TerrainMesh';
import { PeakMarkers } from './PeakMarkers';
import { CampPropsOverlay } from './CampPropsOverlay';
import { DistanceOverlay } from './DistanceOverlay';
import { TrailRoutesOverlay } from './TrailRoutesOverlay';
import { TrailEndpointsOverlay } from './TrailEndpointsOverlay';
import { CameraRig, CameraActionCommand } from './CameraRig';
import { ProcessedTerrain } from '../utils/stlProcessor';
import {
  PeakPOI,
  RenderMode,
  CalibratedPoint,
  MeasurementPoint,
  SavedMeasurement,
  DistanceUnit,
  CampProp,
  CampPropType,
  TrailRoute,
  RoutePoint,
  CelestialMode,
} from '../types/terrain';

interface TerrainSceneProps {
  terrain: ProcessedTerrain;
  peaks: PeakPOI[];
  campProps: CampProp[];
  selectedCampPropId: string | null;
  movingCampPropId: string | null;
  draggingCampPropId: string | null;
  routes: TrailRoute[];
  draftRoutePoints: RoutePoint[];
  draftRouteColor: string;
  activeRouteId: string | null;
  routeRecording: boolean;
  safeSlopeThreshold: number;
  trailPickMode: TrailTargetPickMode;
  trailOrigin: RoutePoint | null;
  trailDestination: RoutePoint | null;
  onTerrainMeshReady?: (mesh: THREE.Mesh | null) => void;
  selectedPeak: PeakPOI | null;
  renderMode: RenderMode;
  celestialMode: CelestialMode;
  sunAngle: number;
  showLabels: boolean;
  calibrationMode: boolean;
  measureMode: boolean;
  campPlaceType: CampPropType | null;
  heightCutEnabled: boolean;
  heightCutY: number;
  calibratedPoint: CalibratedPoint | null;
  pointA: MeasurementPoint | null;
  pointB: MeasurementPoint | null;
  savedMeasurements: SavedMeasurement[];
  unitScale: number;
  distanceUnit: DistanceUnit;
  resetTrigger: number;
  cameraAction: CameraActionCommand | null;
  onSelectPeak: (peak: PeakPOI) => void;
  onSelectCampProp: (id: string | null) => void;
  onStartDragCampProp: (id: string) => void;
  onDragCampProp: (id: string, sample: TerrainSurfaceSample) => void;
  onEndDragCampProp: () => void;
  onCalibratePoint: (point: CalibratedPoint) => void;
  onMeasurePoint: (point: MeasurementPoint) => void;
  onAddRoutePoint: (point: RoutePoint) => void;
  onPickTrailTargetPoint: (mode: 'origin' | 'destination', point: RoutePoint) => void;
  onPlaceCampProp: (type: CampPropType, sample: TerrainSurfaceSample) => void;
  onMoveCampPropTo: (id: string, sample: TerrainSurfaceSample) => void;
}

export const TerrainScene: React.FC<TerrainSceneProps> = ({
  terrain,
  peaks,
  campProps,
  selectedCampPropId,
  movingCampPropId,
  draggingCampPropId,
  routes,
  draftRoutePoints,
  draftRouteColor,
  activeRouteId,
  routeRecording,
  safeSlopeThreshold,
  trailPickMode,
  trailOrigin,
  trailDestination,
  onTerrainMeshReady,
  selectedPeak,
  renderMode,
  celestialMode,
  sunAngle,
  showLabels,
  calibrationMode,
  measureMode,
  campPlaceType,
  heightCutEnabled,
  heightCutY,
  calibratedPoint,
  pointA,
  pointB,
  savedMeasurements,
  unitScale,
  distanceUnit,
  resetTrigger,
  cameraAction,
  onSelectPeak,
  onSelectCampProp,
  onStartDragCampProp,
  onDragCampProp,
  onEndDragCampProp,
  onCalibratePoint,
  onMeasurePoint,
  onAddRoutePoint,
  onPickTrailTargetPoint,
  onPlaceCampProp,
  onMoveCampPropTo,
}) => {
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);

  const sunPosition = useMemo<[number, number, number]>(() => {
    const rad = THREE.MathUtils.degToRad(sunAngle);
    const radius = 22;
    const x = Math.cos(rad) * radius;
    const y = Math.max(2.5, Math.sin(rad) * radius);
    const z = 8;
    return [x, y, z];
  }, [sunAngle]);

  const isMoon = celestialMode === 'moon';

  const sunIntensity = useMemo(() => {
    const rad = THREE.MathUtils.degToRad(sunAngle);
    if (isMoon) {
      return 0.24 + Math.sin(rad) * 0.36;
    }
    return 0.85 + Math.sin(rad) * 1.45;
  }, [sunAngle, isMoon]);

  const sunColor = useMemo(() => {
    if (isMoon) return '#bae6fd';
    if (sunAngle < 25 || sunAngle > 155) return '#fdba74';
    return '#fffbeb';
  }, [sunAngle, isMoon]);

  const bgColor = isMoon ? '#02050d' : '#081224';
  const fogColor = isMoon ? '#02050d' : '#081224';

  return (
    <div className="w-screen h-screen relative">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 9.5, 13.5], fov: 42, near: 0.1, far: 150 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isMoon ? 0.82 : 0.98,
        }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[fogColor, 24, 58]} />

        <hemisphereLight
          args={[
            isMoon ? '#38bdf8' : '#bae6fd',
            isMoon ? '#020617' : '#0f172a',
            isMoon ? 0.22 : 0.62,
          ]}
        />
        <directionalLight
          position={[-14, 10, -12]}
          intensity={isMoon ? 0.12 : 0.32}
          color={isMoon ? '#60a5fa' : '#38bdf8'}
        />

        <directionalLight
          position={sunPosition}
          intensity={sunIntensity}
          color={sunColor}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={55}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={11}
          shadow-camera-bottom={-11}
          shadow-bias={-0.0005}
        />

        <TerrainMesh
          meshRef={(node) => {
            terrainMeshRef.current = node;
            onTerrainMeshReady?.(node);
          }}
          geometry={terrain.geometry}
          minY={terrain.minY}
          maxY={terrain.maxY}
          surfaceMinY={terrain.surfaceMinY}
          renderMode={renderMode}
          safeSlopeThreshold={safeSlopeThreshold}
          calibrationMode={calibrationMode}
          measureMode={measureMode}
          routeRecording={routeRecording}
          trailPickMode={trailPickMode}
          campPlaceType={campPlaceType}
          movingCampPropId={movingCampPropId}
          draggingCampPropId={draggingCampPropId}
          heightCutEnabled={heightCutEnabled}
          heightCutY={heightCutY}
          onCalibratePoint={onCalibratePoint}
          onMeasurePoint={onMeasurePoint}
          onAddRoutePoint={onAddRoutePoint}
          onPickTrailTargetPoint={onPickTrailTargetPoint}
          onPlaceCampProp={onPlaceCampProp}
          onMoveCampPropTo={onMoveCampPropTo}
        />

        <PeakMarkers
          peaks={peaks}
          selectedPeakId={selectedPeak?.id ?? null}
          showLabels={showLabels}
          calibratedPoint={calibratedPoint}
          onSelectPeak={onSelectPeak}
        />

        <CampPropsOverlay
          props={campProps}
          showLabels={showLabels}
          unitScale={unitScale}
          distanceUnit={distanceUnit}
          selectedCampPropId={selectedCampPropId}
          movingCampPropId={movingCampPropId}
          draggingCampPropId={draggingCampPropId}
          terrainMeshRef={terrainMeshRef}
          onSelectCampProp={onSelectCampProp}
          onStartDragCampProp={onStartDragCampProp}
          onDragCampProp={onDragCampProp}
          onEndDragCampProp={onEndDragCampProp}
        />

        <TrailEndpointsOverlay
          origin={trailOrigin}
          destination={trailDestination}
          showLabels={showLabels}
        />

        <TrailRoutesOverlay
          routes={routes}
          draftPoints={draftRoutePoints}
          draftColor={draftRouteColor}
          activeRouteId={activeRouteId}
          showLabels={showLabels}
          unitScale={unitScale}
          distanceUnit={distanceUnit}
          safeSlopeThreshold={safeSlopeThreshold}
        />

        <DistanceOverlay
          pointA={pointA}
          pointB={pointB}
          savedMeasurements={savedMeasurements}
          unitScale={unitScale}
          distanceUnit={distanceUnit}
        />

        <Grid
          position={[0, -0.02, 0]}
          args={[32, 32]}
          cellSize={1}
          cellThickness={0.6}
          cellColor="#1e293b"
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#334155"
          fadeDistance={30}
          fadeStrength={1.2}
        />

        <ContactShadows
          position={[0, -0.01, 0]}
          opacity={0.45}
          scale={22}
          blur={2}
          far={8}
        />

        <CameraRig
          selectedPeak={selectedPeak}
          resetTrigger={resetTrigger}
          cameraAction={cameraAction}
        />
      </Canvas>
    </div>
  );
};
