export type PackingStep =
  | 'IDLE'
  | 'SELECT_BOX'
  | 'INSERT_ITEMS'
  | 'WRAP_BUBBLE'
  | 'SEAL_TAPE'
  | 'PRINT_LABEL'
  | 'DISPATCHED';

export type BoxSize = 'S' | 'M' | 'L';
export type ItemSize = 1 | 2 | 3;
export type PrimitiveShape = 'box' | 'cylinder';
export type Vec3 = [number, number, number];
export type UpgradeId = 'thermal_printer_pro' | 'wide_order_rack' | 'wholesale_member';
export type GameOverReason = 'REPUTATION_ZERO' | 'BANKRUPT' | null;

export interface BoxSpec {
  size: BoxSize;
  label: string;
  capacity: number;
  cost: number;
  dimensions: Vec3;
  color: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  size: ItemSize;
  fragile: boolean;
  baseValue: number;
  shape: PrimitiveShape;
  dimensions: Vec3;
  color: string;
}

export interface OrderItem {
  instanceId: string;
  itemId: string;
  name: string;
  size: ItemSize;
  fragile: boolean;
  baseValue: number;
  shape: PrimitiveShape;
  dimensions: Vec3;
  color: string;
}

export interface Order {
  id: string;
  customerName: string;
  destination: string;
  items: OrderItem[];
  totalVolume: number;
  hasFragile: boolean;
  basePayout: number;
  pickupDeadlineMinutes: number;
  isExpress: boolean;
}

export interface MaterialStock {
  boxS: number;
  boxM: number;
  boxL: number;
  bubbleWrap: number;
  tapeAndLabel: number;
}

export type MaterialKey = keyof MaterialStock;

export interface WholesaleBundle {
  key: MaterialKey;
  label: string;
  quantity: number;
  retailUnitCost: number;
}

export interface UpgradeSpec {
  id: UpgradeId;
  name: string;
  cost: number;
  description: string;
}

export interface DispatchPenalty {
  code: 'OVERSIZED_BOX' | 'MISSING_BUBBLE_WRAP' | 'LATE_DELIVERY';
  label: string;
  moneyDeduction: number;
  reputationDeduction: number;
}

export interface DispatchResult {
  orderId: string;
  boxSize: BoxSize;
  recommendedBoxSize: BoxSize;
  basePayout: number;
  finalPayout: number;
  totalMaterialCost: number;
  netProfit: number;
  reputationDelta: number;
  penalties: DispatchPenalty[];
  dispatchedAt: number;
  isExpress: boolean;
  streakBonus: number;
  upgradeBonus: number;
}

export interface DispatchedPackage {
  id: string;
  orderId: string;
  boxSize: BoxSize;
  isBubbleWrapped: boolean;
  hasPenalty: boolean;
  dispatchedAt: number;
}

export interface GameFeedback {
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
}

export interface DailyStats {
  day: number;
  startBalance: number;
  startReputation: number;
  ordersCompleted: number;
  perfectOrders: number;
  lateOrders: number;
  grossRevenue: number;
  materialExpenses: number;
  lateFineExpenses: number;
  penaltyDeductions: number;
  targetOrders: number;
  targetBonus: number;
  targetMet: boolean;
  shopExpenses: number;
  streakBonuses: number;
}

export interface GameState {
  balance: number;
  reputation: number;
  materialStock: MaterialStock;
  step: PackingStep;
  orderSequence: number;
  orderQueue: Order[];
  activeOrder: Order | null;
  selectedBox: BoxSize | null;
  insertedItemIds: string[];
  isBubbleWrapped: boolean;
  isTapeSealed: boolean;
  currentOrderMaterialCost: number;
  dispatchedPackages: DispatchedPackage[];
  lastDispatchResult: DispatchResult | null;
  feedback: GameFeedback | null;
  dayNumber: number;
  currentTimeMinutes: number;
  isTimePaused: boolean;
  isDayEnded: boolean;
  dailyStats: DailyStats;
  perfectStreak: number;
  upgrades: UpgradeId[];
  gameOverReason: GameOverReason;
  isShopOpen: boolean;
  isHelpOpen: boolean;
  lastPickupTimestamp: number | null;
}

export interface GameActions {
  takeOrder: (orderId: string) => void;
  selectBox: (size: BoxSize) => void;
  changeBox: (newSize: BoxSize) => void;
  insertItem: (instanceId: string) => void;
  applyBubbleWrap: () => void;
  skipBubbleWrap: () => void;
  sealTape: () => void;
  printLabelAndDispatch: () => void;
  cancelActiveOrder: () => void;
  returnToIdle: () => void;
  restockMaterial: (key: MaterialKey, quantity: number) => void;
  buyWholesaleBundle: (key: MaterialKey) => void;
  buyUpgrade: (id: UpgradeId) => void;
  setShopOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  tickTime: (deltaMinutes?: number) => void;
  toggleTimePause: () => void;
  startNextDay: () => void;
  clearFeedback: () => void;
  resetGame: () => void;
}

export type GameStore = GameState & GameActions;
