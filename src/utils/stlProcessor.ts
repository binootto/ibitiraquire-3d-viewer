import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { UpAxis } from '../types/terrain';

export interface ProcessedTerrain {
  rawGeometry: THREE.BufferGeometry;
  geometry: THREE.BufferGeometry;
  minY: number;
  maxY: number;
  surfaceMinY: number;
  triangleCount: number;
}

/**
 * Garante geometria limpa para STLs (binários ou ASCII):
 * - Aplica orientação de eixo (Z-up -> Y-up no Three.js por padrão em DEMs/STLs).
 * - Centraliza em X e Z e apoia a base em Y = 0.
 * - Normaliza escala horizontal mantendo proporção real e aplica escala vertical.
 * - Calcula normais consistentes sem corromper paredes verticais ou base plana.
 */
export function buildNormalizedTerrain(
  rawGeometry: THREE.BufferGeometry,
  upAxis: UpAxis = 'z-up',
  verticalExaggeration = 1.0
): ProcessedTerrain {
  const geometry = rawGeometry.clone();

  if (geometry.hasAttribute('uv')) {
    geometry.deleteAttribute('uv');
  }

  // Aplica rotação conforme o eixo vertical do arquivo STL
  if (upAxis === 'z-up') {
    geometry.rotateX(-Math.PI / 2);
  } else if (upAxis === 'z-down') {
    geometry.rotateX(Math.PI / 2);
  }
  // Em 'y-up', já está alinhado com Y para cima no Three.js

  geometry.computeBoundingBox();
  const bbox = geometry.boundingBox!;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bbox.getSize(size);
  bbox.getCenter(center);

  // Centraliza em X e Z, e apoia a base em Y = 0
  geometry.translate(-center.x, -bbox.min.y, -center.z);

  const maxHorizontal = Math.max(size.x, size.z) || 1;
  const targetSpan = 14;
  const scaleFactor = targetSpan / maxHorizontal;

  // Se o relevo for muito achatado em relação à largura, dá leve ganho base
  const heightRatio = size.y / maxHorizontal;
  const autoBaseFactor = heightRatio < 0.04 ? 1.5 : 1.0;

  geometry.scale(
    scaleFactor,
    scaleFactor * autoBaseFactor * verticalExaggeration,
    scaleFactor
  );

  // Recalcula normais com segurança
  geometry.deleteAttribute('normal');
  geometry.computeVertexNormals();

  // Verifica se a normal média aponta para cima; se estiver invertida, inverte índices
  const posAttr = geometry.getAttribute('position');
  const normAttr = geometry.getAttribute('normal');

  let sumNy = 0;
  for (let i = 0; i < normAttr.count; i++) {
    sumNy += normAttr.getY(i);
  }
  if (sumNy < 0) {
    if (geometry.index) {
      const idx = geometry.index.array;
      for (let i = 0; i < idx.length; i += 3) {
        const tmp = idx[i + 1];
        (idx as Uint16Array | Uint32Array)[i + 1] = idx[i + 2];
        (idx as Uint16Array | Uint32Array)[i + 2] = tmp;
      }
      geometry.index.needsUpdate = true;
    } else {
      for (let i = 0; i < posAttr.count; i += 3) {
        for (let c = 0; c < 3; c++) {
          const a = posAttr.array[(i + 1) * 3 + c];
          const b = posAttr.array[(i + 2) * 3 + c];
          (posAttr.array as Float32Array)[(i + 1) * 3 + c] = b;
          (posAttr.array as Float32Array)[(i + 2) * 3 + c] = a;
        }
      }
      posAttr.needsUpdate = true;
    }
    geometry.deleteAttribute('normal');
    geometry.computeVertexNormals();
  }

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const finalBbox = geometry.boundingBox!;
  const finalPos = geometry.getAttribute('position');
  const finalNorm = geometry.getAttribute('normal');

  // Detecta a menor altura da superfície real (ignorando base plana Y=0 se existir)
  let surfaceMinY = finalBbox.max.y;
  for (let i = 0; i < finalPos.count; i++) {
    const ny = finalNorm.getY(i);
    const y = finalPos.getY(i);
    if (ny > 0.2 && y > finalBbox.min.y + 0.001 && y < surfaceMinY) {
      surfaceMinY = y;
    }
  }
  if (!Number.isFinite(surfaceMinY) || surfaceMinY >= finalBbox.max.y) {
    surfaceMinY = finalBbox.min.y;
  }

  const triangleCount = geometry.index
    ? geometry.index.count / 3
    : finalPos.count / 3;

  return {
    rawGeometry,
    geometry,
    minY: finalBbox.min.y,
    maxY: finalBbox.max.y,
    surfaceMinY,
    triangleCount: Math.round(triangleCount),
  };
}

/**
 * Lê um arquivo .stl via FileReader com progresso e faz parsing via STLLoader.
 */
export function loadSTLFile(
  file: File,
  upAxis: UpAxis,
  verticalExaggeration: number,
  onProgress: (percent: number, stage: string) => void
): Promise<ProcessedTerrain> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 65);
        onProgress(pct, 'Lendo arquivo STL...');
      }
    };

    reader.onerror = () => {
      reject(new Error('Falha ao ler o arquivo STL selecionado.'));
    };

    reader.onload = () => {
      try {
        onProgress(75, 'Processando malha de triângulos...');
        setTimeout(() => {
          try {
            const arrayBuffer = reader.result as ArrayBuffer;
            const loader = new STLLoader();
            const rawGeometry = loader.parse(arrayBuffer);

            onProgress(90, 'Alinhando eixos e calculando normais...');
            setTimeout(() => {
              const processed = buildNormalizedTerrain(
                rawGeometry,
                upAxis,
                verticalExaggeration
              );
              onProgress(100, 'Concluído');
              resolve(processed);
            }, 30);
          } catch (err) {
            reject(err);
          }
        }, 30);
      } catch (err) {
        reject(err);
      }
    };

    reader.readAsArrayBuffer(file);
  });
}
