import React, { useState, useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Upload, ShieldAlert, X, Sun, Moon } from 'lucide-react';
import { TerrainScene } from './components/TerrainScene';
import { TerrainSurfaceSample, TrailTargetPickMode } from './components/TerrainMesh';
import { Sidebar } from './components/Sidebar';
import { PeakInfoCard } from './components/PeakInfoCard';
import { BottomToolbar } from './components/BottomToolbar';
import { CameraActionCommand, CameraActionType } from './components/CameraRig';
import { INITIAL_PEAKS } from './data/peaksData';
import {
  loadSTLFile,
  buildNormalizedTerrain,
  ProcessedTerrain,
} from './utils/stlProcessor';
import { downloadPinsJson, parseImportedPinsJson } from './utils/pinsJson';
import { downloadSceneJson, parseImportedSceneJson } from './utils/sceneJson';
import { computeRouteMetrics } from './utils/routeMetrics';
import { simulateMountainTrailOptions } from './utils/trailPathfinder';
import {
  PeakPOI,
  RenderMode,
  CalibratedPoint,
  MeasurementPoint,
  SavedMeasurement,
  UpAxis,
  DistanceUnit,
  CampProp,
  CampPropType,
  TrailRoute,
  RoutePoint,
  CelestialMode,
} from './types/terrain';

