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
}

export interface MaterialStock {
  boxS: number;
  boxM: number;
  boxL: number;
  bubbleWrap: number;
  tapeAndLabel: number;
}

export type MaterialKey = keyof MaterialStock;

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
  returnToIdle: () => void;
  restockMaterial: (key: MaterialKey, quantity: number) => void;
  tickTime: (deltaMinutes?: number) => void;
  toggleTimePause: () => void;
  startNextDay: () => void;
  clearFeedback: () => void;
  resetGame: () => void;
}

export type GameStore = GameState & GameActions;
