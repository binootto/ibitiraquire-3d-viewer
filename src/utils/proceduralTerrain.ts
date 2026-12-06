import * as THREE from 'three';
import { buildNormalizedTerrain, ProcessedTerrain } from './stlProcessor';
import { UpAxis } from '../types/terrain';

/**
 * Gera uma base rawGeometry sintética mais natural e proporcional da Serra do Ibitiraquire
 * para exibição inicial antes do upload do arquivo .stl real.
 */
export function createSampleRawGeometry(): THREE.BufferGeometry {
  const segments = 220;
  const size = 20;
  const geom = new THREE.PlaneGeometry(size, size, segments, segments);
  const pos = geom.attributes.position;

  const peaks = [
    { x: 0.65, y: 0.5, height: 3.1, radius: 2.8 },   // Pico Paraná
    { x: -1.65, y: -0.65, height: 2.85, radius: 3.1 }, // Caratuva
    { x: -3.5, y: 1.2, height: 2.45, radius: 2.6 },    // Itapiroca
    { x: 3.35, y: -2.1, height: 2.35, radius: 2.9 },   // Ciririca
    { x: -0.5, y: -3.2, height: 2.15, radius: 2.7 },   // Tucum / Camapuã
  ];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    let z = 0.2;

    // Crista dorsal principal suavizada
    const ridgeDist = Math.abs(y + 0.35 * x);
    z += Math.exp(-ridgeDist * 0.22) * 0.95;

    for (const p of peaks) {
      const dx = x - p.x;
      const dy = y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      const ridgeFluting =
        1 + 0.1 * Math.sin(angle * 4.0 + p.x) + 0.06 * Math.cos(angle * 7.0);
      z +=
        p.height *
        Math.exp(-(dist * dist) / (2 * p.radius * p.radius)) *
        ridgeFluting;
    }

    // Micro-rugosidade natural sem listras periódicas fortes
    const detail =
      0.08 * Math.sin(x * 1.4 + y * 0.9) * Math.cos(y * 1.3 - x * 0.7) +
      0.04 * Math.sin(x * 3.1 + y * 2.7);

    z = Math.max(0.05, z + detail * Math.min(1, z * 0.4));
    pos.setZ(i, z);
  }

  return geom;
}

export function createSampleIbitiraquireTerrain(
  upAxis: UpAxis = 'z-up',
  verticalExaggeration = 1.0
): ProcessedTerrain {
  const raw = createSampleRawGeometry();
  return buildNormalizedTerrain(raw, upAxis, verticalExaggeration);
}