export function App() {
  const emptyInputRef = useRef<HTMLInputElement>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);

  const [rawGeometry, setRawGeometry] = useState<THREE.BufferGeometry | null>(
    null
  );
  const [fileName, setFileName] = useState<string | null>(null);

  const [upAxis, setUpAxis] = useState<UpAxis>('z-up');
  const [verticalExaggeration, setVerticalExaggeration] = useState<number>(1.0);

  const terrain: ProcessedTerrain | null = useMemo(() => {
    if (!rawGeometry) return null;
    return buildNormalizedTerrain(rawGeometry, upAxis, verticalExaggeration);
  }, [rawGeometry, upAxis, verticalExaggeration]);

  const [heightCutEnabled, setHeightCutEnabled] = useState<boolean>(false);
  const [heightCutY, setHeightCutY] = useState<number>(0);

  useEffect(() => {
    if (!terrain) return;
    setHeightCutY(terrain.maxY);
  }, [terrain]);

  useEffect(() => {
    return () => {
      terrain?.geometry.dispose();
    };
  }, [terrain]);

  useEffect(() => {
    return () => {
      rawGeometry?.dispose();
    };
  }, [rawGeometry]);

  const [peaks, setPeaks] = useState<PeakPOI[]>(INITIAL_PEAKS);
  const [selectedPeakId, setSelectedPeakId] = useState<string | null>(null);

  const [campProps, setCampProps] = useState<CampProp[]>([]);
  const [selectedCampPropId, setSelectedCampPropId] = useState<string | null>(null);
  const [movingCampPropId, setMovingCampPropId] = useState<string | null>(null);
  const [draggingCampPropId, setDraggingCampPropId] = useState<string | null>(null);
  const [campPlaceType, setCampPlaceType] = useState<CampPropType | null>(null);

  const [routes, setRoutes] = useState<TrailRoute[]>([]);
  const [draftRoutePoints, setDraftRoutePoints] = useState<RoutePoint[]>([]);
  const [draftRouteColor, setDraftRouteColor] = useState<string>('#34d399');
  const [routeRecording, setRouteRecording] = useState<boolean>(false);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);

  const [trailOrigin, setTrailOrigin] = useState<RoutePoint | null>(null);
  const [trailDestination, setTrailDestination] = useState<RoutePoint | null>(null);
  const [trailPickMode, setTrailPickMode] = useState<TrailTargetPickMode>(null);
  const [safeSlopeThreshold, setSafeSlopeThreshold] = useState<number>(28);
  const [safetySensitivity, setSafetySensitivity] = useState<number>(2.5);
  const [trailGridSize, setTrailGridSize] = useState<number>(44);
  const [smoothSurfacePath, setSmoothSurfacePath] = useState<boolean>(true);
  const [steepWarningBanner, setSteepWarningBanner] = useState<{
    visible: boolean;
    highestSlopePercent: number;
    totalSteepSegments: number;
  }>({
    visible: false,
    highestSlopePercent: 0,
    totalSteepSegments: 0,
  });

  const [renderMode, setRenderMode] = useState<RenderMode>('relief');
  const [celestialMode, setCelestialMode] = useState<CelestialMode>('sun');
  const [sunAngle, setSunAngle] = useState<number>(48);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth >= 768 : true);
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const [cameraAction, setCameraAction] = useState<CameraActionCommand | null>(
    null
  );

  const [loadingProgress, setLoadingProgress] = useState<number | null>(null);
  const [loadingStage, setLoadingStage] = useState<string>('');

  const [calibrationMode, setCalibrationMode] = useState<boolean>(false);
  const [calibratedPoint, setCalibratedPoint] =
    useState<CalibratedPoint | null>(null);

  const [measureMode, setMeasureMode] = useState<boolean>(false);
  const [pointA, setPointA] = useState<MeasurementPoint | null>(null);
  const [pointB, setPointB] = useState<MeasurementPoint | null>(null);
  const [savedMeasurements, setSavedMeasurements] = useState<SavedMeasurement[]>([]);
  const [unitScale, setUnitScale] = useState<number>(1.0);
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('u');

  const nightStars = useMemo(
    () => [
      { top: '5%', left: '16%', size: 2, delay: '0s', opacity: 0.85 },
      { top: '8%', left: '24%', size: 1.5, delay: '0.6s', opacity: 0.65 },
      { top: '6%', left: '33%', size: 2.5, delay: '1.2s', opacity: 0.9 },
      { top: '12%', left: '41%', size: 1.5, delay: '0.3s', opacity: 0.7 },
      { top: '4%', left: '48%', size: 2, delay: '1.7s', opacity: 0.85 },
      { top: '10%', left: '56%', size: 2.5, delay: '0.9s', opacity: 0.95 },
      { top: '7%', left: '64%', size: 1.5, delay: '1.5s', opacity: 0.7 },
      { top: '13%', left: '72%', size: 2, delay: '0.4s', opacity: 0.8 },
      { top: '6%', left: '79%', size: 1.5, delay: '1.1s', opacity: 0.65 },
      { top: '15%', left: '28%', size: 2, delay: '1.9s', opacity: 0.75 },
      { top: '16%', left: '52%', size: 1.5, delay: '0.8s', opacity: 0.7 },
      { top: '11%', left: '86%', size: 2, delay: '1.4s', opacity: 0.85 },
    ],
    []
  );

  const selectedPeak = useMemo(
    () => peaks.find((p) => p.id === selectedPeakId) ?? null,
    [peaks, selectedPeakId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        setCalibrationMode(false);
        setMeasureMode(false);
        setRouteRecording(false);
        setTrailPickMode(null);
        setCampPlaceType(null);
        setMovingCampPropId(null);
        setSelectedPeakId(null);
      } else if ((e.key === 'r' || e.key === 'R') && terrain) {
        setSelectedPeakId(null);
        setResetTrigger((prev) => prev + 1);
      } else if ((e.key === 'm' || e.key === 'M') && terrain) {
        setMeasureMode((prev) => {
          const next = !prev;
          if (next) {
            setCalibrationMode(false);
            setRouteRecording(false);
            setTrailPickMode(null);
            setCampPlaceType(null);
            setMovingCampPropId(null);
          }
          return next;
        });
      } else if ((e.key === 'c' || e.key === 'C') && terrain) {
        setCalibrationMode((prev) => {
          const next = !prev;
          if (next) {
            setMeasureMode(false);
            setRouteRecording(false);
            setTrailPickMode(null);
            setCampPlaceType(null);
            setMovingCampPropId(null);
          }
          return next;
        });
        setCalibratedPoint(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [terrain]);

  const handleFileUpload = async (file: File) => {
    try {
      setLoadingProgress(5);
      setLoadingStage('Iniciando leitura...');

      const processed = await loadSTLFile(
        file,
        upAxis,
        verticalExaggeration,
        (percent, stage) => {
          setLoadingProgress(percent);
          setLoadingStage(stage);
        }
      );

      processed.geometry.dispose();

      setRawGeometry(processed.rawGeometry);
      setFileName(file.name);
      setPeaks([]);
      setSelectedPeakId(null);
      setCampProps([]);
      setSelectedCampPropId(null);
      setMovingCampPropId(null);
      setDraggingCampPropId(null);
      setCampPlaceType(null);
      setRoutes([]);
      setDraftRoutePoints([]);
      setRouteRecording(false);
      setActiveRouteId(null);
      setTrailOrigin(null);
      setTrailDestination(null);
      setTrailPickMode(null);
      setSteepWarningBanner({
        visible: false,
        highestSlopePercent: 0,
        totalSteepSegments: 0,
      });
      setCalibratedPoint(null);
      setPointA(null);
      setPointB(null);
      setSavedMeasurements([]);
      setHeightCutEnabled(false);
      setResetTrigger((prev) => prev + 1);
    } catch (error) {
      console.error(error);
      alert(
        'Não foi possível processar o arquivo STL. Verifique se o formato é válido.'
      );
    } finally {
      setTimeout(() => {
        setLoadingProgress(null);
        setLoadingStage('');
      }, 350);
    }
  };

  const handleAddRoutePoint = (pt: RoutePoint) => {
    setDraftRoutePoints((prev) => [...prev, pt]);
  };

  const handleUndoDraftRoutePoint = () => {
    setDraftRoutePoints((prev) => prev.slice(0, -1));
  };

  const handleClearDraftRoute = () => {
    setDraftRoutePoints([]);
  };

  const handleSaveDraftRoute = (name: string) => {
    if (draftRoutePoints.length < 2) return;
    const computed = computeRouteMetrics(draftRoutePoints, safeSlopeThreshold);
    const newRoute: TrailRoute = {
      id: `route-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      color: draftRouteColor,
      profile: 'manual',
      points: draftRoutePoints,
      ...computed,
    };
    setRoutes((prev) => [...prev, newRoute]);
    setActiveRouteId(newRoute.id);
    setDraftRoutePoints([]);
    setRouteRecording(false);

    if (computed.maxSlopePercent > safeSlopeThreshold || computed.steepSegmentsCount > 0) {
      setSteepWarningBanner({
        visible: true,
        highestSlopePercent: computed.maxSlopePercent,
        totalSteepSegments: computed.steepSegmentsCount,
      });
    }
  };

  const handlePickTrailTargetPoint = (
    mode: 'origin' | 'destination',
    pt: RoutePoint
  ) => {
    if (mode === 'origin') {
      setTrailOrigin(pt);
    } else {
      setTrailDestination(pt);
    }
    setTrailPickMode(null);
  };

  const handleSetTrailEndpointFromPin = (
    mode: 'origin' | 'destination',
    peakId: string
  ) => {
    const found = peaks.find((p) => p.id === peakId);
    if (!found) return;
    const pt: RoutePoint = {
      x: found.position[0],
      y: found.position[1],
      z: found.position[2],
    };
    if (mode === 'origin') {
      setTrailOrigin(pt);
    } else {
      setTrailDestination(pt);
    }
  };

  const hasExistingSimulatedRoutes = routes.some(
    (r) => r.profile === 'fastest' || r.profile === 'safest'
  );

  const handleSimulateFastVsSafeTrail = () => {
    if (!trailOrigin || !trailDestination || !terrain) return;

    if (hasExistingSimulatedRoutes) {
      alert(
        'Já existem rotas simuladas criadas para esta simulação. Exclua as rotas já criadas na lista de trilhas (ícone de lixeira) antes de gerar uma nova simulação.'
      );
      return;
    }

    let targetMesh: THREE.Mesh | null = terrainMeshRef.current;

    if (!targetMesh) {
      const sceneEl = document.querySelector('canvas') as
        | (HTMLCanvasElement & { __r3f?: { scene?: THREE.Scene } })
        | null;
      if (sceneEl?.__r3f?.scene) {
        sceneEl.__r3f.scene.traverse((obj) => {
          if (!targetMesh && obj instanceof THREE.Mesh && obj.geometry === terrain.geometry) {
            targetMesh = obj;
          }
        });
      }
    }

    if (!targetMesh) {
      targetMesh = new THREE.Mesh(
        terrain.geometry,
        new THREE.MeshBasicMaterial()
      );
      targetMesh.updateMatrixWorld(true);
    }

    const result = simulateMountainTrailOptions(
      targetMesh,
      trailOrigin,
      trailDestination,
      safeSlopeThreshold,
      trailGridSize,
      safetySensitivity,
      smoothSurfacePath
    );

    setRouteRecording(false);
    setTrailPickMode(null);
    setRoutes((prev) => [...prev, result.fastestRoute, result.safestRoute]);
    setActiveRouteId(result.safestRoute.id);

    if (result.hasSteepWarning) {
      setSteepWarningBanner({
        visible: true,
        highestSlopePercent: result.highestSlopePercent,
        totalSteepSegments: result.totalSteepSegments,
      });
    } else {
      setSteepWarningBanner({
        visible: false,
        highestSlopePercent: result.highestSlopePercent,
        totalSteepSegments: result.totalSteepSegments,
      });
    }
  };

  const handleDeleteRoute = (id: string) => {
    setRoutes((prev) => prev.filter((r) => r.id !== id));
    if (activeRouteId === id) setActiveRouteId(null);
  };

  const MAX_CAMP_PROP_PER_TYPE = 5;

  const handlePlaceCampProp = (
    type: CampPropType,
    sample: TerrainSurfaceSample
  ) => {
    const currentCount = campProps.filter((p) => p.type === type).length;
    if (currentCount >= MAX_CAMP_PROP_PER_TYPE) {
      const labelPlural = type === 'tent' ? 'barracas' : 'bonequinhos';
      alert(
        `Limite atingido: só é permitido criar até ${MAX_CAMP_PROP_PER_TYPE} ${labelPlural}. Exclua algum item existente para criar outro.`
      );
      setCampPlaceType(null);
      return;
    }

    const countOfType = currentCount + 1;
    const item: CampProp = {
      id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      label:
        type === 'tent' ? `Barraca ${countOfType}` : `Bonequinho ${countOfType}`,
      position: sample.position,
      rotationY: 0,
      slopePercent: sample.slopePercent,
      slopeDegrees: sample.slopeDegrees,
      color: type === 'tent' ? '#f59e0b' : '#38bdf8',
    };
    setCampProps((prev) => [...prev, item]);
    setSelectedCampPropId(item.id);
  };

  const handleRenameCampProp = (id: string, newLabel: string) => {
    setCampProps((prev) =>
      prev.map((item) => (item.id === id ? { ...item, label: newLabel } : item))
    );
  };

  const handleRotateCampProp = (id: string, deltaRadians: number) => {
    setCampProps((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, rotationY: item.rotationY + deltaRadians }
          : item
      )
    );
  };

  const handleSetCampPropRotationDeg = (id: string, degrees: number) => {
    const rad = (degrees * Math.PI) / 180;
    setCampProps((prev) =>
      prev.map((item) => (item.id === id ? { ...item, rotationY: rad } : item))
    );
  };

  const handleDragCampProp = (id: string, sample: TerrainSurfaceSample) => {
    setCampProps((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              position: sample.position,
              slopePercent: sample.slopePercent,
              slopeDegrees: sample.slopeDegrees,
            }
          : item
      )
    );
  };

  const handleMoveCampPropTo = (id: string, sample: TerrainSurfaceSample) => {
    handleDragCampProp(id, sample);
    setMovingCampPropId(null);
  };

  const projectPointToTerrainSurface = (
    rawX: number,
    rawZ: number,
    fallbackY: number
  ): {
    position: [number, number, number];
    slopePercent: number;
    slopeDegrees: number;
  } => {
    const geom = terrain?.geometry ?? terrainMeshRef.current?.geometry ?? null;
    if (!geom) {
      return {
        position: [Number(rawX.toFixed(3)), Number(fallbackY.toFixed(3)), Number(rawZ.toFixed(3))],
        slopePercent: 0,
        slopeDegrees: 0,
      };
    }

    geom.computeBoundingBox();
    const bbox = geom.boundingBox;
    const matrixWorld = new THREE.Matrix4();
    if (terrainMeshRef.current) {
      terrainMeshRef.current.updateMatrixWorld(true);
      matrixWorld.copy(terrainMeshRef.current.matrixWorld);
    }

    const boxMin = bbox ? bbox.min.clone().applyMatrix4(matrixWorld) : new THREE.Vector3(-7, 0, -7);
    const boxMax = bbox ? bbox.max.clone().applyMatrix4(matrixWorld) : new THREE.Vector3(7, 10, 7);

    const minX = Math.min(boxMin.x, boxMax.x);
    const maxX = Math.max(boxMin.x, boxMax.x);
    const minZ = Math.min(boxMin.z, boxMax.z);
    const maxZ = Math.max(boxMin.z, boxMax.z);
    const topY = Math.max(boxMin.y, boxMax.y) + 50;
    const spanY = Math.max(Math.abs(boxMax.y - boxMin.y) + 120, 200);

    const clampedX = Math.max(minX, Math.min(maxX, rawX));
    const clampedZ = Math.max(minZ, Math.min(maxZ, rawZ));

    if (terrainMeshRef.current) {
      const raycaster = new THREE.Raycaster(
        new THREE.Vector3(clampedX, topY, clampedZ),
        new THREE.Vector3(0, -1, 0),
        0,
        spanY
      );
      const hits = raycaster.intersectObject(terrainMeshRef.current, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const worldNormal = hit.face
          ? hit.face.normal.clone().transformDirection(terrainMeshRef.current.matrixWorld).normalize()
          : new THREE.Vector3(0, 1, 0);
        const horiz = Math.hypot(worldNormal.x, worldNormal.z);
        const absY = Math.max(Math.abs(worldNormal.y), 0.0001);
        const slopePercent = Number(((horiz / absY) * 100).toFixed(1));
        const slopeDegrees = Number(((Math.atan(horiz / absY) * 180) / Math.PI).toFixed(1));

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
    }

    // Fallback baricêntrico nos triângulos da geometria caso o raycast não acerte o ponto exato
    const posAttr = geom.getAttribute('position');
    const indexAttr = geom.getIndex();
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const nrm = new THREE.Vector3();

    const triCount = indexAttr
      ? Math.floor(indexAttr.count / 3)
      : posAttr
      ? Math.floor(posAttr.count / 3)
      : 0;

    let bestY = -Infinity;
    let bestSlopePct = 0;
    let bestSlopeDeg = 0;
    let found = false;

    if (posAttr && triCount > 0) {
      for (let t = 0; t < triCount; t++) {
        const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
        const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

        vA.fromBufferAttribute(posAttr, i0).applyMatrix4(matrixWorld);
        vB.fromBufferAttribute(posAttr, i1).applyMatrix4(matrixWorld);
        vC.fromBufferAttribute(posAttr, i2).applyMatrix4(matrixWorld);

        const tMinX = Math.min(vA.x, vB.x, vC.x);
        const tMaxX = Math.max(vA.x, vB.x, vC.x);
        const tMinZ = Math.min(vA.z, vB.z, vC.z);
        const tMaxZ = Math.max(vA.z, vB.z, vC.z);

        if (clampedX < tMinX - 0.05 || clampedX > tMaxX + 0.05 || clampedZ < tMinZ - 0.05 || clampedZ > tMaxZ + 0.05) {
          continue;
        }

        const denom = (vB.z - vC.z) * (vA.x - vC.x) + (vC.x - vB.x) * (vA.z - vC.z);
        if (Math.abs(denom) < 1e-10) continue;

        const w1 = ((vB.z - vC.z) * (clampedX - vC.x) + (vC.x - vB.x) * (clampedZ - vC.z)) / denom;
        const w2 = ((vC.z - vA.z) * (clampedX - vC.x) + (vA.x - vC.x) * (clampedZ - vC.z)) / denom;
        const w3 = 1 - w1 - w2;

        if (w1 >= -0.02 && w2 >= -0.02 && w3 >= -0.02) {
          const y = w1 * vA.y + w2 * vB.y + w3 * vC.y;
          if (y > bestY) {
            bestY = y;
            e1.subVectors(vB, vA);
            e2.subVectors(vC, vA);
            nrm.crossVectors(e1, e2).normalize();
            const horiz = Math.hypot(nrm.x, nrm.z);
            const absY = Math.max(Math.abs(nrm.y), 0.0001);
            bestSlopePct = Number(((horiz / absY) * 100).toFixed(1));
            bestSlopeDeg = Number(((Math.atan(horiz / absY) * 180) / Math.PI).toFixed(1));
            found = true;
          }
        }
      }
    }

    return {
      position: [
        Number(clampedX.toFixed(3)),
        Number((found ? bestY : fallbackY).toFixed(3)),
        Number(clampedZ.toFixed(3)),
      ],
      slopePercent: found ? bestSlopePct : 0,
      slopeDegrees: found ? bestSlopeDeg : 0,
    };
  };

  const handleNudgeCampProp = (id: string, dx: number, dz: number) => {
    setCampProps((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const [x, y, z] = item.position;
        const projected = projectPointToTerrainSurface(x + dx, z + dz, y);
        return {
          ...item,
          position: projected.position,
          slopePercent: projected.slopePercent,
          slopeDegrees: projected.slopeDegrees,
        };
      })
    );
  };

  const handleDeleteCampProp = (id: string) => {
    setCampProps((prev) => prev.filter((item) => item.id !== id));
    if (selectedCampPropId === id) setSelectedCampPropId(null);
    if (movingCampPropId === id) setMovingCampPropId(null);
  };

  const handleClearCampProps = () => {
    setCampProps([]);
    setSelectedCampPropId(null);
    setMovingCampPropId(null);
  };

  const handleResetCamera = () => {
    setSelectedPeakId(null);
    setResetTrigger((prev) => prev + 1);
  };

  const handleCameraAction = (type: CameraActionType) => {
    setCameraAction((prev) => ({
      type,
      seq: (prev?.seq ?? 0) + 1,
    }));
  };

  const handleMeasurePoint = (pt: MeasurementPoint) => {
    if (!pointA || (pointA && pointB)) {
      setPointA(pt);
      setPointB(null);
    } else {
      setPointB(pt);
    }
  };

  const handleClearMeasurement = () => {
    setPointA(null);
    setPointB(null);
  };

  const handleSaveMeasurement = (label: string) => {
    if (!pointA || !pointB) return;
    const dx = pointB.x - pointA.x;
    const dy = pointB.y - pointA.y;
    const dz = pointB.z - pointA.z;
    const rawDistance3D = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const rawHorizontal = Math.sqrt(dx * dx + dz * dz);
    const slopePercent = rawHorizontal > 0.0001 ? (Math.abs(dy) / rawHorizontal) * 100 : 0;
    const slopeDegrees =
      rawHorizontal > 0.0001 ? (Math.atan(Math.abs(dy) / rawHorizontal) * 180) / Math.PI : 0;

    const entry: SavedMeasurement = {
      id: `meas-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      pointA,
      pointB,
      rawDistance3D,
      rawHorizontal,
      rawDeltaY: dy,
      slopePercent,
      slopeDegrees,
    };
    setSavedMeasurements((prev) => [...prev, entry]);
  };

  const handleDeleteSavedMeasurement = (id: string) => {
    setSavedMeasurements((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveCalibratedPin = (name: string) => {
    if (!calibratedPoint) return;
    const newPin: PeakPOI = {
      id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      altitude: calibratedPoint.estimatedAltitude,
      position: [calibratedPoint.x, calibratedPoint.y, calibratedPoint.z],
      cameraOffset: [4.5, 3.5, 5.0],
    };
    setPeaks((prev) => [...prev, newPin]);
    setSelectedPeakId(newPin.id);
    setShowLabels(true);
  };

  const handleRenamePeak = (id: string, newName: string) => {
    setPeaks((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: newName } : p))
    );
  };

  const handleDeletePeak = (id: string) => {
    setPeaks((prev) => prev.filter((p) => p.id !== id));
    if (selectedPeakId === id) {
      setSelectedPeakId(null);
    }
  };

  const handleExportPinsJson = () => {
    if (peaks.length === 0) return;
    downloadPinsJson(peaks, fileName);
  };

  const handleImportPinsJson = async (file: File) => {
    try {
      const text = await file.text();
      const importedPins = parseImportedPinsJson(text);
      setPeaks(importedPins);
      setSelectedPeakId(importedPins[0]?.id ?? null);
      setShowLabels(true);
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível importar o arquivo JSON de pins.'
      );
    }
  };

  const handleExportSceneJson = () => {
    if (
      campProps.length === 0 &&
      savedMeasurements.length === 0 &&
      peaks.length === 0 &&
      routes.length === 0
    ) {
      return;
    }
    downloadSceneJson(
      {
        sourceStlFileName: fileName,
        campProps,
        savedMeasurements,
        peaks,
        routes,
        distanceUnit,
        unitScale,
      },
      fileName
    );
  };

  const handleImportSceneJson = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedSceneJson(text);
      setCampProps(imported.campProps);
      setSelectedCampPropId(imported.campProps[0]?.id ?? null);
      setMovingCampPropId(null);
      setSavedMeasurements(imported.savedMeasurements);
      setPointA(null);
      setPointB(null);
      setPeaks(imported.peaks);
      setSelectedPeakId(imported.peaks[0]?.id ?? null);
      setRoutes(imported.routes);
      setActiveRouteId(imported.routes[0]?.id ?? null);
      setDraftRoutePoints([]);
      setRouteRecording(false);
      if (imported.distanceUnit) setDistanceUnit(imported.distanceUnit);
      if (imported.unitScale) setUnitScale(imported.unitScale);
      setShowLabels(true);
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível importar o arquivo JSON do cenário.'
      );
    }
  };

  const handleApplyCalibrationToSelected = () => {
    if (!selectedPeakId || !calibratedPoint) return;
    setPeaks((prev) =>
      prev.map((peak) =>
        peak.id === selectedPeakId
          ? {
              ...peak,
              position: [
                calibratedPoint.x,
                calibratedPoint.y,
                calibratedPoint.z,
              ],
              altitude: calibratedPoint.estimatedAltitude,
            }
          : peak
      )
    );
  };

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-slate-950">
      {terrain ? (
        <TerrainScene
          terrain={terrain}
          peaks={peaks}
          campProps={campProps}
          selectedCampPropId={selectedCampPropId}
          movingCampPropId={movingCampPropId}
          draggingCampPropId={draggingCampPropId}
          routes={routes}
          draftRoutePoints={draftRoutePoints}
          draftRouteColor={draftRouteColor}
          activeRouteId={activeRouteId}
          routeRecording={routeRecording}
          safeSlopeThreshold={safeSlopeThreshold}
          trailPickMode={trailPickMode}
          trailOrigin={trailOrigin}
          trailDestination={trailDestination}
          onTerrainMeshReady={(m) => {
            terrainMeshRef.current = m;
          }}
          selectedPeak={selectedPeak}
          renderMode={renderMode}
          celestialMode={celestialMode}
          sunAngle={sunAngle}
          showLabels={showLabels}
          calibrationMode={calibrationMode}
          measureMode={measureMode}
          campPlaceType={campPlaceType}
          heightCutEnabled={heightCutEnabled}
          heightCutY={heightCutY}
          calibratedPoint={calibratedPoint}
          pointA={pointA}
          pointB={pointB}
          savedMeasurements={savedMeasurements}
          unitScale={unitScale}
          distanceUnit={distanceUnit}
          resetTrigger={resetTrigger}
          cameraAction={cameraAction}
          onSelectPeak={(peak) => setSelectedPeakId(peak.id)}
          onSelectCampProp={(id) => {
            setSelectedCampPropId(id);
            setMovingCampPropId(null);
          }}
          onStartDragCampProp={(id) => {
            setCampPlaceType(null);
            setMovingCampPropId(null);
            setMeasureMode(false);
            setRouteRecording(false);
            setTrailPickMode(null);
            setCalibrationMode(false);
            setDraggingCampPropId(id);
          }}
          onDragCampProp={handleDragCampProp}
          onEndDragCampProp={() => setDraggingCampPropId(null)}
          onCalibratePoint={(pt) => setCalibratedPoint(pt)}
          onMeasurePoint={handleMeasurePoint}
          onAddRoutePoint={handleAddRoutePoint}
          onPickTrailTargetPoint={handlePickTrailTargetPoint}
          onPlaceCampProp={handlePlaceCampProp}
          onMoveCampPropTo={handleMoveCampPropTo}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-6">
          <input
            ref={emptyInputRef}
            type="file"
            accept=".stl"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file);
              e.target.value = '';
            }}
          />

          <div className="max-w-md w-full rounded-2xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-xl p-7 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Upload className="w-6 h-6 text-emerald-400" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-100">
                Leitor STL e Simulador de Acampamento
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Nenhum arquivo carregado. Faça o upload de um arquivo{' '}
                <span className="font-mono text-slate-200">.stl</span> para
                renderizar o terreno e posicionar barracas e bonequinhos.
              </p>
            </div>

            <button
              onClick={() => emptyInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-semibold text-emerald-200 transition-all cursor-pointer"
            >
              Enviar arquivo .STL
            </button>
          </div>
        </div>
      )}

      {/* Céu no topo: Estrelas à noite + Sol ou Lua conforme seleção */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-32 z-20 overflow-hidden">
        {celestialMode === 'moon' &&
          nightStars.map((star, idx) => (
            <span
              key={idx}
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                opacity: star.opacity,
                animationDelay: star.delay,
              }}
              className="absolute rounded-full bg-sky-100 shadow-[0_0_6px_rgba(224,242,254,0.9)] animate-pulse"
            />
          ))}

        <div
          style={{
            left: `${Math.min(82, Math.max(18, ((sunAngle - 10) / 160) * 64 + 18))}%`,
            top: celestialMode === 'sun' ? '14px' : '16px',
          }}
          className="absolute -translate-x-1/2 transition-all duration-300 flex flex-col items-center gap-1"
        >
          {celestialMode === 'sun' ? (
            <div className="w-10 h-10 rounded-full bg-amber-300/95 border-2 border-amber-100 shadow-[0_0_28px_rgba(251,191,36,0.85)] flex items-center justify-center">
              <Sun className="w-5 h-5 text-amber-800" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full bg-slate-100/95 border-2 border-sky-200 shadow-[0_0_24px_rgba(186,230,253,0.8)] flex items-center justify-center">
              <Moon className="w-4 h-4 text-slate-800" />
            </div>
          )}
          <span
            className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-semibold backdrop-blur-md border ${
              celestialMode === 'sun'
                ? 'bg-amber-950/75 border-amber-400/50 text-amber-200'
                : 'bg-slate-950/80 border-sky-400/50 text-sky-200'
            }`}
          >
            {celestialMode === 'sun' ? `Sol · ${sunAngle}°` : `Lua · ${sunAngle}°`}
          </span>
        </div>
      </div>

      {/* Seletor Sol / Lua no canto superior direito */}
      <div
        className={`fixed right-2.5 sm:right-4 z-30 flex items-center gap-1 p-1 rounded-xl bg-slate-950/85 border border-slate-800/90 backdrop-blur-xl shadow-2xl transition-all ${
          steepWarningBanner.visible ? 'top-36 sm:top-32' : 'top-2.5 sm:top-4'
        }`}
      >
        <button
          onClick={() => setCelestialMode('sun')}
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
            celestialMode === 'sun'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/80'
          }`}
          title="Simular luz do Sol"
        >
          <Sun className="w-3.5 h-3.5" />
          <span>Sol</span>
        </button>
        <button
          onClick={() => setCelestialMode('moon')}
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
            celestialMode === 'moon'
              ? 'bg-sky-300 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/80'
          }`}
          title="Simular luz da Lua e estrelas à noite"
        >
          <Moon className="w-3.5 h-3.5" />
          <span>Lua</span>
        </button>
      </div>

      {/* Lembrete na tela sobre riscos de trechos íngremes */}
      {steepWarningBanner.visible && (
        <div
          role="status"
          className="fixed top-14 sm:top-4 inset-x-2.5 sm:inset-x-auto sm:right-4 z-30 sm:max-w-sm rounded-2xl bg-amber-950/95 border border-amber-400/70 backdrop-blur-xl p-3 sm:p-3.5 text-amber-100 shadow-2xl space-y-1.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Risco de Trecho Íngreme no Caminho</span>
            </div>
            <button
              onClick={() =>
                setSteepWarningBanner((prev) => ({ ...prev, visible: false }))
              }
              title="Fechar lembrete"
              className="p-0.5 rounded hover:bg-amber-900/70 text-amber-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-amber-100">
            Lembrete: na trilha, subidas e descidas acentuadas pelo relevo aumentam o risco de escorregões, quedas e desgaste físico. Prefira rotas mais suaves e redobre a atenção em encostas.
          </p>
          <div className="text-[10px] font-mono text-amber-300">
            Maior inclinação: {steepWarningBanner.highestSlopePercent.toFixed(1)}% ·{' '}
            {steepWarningBanner.totalSteepSegments} trecho(s) acima de {safeSlopeThreshold}%
          </div>
        </div>
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((o) => !o)}
        peaks={peaks}
        selectedPeakId={selectedPeakId}
        onSelectPeak={(peak) => setSelectedPeakId(peak.id)}
        onDeletePeak={handleDeletePeak}
        onExportPinsJson={handleExportPinsJson}
        onImportPinsJson={handleImportPinsJson}
        onExportSceneJson={handleExportSceneJson}
        onImportSceneJson={handleImportSceneJson}
        campProps={campProps}
        selectedCampPropId={selectedCampPropId}
        onSelectCampProp={(id) => {
          setSelectedCampPropId(id);
          setMovingCampPropId(null);
        }}
        movingCampPropId={movingCampPropId}
        draggingCampPropId={draggingCampPropId}
        onToggleMoveCampProp={(id) => {
          setMovingCampPropId((prev) => {
            const next = prev === id ? null : id;
            if (next) {
              setCampPlaceType(null);
              setMeasureMode(false);
              setRouteRecording(false);
              setTrailPickMode(null);
              setCalibrationMode(false);
            }
            return next;
          });
        }}
        onRenameCampProp={handleRenameCampProp}
        onRotateCampProp={handleRotateCampProp}
        onSetCampPropRotationDeg={handleSetCampPropRotationDeg}
        onNudgeCampProp={handleNudgeCampProp}
        campPlaceType={campPlaceType}
        onSelectCampPlaceType={(type) => {
          if (type) {
            const count = campProps.filter((p) => p.type === type).length;
            if (count >= MAX_CAMP_PROP_PER_TYPE) {
              const labelPlural = type === 'tent' ? 'barracas' : 'bonequinhos';
              alert(
                `Só é permitido criar até ${MAX_CAMP_PROP_PER_TYPE} ${labelPlural}. Exclua algum existente para adicionar mais.`
              );
              setCampPlaceType(null);
              return;
            }
          }
          setCampPlaceType(type);
          if (type) {
            setMovingCampPropId(null);
            setMeasureMode(false);
            setRouteRecording(false);
            setTrailPickMode(null);
            setCalibrationMode(false);
          }
        }}
        onDeleteCampProp={handleDeleteCampProp}
        onClearCampProps={handleClearCampProps}
        routes={routes}
        draftRoutePoints={draftRoutePoints}
        draftRouteColor={draftRouteColor}
        onChangeDraftRouteColor={setDraftRouteColor}
        routeRecording={routeRecording}
        onToggleRouteRecording={() => {
          if (hasExistingSimulatedRoutes) {
            setRouteRecording(false);
            alert(
              'Não é permitido usar Gravar Manual enquanto houver rotas de Simular Mais Rápido e Mais Seguro criadas. Exclua primeiro as rotas simuladas na lista de trilhas para gravar manualmente.'
            );
            return;
          }
          setRouteRecording((r) => {
            const next = !r;
            if (next) {
              setCampPlaceType(null);
              setMovingCampPropId(null);
              setMeasureMode(false);
              setTrailPickMode(null);
              setCalibrationMode(false);
            }
            return next;
          });
        }}
        onUndoDraftRoutePoint={handleUndoDraftRoutePoint}
        onClearDraftRoute={handleClearDraftRoute}
        onSaveDraftRoute={handleSaveDraftRoute}
        trailOrigin={trailOrigin}
        trailDestination={trailDestination}
        trailPickMode={trailPickMode}
        onToggleTrailPickMode={(mode) => {
          setTrailPickMode((prev) => {
            const next = prev === mode ? null : mode;
            if (next) {
              setCampPlaceType(null);
              setMovingCampPropId(null);
              setMeasureMode(false);
              setRouteRecording(false);
              setCalibrationMode(false);
            }
            return next;
          });
        }}
        onSetTrailEndpointFromPin={handleSetTrailEndpointFromPin}
        safeSlopeThreshold={safeSlopeThreshold}
        onChangeSafeSlopeThreshold={setSafeSlopeThreshold}
        safetySensitivity={safetySensitivity}
        onChangeSafetySensitivity={setSafetySensitivity}
        trailGridSize={trailGridSize}
        onChangeTrailGridSize={(sz) => {
          setTrailGridSize(sz);
          if (hasExistingSimulatedRoutes) {
            alert(
              `Resolução alterada para ${sz}×${sz}. Para simular novamente sem duplicar rotas, exclua primeiro as rotas já criadas na lista de trilhas.`
            );
          }
        }}
        smoothSurfacePath={smoothSurfacePath}
        onChangeSmoothSurfacePath={setSmoothSurfacePath}
        onSimulateFastVsSafeTrail={handleSimulateFastVsSafeTrail}
        steepWarningInfo={{
          hasWarning: steepWarningBanner.visible,
          highestSlopePercent: steepWarningBanner.highestSlopePercent,
          totalSteepSegments: steepWarningBanner.totalSteepSegments,
        }}
        activeRouteId={activeRouteId}
        onSelectActiveRoute={setActiveRouteId}
        onDeleteRoute={handleDeleteRoute}
        onResetCamera={handleResetCamera}
        onCameraAction={handleCameraAction}
        onFileUpload={handleFileUpload}
        fileName={fileName}
        triangleCount={terrain?.triangleCount ?? 0}
        hasModel={Boolean(terrain)}
        minY={terrain?.minY ?? 0}
        maxY={terrain?.maxY ?? 1}
        heightCutEnabled={heightCutEnabled}
        onToggleHeightCut={() => setHeightCutEnabled((v) => !v)}
        heightCutY={heightCutY}
        onChangeHeightCutY={setHeightCutY}
        upAxis={upAxis}
        onChangeUpAxis={setUpAxis}
        verticalExaggeration={verticalExaggeration}
        onChangeVerticalExaggeration={setVerticalExaggeration}
        calibrationMode={calibrationMode}
        onToggleCalibration={() => {
          setCalibrationMode((c) => {
            const next = !c;
            if (next) {
              setMeasureMode(false);
              setRouteRecording(false);
              setTrailPickMode(null);
              setCampPlaceType(null);
              setMovingCampPropId(null);
            }
            return next;
          });
          setCalibratedPoint(null);
        }}
        calibratedPoint={calibratedPoint}
        onSaveCalibratedPin={handleSaveCalibratedPin}
        onApplyCalibrationToSelected={handleApplyCalibrationToSelected}
        measureMode={measureMode}
        onToggleMeasureMode={() => {
          setMeasureMode((m) => {
            const next = !m;
            if (next) {
              setCalibrationMode(false);
              setRouteRecording(false);
              setTrailPickMode(null);
              setCampPlaceType(null);
              setMovingCampPropId(null);
            }
            return next;
          });
        }}
        pointA={pointA}
        pointB={pointB}
        savedMeasurements={savedMeasurements}
        onSaveMeasurement={handleSaveMeasurement}
        onDeleteSavedMeasurement={handleDeleteSavedMeasurement}
        unitScale={unitScale}
        onChangeUnitScale={setUnitScale}
        distanceUnit={distanceUnit}
        onChangeDistanceUnit={setDistanceUnit}
        onClearMeasurement={handleClearMeasurement}
      />

      <PeakInfoCard
        peak={selectedPeak}
        onClose={() => setSelectedPeakId(null)}
        onRenamePeak={handleRenamePeak}
        onDeletePeak={handleDeletePeak}
      />

      <BottomToolbar
        renderMode={renderMode}
        onChangeRenderMode={setRenderMode}
        celestialMode={celestialMode}
        sunAngle={sunAngle}
        onChangeSunAngle={setSunAngle}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((s) => !s)}
      />

      {loadingProgress !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
          <div className="w-[calc(100vw-2rem)] max-w-xs sm:w-80 p-5 sm:p-6 rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-2xl space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">{loadingStage}</span>
              <span className="font-mono text-emerald-400">
                {loadingProgress}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-200"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
