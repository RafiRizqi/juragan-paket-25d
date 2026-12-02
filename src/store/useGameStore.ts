import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  BOX_CATALOG,
  INITIAL_BALANCE,
  INITIAL_MATERIAL_STOCK,
  INITIAL_REPUTATION,
  PENALTIES,
  boxSizeToMaterialKey,
  generateInitialQueue,
  generateOrder,
  isBoxTooSmall,
} from '../data/catalog';
import {
  UPGRADE_CATALOG,
  WHOLESALE_BUNDLES,
  getBundlePrice,
  getDailyTarget,
  getMaxQueueSize,
} from '../data/shop';
import {
  DAY_START_MINUTES,
  TIME_MINUTES_PER_REAL_SECOND,
  formatGameTime,
} from '../data/time';
import type { DailyStats, GameState, GameStore } from '../types/game.types';
import { playSfx } from '../utils/sfx';
import { consumeMaterial, detectGameOver, evaluateDispatch } from './packingHelpers';
import { computeTimeTick } from './tickHelpers';

export type { GameActions, GameState, GameStore } from '../types/game.types';

const GUIDE_STORAGE_KEY = 'jp25d_seen_guide';
const hasSeenGuide = typeof window !== 'undefined' && window.localStorage.getItem(GUIDE_STORAGE_KEY) === '1';

const clampReputation = (value: number): number => Math.max(0, Math.min(100, value));

function createDailyStats(day: number, startBalance: number, startReputation: number): DailyStats {
  const { targetOrders, targetBonus } = getDailyTarget(day);
  return {
    day,
    startBalance,
    startReputation,
    ordersCompleted: 0,
    perfectOrders: 0,
    lateOrders: 0,
    grossRevenue: 0,
    materialExpenses: 0,
    lateFineExpenses: 0,
    penaltyDeductions: 0,
    targetOrders,
    targetBonus,
    targetMet: false,
    shopExpenses: 0,
    streakBonuses: 0,
  };
}

