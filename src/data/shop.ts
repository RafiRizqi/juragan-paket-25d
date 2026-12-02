import type { MaterialKey, UpgradeId, UpgradeSpec, WholesaleBundle } from '../types/game.types';
import { MATERIAL_COSTS } from './catalog';

export const WHOLESALE_BUNDLES: WholesaleBundle[] = [
  { key: 'boxS', label: 'Paket Kardus S (5 pcs)', quantity: 5, retailUnitCost: MATERIAL_COSTS.boxS },
  { key: 'boxM', label: 'Paket Kardus M (5 pcs)', quantity: 5, retailUnitCost: MATERIAL_COSTS.boxM },
  { key: 'boxL', label: 'Paket Kardus L (5 pcs)', quantity: 5, retailUnitCost: MATERIAL_COSTS.boxL },
  { key: 'bubbleWrap', label: 'Roll Bubble Wrap (10 pcs)', quantity: 10, retailUnitCost: MATERIAL_COSTS.bubbleWrap },
  { key: 'tapeAndLabel', label: 'Lakban & Resi (10 pcs)', quantity: 10, retailUnitCost: MATERIAL_COSTS.tapeAndLabel },
];

export const UPGRADE_CATALOG: UpgradeSpec[] = [
  {
    id: 'thermal_printer_pro',
    name: 'Printer Thermal Pro',
    cost: 35_000,
    description: 'Diskon 50% biaya lakban & resi serta bonus tip +Rp 500 per paket terkirim.',
  },
  {
    id: 'wide_order_rack',
    name: 'Rak Antrean Lebar',
    cost: 45_000,
    description: 'Kapasitas antrean pesanan naik dari 3 menjadi 5 order aktif sekaligus.',
  },
  {
    id: 'wholesale_member',
    name: 'Member Grosir VIP',
    cost: 50_000,
    description: 'Diskon belanja stok grosir naik dari 20% menjadi 35% untuk semua material.',
  },
];

export function getWholesaleDiscount(upgrades: UpgradeId[]): number {
  return upgrades.includes('wholesale_member') ? 0.35 : 0.2;
}

export function getRetailUnitCost(key: MaterialKey, upgrades: UpgradeId[]): number {
  const base = MATERIAL_COSTS[key];
  if (key === 'tapeAndLabel' && upgrades.includes('thermal_printer_pro')) {
    return Math.round(base * 0.5);
  }
  return base;
}

export function getBundlePrice(bundle: WholesaleBundle, upgrades: UpgradeId[]): number {
  const unitBase = getRetailUnitCost(bundle.key, upgrades);
  const discount = getWholesaleDiscount(upgrades);
  const raw = unitBase * bundle.quantity * (1 - discount);
  return Math.round(raw / 100) * 100;
}

export function getDailyTarget(dayNumber: number): { targetOrders: number; targetBonus: number } {
  return {
    targetOrders: Math.min(10, 3 + dayNumber),
    targetBonus: 10_000 + (dayNumber - 1) * 5_000,
  };
}

export function getStreakBonus(nextStreak: number): number {
  return nextStreak >= 2 ? Math.min(nextStreak - 1, 5) * 1_000 : 0;
}

export function getMaxQueueSize(upgrades: UpgradeId[]): number {
  return upgrades.includes('wide_order_rack') ? 5 : 3;
}
