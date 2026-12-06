import * as THREE from 'three';
import { RoutePoint, TrailRoute } from '../types/terrain';
import { computeRouteMetrics } from './routeMetrics';

export interface SimulatedTrailPairResult {
  fastestRoute: TrailRoute;
  safestRoute: TrailRoute;
  hasSteepWarning: boolean;
  highestSlopePercent: number;
  totalSteepSegments: number;
}

interface GridCell {
  ix: number;
  iz: number;
  x: number;
  y: number;
  z: number;
  valid: boolean;
  localSlopePct: number;
}

interface TriangleEntry {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  cx: number;
  cy: number;
  cz: number;
  slopePct: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

class MinHeap {
  private nodes: { idx: number; f: number }[] = [];

  get size(): number {
    return this.nodes.length;
  }

  push(idx: number, f: number): void {
    this.nodes.push({ idx, f });
    this.bubbleUp(this.nodes.length - 1);
  }

  pop(): { idx: number; f: number } | undefined {
    if (this.nodes.length === 0) return undefined;
    const top = this.nodes[0];
    const last = this.nodes.pop()!;
    if (this.nodes.length > 0) {
      this.nodes[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private bubbleUp(i: number): void {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.nodes[i].f >= this.nodes[parent].f) break;
      [this.nodes[i], this.nodes[parent]] = [this.nodes[parent], this.nodes[i]];
      i = parent;
    }
  }

  private sinkDown(i: number): void {
    const len = this.nodes.length;
    while (true) {
      let smallest = i;
      const left = (i << 1) + 1;
      const right = left + 1;
      if (left < len && this.nodes[left].f < this.nodes[smallest].f) {
        smallest = left;
      }
      if (right < len && this.nodes[right].f < this.nodes[smallest].f) {
        smallest = right;
      }
      if (smallest === i) break;
      [this.nodes[i], this.nodes[smallest]] = [this.nodes[smallest], this.nodes[i]];
      i = smallest;
    }
  }
}

/**
 * Calcula o declive percentual exato a partir da normal unitária (nx, ny, nz):
 * declive (%) = tan(theta) * 100 = (sqrt(nx^2 + nz^2) / |ny|) * 100
 */
function slopePercentFromNormal(nx: number, ny: number, nz: number): number {
  const horiz = Math.hypot(nx, nz);
  const absY = Math.max(Math.abs(ny), 1e-6);
  return Number(((horiz / absY) * 100).toFixed(2));
}

function buildExactSurfaceSampler(mesh: THREE.Mesh, box: THREE.Box3) {
  const geom = mesh.geometry;
  const posAttr = geom.getAttribute('position');
  const indexAttr = geom.getIndex();

  const bucketDim = 48;
  const minX = box.min.x;
  const maxX = box.max.x;
  const minZ = box.min.z;
  const maxZ = box.max.z;
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanZ = Math.max(maxZ - minZ, 1e-6);

  const buckets: TriangleEntry[][] = Array.from(
    { length: bucketDim * bucketDim },
    () => []
  );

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

  if (posAttr && triCount > 0) {
    for (let t = 0; t < triCount; t++) {
      const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
      const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).applyMatrix4(mesh.matrixWorld);
      vB.fromBufferAttribute(posAttr, i1).applyMatrix4(mesh.matrixWorld);
      vC.fromBufferAttribute(posAttr, i2).applyMatrix4(mesh.matrixWorld);

      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      nrm.crossVectors(e1, e2);

      const nLen = nrm.length();
      if (nLen <= 1e-9) continue;
      nrm.divideScalar(nLen);

      const slopePct = slopePercentFromNormal(nrm.x, nrm.y, nrm.z);

      const tMinX = Math.min(vA.x, vB.x, vC.x);
      const tMaxX = Math.max(vA.x, vB.x, vC.x);
      const tMinZ = Math.min(vA.z, vB.z, vC.z);
      const tMaxZ = Math.max(vA.z, vB.z, vC.z);

      const bMinC = Math.max(0, Math.min(bucketDim - 1, Math.floor(((tMinX - minX) / spanX) * bucketDim)));
      const bMaxC = Math.max(0, Math.min(bucketDim - 1, Math.floor(((tMaxX - minX) / spanX) * bucketDim)));
      const bMinR = Math.max(0, Math.min(bucketDim - 1, Math.floor(((tMinZ - minZ) / spanZ) * bucketDim)));
      const bMaxR = Math.max(0, Math.min(bucketDim - 1, Math.floor(((tMaxZ - minZ) / spanZ) * bucketDim)));

      const entry: TriangleEntry = {
        ax: vA.x,
        ay: vA.y,
        az: vA.z,
        bx: vB.x,
        by: vB.y,
        bz: vB.z,
        cx: vC.x,
        cy: vC.y,
        cz: vC.z,
        slopePct,
        minX: tMinX,
        maxX: tMaxX,
        minZ: tMinZ,
        maxZ: tMaxZ,
      };

      for (let r = bMinR; r <= bMaxR; r++) {
        for (let c = bMinC; c <= bMaxC; c++) {
          buckets[r * bucketDim + c].push(entry);
        }
      }
    }
  }

