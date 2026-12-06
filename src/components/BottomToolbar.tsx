import React from 'react';
import { Layers, Activity, Grid3X3, Sun, Moon, Tag, Flame } from 'lucide-react';
import { RenderMode, CelestialMode } from '../types/terrain';

interface BottomToolbarProps {
  renderMode: RenderMode;
  onChangeRenderMode: (mode: RenderMode) => void;
  celestialMode: CelestialMode;
  sunAngle: number;
  onChangeSunAngle: (angle: number) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
}

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  renderMode,
  onChangeRenderMode,
  celestialMode,
  sunAngle,
  onChangeSunAngle,
  showLabels,
  onToggleLabels,
}) => {
  const isMoon = celestialMode === 'moon';

  return (
    <div className="fixed bottom-2.5 sm:bottom-4 inset-x-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-30 max-w-full sm:max-w-[95vw] flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-slate-950/85 border border-slate-800/90 backdrop-blur-xl shadow-2xl">
      <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 overflow-x-auto no-scrollbar">
        <button
          onClick={() => onChangeRenderMode('relief')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            renderMode === 'relief'
              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>Relevo</span>
        </button>

        <button
          onClick={() => onChangeRenderMode('contours')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            renderMode === 'contours'
              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5 shrink-0" />
          <span>Curvas de Nível</span>
        </button>

        <button
          onClick={() => onChangeRenderMode('slope')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            renderMode === 'slope'
              ? 'bg-rose-500/25 text-rose-200 border border-rose-500/45'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Colorir encostas por inclinação e risco em relação ao limite seguro"
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Mapa de Declive</span>
        </button>

        <button
          onClick={() => onChangeRenderMode('wireframe')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            renderMode === 'wireframe'
              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
          <span>Wireframe</span>
        </button>
      </div>

      {renderMode === 'slope' && (
        <div className="flex items-center justify-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] font-mono text-slate-300 whitespace-nowrap">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span>Suave</span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span>Atenção</span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" />
          <span>Risco (&gt;limite)</span>
        </div>
      )}

      <div className="h-6 w-px bg-slate-800 hidden sm:block" />

      <div className="flex items-center justify-between sm:justify-start gap-2">
        <div className="flex items-center gap-2 px-1 sm:px-2 flex-1 sm:flex-initial">
          {isMoon ? (
            <Moon className="w-4 h-4 text-sky-300 shrink-0" />
          ) : (
            <Sun className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="text-xs text-slate-400 hidden md:inline">
            {isMoon ? 'Lua' : 'Sol'}
          </span>
          <input
            type="range"
            min={10}
            max={170}
            value={sunAngle}
            onChange={(e) => onChangeSunAngle(Number(e.target.value))}
            className={`w-full sm:w-28 cursor-pointer ${
              isMoon ? 'accent-sky-300' : 'accent-amber-400'
            }`}
            title={`Ângulo da ${isMoon ? 'lua' : 'luz solar'}: ${sunAngle}°`}
          />
          <span className="text-[11px] font-mono text-slate-300 w-9 text-right shrink-0">
            {sunAngle}°
          </span>
        </div>

        <div className="h-6 w-px bg-slate-800 hidden sm:block" />

        <button
          onClick={onToggleLabels}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            showLabels
              ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
              : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span>Pins</span>
        </button>
      </div>
    </div>
  );
};
