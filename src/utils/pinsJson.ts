import { PeakPOI, DifficultyLevel } from '../types/terrain';

export interface PinsExportPayload {
  version: number;
  exportedAt: string;
  sourceFile?: string | null;
  pins: PeakPOI[];
}

const VALID_DIFFICULTIES: DifficultyLevel[] = [
  'Moderada',
  'Difícil',
  'Muito Difícil',
  'Extrema',
];

export function buildPinsExportJson(
  pins: PeakPOI[],
  sourceFile: string | null
): string {
  const payload: PinsExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    sourceFile,
    pins,
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadPinsJson(
  pins: PeakPOI[],
  sourceFile: string | null
): void {
  const jsonStr = buildPinsExportJson(pins, sourceFile);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const baseName = sourceFile
    ? sourceFile.replace(/\.stl$/i, '')
    : 'modelo-stl';
  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseName}-pins.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedPinsJson(rawText: string): PeakPOI[] {
  const parsed = JSON.parse(rawText);
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.pins)
    ? parsed.pins
    : null;

  if (!rawList) {
    throw new Error('Formato de JSON inválido: esperado array ou objeto com campo "pins".');
  }

  const normalized: PeakPOI[] = [];

  rawList.forEach((item: unknown, idx: number) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;

    const pos = obj.position;
    if (
      !Array.isArray(pos) ||
      pos.length !== 3 ||
      typeof pos[0] !== 'number' ||
      typeof pos[1] !== 'number' ||
      typeof pos[2] !== 'number' ||
      !Number.isFinite(pos[0]) ||
      !Number.isFinite(pos[1]) ||
      !Number.isFinite(pos[2])
    ) {
      return;
    }

    const offset = obj.cameraOffset;
    const cameraOffset: [number, number, number] =
      Array.isArray(offset) &&
      offset.length === 3 &&
      typeof offset[0] === 'number' &&
      typeof offset[1] === 'number' &&
      typeof offset[2] === 'number'
        ? [offset[0], offset[1], offset[2]]
        : [4.5, 3.5, 5.0];

    const name =
      typeof obj.name === 'string' && obj.name.trim().length > 0
        ? obj.name.trim()
        : `Ponto ${idx + 1}`;

    const id =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim()
        : `pin-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;

    const altitude =
      typeof obj.altitude === 'number' && Number.isFinite(obj.altitude)
        ? obj.altitude
        : undefined;

    const difficulty =
      typeof obj.difficulty === 'string' &&
      VALID_DIFFICULTIES.includes(obj.difficulty as DifficultyLevel)
        ? (obj.difficulty as DifficultyLevel)
        : undefined;

    normalized.push({
      id,
      name,
      altitude,
      difficulty,
      avgAscentTime:
        typeof obj.avgAscentTime === 'string' ? obj.avgAscentTime : undefined,
      trailDistance:
        typeof obj.trailDistance === 'string' ? obj.trailDistance : undefined,
      position: [pos[0], pos[1], pos[2]],
      cameraOffset,
      summary: typeof obj.summary === 'string' ? obj.summary : undefined,
      curiosities:
        typeof obj.curiosities === 'string' ? obj.curiosities : undefined,
    });
  });

  if (normalized.length === 0) {
    throw new Error('Nenhum pin válido com coordenadas [x, y, z] foi encontrado no JSON.');
  }

  return normalized;
}
