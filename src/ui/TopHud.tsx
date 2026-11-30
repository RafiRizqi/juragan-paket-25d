import { Package, PackageCheck, RotateCcw, Star, Wallet, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { GameFeedback, PackingStep } from '../types/game.types';

const STEP_LABELS: Record<PackingStep, string> = {
  IDLE: 'Antrean',
  SELECT_BOX: '1. Pilih Kardus',
  INSERT_ITEMS: '2. Masukkan Barang',
  WRAP_BUBBLE: '3. Bubble Wrap',
  SEAL_TAPE: '4. Lakban',
  PRINT_LABEL: '5. Cetak Resi',
  DISPATCHED: 'Terkirim',
};

const FEEDBACK_STYLES: Record<GameFeedback['type'], string> = {
  info: 'bg-sky-600/95 text-white ring-sky-400/40',
  warning: 'bg-amber-500/95 text-slate-950 ring-amber-300/60',
  error: 'bg-rose-600/95 text-white ring-rose-400/50',
  success: 'bg-emerald-600/95 text-white ring-emerald-400/50',
};

export function TopHud() {
  const balance = useGameStore((s) => s.balance);
  const reputation = useGameStore((s) => s.reputation);
  const step = useGameStore((s) => s.step);
  const dispatchedPackages = useGameStore((s) => s.dispatchedPackages);
  const feedback = useGameStore((s) => s.feedback);
  const clearFeedback = useGameStore((s) => s.clearFeedback);
  const resetGame = useGameStore((s) => s.resetGame);

  return (
    <header className="pointer-events-none fixed inset-x-4 top-4 z-10 flex items-start justify-between gap-3">
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-slate-900/90 px-3.5 py-2 text-white shadow-lg ring-1 ring-white/15 backdrop-blur">
        <Package className="h-5 w-5 text-amber-400" />
        <span className="text-sm font-bold tracking-tight">Juragan Paket 2.5D</span>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
          {STEP_LABELS[step]}
        </span>
      </div>

      {feedback && (
        <div
          className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium shadow-lg ring-1 backdrop-blur ${FEEDBACK_STYLES[feedback.type]}`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={clearFeedback}
            aria-label="Tutup pesan"
            className="rounded p-0.5 opacity-80 hover:bg-black/15 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur">
        <div className="flex items-center gap-1.5 pr-2 border-r border-white/15">
          <Wallet className="h-4 w-4 text-emerald-400" />
          <span>Rp {balance.toLocaleString('id-ID')}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 pr-2 border-r border-white/15 ${
            reputation < 60 ? 'text-rose-400' : 'text-amber-300'
          }`}
        >
          <Star className="h-4 w-4 fill-current" />
          <span>{reputation}/100</span>
        </div>

        <div className="flex items-center gap-1.5 pr-2 border-r border-white/15 text-sky-300">
          <PackageCheck className="h-4 w-4" />
          <span>{dispatchedPackages.length}</span>
        </div>

        <button
          type="button"
          onClick={resetGame}
          title="Reset Permainan"
          className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
