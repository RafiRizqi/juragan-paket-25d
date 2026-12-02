export const DAY_START_MINUTES = 8 * 60; // 08:00
export const DAY_END_MINUTES = 17 * 60; // 17:00
export const PICKUP_INTERVAL_MINUTES = 120;
export const PICKUP_TIMES = [600, 720, 840, 960, 1020] as const; // 10:00, 12:00, 14:00, 16:00, 17:00
export const TIME_MINUTES_PER_REAL_SECOND = 3;

export interface DaylightPalette {
  bgColor: string;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  windowColor: string;
  windowEmissive: string;
  patchOffsetX: number;
  patchOpacity: number;
}

export function formatGameTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function getNextPickupMinutes(currentMinutes: number): number {
  return PICKUP_TIMES.find((slot) => slot > currentMinutes) ?? DAY_END_MINUTES;
}

/** Assigns the upcoming pick-up slot, enforcing >= 25m buffer for express and >= 45m for standard orders. */
export function assignOrderDeadline(currentMinutes: number, isExpress = false): number {
  const minBuffer = isExpress ? 25 : 45;
  const nextIndex = PICKUP_TIMES.findIndex((slot) => slot > currentMinutes);
  if (nextIndex === -1) return DAY_END_MINUTES;
  const nextSlot = PICKUP_TIMES[nextIndex];
  if (nextSlot - currentMinutes < minBuffer && nextIndex + 1 < PICKUP_TIMES.length) {
    return PICKUP_TIMES[nextIndex + 1];
  }
  return nextSlot;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerpNum((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerpNum((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerpNum(a & 255, b & 255, t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

/** Smoothly interpolates room lighting & colors across morning (08:00), noon (12:30), and sunset (17:00). */
export function getDaylightPalette(minutes: number): DaylightPalette {
  const progress = Math.max(0, Math.min(1, (minutes - DAY_START_MINUTES) / (DAY_END_MINUTES - DAY_START_MINUTES)));
  const morning = progress < 0.5;
  const t = morning ? progress * 2 : (progress - 0.5) * 2;

  const [bgA, bgB] = morning ? ['#dce8f5', '#ebe5dc'] : ['#ebe5dc', '#e4cbb8'];
  const [sunA, sunB] = morning ? ['#fff1d6', '#ffe9c4'] : ['#ffe9c4', '#ffb870'];
  const [winA, winB] = morning ? ['#fef9c3', '#fef08a'] : ['#fef08a', '#fdba74'];
  const [posA, posB]: [[number, number, number], [number, number, number]] = morning
    ? [[-11, 10, 6], [-8, 14, 4]]
    : [[-8, 14, 4], [-11, 7.5, 2]];

  return {
    bgColor: lerpHex(bgA, bgB, t),
    sunColor: lerpHex(sunA, sunB, t),
    sunIntensity: morning ? lerpNum(1.35, 1.6, t) : lerpNum(1.6, 1.3, t),
    sunPosition: [lerpNum(posA[0], posB[0], t), lerpNum(posA[1], posB[1], t), lerpNum(posA[2], posB[2], t)],
    windowColor: lerpHex(winA, winB, t),
    windowEmissive: lerpHex(winA, winB, t),
    patchOffsetX: morning ? lerpNum(-2.4, -2.0, t) : lerpNum(-2.0, -1.65, t),
    patchOpacity: morning ? lerpNum(0.15, 0.2, t) : lerpNum(0.2, 0.24, t),
  };
}
