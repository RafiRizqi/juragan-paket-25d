import { describe, expect, it } from 'vitest';
import {
  INITIAL_BALANCE,
  INITIAL_MATERIAL_STOCK,
  INITIAL_REPUTATION,
  ITEM_CATALOG,
  getRecommendedBoxSize,
  isBoxOversized,
  isBoxTooSmall,
} from '../../data/catalog';
import { getDailyTarget } from '../../data/shop';
import { DAY_START_MINUTES } from '../../data/time';
import type { GameState, Order } from '../../types/game.types';
import { consumeMaterial, detectGameOver, evaluateDispatch } from '../packingHelpers';
import { useGameStore } from '../useGameStore';

function makeOrder(overrides: Partial<Order> = {}): Order {
  const item = ITEM_CATALOG[0]; // Kaos Polos: size 1, non-fragile, baseValue 4000
  return {
    id: 'RESI-0001',
    customerName: 'Budi',
    destination: 'Bandung',
    items: [{ ...item, itemId: item.id, instanceId: 'RESI-0001-item-1' }],
    totalVolume: 1,
    hasFragile: false,
    basePayout: 7_000,
    pickupDeadlineMinutes: 600,
    isExpress: false,
    ...overrides,
  };
}

function makeState(overrides: Partial<GameState> = {}): GameState {
  const target = getDailyTarget(1);
  return {
    balance: INITIAL_BALANCE,
    reputation: INITIAL_REPUTATION,
    materialStock: { ...INITIAL_MATERIAL_STOCK },
    step: 'PRINT_LABEL',
    orderSequence: 4,
    orderQueue: [],
    activeOrder: makeOrder(),
    selectedBox: 'S',
    insertedItemIds: ['RESI-0001-item-1'],
    isBubbleWrapped: false,
    isTapeSealed: true,
    currentOrderMaterialCost: 1_600,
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

describe('box sizing helpers', () => {
  it('recommends smallest fitting box and flags undersized/oversized', () => {
    expect(getRecommendedBoxSize(3)).toBe('S');
    expect(getRecommendedBoxSize(4)).toBe('M');
    expect(getRecommendedBoxSize(7)).toBe('L');
    expect(isBoxTooSmall('S', 4)).toBe(true);
    expect(isBoxTooSmall('M', 6)).toBe(false);
    expect(isBoxOversized('L', 2)).toBe(true);
    expect(isBoxOversized('S', 2)).toBe(false);
  });
});

describe('consumeMaterial', () => {
  it('uses prepaid stock without deducting balance when stock > 0', () => {
    const res = consumeMaterial(makeState(), 'boxS', 'Kardus S');
    expect('usedRetail' in res && res.usedRetail).toBe(false);
    if ('usedRetail' in res) {
      expect(res.balance).toBe(INITIAL_BALANCE);
      expect(res.materialStock.boxS).toBe(INITIAL_MATERIAL_STOCK.boxS - 1);
    }
  });

  it('buys emergency retail when stock is 0 and respects thermal_printer_pro 50% discount', () => {
    const state = makeState({
      materialStock: { ...INITIAL_MATERIAL_STOCK, tapeAndLabel: 0 },
      upgrades: ['thermal_printer_pro'],
    });
    const res = consumeMaterial(state, 'tapeAndLabel', 'Lakban & Resi');
    expect('usedRetail' in res && res.usedRetail).toBe(true);
    if ('usedRetail' in res) {
      expect(res.cashSpent).toBe(250);
      expect(res.balance).toBe(INITIAL_BALANCE - 250);
    }
  });

  it('returns error feedback if stock is 0 and balance is insufficient', () => {
    const state = makeState({ balance: 500, materialStock: { ...INITIAL_MATERIAL_STOCK, boxM: 0 } });
    const res = consumeMaterial(state, 'boxM', 'Kardus M');
    expect('type' in res && res.type).toBe('error');
  });
});

describe('evaluateDispatch', () => {
  it('rewards perfect order with +2 reputation and scales streak bonus up to Rp 5.000', () => {
    const { finalPayout, reputationDelta, nextStreak, streakBonus } = evaluateDispatch(makeState({ perfectStreak: 1 }));
    expect(reputationDelta).toBe(2);
    expect(nextStreak).toBe(2);
    expect(streakBonus).toBe(1_000);
    expect(finalPayout).toBe(8_000);

    const capped = evaluateDispatch(makeState({ perfectStreak: 8 }));
    expect(capped.streakBonus).toBe(5_000);
  });

  it('penalizes fragile without bubble wrap (-50% payout, -10 rep) and resets streak', () => {
    const state = makeState({
      perfectStreak: 4,
      activeOrder: makeOrder({ hasFragile: true, basePayout: 10_000 }),
      isBubbleWrapped: false,
    });
    const { finalPayout, reputationDelta, nextStreak, result } = evaluateDispatch(state);
    expect(finalPayout).toBe(5_000);
    expect(reputationDelta).toBe(-10);
    expect(nextStreak).toBe(0);
    expect(result.penalties[0]?.code).toBe('MISSING_BUBBLE_WRAP');
  });

  it('stacks oversized box (-3000) and late delivery (-4000, -8 rep) and floors payout at 0', () => {
    const state = makeState({
      selectedBox: 'L',
      currentTimeMinutes: 615,
      activeOrder: makeOrder({ totalVolume: 1, basePayout: 5_000, pickupDeadlineMinutes: 600 }),
      upgrades: ['thermal_printer_pro'],
    });
    const { finalPayout, reputationDelta, result } = evaluateDispatch(state);
    expect(result.penalties.map((p) => p.code)).toEqual(['OVERSIZED_BOX', 'LATE_DELIVERY']);
    expect(reputationDelta).toBe(-8);
    expect(finalPayout).toBe(500); // max(0, 5000 - 3000 - 4000) + 500 printer bonus
  });
});

describe('detectGameOver', () => {
  it('detects REPUTATION_ZERO and BANKRUPT states accurately', () => {
    expect(detectGameOver(50_000, 0, INITIAL_MATERIAL_STOCK, [])).toBe('REPUTATION_ZERO');
    expect(detectGameOver(1_000, 50, { boxS: 0, boxM: 0, boxL: 0, bubbleWrap: 0, tapeAndLabel: 5 }, [])).toBe('BANKRUPT');
    expect(detectGameOver(1_500, 50, { boxS: 0, boxM: 0, boxL: 0, bubbleWrap: 0, tapeAndLabel: 0 }, [])).toBe('BANKRUPT');
    expect(detectGameOver(1_000, 50, INITIAL_MATERIAL_STOCK, [])).toBeNull();
  });

  it('does not trigger false BANKRUPT mid-order when using the last box or in PRINT_LABEL', () => {
    const emptyBoxes = { boxS: 0, boxM: 0, boxL: 0, bubbleWrap: 0, tapeAndLabel: 1 };
    const fittingCtx = { step: 'INSERT_ITEMS' as const, activeOrder: makeOrder({ totalVolume: 2 }), selectedBox: 'S' as const, isTapeSealed: false };
    expect(detectGameOver(0, 80, emptyBoxes, [], fittingCtx)).toBeNull();

    const sealedZeroAll = { boxS: 0, boxM: 0, boxL: 0, bubbleWrap: 0, tapeAndLabel: 0 };
    const printCtx = { step: 'PRINT_LABEL' as const, activeOrder: makeOrder(), selectedBox: 'S' as const, isTapeSealed: true };
    expect(detectGameOver(0, 80, sealedZeroAll, [], printCtx)).toBeNull();
  });
});

describe('cancelActiveOrder', () => {
  it('escapes undersized box soft-lock, deducts 5 reputation, and resets streak', () => {
    useGameStore.getState().resetGame();
    const order = makeOrder({ id: 'RESI-9999', totalVolume: 7 });
    useGameStore.setState({
      balance: 0,
      reputation: 80,
      perfectStreak: 4,
      step: 'SEAL_TAPE',
      activeOrder: order,
      selectedBox: 'S',
      materialStock: { boxS: 1, boxM: 0, boxL: 0, bubbleWrap: 0, tapeAndLabel: 2 },
    });

    useGameStore.getState().cancelActiveOrder();
    const next = useGameStore.getState();
    expect(next.step).toBe('IDLE');
    expect(next.activeOrder).toBeNull();
    expect(next.reputation).toBe(75);
    expect(next.perfectStreak).toBe(0);
    expect(next.gameOverReason).toBeNull();
  });
});

describe('pause guard', () => {
  it('blocks packing actions while paused and resumes after toggleTimePause', () => {
    useGameStore.getState().resetGame();
    const firstOrderId = useGameStore.getState().orderQueue[0].id;
    useGameStore.getState().toggleTimePause();
    expect(useGameStore.getState().isTimePaused).toBe(true);

    useGameStore.getState().takeOrder(firstOrderId);
    expect(useGameStore.getState().step).toBe('IDLE');

    useGameStore.getState().toggleTimePause();
    useGameStore.getState().takeOrder(firstOrderId);
    expect(useGameStore.getState().step).toBe('SELECT_BOX');

    useGameStore.getState().toggleTimePause();
    useGameStore.getState().selectBox('S');
    expect(useGameStore.getState().step).toBe('SELECT_BOX');

    useGameStore.getState().toggleTimePause();
    useGameStore.getState().selectBox('S');
    expect(useGameStore.getState().step).toBe('INSERT_ITEMS');
  });
});
