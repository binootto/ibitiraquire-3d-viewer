import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  Compass,
  ChevronLeft,
  ChevronRight,
  Upload,
  MapPin,
  Maximize2,
  Crosshair,
  Copy,
  Check,
  SlidersHorizontal,
  RotateCcw,
  RotateCw,
  ArrowUpFromLine,
  Eye,
  BookmarkPlus,
  Trash2,
  Ruler,
  Download,
  FolderOpen,
  Scissors,
  ArrowUpDown,
  Tent,
  User,
  Move,
  PackageCheck,
  Route,
  Undo2,
  GitCompare,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  PeakPOI,
  CalibratedPoint,
  MeasurementPoint,
  SavedMeasurement,
  UpAxis,
  DistanceUnit,
  CampProp,
  CampPropType,
  TrailRoute,
  RoutePoint,
} from '../types/terrain';
import { CameraActionType } from './CameraRig';
import { TrailTargetPickMode } from './TerrainMesh';
import { RouteElevationChart } from './RouteElevationChart';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  peaks: PeakPOI[];
  selectedPeakId: string | null;
  onSelectPeak: (peak: PeakPOI) => void;
  onDeletePeak: (id: string) => void;
  onExportPinsJson: () => void;
  onImportPinsJson: (file: File) => void;
  onExportSceneJson: () => void;
  onImportSceneJson: (file: File) => void;
  campProps: CampProp[];
  selectedCampPropId: string | null;
  onSelectCampProp: (id: string | null) => void;
  movingCampPropId: string | null;
  draggingCampPropId: string | null;
  onToggleMoveCampProp: (id: string) => void;
  onRenameCampProp: (id: string, newLabel: string) => void;
  onRotateCampProp: (id: string, deltaRadians: number) => void;
  onSetCampPropRotationDeg: (id: string, degrees: number) => void;
  onNudgeCampProp: (id: string, dx: number, dz: number) => void;
  campPlaceType: CampPropType | null;
  onSelectCampPlaceType: (type: CampPropType | null) => void;
  onDeleteCampProp: (id: string) => void;
  onClearCampProps: () => void;
  routes: TrailRoute[];
  draftRoutePoints: RoutePoint[];
  draftRouteColor: string;
  onChangeDraftRouteColor: (color: string) => void;
  routeRecording: boolean;
  onToggleRouteRecording: () => void;
  onUndoDraftRoutePoint: () => void;
  onClearDraftRoute: () => void;
  onSaveDraftRoute: (name: string) => void;
  trailOrigin: RoutePoint | null;
  trailDestination: RoutePoint | null;
  trailPickMode: TrailTargetPickMode;
  onToggleTrailPickMode: (mode: 'origin' | 'destination') => void;
  onSetTrailEndpointFromPin: (mode: 'origin' | 'destination', peakId: string) => void;
  safeSlopeThreshold: number;
  onChangeSafeSlopeThreshold: (val: number) => void;
  safetySensitivity: number;
  onChangeSafetySensitivity: (val: number) => void;
  trailGridSize: number;
  onChangeTrailGridSize: (val: number) => void;
  smoothSurfacePath: boolean;
  onChangeSmoothSurfacePath: (val: boolean) => void;
  onSimulateFastVsSafeTrail: () => void;
  steepWarningInfo: {
    hasWarning: boolean;
    highestSlopePercent: number;
    totalSteepSegments: number;
  };
  activeRouteId: string | null;
  onSelectActiveRoute: (id: string | null) => void;
  onDeleteRoute: (id: string) => void;
  onResetCamera: () => void;
  onCameraAction: (action: CameraActionType) => void;
  onFileUpload: (file: File) => void;
  fileName: string | null;
  triangleCount: number;
  hasModel: boolean;
  minY: number;
  maxY: number;
  heightCutEnabled: boolean;
  onToggleHeightCut: () => void;
  heightCutY: number;
  onChangeHeightCutY: (value: number) => void;
  upAxis: UpAxis;
  onChangeUpAxis: (axis: UpAxis) => void;
  verticalExaggeration: number;
  onChangeVerticalExaggeration: (value: number) => void;
  calibrationMode: boolean;
  onToggleCalibration: () => void;
  calibratedPoint: CalibratedPoint | null;
  onSaveCalibratedPin: (name: string) => void;
  onApplyCalibrationToSelected: () => void;
  measureMode: boolean;
  onToggleMeasureMode: () => void;
  pointA: MeasurementPoint | null;
  pointB: MeasurementPoint | null;
  savedMeasurements: SavedMeasurement[];
  onSaveMeasurement: (label: string) => void;
  onDeleteSavedMeasurement: (id: string) => void;
  unitScale: number;
  onChangeUnitScale: (scale: number) => void;
  distanceUnit: DistanceUnit;
  onChangeDistanceUnit: (unit: DistanceUnit) => void;
  onClearMeasurement: () => void;
}