  const cache = new Map<string, { y: number; valid: boolean; slopePct: number }>();
  const eps = 1e-5;

  const evalBucketAtXZ = (
    x: number,
    z: number,
    r: number,
    c: number
  ): { y: number; slopePct: number; found: boolean } => {
    const candidates = buckets[r * bucketDim + c];
    let bestY = -Infinity;
    let bestSlope = 0;
    let found = false;

    for (let i = 0; i < candidates.length; i++) {
      const tri = candidates[i];
      if (x < tri.minX - 1e-4 || x > tri.maxX + 1e-4 || z < tri.minZ - 1e-4 || z > tri.maxZ + 1e-4) {
        continue;
      }

      const denom = (tri.bz - tri.cz) * (tri.ax - tri.cx) + (tri.cx - tri.bx) * (tri.az - tri.cz);
      if (Math.abs(denom) < 1e-11) continue;

      const w1 = ((tri.bz - tri.cz) * (x - tri.cx) + (tri.cx - tri.bx) * (z - tri.cz)) / denom;
      const w2 = ((tri.cz - tri.az) * (x - tri.cx) + (tri.ax - tri.cx) * (z - tri.cz)) / denom;
      const w3 = 1 - w1 - w2;

      if (
        w1 >= -eps &&
        w2 >= -eps &&
        w3 >= -eps &&
        w1 <= 1 + eps &&
        w2 <= 1 + eps &&
        w3 <= 1 + eps
      ) {
        const y = w1 * tri.ay + w2 * tri.by + w3 * tri.cy;
        if (y > bestY) {
          bestY = y;
          bestSlope = tri.slopePct;
          found = true;
        }
      }
    }

    return { y: bestY, slopePct: bestSlope, found };
  };

  const sampleAtXZ = (
    x: number,
    z: number,
    fallbackY: number
  ): { y: number; valid: boolean; slopePct: number } => {
    const key = `${x.toFixed(4)},${z.toFixed(4)}`;
    const hit = cache.get(key);
    if (hit) return hit;

    const baseC = Math.max(0, Math.min(bucketDim - 1, Math.floor(((x - minX) / spanX) * bucketDim)));
    const baseR = Math.max(0, Math.min(bucketDim - 1, Math.floor(((z - minZ) / spanZ) * bucketDim)));

    const direct = evalBucketAtXZ(x, z, baseR, baseC);
    if (direct.found) {
      const res = { y: Number(direct.y.toFixed(4)), valid: true, slopePct: direct.slopePct };
      cache.set(key, res);
      return res;
    }

    for (let rad = 1; rad <= 2; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          const nr = baseR + dr;
          const nc = baseC + dc;
          if (nr < 0 || nr >= bucketDim || nc < 0 || nc >= bucketDim) continue;
          const nb = evalBucketAtXZ(x, z, nr, nc);
          if (nb.found) {
            const res = { y: Number(nb.y.toFixed(4)), valid: true, slopePct: nb.slopePct };
            cache.set(key, res);
            return res;
          }
        }
      }
    }

    const res = { y: Number(fallbackY.toFixed(4)), valid: true, slopePct: 0 };
    cache.set(key, res);
    return res;
  };

  return { sampleAtXZ };
}

/**
 * A* com heurística admissível baseada na distância horizontal até o destino:
 * como stepCost >= horizDist para todo passo válido, h(n) = horizDist(n, goal)
 * nunca superestima o custo restante, garantindo solução ótima na grade.
 */
