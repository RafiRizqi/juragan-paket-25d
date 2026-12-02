import {
  MATERIAL_COSTS,
  PENALTIES,
  getRecommendedBoxSize,
  isBoxOversized,
} from '../data/catalog';
import { getRetailUnitCost, getStreakBonus, getWholesaleDiscount } from '../data/shop';
import { formatGameTime } from '../data/time';
import type {
  DispatchPenalty,
  DispatchResult,
  DispatchedPackage,
  GameFeedback,
  GameOverReason,
  GameState,
  MaterialKey,
  MaterialStock,
  UpgradeId,
} from '../types/game.types';

export type ConsumeSuccess = Pick<
  GameState,
  'balance' | 'materialStock' | 'currentOrderMaterialCost' | 'dailyStats'
> & { usedRetail: boolean; cashSpent: number };

/** Consumes 1 unit from warehouse stock, or buys emergency retail if stock is 0. */
export function consumeMaterial(state: GameState, key: MaterialKey, label: string): ConsumeSuccess | GameFeedback {
  const retailCost = getRetailUnitCost(key, state.upgrades);

  if (state.materialStock[key] > 0) {
    const unitCostEstimate = Math.round(retailCost * (1 - getWholesaleDiscount(state.upgrades)));
    return {
      balance: state.balance,
      materialStock: { ...state.materialStock, [key]: state.materialStock[key] - 1 },
      currentOrderMaterialCost: state.currentOrderMaterialCost + unitCostEstimate,
      dailyStats: state.dailyStats,
      usedRetail: false,
      cashSpent: 0,
    };
  }

  if (state.balance < retailCost) {
    return {
      type: 'error',
      message: `Stok ${label} habis & saldo tidak cukup untuk beli eceran (Rp ${retailCost.toLocaleString('id-ID')}).`,
    };
  }

  return {
    balance: state.balance - retailCost,
    materialStock: state.materialStock,
    currentOrderMaterialCost: state.currentOrderMaterialCost + retailCost,
    dailyStats: { ...state.dailyStats, materialExpenses: state.dailyStats.materialExpenses + retailCost },
    usedRetail: true,
    cashSpent: retailCost,
  };
}

export function detectGameOver(
  balance: number,
  reputation: number,
  stock: MaterialStock,
  upgrades: UpgradeId[]
): GameOverReason {
  if (reputation <= 0) return 'REPUTATION_ZERO';
  const hasAnyBox = stock.boxS > 0 || stock.boxM > 0 || stock.boxL > 0;
  if (!hasAnyBox && balance < MATERIAL_COSTS.boxS) return 'BANKRUPT';
  if (stock.tapeAndLabel === 0 && balance < getRetailUnitCost('tapeAndLabel', upgrades)) return 'BANKRUPT';
  return null;
}

export function evaluateDispatch(state: GameState): {
  result: DispatchResult;
  pkg: DispatchedPackage;
  finalPayout: number;
  reputationDelta: number;
  nextStreak: number;
  streakBonus: number;
  isLate: boolean;
  penaltySum: number;
} {
  const activeOrder = state.activeOrder!;
  const selectedBox = state.selectedBox!;
  const penalties: DispatchPenalty[] = [];
  let payoutAfterFragile = activeOrder.basePayout;

  if (activeOrder.hasFragile && !state.isBubbleWrapped) {
    const deduction = Math.round(activeOrder.basePayout * PENALTIES.MISSING_BUBBLE_PAYOUT_RATIO);
    payoutAfterFragile -= deduction;
    penalties.push({
      code: 'MISSING_BUBBLE_WRAP',
      label: 'Barang fragile tanpa bubble wrap (-50% bayaran, -10 reputasi)',
      moneyDeduction: deduction,
      reputationDeduction: PENALTIES.MISSING_BUBBLE_REPUTATION,
    });
  }

  let flatDeduction = 0;
  if (isBoxOversized(selectedBox, activeOrder.totalVolume)) {
    flatDeduction += PENALTIES.OVERSIZED_BOX_FEE;
    penalties.push({
      code: 'OVERSIZED_BOX',
      label: 'Kardus terlalu besar (-Rp 3.000 ongkir dimensi)',
      moneyDeduction: PENALTIES.OVERSIZED_BOX_FEE,
      reputationDeduction: 0,
    });
  }

  const isLate = state.currentTimeMinutes > activeOrder.pickupDeadlineMinutes;
  if (isLate) {
    flatDeduction += PENALTIES.LATE_DELIVERY_FEE;
    penalties.push({
      code: 'LATE_DELIVERY',
      label: `Lewat batas pick-up ${formatGameTime(activeOrder.pickupDeadlineMinutes)} (-Rp 4.000, -8 reputasi)`,
      moneyDeduction: PENALTIES.LATE_DELIVERY_FEE,
      reputationDeduction: PENALTIES.LATE_DELIVERY_REPUTATION,
    });
  }

  const nextStreak = penalties.length === 0 ? state.perfectStreak + 1 : 0;
  const streakBonus = getStreakBonus(nextStreak);
  const upgradeBonus = state.upgrades.includes('thermal_printer_pro') ? 500 : 0;
  const finalPayout = Math.max(0, payoutAfterFragile - flatDeduction) + streakBonus + upgradeBonus;
  const reputationDelta =
    penalties.length === 0
      ? PENALTIES.PERFECT_ORDER_REPUTATION
      : penalties.reduce((sum, p) => sum + p.reputationDeduction, 0);
  const penaltySum = penalties.reduce((sum, p) => sum + p.moneyDeduction, 0);
  const dispatchedAt = Date.now();

  return {
    result: {
      orderId: activeOrder.id,
      boxSize: selectedBox,
      recommendedBoxSize: getRecommendedBoxSize(activeOrder.totalVolume),
      basePayout: activeOrder.basePayout,
      finalPayout,
      totalMaterialCost: state.currentOrderMaterialCost,
      netProfit: finalPayout - state.currentOrderMaterialCost,
      reputationDelta,
      penalties,
      dispatchedAt,
      isExpress: activeOrder.isExpress,
      streakBonus,
      upgradeBonus,
    },
    pkg: {
      id: `${activeOrder.id}-${dispatchedAt}`,
      orderId: activeOrder.id,
      boxSize: selectedBox,
      isBubbleWrapped: state.isBubbleWrapped,
      hasPenalty: penalties.length > 0,
      dispatchedAt,
    },
    finalPayout,
    reputationDelta,
    nextStreak,
    streakBonus,
    isLate,
    penaltySum,
  };
}
