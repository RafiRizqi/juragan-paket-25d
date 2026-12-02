import { BookOpen, Pause, Play, Store } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function PauseOverlay() {
  const isTimePaused = useGameStore((s) => s.isTimePaused);
  const isDayEnded = useGameStore((s) => s.isDayEnded);
  const isShopOpen = useGameStore((s) => s.isShopOpen);
  const isHelpOpen = useGameStore((s) => s.isHelpOpen);
  const gameOverReason = useGameStore((s) => s.gameOverReason);
  const toggleTimePause = useGameStore((s) => s.toggleTimePause);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);

  if (!isTimePaused || isDayEnded || isShopOpen || isHelpOpen || gameOverReason) return null;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xs rounded-3xl bg-white p-6 text-center text-slate-800 shadow-2xl ring-1 ring-slate-200">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <Pause className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-lg font-extrabold text-slate-900">Permainan Dijeda</h2>
        <p className="mt-1 text-xs text-slate-500">Aksi packing dikunci selama waktu dijeda.</p>

        <button
          type="button"
          onClick={toggleTimePause}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
        >
          <Play className="h-4 w-4" />
          <span>Lanjutkan Bermain (P)</span>
        </button>

        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={() => setShopOpen(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Store className="h-3.5 w-3.5 text-amber-600" />
            <span>Toko</span>
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-600" />
            <span>Panduan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
