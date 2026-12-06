import React, { useMemo } from 'react';
import { TrendingUp, AlertTriangle, GitCompare } from 'lucide-react';
import { TrailRoute, DistanceUnit } from '../types/terrain';

interface RouteElevationChartProps {
  route: TrailRoute;
  allRoutes?: TrailRoute[];
  unitScale: number;
  distanceUnit: DistanceUnit;
  safeSlopeThreshold: number;
}

interface SamplePoint {
  cumDistScaled: number;
  elevScaled: number;
  slopePct: number;
  isSteep: boolean;
}

interface BuiltSeries {
  route: TrailRoute;
  samples: SamplePoint[];
  maxDist: number;
  minElev: number;
  maxElev: number;
  maxSlope: number;
  steepCount: number;
}

function buildRouteSeries(
  route: TrailRoute,
  unitScale: number,
  safeSlopeThreshold: number
): BuiltSeries | null {
  const pts = route.points;
  if (pts.length < 2) return null;

  let cum3D = 0;
  const samples: SamplePoint[] = [];

  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    let segSlope = 0;
    if (i > 0) {
      const prev = pts[i - 1];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dz = curr.z - prev.z;
      const seg3D = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const segHoriz = Math.hypot(dx, dz);
      cum3D += seg3D;
      segSlope =
        segHoriz > 0.0001
          ? Number(((Math.abs(dy) / segHoriz) * 100).toFixed(1))
          : 0;
    }

    samples.push({
      cumDistScaled: Number((cum3D * unitScale).toFixed(2)),
      elevScaled: Number((curr.y * unitScale).toFixed(2)),
      slopePct: segSlope,
      isSteep: i > 0 && segSlope > safeSlopeThreshold,
    });
  }

  const minDist = samples[0].cumDistScaled;
  const maxDist = Math.max(
    samples[samples.length - 1].cumDistScaled,
    minDist + 0.01
  );

  let minElev = Infinity;
  let maxElev = -Infinity;
  let maxSlope = 0;
  let steepCount = 0;

  for (const s of samples) {
    if (s.elevScaled < minElev) minElev = s.elevScaled;
    if (s.elevScaled > maxElev) maxElev = s.elevScaled;
    if (s.slopePct > maxSlope) maxSlope = s.slopePct;
    if (s.isSteep) steepCount += 1;
  }

  return {
    route,
    samples,
    maxDist,
    minElev: Number(minElev.toFixed(2)),
    maxElev: Number(maxElev.toFixed(2)),
    maxSlope: Number(maxSlope.toFixed(1)),
    steepCount,
  };
}

