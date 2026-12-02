import { PENALTIES, generateOrder } from '../data/catalog';
import { DAY_END_MINUTES, PICKUP_TIMES, formatGameTime } from '../data/time';
import type { GameState } from '../types/game.types';
import type { SfxName } from '../utils/sfx';
import { detectGameOver } from './packingHelpers';

const clampReputation = (value: number): number => Math.max(0, Math.min(100, value));

export interface TickOutcome {
  patch: Partial<GameState>;
  sfx: SfxName | null;
}

/** Advances in-game clock, processes expired queue orders, courier pick-ups, and end-of-day targets. */
export function computeTimeTick(state: GameState, deltaMinutes: number): TickOutcome | null {
  if (state.isTimePaused || state.isDayEnded || state.isShopOpen || state.isHelpOpen || state.gameOverReason) {
    return null;
  }

  const prev = state.currentTimeMinutes;
  const next = Math.min(DAY_END_MINUTES, prev + deltaMinutes);
  const dayEnded = next >= DAY_END_MINUTES;

  const isExpired = (deadline: number) => deadline <= next && deadline < DAY_END_MINUTES;
  const expired = state.orderQueue.filter((o) => isExpired(o.pickupDeadlineMinutes));
  const remainingQueue = state.orderQueue.filter((o) => !isExpired(o.pickupDeadlineMinutes));

  let nextSeq = state.orderSequence;
  const replenished = !dayEnded
    ? Array.from({ length: expired.length }, () => generateOrder(nextSeq++, next, state.dayNumber))
    : [];

  const missedCount = expired.length;
  const missedFine = missedCount * PENALTIES.LATE_DELIVERY_FEE;
  const missedRep = missedCount * PENALTIES.LATE_DELIVERY_REPUTATION;
  let nextBalance = Math.max(0, state.balance - missedFine);
  let nextReputation = clampReputation(state.reputation + missedRep);
  const nextStreak = missedCount > 0 ? 0 : state.perfectStreak;

  let targetMet = state.dailyStats.targetMet;
  let targetJustMet = false;
  if (dayEnded && !targetMet && state.dailyStats.ordersCompleted >= state.dailyStats.targetOrders) {
    targetMet = true;
    targetJustMet = true;
    nextBalance += state.dailyStats.targetBonus;
    nextReputation = clampReputation(nextReputation + 5);
  }

  const activeJustExpired = Boolean(
    state.activeOrder && prev <= state.activeOrder.pickupDeadlineMinutes && next > state.activeOrder.pickupDeadlineMinutes
  );
  const crossedPickup = PICKUP_TIMES.find((slot) => prev < slot && next >= slot);
  const pickedCount = crossedPickup ? state.dispatchedPackages.length : 0;

  let nextFeedback = state.feedback;
  let sfx: SfxName | null = targetJustMet ? 'cash' : null;

  if (dayEnded) {
    nextFeedback = {
      type: targetMet ? 'success' : 'info',
      message: targetMet
        ? `Target harian tercapai! Bonus +Rp ${state.dailyStats.targetBonus.toLocaleString('id-ID')} & +5 reputasi.`
        : 'Jam operasional berakhir (17:00). Lihat Ringkasan Pendapatan Harian.',
    };
  } else if (missedCount > 0) {
    sfx = 'error';
    nextFeedback = {
      type: 'error',
      message: `${missedCount} order antrean lewat jam pick-up! Denda Rp ${missedFine.toLocaleString('id-ID')} & reputasi ${missedRep}.`,
    };
  } else if (activeJustExpired && state.activeOrder) {
    sfx = 'warn';
    nextFeedback = {
      type: 'warning',
      message: `Order ${state.activeOrder.id} melewati batas pick-up ${formatGameTime(state.activeOrder.pickupDeadlineMinutes)}!`,
    };
  } else if (crossedPickup) {
    nextFeedback = {
      type: 'info',
      message:
        pickedCount > 0
          ? `Kurir pick-up ${formatGameTime(crossedPickup)} mengangkut ${pickedCount} paket!`
          : `Kurir pick-up ${formatGameTime(crossedPickup)} tiba!`,
    };
  }

  const gameOver = detectGameOver(nextBalance, nextReputation, state.materialStock, state.upgrades, {
    step: state.step,
    activeOrder: state.activeOrder,
    selectedBox: state.selectedBox,
    isTapeSealed: state.isTapeSealed,
  });

  return {
    sfx,
    patch: {
      currentTimeMinutes: next,
      isDayEnded: dayEnded,
      balance: nextBalance,
      reputation: nextReputation,
      perfectStreak: nextStreak,
      dispatchedPackages: crossedPickup ? [] : state.dispatchedPackages,
      lastPickupTimestamp: crossedPickup ? Date.now() : state.lastPickupTimestamp,
      orderQueue: [...remainingQueue, ...replenished],
      orderSequence: nextSeq,
      gameOverReason: gameOver,
      dailyStats: {
        ...state.dailyStats,
        lateOrders: state.dailyStats.lateOrders + missedCount,
        lateFineExpenses: state.dailyStats.lateFineExpenses + missedFine,
        penaltyDeductions: state.dailyStats.penaltyDeductions + missedFine,
        targetMet,
      },
      feedback: nextFeedback,
    },
  };
}
