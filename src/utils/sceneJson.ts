import {
  CampProp,
  CampPropType,
  PeakPOI,
  SavedMeasurement,
  MeasurementPoint,
  DistanceUnit,
  TrailRoute,
  RoutePoint,
} from '../types/terrain';

export interface SceneSnapshot {
  schemaVersion: 1;
  kind: 'ibitiraquire-scene';
  exportedAt: string;
  sourceStlFileName: string | null;
  distanceUnit?: DistanceUnit;
  unitScale?: number;
  campProps: CampProp[];
  savedMeasurements: SavedMeasurement[];
  peaks: PeakPOI[];
  routes?: TrailRoute[];
}

export interface ImportedSceneData {
  campProps: CampProp[];
  savedMeasurements: SavedMeasurement[];
  peaks: PeakPOI[];
  routes: TrailRoute[];
  distanceUnit?: DistanceUnit;
  unitScale?: number;
}

const isFiniteNumber = (val: unknown): val is number =>
  typeof val === 'number' && Number.isFinite(val);

const parseVec3 = (raw: unknown): [number, number, number] | null => {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  if (!isFiniteNumber(raw[0]) || !isFiniteNumber(raw[1]) || !isFiniteNumber(raw[2])) {
    return null;
  }
  return [raw[0], raw[1], raw[2]];
};

const parseMeasurementPoint = (raw: unknown): MeasurementPoint | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isFiniteNumber(obj.x) || !isFiniteNumber(obj.y) || !isFiniteNumber(obj.z)) {
    return null;
  }
  return { x: obj.x, y: obj.y, z: obj.z };
};