function runAStarOnGrid(
  cells: GridCell[][],
  rows: number,
  cols: number,
  startIdx: [number, number],
  goalIdx: [number, number],
  mode: 'fastest' | 'safest',
  safeSlopeThresholdPct: number,
  safetySensitivityMultiplier: number
): RoutePoint[] {
  const totalCells = rows * cols;
  const [sr, sc] = startIdx;
  const [gr, gc] = goalIdx;
  const startLinear = sr * cols + sc;
  const goalLinear = gr * cols + gc;

  const cameFrom = new Int32Array(totalCells).fill(-1);
  const gScore = new Float64Array(totalCells).fill(Infinity);
  const closed = new Uint8Array(totalCells);

  const goalX = cells[gr][gc].x;
  const goalZ = cells[gr][gc].z;

  gScore[startLinear] = 0;
  const startH = Math.hypot(goalX - cells[sr][sc].x, goalZ - cells[sr][sc].z);

  const openHeap = new MinHeap();
  openHeap.push(startLinear, startH);

  const neighbors: [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];

  let iterations = 0;
  const maxIterations = totalCells * 8;

  while (openHeap.size > 0 && iterations < maxIterations) {
    iterations++;
    const popped = openHeap.pop();
    if (!popped) break;
    const currentLinear = popped.idx;

    if (closed[currentLinear]) continue;
    closed[currentLinear] = 1;

    if (currentLinear === goalLinear) {
      const pathPts: RoutePoint[] = [];
      let curr = currentLinear;
      while (curr !== -1) {
        const r = Math.floor(curr / cols);
        const c = curr % cols;
        const cell = cells[r][c];
        pathPts.push({ x: cell.x, y: cell.y, z: cell.z });
        curr = cameFrom[curr];
      }
      pathPts.reverse();
      return pathPts;
    }

    const cr = Math.floor(currentLinear / cols);
    const cc = currentLinear % cols;
    const currCell = cells[cr][cc];

    for (const [dr, dc] of neighbors) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nextLinear = nr * cols + nc;
      if (closed[nextLinear]) continue;

      const nextCell = cells[nr][nc];
      if (!nextCell.valid) continue;

      const dx = nextCell.x - currCell.x;
      const dy = nextCell.y - currCell.y;
      const dz = nextCell.z - currCell.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist < 1e-6) continue;

      const dist3D = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const segSlopePct = (Math.abs(dy) / horizDist) * 100;
      const effectiveSlopePct = Math.max(segSlopePct, nextCell.localSlopePct);
      const safeLimit = Math.max(safeSlopeThresholdPct, 1);

      let stepCost = dist3D;
      if (mode === 'fastest') {
        // Menor distância real sobre a superfície
        stepCost = dist3D;
      } else {
        // Penalidade proporcional ao quanto a inclinação excede o limite seguro
        const excessRatio = Math.max(0, (effectiveSlopePct - safeLimit) / safeLimit);
        const slopeRatio = effectiveSlopePct / safeLimit;

        const steepPenalty =
          effectiveSlopePct > safeLimit
            ? horizDist * Math.pow(excessRatio, 2.2) * 12.0 * safetySensitivityMultiplier
            : 0;
        const slopeGradPenalty =
          horizDist * Math.pow(slopeRatio, 2.0) * 1.5 * safetySensitivityMultiplier;

        stepCost = dist3D + steepPenalty + slopeGradPenalty;
      }

      const tentativeG = gScore[currentLinear] + stepCost;
      if (tentativeG < gScore[nextLinear]) {
        cameFrom[nextLinear] = currentLinear;
        gScore[nextLinear] = tentativeG;
        const h = Math.hypot(goalX - nextCell.x, goalZ - nextCell.z);
        openHeap.push(nextLinear, tentativeG + h);
      }
    }
  }

  return [
    { x: cells[sr][sc].x, y: cells[sr][sc].y, z: cells[sr][sc].z },
    { x: cells[gr][gc].x, y: cells[gr][gc].y, z: cells[gr][gc].z },
  ];
}

function smoothAndProjectPathToMesh(
  rawPoints: RoutePoint[],
  sampleAtXZ: (x: number, z: number, fallbackY: number) => {
    y: number;
    valid: boolean;
    slopePct: number;
  }
): RoutePoint[] {
  if (rawPoints.length < 3) return rawPoints;

  const nextPts: RoutePoint[] = [{ ...rawPoints[0] }];
  for (let i = 0; i < rawPoints.length - 1; i++) {
    const p0 = rawPoints[i];
    const p1 = rawPoints[i + 1];

    const qx = 0.75 * p0.x + 0.25 * p1.x;
    const qz = 0.75 * p0.z + 0.25 * p1.z;
    const rx = 0.25 * p0.x + 0.75 * p1.x;
    const rz = 0.25 * p0.z + 0.75 * p1.z;

    const sq = sampleAtXZ(qx, qz, 0.75 * p0.y + 0.25 * p1.y);
    const sr = sampleAtXZ(rx, rz, 0.25 * p0.y + 0.75 * p1.y);

    nextPts.push({
      x: Number(qx.toFixed(4)),
      y: sq.y,
      z: Number(qz.toFixed(4)),
    });
    nextPts.push({
      x: Number(rx.toFixed(4)),
      y: sr.y,
      z: Number(rz.toFixed(4)),
    });
  }
  nextPts.push({ ...rawPoints[rawPoints.length - 1] });
  return nextPts;
}

