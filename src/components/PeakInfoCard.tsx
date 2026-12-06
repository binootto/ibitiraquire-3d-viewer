import React, { useState, useEffect } from 'react';
import { X, MapPin, Trash2, Check } from 'lucide-react';
import { PeakPOI } from '../types/terrain';

interface PeakInfoCardProps {
  peak: PeakPOI | null;
  onClose: () => void;
  onRenamePeak: (id: string, newName: string) => void;
  onDeletePeak: (id: string) => void;
}

export const PeakInfoCard: React.FC<PeakInfoCardProps> = ({
  peak,
  onClose,
  onRenamePeak,
  onDeletePeak,
}) => {
  const [nameInput, setNameInput] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setNameInput(peak?.name ?? '');
    setSavedFeedback(false);
  }, [peak]);

  if (!peak) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onRenamePeak(peak.id, trimmed);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1500);
  };

  return (
    <div className="fixed top-16 sm:top-4 inset-x-2.5 sm:inset-x-auto sm:right-4 z-30 w-auto sm:w-80 md:w-96 max-h-[65dvh] overflow-y-auto rounded-2xl bg-slate-950/90 border border-slate-800/90 backdrop-blur-xl shadow-2xl p-4 sm:p-5 text-slate-100 animate-fade-in">
      <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Ponto Salvo
            </span>
          </div>
          <h2 className="text-lg font-bold tracking-tight mt-0.5">{peak.name}</h2>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          title="Fechar card"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="my-3.5 p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
        <div className="text-[10px] text-slate-400 uppercase font-semibold">
          Coordenadas na Cena (X, Y, Z)
        </div>
        <div className="text-xs font-mono text-emerald-300">
          [{peak.position[0]}, {peak.position[1]}, {peak.position[2]}]
        </div>
        {typeof peak.altitude === 'number' && (
          <div className="text-[11px] text-slate-400">
            Altitude estimada: <span className="font-mono text-slate-200">{peak.altitude} m</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSaveName} className="space-y-2 mb-3">
        <label className="block text-[11px] text-slate-400">
          Nome exibido na tela
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Nome do ponto"
            className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-semibold text-emerald-200 flex items-center gap-1 transition-colors cursor-pointer"
          >
            {savedFeedback ? <Check className="w-3.5 h-3.5" /> : null}
            <span>{savedFeedback ? 'Salvo' : 'Salvar'}</span>
          </button>
        </div>
      </form>

      <button
        onClick={() => onDeletePeak(peak.id)}
        className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Remover ponto da tela</span>
      </button>
    </div>
  );
};
