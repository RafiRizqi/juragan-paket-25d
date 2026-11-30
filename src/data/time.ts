export const DAY_START_MINUTES = 8 * 60; // 08:00
export const DAY_END_MINUTES = 17 * 60; // 17:00
export const PICKUP_INTERVAL_MINUTES = 120;
export const PICKUP_TIMES = [600, 720, 840, 960, 1020] as const; // 10:00, 12:00, 14:00, 16:00, 17:00
export const TIME_MINUTES_PER_REAL_SECOND = 3;

export function formatGameTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function getNextPickupMinutes(currentMinutes: number): number {
  return PICKUP_TIMES.find((slot) => slot > currentMinutes) ?? DAY_END_MINUTES;
}

/** Assigns the upcoming pick-up slot, bumping to the next slot if < 35 in-game mins remain. */
export function assignOrderDeadline(currentMinutes: number): number {
  const nextIndex = PICKUP_TIMES.findIndex((slot) => slot > currentMinutes);
  if (nextIndex === -1) return DAY_END_MINUTES;
  const nextSlot = PICKUP_TIMES[nextIndex];
  if (nextSlot - currentMinutes < 35 && nextIndex + 1 < PICKUP_TIMES.length) {
    return PICKUP_TIMES[nextIndex + 1];
  }
  return nextSlot;
}
