import { create } from 'zustand';
import {
  BOX_CATALOG,
  INITIAL_BALANCE,
  INITIAL_MATERIAL_STOCK,
  INITIAL_REPUTATION,
  MATERIAL_COSTS,
  PENALTIES,
  boxSizeToMaterialKey,
  generateInitialQueue,
  generateOrder,
  getRecommendedBoxSize,
  isBoxOversized,
  isBoxTooSmall,
} from '../data/catalog';
import {
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  PICKUP_TIMES,
  TIME_MINUTES_PER_REAL_SECOND,
  formatGameTime,
} from '../data/time';
import type {
  BoxSize,
  DailyStats,
  DispatchPenalty,
  DispatchResult,
  DispatchedPackage,
  GameFeedback,
  GameState,
  GameStore,
  MaterialKey,
} from '../types/game.types';
import { playSfx } from '../utils/sfx';

export type { GameActions, GameState, GameStore } from '../types/game.types';

const clampReputation = (value: number): number => Math.max(0, Math.min(100, value));

function createDailyStats(day: number, startBalance: number, startReputation: number): DailyStats {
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
  };
}

function createInitialState(): GameState {
  return {
    balance: INITIAL_BALANCE,
    reputation: INITIAL_REPUTATION,
    materialStock: { ...INITIAL_MATERIAL_STOCK },
    step: 'IDLE',
    orderSequence: 4,
    orderQueue: generateInitialQueue(3, 1, DAY_START_MINUTES),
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
  };
}

function spendMaterial(
  state: GameState,
  key: MaterialKey,
  cost: number,
  label: string
): Pick<GameState, 'balance' | 'materialStock' | 'currentOrderMaterialCost' | 'dailyStats'> | GameFeedback {
  if (state.balance < cost) {
    return { type: 'error', message: `Saldo tidak cukup untuk ${label} (butuh Rp ${cost.toLocaleString('id-ID')}).` };
  }
  return {
    balance: state.balance - cost,
    materialStock: { ...state.materialStock, [key]: Math.max(0, state.materialStock[key] - 1) },
    currentOrderMaterialCost: state.currentOrderMaterialCost + cost,
    dailyStats: { ...state.dailyStats, materialExpenses: state.dailyStats.materialExpenses + cost },
  };
}

