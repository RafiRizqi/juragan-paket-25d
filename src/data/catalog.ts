import type {
  BoxSize,
  BoxSpec,
  CatalogItem,
  MaterialStock,
  Order,
  OrderItem,
} from '../types/game.types';
import { DAY_START_MINUTES, assignOrderDeadline, getNextPickupMinutes } from './time';

export const INITIAL_BALANCE = 100_000;
export const INITIAL_REPUTATION = 100;
export const ORDER_HANDLING_BONUS = 3_000;

export const MATERIAL_COSTS = {
  boxS: 1_500,
  boxM: 3_000,
  boxL: 5_000,
  bubbleWrap: 1_000,
  tapeAndLabel: 500,
} as const;

export const PENALTIES = {
  OVERSIZED_BOX_FEE: 3_000,
  MISSING_BUBBLE_PAYOUT_RATIO: 0.5,
  MISSING_BUBBLE_REPUTATION: -10,
  LATE_DELIVERY_FEE: 4_000,
  LATE_DELIVERY_REPUTATION: -8,
  CANCEL_ORDER_REPUTATION: -5,
  PERFECT_ORDER_REPUTATION: 2,
} as const;

export const INITIAL_MATERIAL_STOCK: MaterialStock = {
  boxS: 5,
  boxM: 5,
  boxL: 4,
  bubbleWrap: 6,
  tapeAndLabel: 8,
};

export const BOX_CATALOG: Record<BoxSize, BoxSpec> = {
  S: {
    size: 'S',
    label: 'Kardus S',
    capacity: 3,
    cost: MATERIAL_COSTS.boxS,
    dimensions: [0.9, 0.6, 0.9],
    color: '#d4a373',
  },
  M: {
    size: 'M',
    label: 'Kardus M',
    capacity: 6,
    cost: MATERIAL_COSTS.boxM,
    dimensions: [1.3, 0.85, 1.3],
    color: '#c68b59',
  },
  L: {
    size: 'L',
    label: 'Kardus L',
    capacity: 9,
    cost: MATERIAL_COSTS.boxL,
    dimensions: [1.75, 1.1, 1.75],
    color: '#a97142',
  },
};

export const BOX_SIZE_ORDER: Record<BoxSize, number> = {
  S: 1,
  M: 2,
  L: 3,
};

export const ITEM_CATALOG: CatalogItem[] = [
  {
    id: 'kaos-polos',
    name: 'Kaos Polos',
    size: 1,
    fragile: false,
    baseValue: 4_000,
    shape: 'box',
    dimensions: [0.35, 0.16, 0.3],
    color: '#3b82f6',
  },
  {
    id: 'parfum-kaca',
    name: 'Parfum Kaca',
    size: 1,
    fragile: true,
    baseValue: 6_000,
    shape: 'cylinder',
    dimensions: [0.2, 0.32, 0.2],
    color: '#ec4899',
  },
  {
    id: 'sepatu-sneakers',
    name: 'Sepatu Sneakers',
    size: 2,
    fragile: false,
    baseValue: 7_500,
    shape: 'box',
    dimensions: [0.48, 0.26, 0.34],
    color: '#10b981',
  },
  {
    id: 'mug-keramik',
    name: 'Mug Keramik',
    size: 2,
    fragile: true,
    baseValue: 9_000,
    shape: 'cylinder',
    dimensions: [0.28, 0.34, 0.28],
    color: '#f59e0b',
  },
  {
    id: 'bantal-tidur',
    name: 'Bantal Tidur',
    size: 3,
    fragile: false,
    baseValue: 10_000,
    shape: 'box',
    dimensions: [0.65, 0.28, 0.45],
    color: '#8b5cf6',
  },
  {
    id: 'monitor-mini',
    name: 'Monitor Mini',
    size: 3,
    fragile: true,
    baseValue: 13_500,
    shape: 'box',
    dimensions: [0.68, 0.46, 0.24],
    color: '#06b6d4',
  },
];

const CUSTOMER_NAMES = [
  'Budi Santoso',
  'Siti Rahma',
  'Andi Wijaya',
  'Dewi Lestari',
  'Rizky Pratama',
  'Nadia Putri',
];

const DESTINATIONS = [
  'Jakarta Selatan',
  'Bandung',
  'Surabaya',
  'Yogyakarta',
  'Semarang',
  'Medan',
];

/** Returns the smallest box size that fits the given total item volume. */
export function getRecommendedBoxSize(totalVolume: number): BoxSize {
  if (totalVolume <= BOX_CATALOG.S.capacity) return 'S';
  if (totalVolume <= BOX_CATALOG.M.capacity) return 'M';
  return 'L';
}

export function isBoxTooSmall(boxSize: BoxSize, totalVolume: number): boolean {
  return totalVolume > BOX_CATALOG[boxSize].capacity;
}

export function isBoxOversized(boxSize: BoxSize, totalVolume: number): boolean {
  const recommended = getRecommendedBoxSize(totalVolume);
  return BOX_SIZE_ORDER[boxSize] > BOX_SIZE_ORDER[recommended];
}

export function boxSizeToMaterialKey(size: BoxSize): 'boxS' | 'boxM' | 'boxL' {
  if (size === 'S') return 'boxS';
  if (size === 'M') return 'boxM';
  return 'boxL';
}

function pickRandom<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** Generates a random order containing 1 to 3 items from ITEM_CATALOG. */
export function generateOrder(sequenceNumber: number, currentMinutes = DAY_START_MINUTES, dayNumber = 1): Order {
  const itemCount = Math.floor(Math.random() * 3) + 1;
  const orderId = `RESI-${String(sequenceNumber).padStart(4, '0')}`;

  const items: OrderItem[] = Array.from({ length: itemCount }, (_, idx) => {
    const catalogItem = pickRandom(ITEM_CATALOG);
    return {
      instanceId: `${orderId}-item-${idx + 1}`,
      itemId: catalogItem.id,
      name: catalogItem.name,
      size: catalogItem.size,
      fragile: catalogItem.fragile,
      baseValue: catalogItem.baseValue,
      shape: catalogItem.shape,
      dimensions: catalogItem.dimensions,
      color: catalogItem.color,
    };
  });

  const totalVolume = items.reduce((sum, item) => sum + item.size, 0);
  const hasFragile = items.some((item) => item.fragile);
  const itemsValue = items.reduce((sum, item) => sum + item.baseValue, 0);
  const rawPayout = itemsValue + ORDER_HANDLING_BONUS;
  const isExpress = Math.random() < (dayNumber >= 2 ? 0.35 : 0.25);

  return {
    id: orderId,
    customerName: pickRandom(CUSTOMER_NAMES),
    destination: pickRandom(DESTINATIONS),
    items,
    totalVolume,
    hasFragile,
    isExpress,
    basePayout: isExpress ? Math.round((rawPayout * 1.5) / 500) * 500 : rawPayout,
    pickupDeadlineMinutes: isExpress ? getNextPickupMinutes(currentMinutes) : assignOrderDeadline(currentMinutes),
  };
}

export function generateInitialQueue(
  count = 3,
  startSeq = 1,
  currentMinutes = DAY_START_MINUTES,
  dayNumber = 1
): Order[] {
  return Array.from({ length: count }, (_, idx) => generateOrder(startSeq + idx, currentMinutes, dayNumber));
}