export const RouteElevationChart: React.FC<RouteElevationChartProps> = ({
  route,
  allRoutes = [],
  unitScale,
  distanceUnit,
  safeSlopeThreshold,
}) => {
  const comparisonPair = useMemo(() => {
    const fastest = allRoutes.find((r) => r.profile === 'fastest') ?? null;
    const safest = allRoutes.find((r) => r.profile === 'safest') ?? null;
    if (fastest && safest && fastest.id !== safest.id) {
      return { fastest, safest };
    }
    return null;
  }, [allRoutes]);

  const chartData = useMemo(() => {
    const primary = buildRouteSeries(route, unitScale, safeSlopeThreshold);
    if (!primary) return null;

    const fastSeries = comparisonPair
      ? buildRouteSeries(comparisonPair.fastest, unitScale, safeSlopeThreshold)
      : null;
    const safeSeries = comparisonPair
      ? buildRouteSeries(comparisonPair.safest, unitScale, safeSlopeThreshold)
      : null;

    const activeSeriesList =
      fastSeries && safeSeries ? [fastSeries, safeSeries] : [primary];

    const minDist = 0;
    const maxDist = Math.max(
      ...activeSeriesList.map((s) => s.maxDist),
      0.01
    );
    const minElev = Math.min(...activeSeriesList.map((s) => s.minElev));
    const maxElev = Math.max(...activeSeriesList.map((s) => s.maxElev));

    const elevPad = Math.max((maxElev - minElev) * 0.14, 0.05);
    const yMin = minElev - elevPad;
    const yMax = maxElev + elevPad;
    const ySpan = Math.max(yMax - yMin, 0.01);
    const xSpan = Math.max(maxDist - minDist, 0.01);

    const width = 248;
    const height = 90;
    const padLeft = 6;
    const padRight = 6;
    const padTop = 8;
    const padBottom = 14;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const toSvgX = (d: number) =>
      padLeft + ((d - minDist) / xSpan) * plotW;
    const toSvgY = (e: number) =>
      padTop + (1 - (e - yMin) / ySpan) * plotH;

    const mapSeriesGeometry = (series: BuiltSeries, isPrimary: boolean) => {
      const coords = series.samples.map((s) => ({
        ...s,
        sx: Number(toSvgX(s.cumDistScaled).toFixed(1)),
        sy: Number(toSvgY(s.elevScaled).toFixed(1)),
      }));

      const areaPath = [
        `M ${coords[0].sx} ${padTop + plotH}`,
        ...coords.map((c) => `L ${c.sx} ${c.sy}`),
        `L ${coords[coords.length - 1].sx} ${padTop + plotH}`,
        'Z',
      ].join(' ');

      const segments = [];
      for (let i = 1; i < coords.length; i++) {
        segments.push({
          key: `${series.route.id}-seg-${i}`,
          x1: coords[i - 1].sx,
          y1: coords[i - 1].sy,
          x2: coords[i].sx,
          y2: coords[i].sy,
          slopePct: coords[i].slopePct,
          isSteep: coords[i].isSteep,
        });
      }

      return {
        series,
        isPrimary,
        areaPath,
        segments,
        coords,
      };
    };

    const renderedSeries =
      fastSeries && safeSeries
        ? [
            mapSeriesGeometry(fastSeries, route.id === fastSeries.route.id),
            mapSeriesGeometry(safeSeries, route.id === safeSeries.route.id),
          ]
        : [mapSeriesGeometry(primary, true)];

    return {
      isComparing: Boolean(fastSeries && safeSeries),
      fastSeries,
      safeSeries,
      primary,
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotH,
      maxDist,
      minElev: Number(minElev.toFixed(2)),
      maxElev: Number(maxElev.toFixed(2)),
      renderedSeries,
    };
  }, [route, comparisonPair, unitScale, safeSlopeThreshold]);

  if (!chartData) return null;

  const totalSteep = chartData.renderedSeries.reduce(
    (acc, item) => acc + item.series.steepCount,
    0
  );

  return (
    <div className="p-2 rounded-lg bg-slate-950/95 border border-slate-800 space-y-1.5 text-[10px]">
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold text-emerald-200 flex items-center gap-1 truncate">
          {chartData.isComparing ? (
            <GitCompare className="w-3 h-3 text-sky-400 shrink-0" />
          ) : (
            <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />
          )}
          <span className="truncate">
            {chartData.isComparing
              ? 'Comparação: Mais Rápida vs Mais Segura'
              : `Perfil: ${route.name}`}
          </span>
        </span>
        {totalSteep > 0 && (
          <span className="font-mono text-[9px] text-red-300 flex items-center gap-0.5 shrink-0">
            <AlertTriangle className="w-2.5 h-2.5 text-red-400" />
            {totalSteep} íngreme(s)
          </span>
        )}
      </div>

      {chartData.isComparing && chartData.fastSeries && chartData.safeSeries && (
        <div className="grid grid-cols-2 gap-1 font-mono text-[9px]">
          <div className="p-1.5 rounded bg-slate-900/90 border border-amber-400/30">
            <div className="flex items-center gap-1 text-amber-300 font-semibold truncate">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span>Mais Rápida</span>
            </div>
            <div className="text-slate-300 mt-0.5">
              {(chartData.fastSeries.route.totalDistance3D * unitScale).toFixed(2)} {distanceUnit} · Máx {chartData.fastSeries.maxSlope.toFixed(1)}%
            </div>
            <div className={chartData.fastSeries.steepCount > 0 ? 'text-red-300' : 'text-emerald-300'}>
              {chartData.fastSeries.steepCount} trecho(s) íngreme(s)
            </div>
          </div>

          <div className="p-1.5 rounded bg-slate-900/90 border border-emerald-400/30">
            <div className="flex items-center gap-1 text-emerald-300 font-semibold truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span>Mais Segura</span>
            </div>
            <div className="text-slate-300 mt-0.5">
              {(chartData.safeSeries.route.totalDistance3D * unitScale).toFixed(2)} {distanceUnit} · Máx {chartData.safeSeries.maxSlope.toFixed(1)}%
            </div>
            <div className={chartData.safeSeries.steepCount > 0 ? 'text-red-300' : 'text-emerald-300'}>
              {chartData.safeSeries.steepCount} trecho(s) íngreme(s)
            </div>
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${chartData.width} ${chartData.height}`}
        className="w-full h-24 rounded bg-slate-900/90 border border-slate-800/90 overflow-visible"
        role="img"
        aria-label={
          chartData.isComparing
            ? 'Gráfico comparativo de elevação entre rotas Mais Rápida e Mais Segura'
            : `Gráfico de elevação e inclinação da rota ${route.name}`
        }
      >
        <line
          x1={chartData.padLeft}
          y1={chartData.padTop + chartData.plotH}
          x2={chartData.width - chartData.padRight}
          y2={chartData.padTop + chartData.plotH}
          stroke="#334155"
          strokeWidth="1"
        />

        {chartData.renderedSeries.map((item) => (
          <g key={item.series.route.id}>
            <path
              d={item.areaPath}
              fill={item.series.route.color}
              fillOpacity={chartData.isComparing ? (item.isPrimary ? 0.15 : 0.06) : 0.14}
            />

            {item.segments.map((seg) => (
              <line
                key={seg.key}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke={seg.isSteep ? '#ef4444' : item.series.route.color}
                strokeWidth={
                  seg.isSteep
                    ? 2.7
                    : chartData.isComparing
                    ? item.isPrimary
                      ? 2.2
                      : 1.6
                    : 1.9
                }
                strokeDasharray={
                  chartData.isComparing && !seg.isSteep && item.series.route.profile === 'fastest'
                    ? '3 2'
                    : undefined
                }
                strokeLinecap="round"
              />
            ))}

            {item.coords.map((c, idx) =>
              c.isSteep ? (
                <circle
                  key={`${item.series.route.id}-dot-${idx}`}
                  cx={c.sx}
                  cy={c.sy}
                  r="2.3"
                  fill="#ef4444"
                />
              ) : null
            )}
          </g>
        ))}

        <text
          x={chartData.padLeft}
          y={chartData.height - 3}
          fill="#94a3b8"
          fontSize="7"
          fontFamily="monospace"
        >
          0 {distanceUnit}
        </text>
        <text
          x={chartData.width - chartData.padRight}
          y={chartData.height - 3}
          textAnchor="end"
          fill="#94a3b8"
          fontSize="7"
          fontFamily="monospace"
        >
          {chartData.maxDist.toFixed(1)} {distanceUnit}
        </text>
      </svg>

      <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
        <span>
          Elev.: {chartData.minElev} .. {chartData.maxElev} {distanceUnit}
        </span>
        <span
          className={
            chartData.primary.maxSlope > safeSlopeThreshold
              ? 'text-red-300 font-semibold'
              : 'text-emerald-300'
          }
        >
          {chartData.isComparing
            ? `Ativa máx.: ${chartData.primary.maxSlope.toFixed(1)}%`
            : `Incl. máx.: ${chartData.primary.maxSlope.toFixed(1)}%`}
        </span>
      </div>
    </div>
  );
};