export const useGameStore = create<GameStore>()((set, get) => ({
  ...createInitialState(),

  takeOrder: (orderId) => {
    const { step, orderQueue, orderSequence, currentTimeMinutes, isDayEnded } = get();
    if (isDayEnded || (step !== 'IDLE' && step !== 'DISPATCHED')) return;
    const chosenOrder = orderQueue.find((o) => o.id === orderId);
    if (!chosenOrder) return;
    playSfx('click');

    set({
      activeOrder: chosenOrder,
      orderQueue: [...orderQueue.filter((o) => o.id !== orderId), generateOrder(orderSequence, currentTimeMinutes)],
      orderSequence: orderSequence + 1,
      selectedBox: null,
      insertedItemIds: [],
      isBubbleWrapped: false,
      isTapeSealed: false,
      currentOrderMaterialCost: 0,
      step: 'SELECT_BOX',
      feedback: {
        type: 'info',
        message: `Pesanan ${chosenOrder.id} diambil (batas ${formatGameTime(chosenOrder.pickupDeadlineMinutes)}). Pilih kardus.`,
      },
    });
  },

  selectBox: (size) => {
    const state = get();
    if (state.isDayEnded || state.step !== 'SELECT_BOX' || !state.activeOrder) return;
    const box = BOX_CATALOG[size];
    const spent = spendMaterial(state, boxSizeToMaterialKey(size), box.cost, box.label);
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('click');
    set({ ...spent, selectedBox: size, step: 'INSERT_ITEMS', feedback: { type: 'info', message: `${box.label} dipilih. Masukkan semua barang pesanan.` } });
  },

  changeBox: (newSize) => {
    const state = get();
    const canChange = state.step === 'INSERT_ITEMS' || state.step === 'WRAP_BUBBLE' || state.step === 'SEAL_TAPE';
    if (state.isDayEnded || !canChange || !state.activeOrder || newSize === state.selectedBox) return;
    const box = BOX_CATALOG[newSize];
    const spent = spendMaterial(state, boxSizeToMaterialKey(newSize), box.cost, box.label);
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('click');
    set({ ...spent, selectedBox: newSize, feedback: { type: 'warning', message: `Kardus diganti ke ${box.label}. Biaya kardus sebelumnya hangus.` } });
  },

  insertItem: (instanceId) => {
    const { step, activeOrder, insertedItemIds, isDayEnded } = get();
    if (isDayEnded || step !== 'INSERT_ITEMS' || !activeOrder) return;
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
    if (state.isDayEnded || state.step !== 'WRAP_BUBBLE') return;
    const spent = spendMaterial(state, 'bubbleWrap', MATERIAL_COSTS.bubbleWrap, 'Bubble Wrap');
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('bubble');
    set({ ...spent, isBubbleWrapped: true, step: 'SEAL_TAPE', feedback: { type: 'info', message: 'Bubble wrap terpasang. Silakan lakban kardus.' } });
  },

  skipBubbleWrap: () => {
    const state = get();
    if (state.isDayEnded || state.step !== 'WRAP_BUBBLE') return;
    playSfx('click');
    set({ isBubbleWrapped: false, step: 'SEAL_TAPE', feedback: { type: 'info', message: 'Bubble wrap dilewati. Silakan lakban kardus.' } });
  },

  sealTape: () => {
    const state = get();
    const { step, activeOrder, selectedBox, isDayEnded } = state;
    if (isDayEnded || step !== 'SEAL_TAPE' || !activeOrder || !selectedBox) return;

    if (isBoxTooSmall(selectedBox, activeOrder.totalVolume)) {
      playSfx('error');
      return set({
        feedback: {
          type: 'error',
          message: `Kardus ${selectedBox} terlalu kecil (kapasitas ${BOX_CATALOG[selectedBox].capacity}, volume ${activeOrder.totalVolume}). Ganti kardus lebih besar.`,
        },
      });
    }

    const spent = spendMaterial(state, 'tapeAndLabel', MATERIAL_COSTS.tapeAndLabel, 'Lakban & Resi');
    if ('type' in spent) {
      playSfx('error');
      return set({ feedback: spent });
    }
    playSfx('tape');
    set({ ...spent, isTapeSealed: true, step: 'PRINT_LABEL', feedback: { type: 'info', message: 'Kardus dilakban. Cetak resi untuk mengirim paket.' } });
  },

  printLabelAndDispatch: () => {
    const state = get();
    const { step, activeOrder, selectedBox, isTapeSealed, isBubbleWrapped, currentOrderMaterialCost, currentTimeMinutes, isDayEnded, dailyStats } = state;
    if (isDayEnded || step !== 'PRINT_LABEL' || !activeOrder || !selectedBox || !isTapeSealed) return;

    const penalties: DispatchPenalty[] = [];
    let payoutAfterFragile = activeOrder.basePayout;

    if (activeOrder.hasFragile && !isBubbleWrapped) {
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
      penalties.push({ code: 'OVERSIZED_BOX', label: 'Kardus terlalu besar (-Rp 3.000 ongkir dimensi)', moneyDeduction: PENALTIES.OVERSIZED_BOX_FEE, reputationDeduction: 0 });
    }

    const isLate = currentTimeMinutes > activeOrder.pickupDeadlineMinutes;
    if (isLate) {
      flatDeduction += PENALTIES.LATE_DELIVERY_FEE;
      penalties.push({
        code: 'LATE_DELIVERY',
        label: `Lewat batas pick-up ${formatGameTime(activeOrder.pickupDeadlineMinutes)} (-Rp 4.000, -8 reputasi)`,
        moneyDeduction: PENALTIES.LATE_DELIVERY_FEE,
        reputationDeduction: PENALTIES.LATE_DELIVERY_REPUTATION,
      });
    }

    const finalPayout = Math.max(0, payoutAfterFragile - flatDeduction);
    const reputationDelta = penalties.length === 0 ? PENALTIES.PERFECT_ORDER_REPUTATION : penalties.reduce((sum, p) => sum + p.reputationDeduction, 0);
    const penaltySum = penalties.reduce((sum, p) => sum + p.moneyDeduction, 0);
    const dispatchedAt = Date.now();

    const lastDispatchResult: DispatchResult = {
      orderId: activeOrder.id,
      boxSize: selectedBox,
      recommendedBoxSize: getRecommendedBoxSize(activeOrder.totalVolume),
      basePayout: activeOrder.basePayout,
      finalPayout,
      totalMaterialCost: currentOrderMaterialCost,
      netProfit: finalPayout - currentOrderMaterialCost,
      reputationDelta,
      penalties,
      dispatchedAt,
    };

    const pkg: DispatchedPackage = { id: `${activeOrder.id}-${dispatchedAt}`, orderId: activeOrder.id, boxSize: selectedBox, isBubbleWrapped, hasPenalty: penalties.length > 0, dispatchedAt };
    playSfx(penalties.length > 0 ? 'warn' : 'cash');

    set({
      balance: state.balance + finalPayout,
      reputation: clampReputation(state.reputation + reputationDelta),
      dispatchedPackages: [...state.dispatchedPackages, pkg],
      lastDispatchResult,
      step: 'DISPATCHED',
      dailyStats: {
        ...dailyStats,
        ordersCompleted: dailyStats.ordersCompleted + 1,
        perfectOrders: dailyStats.perfectOrders + (penalties.length === 0 ? 1 : 0),
        lateOrders: dailyStats.lateOrders + (isLate ? 1 : 0),
        grossRevenue: dailyStats.grossRevenue + finalPayout,
        penaltyDeductions: dailyStats.penaltyDeductions + penaltySum,
      },
      feedback: {
        type: penalties.length > 0 ? 'warning' : 'success',
        message: penalties.length > 0
          ? `Paket ${activeOrder.id} dikirim dengan ${penalties.length} penalti. Bayaran: Rp ${finalPayout.toLocaleString('id-ID')}.`
          : `Paket ${activeOrder.id} sempurna! Bayaran: Rp ${finalPayout.toLocaleString('id-ID')}.`,
      },
    });
  },

  tickTime: (deltaMinutes = TIME_MINUTES_PER_REAL_SECOND) => {
    const state = get();
    if (state.isTimePaused || state.isDayEnded) return;

    const prev = state.currentTimeMinutes;
    const next = Math.min(DAY_END_MINUTES, prev + deltaMinutes);
    const dayEnded = next >= DAY_END_MINUTES;

    const expired = state.orderQueue.filter((o) => o.pickupDeadlineMinutes <= next && o.pickupDeadlineMinutes < DAY_END_MINUTES);
    const remainingQueue = state.orderQueue.filter((o) => !(o.pickupDeadlineMinutes <= next && o.pickupDeadlineMinutes < DAY_END_MINUTES));

    let nextSeq = state.orderSequence;
    const replenished = !dayEnded
      ? Array.from({ length: expired.length }, () => generateOrder(nextSeq++, next))
      : [];

    const missedCount = expired.length;
    const missedFine = missedCount * PENALTIES.LATE_DELIVERY_FEE;
    const missedRep = missedCount * PENALTIES.LATE_DELIVERY_REPUTATION;
    const nextBalance = Math.max(0, state.balance - missedFine);
    const nextReputation = clampReputation(state.reputation + missedRep);

    const activeJustExpired = Boolean(
      state.activeOrder && prev <= state.activeOrder.pickupDeadlineMinutes && next > state.activeOrder.pickupDeadlineMinutes
    );
    const crossedPickup = PICKUP_TIMES.find((slot) => prev < slot && next >= slot);

    let nextFeedback: GameFeedback | null = state.feedback;
    if (dayEnded) {
      nextFeedback = { type: 'info', message: 'Jam operasional berakhir (17:00). Lihat Ringkasan Pendapatan Harian.' };
    } else if (missedCount > 0) {
      playSfx('error');
      nextFeedback = {
        type: 'error',
        message: `${missedCount} order antrean melewati jam pick-up! Denda Rp ${missedFine.toLocaleString('id-ID')} & reputasi ${missedRep}.`,
      };
    } else if (activeJustExpired && state.activeOrder) {
      playSfx('warn');
      nextFeedback = {
        type: 'warning',
        message: `Order ${state.activeOrder.id} melewati batas pick-up ${formatGameTime(state.activeOrder.pickupDeadlineMinutes)}!`,
      };
    } else if (crossedPickup) {
      nextFeedback = { type: 'info', message: `Kurir pick-up ${formatGameTime(crossedPickup)} tiba!` };
    }

    set({
      currentTimeMinutes: next,
      isDayEnded: dayEnded,
      balance: nextBalance,
      reputation: nextReputation,
      orderQueue: [...remainingQueue, ...replenished],
      orderSequence: nextSeq,
      dailyStats: {
        ...state.dailyStats,
        lateOrders: state.dailyStats.lateOrders + missedCount,
        lateFineExpenses: state.dailyStats.lateFineExpenses + missedFine,
        penaltyDeductions: state.dailyStats.penaltyDeductions + missedFine,
      },
      feedback: nextFeedback,
    });
  },

  toggleTimePause: () => {
    const { isDayEnded, isTimePaused } = get();
    if (isDayEnded) return;
    set({ isTimePaused: !isTimePaused });
  },

  startNextDay: () => {
    const state = get();
    const nextDay = state.dayNumber + 1;
    set({
      dayNumber: nextDay,
      currentTimeMinutes: DAY_START_MINUTES,
      isTimePaused: false,
      isDayEnded: false,
      step: 'IDLE',
      activeOrder: null,
      selectedBox: null,
      insertedItemIds: [],
      isBubbleWrapped: false,
      isTapeSealed: false,
      currentOrderMaterialCost: 0,
      lastDispatchResult: null,
      dispatchedPackages: [],
      orderQueue: generateInitialQueue(3, state.orderSequence, DAY_START_MINUTES),
      orderSequence: state.orderSequence + 3,
      dailyStats: createDailyStats(nextDay, state.balance, state.reputation),
      feedback: { type: 'info', message: `Hari ke-${nextDay} dimulai! Pukul 08:00, siap menerima order.` },
    });
  },

  returnToIdle: () => set({ activeOrder: null, selectedBox: null, insertedItemIds: [], isBubbleWrapped: false, isTapeSealed: false, currentOrderMaterialCost: 0, step: 'IDLE', feedback: null }),
  restockMaterial: (key, quantity) => {
    if (quantity <= 0) return;
    set({ materialStock: { ...get().materialStock, [key]: get().materialStock[key] + quantity } });
  },
  clearFeedback: () => set({ feedback: null }),
  resetGame: () => set(createInitialState()),
}));