function createInitialState(showGuide = false): GameState {
  return {
    balance: INITIAL_BALANCE,
    reputation: INITIAL_REPUTATION,
    materialStock: { ...INITIAL_MATERIAL_STOCK },
    step: 'IDLE',
    orderSequence: 4,
    orderQueue: generateInitialQueue(3, 1, DAY_START_MINUTES, 1),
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
    dailyStats: createDailyStats(1, INITIAL_BALANCE, INITIAL_REPUTATION),
    perfectStreak: 0,
    upgrades: [],
    gameOverReason: null,
    isShopOpen: false,
    isHelpOpen: showGuide,
    lastPickupTimestamp: null,
  };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...createInitialState(!hasSeenGuide),

  takeOrder: (orderId) => {
    const { step, orderQueue, orderSequence, currentTimeMinutes, dayNumber, isDayEnded, gameOverReason } = get();
    if (isDayEnded || gameOverReason || (step !== 'IDLE' && step !== 'DISPATCHED')) return;
    const chosenOrder = orderQueue.find((o) => o.id === orderId);
    if (!chosenOrder) return;
    playSfx('click');

    set({
      activeOrder: chosenOrder,
      orderQueue: [...orderQueue.filter((o) => o.id !== orderId), generateOrder(orderSequence, currentTimeMinutes, dayNumber)],
      orderSequence: orderSequence + 1,
      selectedBox: null,
      insertedItemIds: [],
      isBubbleWrapped: false,
      isTapeSealed: false,
      currentOrderMaterialCost: 0,
      step: 'SELECT_BOX',
      feedback: {
        type: chosenOrder.isExpress ? 'warning' : 'info',
        message: `${chosenOrder.isExpress ? '⚡ EKSPRES! ' : ''}${chosenOrder.id} diambil (batas ${formatGameTime(chosenOrder.pickupDeadlineMinutes)}).`,
      },
    });
  },

  selectBox: (size) => {
    const state = get();
    if (state.isDayEnded || state.gameOverReason || state.step !== 'SELECT_BOX' || !state.activeOrder) return;
    const box = BOX_CATALOG[size];
    const spent = consumeMaterial(state, boxSizeToMaterialKey(size), box.label);
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('click');
    const gameOver = detectGameOver(spent.balance, state.reputation, spent.materialStock, state.upgrades, {
      step: 'INSERT_ITEMS',
      activeOrder: state.activeOrder,
      selectedBox: size,
      isTapeSealed: false,
    });
    set({
      balance: spent.balance,
      materialStock: spent.materialStock,
      currentOrderMaterialCost: spent.currentOrderMaterialCost,
      dailyStats: spent.dailyStats,
      selectedBox: size,
      step: 'INSERT_ITEMS',
      gameOverReason: gameOver,
      feedback: {
        type: spent.usedRetail ? 'warning' : 'info',
        message: spent.usedRetail
          ? `Stok ${box.label} habis — beli eceran Rp ${spent.cashSpent.toLocaleString('id-ID')}.`
          : `${box.label} dipilih. Masukkan semua barang pesanan.`,
      },
    });
  },

  changeBox: (newSize) => {
    const state = get();
    const canChange = state.step === 'INSERT_ITEMS' || state.step === 'WRAP_BUBBLE' || state.step === 'SEAL_TAPE';
    if (state.isDayEnded || state.gameOverReason || !canChange || !state.activeOrder || newSize === state.selectedBox) return;
    const box = BOX_CATALOG[newSize];
    const spent = consumeMaterial(state, boxSizeToMaterialKey(newSize), box.label);
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('click');
    const gameOver = detectGameOver(spent.balance, state.reputation, spent.materialStock, state.upgrades, {
      step: state.step,
      activeOrder: state.activeOrder,
      selectedBox: newSize,
      isTapeSealed: false,
    });
    set({
      balance: spent.balance,
      materialStock: spent.materialStock,
      currentOrderMaterialCost: spent.currentOrderMaterialCost,
      dailyStats: spent.dailyStats,
      selectedBox: newSize,
      gameOverReason: gameOver,
      feedback: { type: 'warning', message: `Kardus diganti ke ${box.label}. Material sebelumnya hangus.` },
    });
  },

  insertItem: (instanceId) => {
    const { step, activeOrder, insertedItemIds, isDayEnded, gameOverReason } = get();
    if (isDayEnded || gameOverReason || step !== 'INSERT_ITEMS' || !activeOrder) return;
    if (!activeOrder.items.some((item) => item.instanceId === instanceId) || insertedItemIds.includes(instanceId)) return;

    playSfx('pop');
    const nextInserted = [...insertedItemIds, instanceId];
    const allInserted = nextInserted.length === activeOrder.items.length;
    set({
      insertedItemIds: nextInserted,
      step: allInserted ? 'WRAP_BUBBLE' : 'INSERT_ITEMS',
      feedback: allInserted
        ? {
            type: activeOrder.hasFragile ? 'warning' : 'info',
            message: activeOrder.hasFragile
              ? 'Semua barang masuk! Pesanan ini FRAGILE, wajib pakai bubble wrap.'
              : 'Semua barang masuk! Lanjut pasang bubble wrap atau lewati.',
          }
        : null,
    });
  },

  applyBubbleWrap: () => {
    const state = get();
    if (state.isDayEnded || state.gameOverReason || state.step !== 'WRAP_BUBBLE') return;
    const spent = consumeMaterial(state, 'bubbleWrap', 'Bubble Wrap');
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('bubble');
    const gameOver = detectGameOver(spent.balance, state.reputation, spent.materialStock, state.upgrades, {
      step: 'SEAL_TAPE',
      activeOrder: state.activeOrder,
      selectedBox: state.selectedBox,
      isTapeSealed: false,
    });
    set({
      balance: spent.balance,
      materialStock: spent.materialStock,
      currentOrderMaterialCost: spent.currentOrderMaterialCost,
      dailyStats: spent.dailyStats,
      isBubbleWrapped: true,
      step: 'SEAL_TAPE',
      gameOverReason: gameOver,
      feedback: {
        type: spent.usedRetail ? 'warning' : 'info',
        message: spent.usedRetail
          ? `Stok Bubble Wrap habis — beli eceran Rp ${spent.cashSpent.toLocaleString('id-ID')}.`
          : 'Bubble wrap terpasang. Silakan lakban kardus.',
      },
    });
  },

  skipBubbleWrap: () => {
    const state = get();
    if (state.isDayEnded || state.gameOverReason || state.step !== 'WRAP_BUBBLE') return;
    playSfx('click');
    set({ isBubbleWrapped: false, step: 'SEAL_TAPE', feedback: { type: 'info', message: 'Bubble wrap dilewati. Silakan lakban kardus.' } });
  },

  sealTape: () => {
    const state = get();
    const { step, activeOrder, selectedBox, isDayEnded, gameOverReason } = state;
    if (isDayEnded || gameOverReason || step !== 'SEAL_TAPE' || !activeOrder || !selectedBox) return;

    if (isBoxTooSmall(selectedBox, activeOrder.totalVolume)) {
      playSfx('error');
      return set({
        feedback: {
          type: 'error',
          message: `Kardus ${selectedBox} terlalu kecil (kapasitas ${BOX_CATALOG[selectedBox].capacity}, volume ${activeOrder.totalVolume}). Ganti kardus lebih besar.`,
        },
      });
    }

    const spent = consumeMaterial(state, 'tapeAndLabel', 'Lakban & Resi');
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('tape');
    set({
      balance: spent.balance,
      materialStock: spent.materialStock,
      currentOrderMaterialCost: spent.currentOrderMaterialCost,
      dailyStats: spent.dailyStats,
      isTapeSealed: true,
      step: 'PRINT_LABEL',
      feedback: { type: 'info', message: 'Kardus dilakban. Cetak resi untuk mengirim paket.' },
    });
  },

  printLabelAndDispatch: () => {
    const state = get();
    if (state.isDayEnded || state.gameOverReason || state.step !== 'PRINT_LABEL' || !state.activeOrder || !state.selectedBox || !state.isTapeSealed) return;

    const { result, pkg, finalPayout, reputationDelta, nextStreak, streakBonus, isLate, penaltySum } = evaluateDispatch(state);
    const nextBalance = state.balance + finalPayout;
    const nextReputation = clampReputation(state.reputation + reputationDelta);
    const gameOver = detectGameOver(nextBalance, nextReputation, state.materialStock, state.upgrades);

    playSfx(result.penalties.length > 0 ? 'warn' : 'cash');

    set({
      balance: nextBalance,
      reputation: nextReputation,
      dispatchedPackages: [...state.dispatchedPackages, pkg],
      lastDispatchResult: result,
      perfectStreak: nextStreak,
      step: 'DISPATCHED',
      gameOverReason: gameOver,
      dailyStats: {
        ...state.dailyStats,
        ordersCompleted: state.dailyStats.ordersCompleted + 1,
        perfectOrders: state.dailyStats.perfectOrders + (result.penalties.length === 0 ? 1 : 0),
        lateOrders: state.dailyStats.lateOrders + (isLate ? 1 : 0),
        grossRevenue: state.dailyStats.grossRevenue + finalPayout,
        penaltyDeductions: state.dailyStats.penaltyDeductions + penaltySum,
        streakBonuses: state.dailyStats.streakBonuses + streakBonus,
      },
      feedback: {
        type: result.penalties.length > 0 ? 'warning' : 'success',
        message:
          result.penalties.length > 0
            ? `Paket ${result.orderId} dikirim dengan ${result.penalties.length} penalti. Bayaran: Rp ${finalPayout.toLocaleString('id-ID')}.`
            : `Paket ${result.orderId} sempurna!${streakBonus > 0 ? ` Bonus streak +Rp ${streakBonus.toLocaleString('id-ID')}!` : ''} Bayaran: Rp ${finalPayout.toLocaleString('id-ID')}.`,
      },
    });
  },

  buyWholesaleBundle: (key) => {
    const state = get();
    if (state.gameOverReason) return;
    const bundle = WHOLESALE_BUNDLES.find((b) => b.key === key);
    if (!bundle) return;

    const price = getBundlePrice(bundle, state.upgrades);
    if (state.balance < price) {
      playSfx('error');
      return set({ feedback: { type: 'error', message: `Saldo tidak cukup untuk ${bundle.label} (Rp ${price.toLocaleString('id-ID')}).` } });
    }

    playSfx('cash');
    set({
      balance: state.balance - price,
      materialStock: { ...state.materialStock, [key]: state.materialStock[key] + bundle.quantity },
      dailyStats: { ...state.dailyStats, shopExpenses: state.dailyStats.shopExpenses + price },
      feedback: { type: 'success', message: `Membeli ${bundle.label} seharga Rp ${price.toLocaleString('id-ID')}.` },
    });
  },

  buyUpgrade: (id) => {
    const state = get();
    if (state.gameOverReason || state.upgrades.includes(id)) return;
    const spec = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!spec) return;

    if (state.balance < spec.cost) {
      playSfx('error');
      return set({ feedback: { type: 'error', message: `Saldo tidak cukup untuk ${spec.name} (Rp ${spec.cost.toLocaleString('id-ID')}).` } });
    }

    playSfx('cash');
    const nextUpgrades = [...state.upgrades, id];
    const extraCount = Math.max(0, getMaxQueueSize(nextUpgrades) - state.orderQueue.length);
    const extraOrders = Array.from({ length: extraCount }, (_, idx) =>
      generateOrder(state.orderSequence + idx, state.currentTimeMinutes, state.dayNumber)
    );

    set({
      balance: state.balance - spec.cost,
      upgrades: nextUpgrades,
      orderQueue: [...state.orderQueue, ...extraOrders],
      orderSequence: state.orderSequence + extraCount,
      dailyStats: { ...state.dailyStats, shopExpenses: state.dailyStats.shopExpenses + spec.cost },
      feedback: { type: 'success', message: `Upgrade ${spec.name} aktif!` },
    });
  },

  setShopOpen: (open) => {
    if (get().gameOverReason) return;
    set({ isShopOpen: open });
  },

  setHelpOpen: (open) => {
    if (!open) {
      try {
        window.localStorage.setItem(GUIDE_STORAGE_KEY, '1');
      } catch {
        // Ignore storage errors in restricted environments.
      }
    }
    set({ isHelpOpen: open });
  },

  tickTime: (deltaMinutes = TIME_MINUTES_PER_REAL_SECOND) => {
    const outcome = computeTimeTick(get(), deltaMinutes);
    if (!outcome) return;
    if (outcome.sfx) playSfx(outcome.sfx);
    set(outcome.patch);
  },

  toggleTimePause: () => {
    const { isDayEnded, isTimePaused, gameOverReason } = get();
    if (isDayEnded || gameOverReason) return;
    set({ isTimePaused: !isTimePaused });
  },

  startNextDay: () => {
    const state = get();
    if (state.gameOverReason) return;
    const nextDay = state.dayNumber + 1;
    const queueSize = getMaxQueueSize(state.upgrades);
    set({
      dayNumber: nextDay,
      currentTimeMinutes: DAY_START_MINUTES,
      isTimePaused: false,
      isDayEnded: false,
      isShopOpen: false,
      step: 'IDLE',
      activeOrder: null,
      selectedBox: null,
      insertedItemIds: [],
      isBubbleWrapped: false,
      isTapeSealed: false,
      currentOrderMaterialCost: 0,
      lastDispatchResult: null,
      dispatchedPackages: [],
      lastPickupTimestamp: null,
      orderQueue: generateInitialQueue(queueSize, state.orderSequence, DAY_START_MINUTES, nextDay),
      orderSequence: state.orderSequence + queueSize,
      dailyStats: createDailyStats(nextDay, state.balance, state.reputation),
      feedback: { type: 'info', message: `Hari ke-${nextDay} dimulai! Target: ${getDailyTarget(nextDay).targetOrders} paket.` },
    });
  },

  cancelActiveOrder: () => {
    const state = get();
    const { isDayEnded, gameOverReason, activeOrder, step } = state;
    if (isDayEnded || gameOverReason || !activeOrder || step === 'IDLE' || step === 'DISPATCHED' || step === 'PRINT_LABEL') {
      return;
    }
    const nextReputation = clampReputation(state.reputation + PENALTIES.CANCEL_ORDER_REPUTATION);
    const gameOver = detectGameOver(state.balance, nextReputation, state.materialStock, state.upgrades);
    playSfx('warn');
    set({
      reputation: nextReputation,
      perfectStreak: 0,
      activeOrder: null,
      selectedBox: null,
      insertedItemIds: [],
      isBubbleWrapped: false,
      isTapeSealed: false,
      currentOrderMaterialCost: 0,
      step: 'IDLE',
      gameOverReason: gameOver,
      feedback: {
        type: 'warning',
        message: `Order ${activeOrder.id} dibatalkan (-5 reputasi). Material terpakai hangus.`,
      },
    });
  },

  returnToIdle: () => set({ activeOrder: null, selectedBox: null, insertedItemIds: [], isBubbleWrapped: false, isTapeSealed: false, currentOrderMaterialCost: 0, step: 'IDLE', feedback: null }),
  restockMaterial: (key, quantity) => {
    if (quantity <= 0) return;
    set({ materialStock: { ...get().materialStock, [key]: get().materialStock[key] + quantity } });
  },
  clearFeedback: () => set({ feedback: null }),
  resetGame: () => set(createInitialState(false)),
    }),
    {
      name: 'juragan-paket-25d-save',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        balance: s.balance,
        reputation: s.reputation,
        materialStock: s.materialStock,
        step: s.step,
        orderSequence: s.orderSequence,
        orderQueue: s.orderQueue,
        activeOrder: s.activeOrder,
        selectedBox: s.selectedBox,
        insertedItemIds: s.insertedItemIds,
        isBubbleWrapped: s.isBubbleWrapped,
        isTapeSealed: s.isTapeSealed,
        currentOrderMaterialCost: s.currentOrderMaterialCost,
        dispatchedPackages: s.dispatchedPackages,
        lastDispatchResult: s.lastDispatchResult,
        dayNumber: s.dayNumber,
        currentTimeMinutes: s.currentTimeMinutes,
        isDayEnded: s.isDayEnded,
        dailyStats: s.dailyStats,
        perfectStreak: s.perfectStreak,
        upgrades: s.upgrades,
        gameOverReason: s.gameOverReason,
      }),
    }
  )
);
