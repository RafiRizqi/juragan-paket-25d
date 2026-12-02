import { describe, expect, it } from 'vitest';
import { INITIAL_BALANCE, INITIAL_MATERIAL_STOCK, INITIAL_REPUTATION, PENALTIES } from '../../data/catalog';
import { WHOLESALE_BUNDLES, getBundlePrice, getDailyTarget, getWholesaleDiscount } from '../../data/shop';
import { DAY_END_MINUTES, DAY_START_MINUTES, assignOrderDeadline, getDaylightPalette } from '../../data/time';
import type { GameState } from '../../types/game.types';
import { computeTimeTick } from '../tickHelpers';

function makeBaseState(overrides: Partial<GameState> = {}): GameState {
  const target = getDailyTarget(1);
  return {
    balance: INITIAL_BALANCE,
    reputation: INITIAL_REPUTATION,
    materialStock: { ...INITIAL_MATERIAL_STOCK },
    step: 'IDLE',
    orderSequence: 4,
    orderQueue: [],
    activeOrder: null,
    selectedBox: null,
    insertedItemIds: [],
    isBubbleWrapped: false,
    isTapeSealed: false,
    currentOrderMaterialCost: 0,
    dispatchedPackages: [],
    lastDispatchResult: null,
    feedback: null,
    dayNumber: 1,
    currentTimeMinutes: DAY_START_MINUTES,
    isTimePaused: false,
    isDayEnded: false,
    dailyStats: {
      day: 1,
      startBalance: INITIAL_BALANCE,
      startReputation: INITIAL_REPUTATION,
      ordersCompleted: 0,
      perfectOrders: 0,
      lateOrders: 0,
      grossRevenue: 0,
      materialExpenses: 0,
      lateFineExpenses: 0,
      penaltyDeductions: 0,
      targetOrders: target.targetOrders,
      targetBonus: target.targetBonus,
      targetMet: false,
      shopExpenses: 0,
      streakBonuses: 0,
    },
    perfectStreak: 0,
    upgrades: [],
    gameOverReason: null,
    isShopOpen: false,
    isHelpOpen: false,
    lastPickupTimestamp: null,
    ...overrides,
  };
}

describe('shop & daylight helpers', () => {
  it('computes wholesale discounts and upgrade stacking correctly', () => {
    const boxSBundle = WHOLESALE_BUNDLES.find((b) => b.key === 'boxS')!;
    const tapeBundle = WHOLESALE_BUNDLES.find((b) => b.key === 'tapeAndLabel')!;

    expect(getWholesaleDiscount([])).toBe(0.2);
    expect(getWholesaleDiscount(['wholesale_member'])).toBe(0.35);
    expect(getBundlePrice(boxSBundle, [])).toBe(6_000); // 5 * 1500 * 0.8
    expect(getBundlePrice(boxSBundle, ['wholesale_member'])).toBe(4_900); // round(5 * 1500 * 0.65 / 100) * 100
    expect(getBundlePrice(tapeBundle, ['thermal_printer_pro', 'wholesale_member'])).toBe(1_600); // round(10 * 250 * 0.65 / 100) * 100
  });

  it('interpolates daylight palette across morning, noon, and sunset', () => {
    const morning = getDaylightPalette(DAY_START_MINUTES);
    const noon = getDaylightPalette((DAY_START_MINUTES + DAY_END_MINUTES) / 2);
    const sunset = getDaylightPalette(DAY_END_MINUTES);
    expect(morning.bgColor).toBe('#dce8f5');
    expect(noon.sunIntensity).toBeCloseTo(1.6);
    expect(sunset.sunColor).toBe('#ffb870');
  });

  it('enforces fair minimum deadline buffer for express and standard orders', () => {
    expect(assignOrderDeadline(598, true)).toBe(720); // 09:58 (< 25m to 10:00) bumps to 12:00
    expect(assignOrderDeadline(565, true)).toBe(600); // 09:25 (35m left >= 25m) stays 10:00
    expect(assignOrderDeadline(565, false)).toBe(720); // 09:25 (< 45m) standard bumps to 12:00
    expect(assignOrderDeadline(1015, true)).toBe(DAY_END_MINUTES); // caps at 17:00
  });
});

describe('computeTimeTick', () => {
  it('returns null when paused, shop open, help open, or day ended', () => {
    expect(computeTimeTick(makeBaseState({ isTimePaused: true }), 3)).toBeNull();
    expect(computeTimeTick(makeBaseState({ isShopOpen: true }), 3)).toBeNull();
    expect(computeTimeTick(makeBaseState({ isHelpOpen: true }), 3)).toBeNull();
    expect(computeTimeTick(makeBaseState({ isDayEnded: true }), 3)).toBeNull();
  });

  it('clears dispatchedPackages when crossing a 2-hour courier pick-up slot', () => {
    const state = makeBaseState({
      currentTimeMinutes: 598,
      dispatchedPackages: [{ id: 'p1', orderId: 'RESI-0001', boxSize: 'S', isBubbleWrapped: false, hasPenalty: false, dispatchedAt: 1 }],
    });
    const outcome = computeTimeTick(state, 3);
    expect(outcome?.patch.currentTimeMinutes).toBe(601);
    expect(outcome?.patch.dispatchedPackages).toEqual([]);
    expect(outcome?.patch.lastPickupTimestamp).toBeTypeOf('number');
  });

  it('fines expired queued orders, drops reputation, resets streak, and replenishes queue', () => {
    const expiredOrder = {
      id: 'RESI-0001',
      customerName: 'Siti',
      destination: 'Jakarta',
      items: [],
      totalVolume: 2,
      hasFragile: false,
      basePayout: 7_000,
      pickupDeadlineMinutes: 600,
      isExpress: false,
    };
    const outcome = computeTimeTick(makeBaseState({ currentTimeMinutes: 599, perfectStreak: 3, orderQueue: [expiredOrder] }), 2);
    expect(outcome?.sfx).toBe('error');
    expect(outcome?.patch.balance).toBe(INITIAL_BALANCE - PENALTIES.LATE_DELIVERY_FEE);
    expect(outcome?.patch.reputation).toBe(INITIAL_REPUTATION + PENALTIES.LATE_DELIVERY_REPUTATION);
    expect(outcome?.patch.perfectStreak).toBe(0);
    expect(outcome?.patch.orderQueue).toHaveLength(1);
    expect(outcome?.patch.orderQueue?.[0]?.id).toBe('RESI-0004');
  });

  it('ends the day at 17:00 and awards target bonus + 5 reputation when target is met', () => {
    const state = makeBaseState({
      currentTimeMinutes: DAY_END_MINUTES - 2,
      reputation: 90,
      dailyStats: { ...makeBaseState().dailyStats, ordersCompleted: 4, targetOrders: 4, targetBonus: 10_000 },
    });
    const outcome = computeTimeTick(state, 5);
    expect(outcome?.sfx).toBe('cash');
    expect(outcome?.patch.currentTimeMinutes).toBe(DAY_END_MINUTES);
    expect(outcome?.patch.isDayEnded).toBe(true);
    expect(outcome?.patch.balance).toBe(INITIAL_BALANCE + 10_000);
    expect(outcome?.patch.reputation).toBe(95);
    expect(outcome?.patch.dailyStats?.targetMet).toBe(true);
  });
});
