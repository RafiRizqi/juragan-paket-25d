import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

interface PopupItem {
  id: number;
  text: string;
  tone: 'emerald' | 'amber' | 'orange' | 'rose';
}

const TONE_CLASS: Record<PopupItem['tone'], string> = {
  emerald: 'bg-emerald-600/95 text-white ring-emerald-300/60',
  amber: 'bg-amber-500/95 text-slate-950 ring-amber-200/70',
  orange: 'bg-orange-500/95 text-white ring-orange-200/70',
  rose: 'bg-rose-600/95 text-white ring-rose-300/60',
};

const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

export function FloatingPopups() {
  const lastDispatchResult = useGameStore((s) => s.lastDispatchResult);
  const lateFineExpenses = useGameStore((s) => s.dailyStats.lateFineExpenses);
  const targetMet = useGameStore((s) => s.dailyStats.targetMet);
  const targetBonus = useGameStore((s) => s.dailyStats.targetBonus);

  const [popups, setPopups] = useState<PopupItem[]>([]);
  const nextId = useRef(1);
  const prevDispatchAt = useRef<number | null>(lastDispatchResult?.dispatchedAt ?? null);
  const prevFine = useRef(lateFineExpenses);
  const prevTargetMet = useRef(targetMet);

  const pushPopups = (items: Omit<PopupItem, 'id'>[]) => {
    const created = items.map((item) => ({ ...item, id: nextId.current++ }));
    setPopups((curr) => [...curr.slice(-6), ...created]);
    const ids = new Set(created.map((c) => c.id));
    window.setTimeout(() => {
      setPopups((curr) => curr.filter((p) => !ids.has(p.id)));
    }, 1550);
  };

  useEffect(() => {
    if (!lastDispatchResult || lastDispatchResult.dispatchedAt === prevDispatchAt.current) return;
    prevDispatchAt.current = lastDispatchResult.dispatchedAt;

    const batch: Omit<PopupItem, 'id'>[] = [
      {
        text: `+${fmt(lastDispatchResult.finalPayout)}`,
        tone: lastDispatchResult.penalties.length === 0 ? 'emerald' : 'amber',
      },
    ];
    if (lastDispatchResult.streakBonus > 0) {
      batch.push({ text: `+${fmt(lastDispatchResult.streakBonus)} Streak!`, tone: 'orange' });
    }
    if (lastDispatchResult.penalties.length > 0) {
      batch.push({ text: `${lastDispatchResult.penalties.length} Penalti!`, tone: 'rose' });
    }
    pushPopups(batch);
  }, [lastDispatchResult]);

  useEffect(() => {
    if (lateFineExpenses > prevFine.current) {
      const diff = lateFineExpenses - prevFine.current;
      pushPopups([{ text: `-${fmt(diff)} Terlambat!`, tone: 'rose' }]);
    }
    prevFine.current = lateFineExpenses;
  }, [lateFineExpenses]);

  useEffect(() => {
    if (targetMet && !prevTargetMet.current) {
      pushPopups([{ text: `Target Tercapai! +${fmt(targetBonus)}`, tone: 'emerald' }]);
    }
    prevTargetMet.current = targetMet;
  }, [targetMet, targetBonus]);

  if (popups.length === 0) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-[38%] z-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
      {popups.map((p) => (
        <div
          key={p.id}
          className={`animate-float-up rounded-full px-3.5 py-1 text-xs font-extrabold shadow-lg ring-1 backdrop-blur ${TONE_CLASS[p.tone]}`}
        >
          {p.text}
        </div>
      ))}
    </div>
  );
}
