import { useEffect, useState } from 'react';
import { CircleHelp, Clock, Flame, Package, PackageCheck, Pause, Play, RotateCcw, Star, Store, Truck, Volume2, VolumeX, Wallet, X } from 'lucide-react';
import { TIME_MINUTES_PER_REAL_SECOND, formatGameTime, getNextPickupMinutes } from '../data/time';
import { useGameStore } from '../store/useGameStore';
import type { GameFeedback, PackingStep } from '../types/game.types';
import { getMuted, setMuted } from '../utils/sfx';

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
  const dailyStats = useGameStore((s) => s.dailyStats);
  const perfectStreak = useGameStore((s) => s.perfectStreak);
  const feedback = useGameStore((s) => s.feedback);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const currentTimeMinutes = useGameStore((s) => s.currentTimeMinutes);
  const isTimePaused = useGameStore((s) => s.isTimePaused);
  const isDayEnded = useGameStore((s) => s.isDayEnded);
  const isShopOpen = useGameStore((s) => s.isShopOpen);
  const isHelpOpen = useGameStore((s) => s.isHelpOpen);
  const gameOverReason = useGameStore((s) => s.gameOverReason);
  const tickTime = useGameStore((s) => s.tickTime);
  const toggleTimePause = useGameStore((s) => s.toggleTimePause);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const clearFeedback = useGameStore((s) => s.clearFeedback);
  const resetGame = useGameStore((s) => s.resetGame);
  const [sfxMuted, setSfxMuted] = useState(getMuted);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return;
    const id = window.setTimeout(() => setConfirmReset(false), 3500);
    return () => window.clearTimeout(id);
  }, [confirmReset]);

  useEffect(() => {
    if (isTimePaused || isDayEnded || isShopOpen || isHelpOpen || gameOverReason) return;
    const id = window.setInterval(() => tickTime(TIME_MINUTES_PER_REAL_SECOND), 1000);
    return () => window.clearInterval(id);
  }, [isTimePaused, isDayEnded, isShopOpen, isHelpOpen, gameOverReason, tickTime]);

  useEffect(() => {
    if (!feedback) return;
    const delay = feedback.type === 'error' || feedback.type === 'warning' ? 5500 : 3500;
    const id = window.setTimeout(clearFeedback, delay);
    return () => window.clearTimeout(id);
  }, [feedback, clearFeedback]);

  const nextPickup = getNextPickupMinutes(currentTimeMinutes);
  const minsLeft = Math.max(0, Math.ceil(nextPickup - currentTimeMinutes));
  const pickupUrgent = !isDayEnded && minsLeft <= 20;
  const targetHit = dailyStats.ordersCompleted >= dailyStats.targetOrders;

  return (
    <header className="pointer-events-none fixed inset-x-4 top-4 z-10 flex items-start justify-between gap-3">
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-900/90 px-3.5 py-2 text-white shadow-lg ring-1 ring-white/15 backdrop-blur">
        <Package className="h-5 w-5 text-amber-400" />
        <span className="text-sm font-bold tracking-tight">Juragan Paket 2.5D</span>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200">{STEP_LABELS[step]}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${targetHit ? 'bg-emerald-500/25 text-emerald-300' : 'bg-white/10 text-slate-200'}`}>
          Target {dailyStats.ordersCompleted}/{dailyStats.targetOrders}
        </span>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur">
          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-amber-300">Hari {dayNumber}</span>
          <div className="flex items-center gap-1.5 border-r border-white/15 pr-2.5">
            <Clock className="h-4 w-4 text-sky-300" />
            <span className="font-mono text-sm">{formatGameTime(currentTimeMinutes)}</span>
            {isTimePaused && !isDayEnded && (
              <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">JEDA</span>
            )}
          </div>
          <div className={`flex items-center gap-1.5 border-r border-white/15 pr-2.5 ${pickupUrgent ? 'text-rose-300' : 'text-emerald-300'}`}>
            <Truck className="h-4 w-4" />
            <span>Pick-up {formatGameTime(nextPickup)} ({minsLeft}m)</span>
          </div>
          <button type="button" disabled={isDayEnded || Boolean(gameOverReason)} onClick={toggleTimePause} title={isTimePaused ? 'Lanjutkan (P)' : 'Jeda (P)'} className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40">
            {isTimePaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>

        {feedback && (
          <div className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium shadow-lg ring-1 backdrop-blur ${FEEDBACK_STYLES[feedback.type]}`}>
            <span>{feedback.message}</span>
            <button type="button" onClick={clearFeedback} aria-label="Tutup pesan" className="rounded p-0.5 opacity-80 hover:bg-black/15 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur">
        <div className="flex items-center gap-1.5 border-r border-white/15 pr-2">
          <Wallet className="h-4 w-4 text-emerald-400" />
          <span>Rp {balance.toLocaleString('id-ID')}</span>
        </div>
        <div className={`flex items-center gap-1.5 border-r border-white/15 pr-2 ${reputation < 60 ? 'text-rose-400' : 'text-amber-300'}`}>
          <Star className="h-4 w-4 fill-current" />
          <span>{reputation}/100</span>
        </div>
        {perfectStreak >= 2 && (
          <div className="flex items-center gap-1 rounded-full bg-orange-500/25 px-2 py-0.5 text-orange-300" title="Combo Paket Sempurna">
            <Flame className="h-3.5 w-3.5" />
            <span>x{perfectStreak}</span>
          </div>
        )}
        <button
          type="button"
          disabled={Boolean(gameOverReason)}
          onClick={() => setShopOpen(true)}
          className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
        >
          <Store className="h-3.5 w-3.5" />
          <span>Toko</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setShopOpen(false);
            setHelpOpen(true);
          }}
          title="Panduan & Shortcut (H)"
          className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <CircleHelp className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setSfxMuted(setMuted(!sfxMuted))} title={sfxMuted ? 'Aktifkan Suara' : 'Bisukan Suara'} className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white">
          {sfxMuted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4" />}
        </button>
        {confirmReset ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                resetGame();
              }}
              className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-rose-500"
            >
              Reset?
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              title="Batal Reset"
              className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} title="Reset Permainan" className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white">
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
}