export function downloadSceneJson(
  payload: Omit<SceneSnapshot, 'schemaVersion' | 'kind' | 'exportedAt'>,
  stlFileName: string | null
): void {
  const snapshot: SceneSnapshot = {
    schemaVersion: 1,
    kind: 'ibitiraquire-scene',
    exportedAt: new Date().toISOString(),
    ...payload,
    sourceStlFileName: payload.sourceStlFileName ?? stlFileName,
  };

  const baseName = stlFileName
    ? stlFileName.replace(/\.stl$/i, '').trim() || 'cenario'
    : 'cenario-acampamento';

  const jsonString = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseName}-cenario.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedSceneJson(jsonText: string): ImportedSceneData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('O arquivo selecionado não contém um JSON válido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Estrutura JSON inválida para cenário.');
  }

  const root = parsed as Record<string, unknown>;
  const hasAnySceneField =
    Array.isArray(root.campProps) ||
    Array.isArray(root.savedMeasurements) ||
    Array.isArray(root.peaks) ||
    Array.isArray(root.routes);

  if (!hasAnySceneField) {
    throw new Error(
      'O JSON não contém dados de cenário (campProps, savedMeasurements, peaks ou routes).'
    );
  }

  const rawProps = Array.isArray(root.campProps) ? root.campProps : [];
  const campProps: CampProp[] = rawProps.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Item de acampamento inválido na posição ${idx + 1}.`);
    }
    const obj = item as Record<string, unknown>;
    const type: CampPropType = obj.type === 'camper' ? 'camper' : 'tent';
    const position = parseVec3(obj.position);
    if (!position) {
      throw new Error(`Posição [X, Y, Z] inválida no item ${idx + 1}.`);
    }

    const label =
      typeof obj.label === 'string' && obj.label.trim()
        ? obj.label.trim()
        : type === 'tent'
        ? `Barraca ${idx + 1}`
        : `Bonequinho ${idx + 1}`;

    const rotationY = isFiniteNumber(obj.rotationY) ? obj.rotationY : 0;
    const slopePercent = isFiniteNumber(obj.slopePercent) ? obj.slopePercent : 0;
    const slopeDegrees = isFiniteNumber(obj.slopeDegrees) ? obj.slopeDegrees : 0;
    const color =
      typeof obj.color === 'string' && obj.color.trim()
        ? obj.color.trim()
        : type === 'tent'
        ? '#f59e0b'
        : '#38bdf8';

    return {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `prop-${idx + 1}`,
      type,
      label,
      position,
      rotationY,
      slopePercent,
      slopeDegrees,
      color,
    };
  });

  const rawMeasurements = Array.isArray(root.savedMeasurements)
    ? root.savedMeasurements
    : [];
  const savedMeasurements: SavedMeasurement[] = rawMeasurements.map((m, idx) => {
    if (!m || typeof m !== 'object') {
      throw new Error(`Medição inválida na posição ${idx + 1}.`);
    }
    const obj = m as Record<string, unknown>;
    const pointA = parseMeasurementPoint(obj.pointA);
    const pointB = parseMeasurementPoint(obj.pointB);
    if (!pointA || !pointB) {
      throw new Error(`Pontos A/B inválidos na medição ${idx + 1}.`);
    }

    const dx = pointB.x - pointA.x;
    const dy = pointB.y - pointA.y;
    const dz = pointB.z - pointA.z;
    const fallbackDist3D = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const fallbackHoriz = Math.sqrt(dx * dx + dz * dz);
    const fallbackSlopePct =
      fallbackHoriz > 0.0001 ? (Math.abs(dy) / fallbackHoriz) * 100 : 0;
    const fallbackSlopeDeg =
      fallbackHoriz > 0.0001
        ? (Math.atan(Math.abs(dy) / fallbackHoriz) * 180) / Math.PI
        : 0;

    return {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `meas-${idx + 1}`,
      label:
        typeof obj.label === 'string' && obj.label.trim()
          ? obj.label.trim()
          : `Medição ${idx + 1}`,
      pointA,
      pointB,
      rawDistance3D: isFiniteNumber(obj.rawDistance3D)
        ? obj.rawDistance3D
        : fallbackDist3D,
      rawHorizontal: isFiniteNumber(obj.rawHorizontal)
        ? obj.rawHorizontal
        : fallbackHoriz,
      rawDeltaY: isFiniteNumber(obj.rawDeltaY) ? obj.rawDeltaY : dy,
      slopePercent: isFiniteNumber(obj.slopePercent)
        ? obj.slopePercent
        : fallbackSlopePct,
      slopeDegrees: isFiniteNumber(obj.slopeDegrees)
        ? obj.slopeDegrees
        : fallbackSlopeDeg,
    };
  });

  const rawPeaks = Array.isArray(root.peaks) ? root.peaks : [];
  const peaks: PeakPOI[] = rawPeaks.map((p, idx) => {
    if (!p || typeof p !== 'object') {
      throw new Error(`Ponto de referência inválido na posição ${idx + 1}.`);
    }
    const obj = p as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (!name) {
      throw new Error(`Ponto de referência na posição ${idx + 1} sem "name".`);
    }
    const position = parseVec3(obj.position);
    if (!position) {
      throw new Error(`Posição inválida no ponto "${name}".`);
    }
    const cameraOffset = parseVec3(obj.cameraOffset) ?? [4.5, 3.5, 5.0];

    return {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `pin-${idx + 1}`,
      name,
      altitude: isFiniteNumber(obj.altitude) ? obj.altitude : undefined,
      difficulty:
        obj.difficulty === 'Moderada' ||
        obj.difficulty === 'Difícil' ||
        obj.difficulty === 'Muito Difícil' ||
        obj.difficulty === 'Extrema'
          ? obj.difficulty
          : undefined,
      avgAscentTime:
        typeof obj.avgAscentTime === 'string' ? obj.avgAscentTime : undefined,
      trailDistance:
        typeof obj.trailDistance === 'string' ? obj.trailDistance : undefined,
      position,
      cameraOffset,
      summary: typeof obj.summary === 'string' ? obj.summary : undefined,
      curiosities:
        typeof obj.curiosities === 'string' ? obj.curiosities : undefined,
    };
  });

  const rawRoutes = Array.isArray(root.routes) ? root.routes : [];
  const routes: TrailRoute[] = rawRoutes.map((r, idx) => {
    if (!r || typeof r !== 'object') {
      throw new Error(`Rota inválida na posição ${idx + 1}.`);
    }
    const obj = r as Record<string, unknown>;
    const ptsRaw = Array.isArray(obj.points) ? obj.points : [];
    const points: RoutePoint[] = [];
    for (const pt of ptsRaw) {
      const parsedPt = parseMeasurementPoint(pt);
      if (parsedPt) points.push(parsedPt);
    }

    return {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `route-${idx + 1}`,
      name:
        typeof obj.name === 'string' && obj.name.trim()
          ? obj.name.trim()
          : `Rota ${idx + 1}`,
      color:
        typeof obj.color === 'string' && obj.color.trim()
          ? obj.color.trim()
          : idx % 2 === 0
          ? '#34d399'
          : '#fb7185',
      points,
      totalDistance3D: isFiniteNumber(obj.totalDistance3D)
        ? obj.totalDistance3D
        : 0,
      totalHorizontal: isFiniteNumber(obj.totalHorizontal)
        ? obj.totalHorizontal
        : 0,
      netDeltaY: isFiniteNumber(obj.netDeltaY) ? obj.netDeltaY : 0,
      maxSlopePercent: isFiniteNumber(obj.maxSlopePercent)
        ? obj.maxSlopePercent
        : 0,
    };
  });

  const distanceUnit: DistanceUnit | undefined =
    root.distanceUnit === 'u' ||
    root.distanceUnit === 'm' ||
    root.distanceUnit === 'km'
      ? root.distanceUnit
      : undefined;

  const unitScale =
    isFiniteNumber(root.unitScale) && root.unitScale > 0
      ? root.unitScale
      : undefined;

  return {
    campProps,
    savedMeasurements,
    peaks,
    routes,
    distanceUnit,
    unitScale,
  };
}
