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
import type {
  BoxSize,
  DispatchPenalty,
  DispatchResult,
  DispatchedPackage,
  GameFeedback,
  GameState,
  GameStore,
  MaterialKey,
} from '../types/game.types';

export type { GameActions, GameState, GameStore } from '../types/game.types';

const clampReputation = (value: number): number => Math.max(0, Math.min(100, value));

function createInitialState(): GameState {
  return {
    balance: INITIAL_BALANCE,
    reputation: INITIAL_REPUTATION,
    materialStock: { ...INITIAL_MATERIAL_STOCK },
    step: 'IDLE',
    orderSequence: 4,
    orderQueue: generateInitialQueue(3, 1),
    activeOrder: null,
    selectedBox: null,
    insertedItemIds: [],
    isBubbleWrapped: false,
    isTapeSealed: false,
    currentOrderMaterialCost: 0,
    dispatchedPackages: [],
    lastDispatchResult: null,
    feedback: null,
  };
}

function spendMaterial(
  state: GameState,
  key: MaterialKey,
  cost: number,
  label: string
): Pick<GameState, 'balance' | 'materialStock' | 'currentOrderMaterialCost'> | GameFeedback {
  if (state.balance < cost) {
    return { type: 'error', message: `Saldo tidak cukup untuk ${label} (butuh Rp ${cost.toLocaleString('id-ID')}).` };
  }
  return {
    balance: state.balance - cost,
    materialStock: { ...state.materialStock, [key]: Math.max(0, state.materialStock[key] - 1) },
    currentOrderMaterialCost: state.currentOrderMaterialCost + cost,
  };
}

export const useGameStore = create<GameStore>()((set, get) => ({
  ...createInitialState(),

  takeOrder: (orderId) => {
    const { step, orderQueue, orderSequence } = get();
    if (step !== 'IDLE' && step !== 'DISPATCHED') return;
    const chosenOrder = orderQueue.find((o) => o.id === orderId);
    if (!chosenOrder) return;

    set({
      activeOrder: chosenOrder,
      orderQueue: [...orderQueue.filter((o) => o.id !== orderId), generateOrder(orderSequence)],
      orderSequence: orderSequence + 1,
      selectedBox: null,
      insertedItemIds: [],
      isBubbleWrapped: false,
      isTapeSealed: false,
      currentOrderMaterialCost: 0,
      step: 'SELECT_BOX',
      feedback: { type: 'info', message: `Pesanan ${chosenOrder.id} diambil. Pilih ukuran kardus.` },
    });
  },

  selectBox: (size) => {
    const state = get();
    if (state.step !== 'SELECT_BOX' || !state.activeOrder) return;
    const box = BOX_CATALOG[size];
    const spent = spendMaterial(state, boxSizeToMaterialKey(size), box.cost, box.label);
    if ('type' in spent) return set({ feedback: spent });

    set({
      ...spent,
      selectedBox: size,
      step: 'INSERT_ITEMS',
      feedback: { type: 'info', message: `${box.label} dipilih. Masukkan semua barang pesanan.` },
    });
  },

  changeBox: (newSize) => {
    const state = get();
    const canChange = state.step === 'INSERT_ITEMS' || state.step === 'WRAP_BUBBLE' || state.step === 'SEAL_TAPE';
    if (!canChange || !state.activeOrder || newSize === state.selectedBox) return;

    const box = BOX_CATALOG[newSize];
    const spent = spendMaterial(state, boxSizeToMaterialKey(newSize), box.cost, box.label);
    if ('type' in spent) return set({ feedback: spent });

    set({
      ...spent,
      selectedBox: newSize,
      feedback: { type: 'warning', message: `Kardus diganti ke ${box.label}. Biaya kardus sebelumnya hangus.` },
    });
  },

  insertItem: (instanceId) => {
    const { step, activeOrder, insertedItemIds } = get();
    if (step !== 'INSERT_ITEMS' || !activeOrder) return;
    if (!activeOrder.items.some((item) => item.instanceId === instanceId) || insertedItemIds.includes(instanceId)) return;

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
    if (state.step !== 'WRAP_BUBBLE') return;
    const spent = spendMaterial(state, 'bubbleWrap', MATERIAL_COSTS.bubbleWrap, 'Bubble Wrap');
    if ('type' in spent) return set({ feedback: spent });
    set({ ...spent, isBubbleWrapped: true, step: 'SEAL_TAPE', feedback: { type: 'info', message: 'Bubble wrap terpasang. Silakan lakban kardus.' } });
  },

  skipBubbleWrap: () => {
    if (get().step !== 'WRAP_BUBBLE') return;
    set({ isBubbleWrapped: false, step: 'SEAL_TAPE', feedback: { type: 'info', message: 'Bubble wrap dilewati. Silakan lakban kardus.' } });
  },

  sealTape: () => {
    const state = get();
    const { step, activeOrder, selectedBox } = state;
    if (step !== 'SEAL_TAPE' || !activeOrder || !selectedBox) return;

    if (isBoxTooSmall(selectedBox, activeOrder.totalVolume)) {
      return set({
        feedback: {
          type: 'error',
          message: `Kardus ${selectedBox} terlalu kecil (kapasitas ${BOX_CATALOG[selectedBox].capacity}, volume ${activeOrder.totalVolume}). Ganti kardus lebih besar; biaya kardus sebelumnya hangus.`,
        },
      });
    }

    const spent = spendMaterial(state, 'tapeAndLabel', MATERIAL_COSTS.tapeAndLabel, 'Lakban & Resi');
    if ('type' in spent) return set({ feedback: spent });
    set({ ...spent, isTapeSealed: true, step: 'PRINT_LABEL', feedback: { type: 'info', message: 'Kardus dilakban. Cetak resi untuk mengirim paket.' } });
  },

  printLabelAndDispatch: () => {
    const state = get();
    const { step, activeOrder, selectedBox, isTapeSealed, isBubbleWrapped, currentOrderMaterialCost } = state;
    if (step !== 'PRINT_LABEL' || !activeOrder || !selectedBox || !isTapeSealed) return;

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

    let oversizedDeduction = 0;
    if (isBoxOversized(selectedBox, activeOrder.totalVolume)) {
      oversizedDeduction = PENALTIES.OVERSIZED_BOX_FEE;
      penalties.push({ code: 'OVERSIZED_BOX', label: 'Kardus terlalu besar (-Rp 3.000 ongkir dimensi)', moneyDeduction: oversizedDeduction, reputationDeduction: 0 });
    }

    const finalPayout = Math.max(0, payoutAfterFragile - oversizedDeduction);
    const reputationDelta = penalties.length === 0 ? PENALTIES.PERFECT_ORDER_REPUTATION : penalties.reduce((sum, p) => sum + p.reputationDeduction, 0);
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

    set({
      balance: state.balance + finalPayout,
      reputation: clampReputation(state.reputation + reputationDelta),
      dispatchedPackages: [...state.dispatchedPackages, pkg],
      lastDispatchResult,
      step: 'DISPATCHED',
      feedback: {
        type: penalties.length > 0 ? 'warning' : 'success',
        message: penalties.length > 0
          ? `Paket ${activeOrder.id} dikirim dengan ${penalties.length} penalti. Bayaran: Rp ${finalPayout.toLocaleString('id-ID')}.`
          : `Paket ${activeOrder.id} sempurna! Bayaran: Rp ${finalPayout.toLocaleString('id-ID')}.`,
      },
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