const ROUTE_COLORS = ['#34d399', '#fb7185', '#facc15', '#38bdf8'];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  peaks,
  selectedPeakId,
  onSelectPeak,
  onDeletePeak,
  onExportPinsJson,
  onImportPinsJson,
  onExportSceneJson,
  onImportSceneJson,
  campProps,
  selectedCampPropId,
  onSelectCampProp,
  movingCampPropId,
  draggingCampPropId,
  onToggleMoveCampProp,
  onRenameCampProp,
  onRotateCampProp,
  onSetCampPropRotationDeg,
  onNudgeCampProp,
  campPlaceType,
  onSelectCampPlaceType,
  onDeleteCampProp,
  onClearCampProps,
  routes,
  draftRoutePoints,
  draftRouteColor,
  onChangeDraftRouteColor,
  routeRecording,
  onToggleRouteRecording,
  onUndoDraftRoutePoint,
  onClearDraftRoute,
  onSaveDraftRoute,
  trailOrigin,
  trailDestination,
  trailPickMode,
  onToggleTrailPickMode,
  onSetTrailEndpointFromPin,
  safeSlopeThreshold,
  onChangeSafeSlopeThreshold,
  safetySensitivity,
  onChangeSafetySensitivity,
  trailGridSize,
  onChangeTrailGridSize,
  smoothSurfacePath,
  onChangeSmoothSurfacePath,
  onSimulateFastVsSafeTrail,
  steepWarningInfo,
  activeRouteId,
  onSelectActiveRoute,
  onDeleteRoute,
  onResetCamera,
  onCameraAction,
  onFileUpload,
  fileName,
  triangleCount,
  hasModel,
  minY,
  maxY,
  heightCutEnabled,
  onToggleHeightCut,
  heightCutY,
  onChangeHeightCutY,
  upAxis,
  onChangeUpAxis,
  verticalExaggeration,
  onChangeVerticalExaggeration,
  calibrationMode,
  onToggleCalibration,
  calibratedPoint,
  onSaveCalibratedPin,
  onApplyCalibrationToSelected,
  measureMode,
  onToggleMeasureMode,
  pointA,
  pointB,
  savedMeasurements,
  onSaveMeasurement,
  onDeleteSavedMeasurement,
  unitScale,
  onChangeUnitScale,
  distanceUnit,
  onChangeDistanceUnit,
  onClearMeasurement,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const sceneJsonInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [pinName, setPinName] = useState('');
  const [measureLabel, setMeasureLabel] = useState('');
  const [editPropLabel, setEditPropLabel] = useState('');
  const [routeName, setRouteName] = useState('');
  const [compareRouteAId, setCompareRouteAId] = useState<string>('');
  const [compareRouteBId, setCompareRouteBId] = useState<string>('');

  const selectedCampProp = useMemo(
    () => campProps.find((p) => p.id === selectedCampPropId) ?? null,
    [campProps, selectedCampPropId]
  );

  useEffect(() => {
    setEditPropLabel(selectedCampProp?.label ?? '');
  }, [selectedCampProp]);

  useEffect(() => {
    if (routes.length === 0) {
      setCompareRouteAId('');
      setCompareRouteBId('');
      return;
    }
    if (!routes.some((r) => r.id === compareRouteAId)) {
      setCompareRouteAId(routes[0].id);
    }
    if (!routes.some((r) => r.id === compareRouteBId)) {
      setCompareRouteBId(routes[1]?.id ?? routes[0].id);
    }
  }, [routes, compareRouteAId, compareRouteBId]);

  const activeOrFirstRoute = useMemo(() => {
    if (routes.length === 0) return null;
    if (activeRouteId) {
      return routes.find((r) => r.id === activeRouteId) ?? routes[0];
    }
    return routes[0];
  }, [routes, activeRouteId]);

  const compareRouteA = useMemo(
    () => routes.find((r) => r.id === compareRouteAId) ?? null,
    [routes, compareRouteAId]
  );
  const compareRouteB = useMemo(
    () => routes.find((r) => r.id === compareRouteBId) ?? null,
    [routes, compareRouteBId]
  );

  const handleCopyCoords = () => {
    if (!calibratedPoint) return;
    const text = `[${calibratedPoint.x}, ${calibratedPoint.y}, ${calibratedPoint.z}]`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCreatePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!calibratedPoint) return;
    const finalName = pinName.trim() || `Ponto ${peaks.length + 1}`;
    onSaveCalibratedPin(finalName);
    setPinName('');
  };

  const handleCreateMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pointA || !pointB) return;
    const finalLabel = measureLabel.trim() || `Medição ${savedMeasurements.length + 1}`;
    onSaveMeasurement(finalLabel);
    setMeasureLabel('');
  };

  const handleRenamePropSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampProp) return;
    const trimmed = editPropLabel.trim();
    if (trimmed) {
      onRenameCampProp(selectedCampProp.id, trimmed);
    }
  };

  const handleSaveRouteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftRoutePoints.length < 2) return;
    const finalName = routeName.trim() || `Rota ${routes.length + 1}`;
    onSaveDraftRoute(finalName);
    setRouteName('');
  };

  const metrics = useMemo(() => {
    if (!pointA || !pointB) return null;
    const dx = pointB.x - pointA.x;
    const dy = pointB.y - pointA.y;
    const dz = pointB.z - pointA.z;

    const raw3D = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const rawHoriz = Math.sqrt(dx * dx + dz * dz);
    const slopePercent = rawHoriz > 0.0001 ? (Math.abs(dy) / rawHoriz) * 100 : 0;
    const slopeDegrees =
      rawHoriz > 0.0001 ? (Math.atan(Math.abs(dy) / rawHoriz) * 180) / Math.PI : 0;

    return {
      dist3D: (raw3D * unitScale).toFixed(2),
      distHoriz: (rawHoriz * unitScale).toFixed(2),
      deltaY: (dy * unitScale).toFixed(2),
      slopePercent: slopePercent.toFixed(1),
      slopeDegrees: slopeDegrees.toFixed(1),
    };
  }, [pointA, pointB, unitScale]);

  const rotationDeg = selectedCampProp
    ? Math.round((((selectedCampProp.rotationY * 180) / Math.PI) % 360 + 360) % 360)
    : 0;

  const hasAnySceneItems =
    campProps.length > 0 ||
    savedMeasurements.length > 0 ||
    peaks.length > 0 ||
    routes.length > 0;

  return (
    <>
      {!isOpen && (
        <button
          onClick={onToggle}
          title="Abrir Leitor STL e Simulador de Acampamento"
          className="fixed top-2.5 left-2.5 sm:top-4 sm:left-4 z-30 flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-900/95 border border-slate-700/70 backdrop-blur-xl text-slate-100 shadow-2xl transition-all"
        >
          <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-[11px] sm:text-xs font-semibold tracking-wide">
            <span className="sm:hidden">Menu</span>
            <span className="hidden sm:inline">Leitor STL &amp; Acampamento</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      )}

      {isOpen && (
        <div
          onClick={onToggle}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-slate-950/55 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`fixed top-2.5 left-2.5 bottom-24 sm:top-4 sm:left-4 sm:bottom-20 z-40 md:z-30 w-[calc(100vw-1.25rem)] max-w-[22rem] sm:w-80 rounded-2xl bg-slate-950/90 sm:bg-slate-950/80 border border-slate-800/80 backdrop-blur-xl shadow-2xl flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-[120%]'
        }`}
      >
        <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 shrink-0">
              <Compass className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xs font-bold tracking-tight text-slate-100 leading-snug">
                Leitor STL e Simulador de Acampamento
              </h1>
              <p className="text-[10px] text-slate-400">
                Relevo 3D, Trilhas e Acampamento
              </p>
            </div>
          </div>

          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 transition-colors shrink-0"
            title="Recolher menu"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 border-b border-slate-800/80 space-y-2.5 overflow-y-auto max-h-[58%]">
          <input
            ref={fileInputRef}
            type="file"
            accept=".stl"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileUpload(file);
              e.target.value = '';
            }}
          />

          <input
            ref={sceneJsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportSceneJson(file);
              e.target.value = '';
            }}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-semibold text-emerald-200 transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>{hasModel ? 'Trocar Arquivo .STL' : 'Selecionar Arquivo .STL'}</span>
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span className="truncate max-w-[165px]" title={fileName ?? 'Nenhum arquivo carregado'}>
              {fileName ?? 'Aguardando upload (.stl)'}
            </span>
            <span className="font-mono text-slate-500">
              {hasModel ? `${triangleCount.toLocaleString('pt-BR')} triâng.` : '0 triâng.'}
            </span>
          </div>

          {hasModel && (
            <div className="px-2.5 py-1.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
              <span className="text-slate-400 flex items-center gap-1 font-sans">
                <ArrowUpDown className="w-3 h-3 text-emerald-400" />
                Cota Y:
              </span>
              <span className="text-slate-200">
                {(minY * unitScale).toFixed(2)} .. {(maxY * unitScale).toFixed(2)} {distanceUnit}
              </span>
            </div>
          )}

          {/* Aviso de risco de trechos íngremes na tela */}
          {steepWarningInfo.hasWarning && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-amber-950/75 border border-amber-500/60 text-amber-100 space-y-1 text-[10px] shadow-md"
            >
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Atenção: Trecho Íngreme no Relevo</span>
              </div>
              <p className="leading-relaxed text-amber-100/95">
                Subidas e descidas acentuadas aumentam o risco de escorregões, quedas e fadiga do trilheiro. Avalie trechos em zigue-zague e reduza o ritmo.
              </p>
              <div className="font-mono text-[9px] text-amber-300 pt-0.5">
                Declive máx.: {steepWarningInfo.highestSlopePercent.toFixed(1)}% (limite {safeSlopeThreshold}%) · {steepWarningInfo.totalSteepSegments} trecho(s) íngreme(s)
              </div>
            </div>
          )}

          {/* Cenário Completo em JSON */}
          {hasModel && (
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold uppercase tracking-wider flex items-center gap-1 text-slate-300">
                  <PackageCheck className="w-3 h-3 text-emerald-400" />
                  Cenário Completo (JSON)
                </span>
                <span className="font-mono text-[9px] text-slate-500">
                  {campProps.length}c · {routes.length}r · {savedMeasurements.length}m · {peaks.length}p
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={onExportSceneJson}
                  disabled={!hasAnySceneItems}
                  title="Salvar barracas, bonequinhos, rotas, medições e pins em JSON"
                  className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none border border-slate-700/80 text-[10px] font-semibold text-emerald-200 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3 text-emerald-400" />
                  <span>Salvar Cenário</span>
                </button>
                <button
                  onClick={() => sceneJsonInputRef.current?.click()}
                  title="Carregar cenário completo de arquivo JSON"
                  className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700/80 text-[10px] font-semibold text-sky-200 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <FolderOpen className="w-3 h-3 text-sky-400" />
                  <span>Abrir Cenário</span>
                </button>
              </div>
            </div>
          )}

          {/* Simulador de Trilha: Mais Rápido vs Mais Seguro + Rotas Manuais */}
          <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5 text-emerald-400" />
                Trilhas e Comparação
              </span>
              {(() => {
                const hasSimulated = routes.some(
                  (r) => r.profile === 'fastest' || r.profile === 'safest'
                );
                return (
                  <button
                    onClick={onToggleRouteRecording}
                    disabled={!hasModel || hasSimulated}
                    title={
                      hasSimulated
                        ? 'Exclua as rotas simuladas (Mais Rápido / Mais Seguro) para usar Gravar Manual'
                        : 'Gravar rota manualmente no mapa 3D'
                    }
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                      routeRecording
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {routeRecording ? 'Gravando' : 'Gravar Manual'}
                  </button>
                );
              })()}
            </div>

            {hasModel && (
              <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800/90 space-y-1.5 text-[10px]">
                <div className="font-semibold text-emerald-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>Simular Origem → Destino (ex.: Caratuva → Paraná)</span>
                </div>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    onClick={() => onToggleTrailPickMode('origin')}
                    className={`py-1 px-1.5 rounded border font-semibold truncate cursor-pointer ${
                      trailPickMode === 'origin'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-slate-700'
                    }`}
                  >
                    {trailPickMode === 'origin'
                      ? 'Clique Origem no 3D...'
                      : trailOrigin
                      ? `Origem: [${trailOrigin.x}, ${trailOrigin.z}]`
                      : 'Definir Origem'}
                  </button>

                  <button
                    onClick={() => onToggleTrailPickMode('destination')}
                    className={`py-1 px-1.5 rounded border font-semibold truncate cursor-pointer ${
                      trailPickMode === 'destination'
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : 'bg-slate-900 hover:bg-slate-800 text-sky-200 border-slate-700'
                    }`}
                  >
                    {trailPickMode === 'destination'
                      ? 'Clique Destino no 3D...'
                      : trailDestination
                      ? `Destino: [${trailDestination.x}, ${trailDestination.z}]`
                      : 'Definir Destino'}
                  </button>
                </div>

                {peaks.length > 0 && (
                  <div className="grid grid-cols-2 gap-1">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onSetTrailEndpointFromPin('origin', e.target.value);
                        }
                      }}
                      className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[9px] truncate"
                    >
                      <option value="">Origem via Pin...</option>
                      {peaks.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>

                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onSetTrailEndpointFromPin('destination', e.target.value);
                        }
                      }}
                      className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[9px] truncate"
                    >
                      <option value="">Destino via Pin...</option>
                      {peaks.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1 pt-0.5">
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span>Limite seguro de inclinação:</span>
                      <span className="font-mono text-amber-300">{safeSlopeThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={65}
                      step={5}
                      value={safeSlopeThreshold}
                      onChange={(e) => onChangeSafeSlopeThreshold(Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span>Sensibilidade contra declives:</span>
                      <span className="font-mono text-emerald-300">{safetySensitivity.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={4.5}
                      step={0.5}
                      value={safetySensitivity}
                      onChange={(e) => onChangeSafetySensitivity(Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <span className="text-[9px] text-slate-400">Resolução da grade:</span>
                    <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded border border-slate-800">
                      {[32, 44, 64].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onChangeTrailGridSize(sz)}
                          className={`px-1.5 py-0.5 rounded font-mono text-[9px] cursor-pointer ${
                            trailGridSize === sz
                              ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {sz}×{sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between pt-0.5 text-[9px] text-slate-300 cursor-pointer">
                    <span>Suavizar rota na superfície</span>
                    <input
                      type="checkbox"
                      checked={smoothSurfacePath}
                      onChange={(e) => onChangeSmoothSurfacePath(e.target.checked)}
                      className="accent-emerald-400 cursor-pointer"
                    />
                  </label>
                </div>

                {routes.some((r) => r.profile === 'fastest' || r.profile === 'safest') && (
                  <div className="p-2 rounded-lg bg-amber-950/60 border border-amber-500/40 text-[9px] text-amber-200 leading-relaxed space-y-1">
                    <div>
                      Rotas simuladas já criadas. Para simular novamente em{' '}
                      <span className="font-mono font-semibold">
                        {trailGridSize}×{trailGridSize}
                      </span>{' '}
                      sem duplicar, exclua primeiro as rotas existentes na lista abaixo clicando no ícone de lixeira (<span className="font-semibold">Excluir rota</span>).
                    </div>
                    <div className="text-amber-300/90">
                      Aviso: enquanto houver rotas de <strong>Simular Mais Rápido e Mais Seguro</strong>, o modo <strong>Gravar Manual</strong> não é permitido. Exclua as rotas simuladas na lista para liberar a gravação manual.
                    </div>
                  </div>
                )}

                <button
                  onClick={onSimulateFastVsSafeTrail}
                  disabled={
                    !trailOrigin ||
                    !trailDestination ||
                    routes.some((r) => r.profile === 'fastest' || r.profile === 'safest')
                  }
                  className="w-full py-1.5 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 disabled:pointer-events-none border border-emerald-400/50 text-[10px] font-semibold text-emerald-200 transition-colors cursor-pointer"
                >
                  Simular Mais Rápido e Mais Seguro
                </button>
              </div>
            )}

            {hasModel && (
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Cor da rota manual:</span>
                <div className="flex items-center gap-1.5">
                  {ROUTE_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => onChangeDraftRouteColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        draftRouteColor === c
                          ? 'border-white scale-110'
                          : 'border-slate-700 opacity-70'
                      }`}
                      title={`Cor ${c}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {routeRecording && hasModel && (
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Clique no terreno 3D para adicionar pontos à sequência ({draftRoutePoints.length} ponto(s)).
              </p>
            )}

            {draftRoutePoints.length > 0 && (
              <div className="p-2 rounded-lg bg-slate-950/95 border border-slate-800 space-y-1.5 text-[10px]">
                <div className="flex items-center justify-between font-mono text-slate-300">
                  <span>Rascunho: {draftRoutePoints.length} pts</span>
                  <div className="flex gap-1">
                    <button
                      onClick={onUndoDraftRoutePoint}
                      title="Desfazer último ponto"
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-0.5 cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3" />
                      <span>Desfazer</span>
                    </button>
                    <button
                      onClick={onClearDraftRoute}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-rose-300 cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>
                </div>

                {draftRoutePoints.length >= 2 && (
                  <form onSubmit={handleSaveRouteSubmit} className="flex gap-1">
                    <input
                      type="text"
                      value={routeName}
                      onChange={(e) => setRouteName(e.target.value)}
                      placeholder="Nome da rota (ex.: Trilha A)"
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 font-semibold text-emerald-200 cursor-pointer"
                    >
                      Salvar
                    </button>
                  </form>
                )}
              </div>
            )}

            {routes.length > 0 && (
              <div className="space-y-1 pt-0.5">
                {routes.map((r) => {
                  const isActive = r.id === activeRouteId;
                  const ascentText =
                    r.ascentGain !== undefined ? `+${(r.ascentGain * unitScale).toFixed(2)}` : '—';
                  const descentText =
                    r.descentLoss !== undefined ? `-${(r.descentLoss * unitScale).toFixed(2)}` : '—';
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between px-2 py-1 rounded-lg border text-[10px] ${
                        isActive
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100'
                          : 'bg-slate-950/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <button
                        onClick={() => onSelectActiveRoute(isActive ? null : r.id)}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left pr-1 cursor-pointer"
                      >
                        <span
                          style={{ backgroundColor: r.color }}
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold truncate">{r.name}</div>
                          <div className="font-mono text-[9px] text-slate-400 truncate">
                            {(r.totalDistance3D * unitScale).toFixed(2)} {distanceUnit} · ↑{ascentText} ↓{descentText} · Máx {r.maxSlopePercent.toFixed(1)}%
                          </div>
                        </div>
                      </button>
                      <button
                        onClick={() => onDeleteRoute(r.id)}
                        title="Excluir rota"
                        className="p-0.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

                {activeOrFirstRoute && (
                  <RouteElevationChart
                    route={activeOrFirstRoute}
                    allRoutes={routes}
                    unitScale={unitScale}
                    distanceUnit={distanceUnit}
                    safeSlopeThreshold={safeSlopeThreshold}
                  />
                )}

                {routes.length >= 2 && compareRouteA && compareRouteB && (
              <div className="p-2 rounded-lg bg-slate-950/95 border border-sky-500/30 space-y-1.5 text-[10px]">
                <div className="font-semibold text-sky-300 flex items-center gap-1">
                  <GitCompare className="w-3 h-3" />
                  <span>Comparar Duas Rotas</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <select
                    value={compareRouteAId}
                    onChange={(e) => setCompareRouteAId(e.target.value)}
                    className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 truncate"
                  >
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={compareRouteBId}
                    onChange={(e) => setCompareRouteBId(e.target.value)}
                    className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 truncate"
                  >
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="font-mono text-[9px] text-slate-300 space-y-0.5 pt-0.5 border-t border-slate-800/80">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Dist. 3D:</span>
                    <span>
                      {(compareRouteA.totalDistance3D * unitScale).toFixed(2)} vs{' '}
                      {(compareRouteB.totalDistance3D * unitScale).toFixed(2)} {distanceUnit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Subida / Descida:</span>
                    <span>
                      +{((compareRouteA.ascentGain ?? 0) * unitScale).toFixed(2)} / -
                      {((compareRouteA.descentLoss ?? 0) * unitScale).toFixed(2)} vs +
                      {((compareRouteB.ascentGain ?? 0) * unitScale).toFixed(2)} / -
                      {((compareRouteB.descentLoss ?? 0) * unitScale).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Declive máx.:</span>
                    <span>
                      {compareRouteA.maxSlopePercent.toFixed(1)}% vs{' '}
                      {compareRouteB.maxSlopePercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Simulador de Acampamento */}
          <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                <Tent className="w-3.5 h-3.5 text-amber-400" />
                Simulador de Acampamento
              </span>
              {(campPlaceType || movingCampPropId || draggingCampPropId) && (
                <button
                  onClick={() => {
                    onSelectCampPlaceType(null);
                    if (movingCampPropId) onToggleMoveCampProp(movingCampPropId);
                  }}
                  className="text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  Parar
                </button>
              )}
            </div>

            {(() => {
              const tentCount = campProps.filter((p) => p.type === 'tent').length;
              const camperCount = campProps.filter((p) => p.type === 'camper').length;
              const tentFull = tentCount >= 5;
              const camperFull = camperCount >= 5;
              return (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() =>
                        onSelectCampPlaceType(campPlaceType === 'tent' ? null : 'tent')
                      }
                      disabled={!hasModel || tentFull}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                        campPlaceType === 'tent'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 hover:bg-slate-800 text-amber-200 border-slate-800'
                      }`}
                    >
                      <Tent className="w-3.5 h-3.5" />
                      <span>Barraca ({tentCount}/5)</span>
                    </button>

                    <button
                      onClick={() =>
                        onSelectCampPlaceType(campPlaceType === 'camper' ? null : 'camper')
                      }
                      disabled={!hasModel || camperFull}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                        campPlaceType === 'camper'
                          ? 'bg-sky-400 text-slate-950 border-sky-300'
                          : 'bg-slate-950 hover:bg-slate-800 text-sky-200 border-slate-800'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Bonequinho ({camperCount}/5)</span>
                    </button>
                  </div>
                  <div className="text-[9px] text-slate-400">
                    Limite: até 5 barracas e 5 bonequinhos. Selecione um item na lista abaixo para dar ou alterar o nome.
                  </div>
                </div>
              );
            })()}

            {campPlaceType && hasModel && (
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Clique no terreno 3D para posicionar{' '}
                <span className="text-slate-200 font-semibold">
                  {campPlaceType === 'tent' ? 'uma barraca' : 'um bonequinho'}
                </span>{' '}
                e ver cota e inclinação.
              </p>
            )}

            {movingCampPropId && hasModel && (
              <p className="text-[10px] text-sky-300 leading-relaxed">
                Arraste a barraca ou bonequinho direto no terreno 3D, ou clique no terreno para mover o item selecionado.
              </p>
            )}

            {campProps.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase tracking-wider">
                    No Acampamento ({campProps.length})
                  </span>
                  <button
                    onClick={onClearCampProps}
                    className="text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>

                <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                  {campProps.map((item) => {
                    const isSelected = item.id === selectedCampPropId;
                    const itemElev = (item.position[1] * unitScale).toFixed(2);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between px-2 py-1 rounded-lg border text-[10px] transition-colors ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                            : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <button
                          onClick={() =>
                            onSelectCampProp(isSelected ? null : item.id)
                          }
                          className="min-w-0 flex-1 text-left pr-1 cursor-pointer"
                        >
                          <div className="font-semibold truncate">{item.label}</div>
                          <div className="font-mono text-[9px] text-slate-400 truncate">
                            Cota {itemElev} {distanceUnit} · Decl. {item.slopePercent.toFixed(1)}% ({item.slopeDegrees.toFixed(1)}°)
                          </div>
                        </button>
                        <button
                          onClick={() => onDeleteCampProp(item.id)}
                          title="Remover item"
                          className="p-0.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {selectedCampProp && (
                  <div className="p-2 rounded-lg bg-slate-950/95 border border-amber-500/35 space-y-2 text-[10px]">
                    <div className="px-2 py-1.5 rounded bg-slate-900/90 border border-slate-800 font-mono space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-sans">Cota do terreno:</span>
                        <span className="text-emerald-300 font-bold">
                          {(selectedCampProp.position[1] * unitScale).toFixed(2)} {distanceUnit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-sans">Inclinação local:</span>
                        <span className="text-amber-300 font-bold">
                          {selectedCampProp.slopePercent.toFixed(1)}% ({selectedCampProp.slopeDegrees.toFixed(1)}°)
                        </span>
                      </div>
                    </div>

                    <form onSubmit={handleRenamePropSubmit} className="space-y-1">
                      <label className="block text-[9px] text-slate-400">
                        Nome da barraca / bonequinho
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={editPropLabel}
                          onChange={(e) => setEditPropLabel(e.target.value)}
                          placeholder="Digite o nome..."
                          maxLength={32}
                          className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 font-semibold text-amber-200 cursor-pointer"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-slate-400">
                        <span>Girar ({rotationDeg}°)</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() =>
                              onRotateCampProp(selectedCampProp.id, (-30 * Math.PI) / 180)
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono cursor-pointer"
                          >
                            -30°
                          </button>
                          <button
                            onClick={() =>
                              onRotateCampProp(selectedCampProp.id, (30 * Math.PI) / 180)
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono cursor-pointer"
                          >
                            +30°
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={rotationDeg}
                        onChange={(e) =>
                          onSetCampPropRotationDeg(
                            selectedCampProp.id,
                            Number(e.target.value)
                          )
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <button
                        onClick={() => onToggleMoveCampProp(selectedCampProp.id)}
                        className={`w-full py-1 px-2 rounded border font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                          movingCampPropId === selectedCampProp.id
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-slate-900 hover:bg-slate-800 text-sky-200 border-slate-700'
                        }`}
                      >
                        <Move className="w-3 h-3" />
                        <span>
                          {movingCampPropId === selectedCampProp.id
                            ? 'Clique no terreno para mover'
                            : 'Mover clicando no 3D'}
                        </span>
                      </button>

                      <div className="grid grid-cols-4 gap-1 font-mono">
                        <button
                          onClick={() => onNudgeCampProp(selectedCampProp.id, -0.2, 0)}
                          title="Mover -0.2 em X"
                          className="py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                        >
                          X-
                        </button>
                        <button
                          onClick={() => onNudgeCampProp(selectedCampProp.id, 0.2, 0)}
                          title="Mover +0.2 em X"
                          className="py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                        >
                          X+
                        </button>
                        <button
                          onClick={() => onNudgeCampProp(selectedCampProp.id, 0, -0.2)}
                          title="Mover -0.2 em Z"
                          className="py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                        >
                          Z-
                        </button>
                        <button
                          onClick={() => onNudgeCampProp(selectedCampProp.id, 0, 0.2)}
                          title="Mover +0.2 em Z"
                          className="py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                        >
                          Z+
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3 h-3 text-emerald-400" />
                Orientação STL
              </span>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                {(
                  [
                    { id: 'z-up', label: 'Z↑' },
                    { id: 'z-down', label: 'Z↓' },
                    { id: 'y-up', label: 'Y↑' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onChangeUpAxis(opt.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                      upAxis === opt.id
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Escala Vertical (Relevo)</span>
                <span className="font-mono text-emerald-300">
                  {verticalExaggeration.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3.0}
                step={0.1}
                value={verticalExaggeration}
                onChange={(e) =>
                  onChangeVerticalExaggeration(Number(e.target.value))
                }
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 flex items-center gap-1.5">
                  <Scissors className="w-3 h-3 text-amber-400" />
                  Corte de Altura
                </span>
                <button
                  onClick={onToggleHeightCut}
                  disabled={!hasModel}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                    heightCutEnabled
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {heightCutEnabled ? 'Ativo' : 'Ativar'}
                </button>
              </div>

              {heightCutEnabled && hasModel && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-amber-300">
                    <span>Cota: {heightCutY.toFixed(2)}</span>
                    <span>
                      {(heightCutY * unitScale).toFixed(2)} {distanceUnit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={minY}
                    max={maxY}
                    step={Math.max((maxY - minY) / 100, 0.01)}
                    value={heightCutY}
                    onChange={(e) => onChangeHeightCutY(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Girar e Analisar
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                onClick={() => onCameraAction('rotate-left')}
                disabled={!hasModel}
                title="Girar 45° para esquerda"
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none border border-slate-800 text-[11px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                <span>-45°</span>
              </button>

              <button
                onClick={() => onCameraAction('rotate-right')}
                disabled={!hasModel}
                title="Girar 45° para direita"
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none border border-slate-800 text-[11px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-sky-400" />
                <span>+45°</span>
              </button>

              <button
                onClick={() => onCameraAction('top-view')}
                disabled={!hasModel}
                title="Vista superior (planta)"
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none border border-slate-800 text-[11px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5 text-emerald-400" />
                <span>Topo</span>
              </button>

              <button
                onClick={() => onCameraAction('side-view')}
                disabled={!hasModel}
                title="Vista lateral (perfil)"
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none border border-slate-800 text-[11px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>Lado</span>
              </button>
            </div>

            <button
              onClick={onResetCamera}
              disabled={!hasModel}
              title="Atalho: R"
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 disabled:pointer-events-none border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 transition-all cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Centralizar Câmera (R)</span>
            </button>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-sky-400" />
                Medir Distância e Declive
              </span>
              <button
                onClick={onToggleMeasureMode}
                disabled={!hasModel}
                title="Atalho: M"
                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                  measureMode
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {measureMode ? 'Medindo (M)' : 'Medir (M)'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-400">Unidade:</span>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                {(['u', 'm', 'km'] as const).map((u) => (
                  <button
                    key={u}
                    onClick={() => onChangeDistanceUnit(u)}
                    className={`px-2 py-0.5 rounded font-mono transition-colors cursor-pointer ${
                      distanceUnit === u
                        ? 'bg-sky-500/25 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            {measureMode && hasModel && (
              <p className="text-[10px] text-slate-400 leading-relaxed">
                {!pointA
                  ? 'Clique no modelo 3D para marcar o Ponto A.'
                  : !pointB
                  ? 'Agora clique no modelo 3D para marcar o Ponto B.'
                  : 'Clique novamente no modelo para iniciar uma nova medição A → B.'}
              </p>
            )}

            {(pointA || pointB) && (
              <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 space-y-1.5 text-[10px] font-mono">
                <div className="text-sky-300 truncate">
                  A: {pointA ? `[${pointA.x}, ${pointA.y}, ${pointA.z}]` : '—'}
                </div>
                <div className="text-rose-300 truncate">
                  B: {pointB ? `[${pointB.x}, ${pointB.y}, ${pointB.z}]` : '—'}
                </div>

                {metrics && (
                  <div className="pt-1 border-t border-slate-800/80 space-y-0.5 text-slate-200">
                    <div>
                      Distância 3D:{' '}
                      <span className="text-sky-300 font-bold">
                        {metrics.dist3D} {distanceUnit}
                      </span>
                    </div>
                    <div>
                      Horizontal (XZ):{' '}
                      <span className="text-emerald-300">
                        {metrics.distHoriz} {distanceUnit}
                      </span>
                    </div>
                    <div>
                      Diferença Y:{' '}
                      <span className="text-amber-300">
                        {metrics.deltaY} {distanceUnit}
                      </span>
                    </div>
                    <div>
                      Declive:{' '}
                      <span className="text-fuchsia-300 font-bold">
                        {metrics.slopePercent}%
                      </span>{' '}
                      <span className="text-slate-400">({metrics.slopeDegrees}°)</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="text-[10px] font-sans text-slate-400">
                    Fator escala ({distanceUnit}/u):
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    step={0.1}
                    value={unitScale}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isNaN(val) && val > 0) onChangeUnitScale(val);
                    }}
                    className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-right text-[10px] text-slate-100"
                  />
                </div>

                {pointA && pointB && (
                  <form onSubmit={handleCreateMeasurement} className="pt-1 space-y-1.5">
                    <input
                      type="text"
                      value={measureLabel}
                      onChange={(e) => setMeasureLabel(e.target.value)}
                      placeholder="Nome da medição (ex.: Trilha Cume)"
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 font-sans text-[10px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      className="w-full py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 font-sans text-[10px] font-semibold text-emerald-200 cursor-pointer"
                    >
                      Salvar medição na tela
                    </button>
                  </form>
                )}

                <button
                  onClick={onClearMeasurement}
                  className="w-full mt-1 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700/80 font-sans text-[10px] text-slate-300 cursor-pointer"
                >
                  Limpar medição atual
                </button>
              </div>
            )}

            {savedMeasurements.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Medições Salvas ({savedMeasurements.length})
                </div>
                {savedMeasurements.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-950/80 border border-emerald-500/25 text-[10px]"
                  >
                    <div className="min-w-0 pr-1">
                      <div className="font-semibold text-emerald-200 truncate">{m.label}</div>
                      <div className="font-mono text-slate-400 truncate">
                        {(m.rawDistance3D * unitScale).toFixed(2)} {distanceUnit} · {m.slopePercent.toFixed(1)}% ({m.slopeDegrees.toFixed(1)}°)
                      </div>
                    </div>
                    <button
                      onClick={() => onDeleteSavedMeasurement(m.id)}
                      title="Remover medição salva"
                      className="p-1 rounded text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2">
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportPinsJson(file);
              e.target.value = '';
            }}
          />

          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Pontos de Referência {hasModel ? `(${peaks.length})` : ''}
            </span>
          </div>

          {hasModel && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={onExportPinsJson}
                disabled={peaks.length === 0}
                title="Exportar pins em arquivo JSON"
                className="py-1.5 px-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none border border-slate-700/80 text-[11px] font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Exportar JSON</span>
              </button>

              <button
                onClick={() => jsonInputRef.current?.click()}
                title="Importar pins de arquivo JSON"
                className="py-1.5 px-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Importar JSON</span>
              </button>
            </div>
          )}

          {!hasModel ? (
            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 text-[11px] text-slate-400 leading-relaxed">
              Disponível após o upload de um arquivo <span className="font-mono text-slate-300">.stl</span>.
            </div>
          ) : peaks.length === 0 ? (
            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 text-[11px] text-slate-400 leading-relaxed">
              Nenhum ponto salvo ainda. Use <span className="text-amber-300 font-medium">Calibração de Pins</span> ou clique em <span className="text-sky-300 font-medium">Importar JSON</span>.
            </div>
          ) : (
            <div className="space-y-1.5">
              {peaks.map((peak) => {
                const active = peak.id === selectedPeakId;
                return (
                  <div
                    key={peak.id}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition-all ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-white shadow-md'
                        : 'bg-slate-900/40 hover:bg-slate-900/80 border-slate-800/70 text-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => onSelectPeak(peak)}
                      className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                    >
                      <MapPin
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-emerald-400' : 'text-sky-400'
                        }`}
                      />
                      <div className="truncate">
                        <div className="text-xs font-semibold truncate">{peak.name}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          [{peak.position[0]}, {peak.position[1]}, {peak.position[2]}]
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => onDeletePeak(peak.id)}
                      title="Excluir ponto"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-3.5 border-t border-slate-800/80 bg-slate-900/40 rounded-b-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              Calibração de Pins
            </span>
            <button
              onClick={onToggleCalibration}
              disabled={!hasModel}
              title="Atalho: C"
              className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                calibrationMode
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {calibrationMode ? 'Ativo (C)' : 'Ativar (C)'}
            </button>
          </div>

          {calibrationMode && hasModel && (
            <div className="p-2.5 rounded-xl bg-slate-950/90 border border-amber-500/30 space-y-2.5">
              {calibratedPoint ? (
                <>
                  <div className="flex items-center justify-between font-mono text-[11px] text-amber-300">
                    <span>
                      [{calibratedPoint.x}, {calibratedPoint.y}, {calibratedPoint.z}]
                    </span>
                    <button
                      onClick={handleCopyCoords}
                      className="p-1 rounded hover:bg-slate-800 text-slate-300"
                      title="Copiar array [X, Y, Z]"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <form onSubmit={handleCreatePin} className="space-y-2">
                    <input
                      type="text"
                      value={pinName}
                      onChange={(e) => setPinName(e.target.value)}
                      placeholder="Nome do ponto (ex.: Cume Norte)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Salvar na Tela</span>
                    </button>
                  </form>

                  {selectedPeakId && (
                    <button
                      onClick={onApplyCalibrationToSelected}
                      className="w-full py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-[11px] font-medium text-amber-200 transition-colors cursor-pointer"
                    >
                      Atualizar posição do ponto selecionado
                    </button>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Clique diretamente sobre qualquer ponto da malha 3D para capturar as coordenadas X, Y, Z exatas.
                </p>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