export function simulateMountainTrailOptions(
  mesh: THREE.Mesh,
  origin: RoutePoint,
  destination: RoutePoint,
  safeSlopeThresholdPercent = 28,
  gridSize = 44,
  safetySensitivityMultiplier = 2.2,
  smoothSurfacePath = true
): SimulatedTrailPairResult {
  mesh.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(mesh);
  const minX = box.min.x;
  const maxX = box.max.x;
  const minZ = box.min.z;
  const maxZ = box.max.z;

  const { sampleAtXZ } = buildExactSurfaceSampler(mesh, box);

  const effectiveGrid = Math.max(20, Math.min(64, gridSize));
  const rows = effectiveGrid;
  const cols = effectiveGrid;
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanZ = Math.max(maxZ - minZ, 1e-6);

  const cells: GridCell[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowArr: GridCell[] = [];
    const fracZ = rows > 1 ? r / (rows - 1) : 0.5;
    const z = Number((minZ + fracZ * spanZ).toFixed(4));
    for (let c = 0; c < cols; c++) {
      const fracX = cols > 1 ? c / (cols - 1) : 0.5;
      const x = Number((minX + fracX * spanX).toFixed(4));
      const sampled = sampleAtXZ(x, z, origin.y);
      rowArr.push({
        ix: c,
        iz: r,
        x,
        y: sampled.y,
        z,
        valid: sampled.valid,
        localSlopePct: sampled.slopePct,
      });
    }
    cells.push(rowArr);
  }

  const findNearestCell = (pt: RoutePoint): [number, number] => {
    const clampedX = Math.max(minX, Math.min(maxX, pt.x));
    const clampedZ = Math.max(minZ, Math.min(maxZ, pt.z));
    const targetC = Math.max(0, Math.min(cols - 1, Math.round(((clampedX - minX) / spanX) * (cols - 1))));
    const targetR = Math.max(0, Math.min(rows - 1, Math.round(((clampedZ - minZ) / spanZ) * (rows - 1))));
    return [targetR, targetC];
  };

  const startIdx = findNearestCell(origin);
  const goalIdx = findNearestCell(destination);

  const rawFastest = runAStarOnGrid(
    cells,
    rows,
    cols,
    startIdx,
    goalIdx,
    'fastest',
    safeSlopeThresholdPercent,
    safetySensitivityMultiplier
  );
  const rawSafest = runAStarOnGrid(
    cells,
    rows,
    cols,
    startIdx,
    goalIdx,
    'safest',
    safeSlopeThresholdPercent,
    safetySensitivityMultiplier
  );

  const anchoredOrigin = sampleAtXZ(origin.x, origin.z, origin.y);
  const anchoredDest = sampleAtXZ(destination.x, destination.z, destination.y);

  const baseFastest: RoutePoint[] = [
    {
      x: Number(origin.x.toFixed(4)),
      y: anchoredOrigin.y,
      z: Number(origin.z.toFixed(4)),
    },
    ...rawFastest,
    {
      x: Number(destination.x.toFixed(4)),
      y: anchoredDest.y,
      z: Number(destination.z.toFixed(4)),
    },
  ];

  const baseSafest: RoutePoint[] = [
    {
      x: Number(origin.x.toFixed(4)),
      y: anchoredOrigin.y,
      z: Number(origin.z.toFixed(4)),
    },
    ...rawSafest,
    {
      x: Number(destination.x.toFixed(4)),
      y: anchoredDest.y,
      z: Number(destination.z.toFixed(4)),
    },
  ];

  const fastestPoints = smoothSurfacePath
    ? smoothAndProjectPathToMesh(baseFastest, sampleAtXZ)
    : baseFastest;
  const safestPoints = smoothSurfacePath
    ? smoothAndProjectPathToMesh(baseSafest, sampleAtXZ)
    : baseSafest;

  const fastestMetrics = computeRouteMetrics(fastestPoints, safeSlopeThresholdPercent);
  const safestMetrics = computeRouteMetrics(safestPoints, safeSlopeThresholdPercent);

  const stamp = Date.now();
  const fastestRoute: TrailRoute = {
    id: `route-fast-${stamp}`,
    name: 'Mais Rápido (Direto)',
    color: '#facc15',
    profile: 'fastest',
    points: fastestPoints,
    ...fastestMetrics,
  };

  const safestRoute: TrailRoute = {
    id: `route-safe-${stamp}`,
    name: 'Mais Seguro (Alta Sensibilidade)',
    color: '#34d399',
    profile: 'safest',
    points: safestPoints,
    ...safestMetrics,
  };

  const highestSlopePercent = Math.max(
    fastestMetrics.maxSlopePercent,
    safestMetrics.maxSlopePercent
  );
  const totalSteepSegments =
    fastestMetrics.steepSegmentsCount + safestMetrics.steepSegmentsCount;

  return {
    fastestRoute,
    safestRoute,
    hasSteepWarning:
      highestSlopePercent > safeSlopeThresholdPercent || totalSteepSegments > 0,
    highestSlopePercent,
    totalSteepSegments,
  };
}
