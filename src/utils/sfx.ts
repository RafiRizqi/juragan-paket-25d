export type SfxName = 'click' | 'pop' | 'bubble' | 'tape' | 'cash' | 'warn' | 'error';

const STORAGE_KEY = 'jp25d_muted';
let audioCtx: AudioContext | null = null;
let mutedState = typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === '1';

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function tone(ctx: AudioContext, freq: number, endFreq: number, dur: number, type: OscillatorType, gainVal: number, delay = 0): void {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.01);
}

function noiseBurst(ctx: AudioContext, dur: number, filterFreq: number, gainVal: number): void {
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainVal, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function getMuted(): boolean {
  return mutedState;
}

export function setMuted(muted: boolean): boolean {
  mutedState = muted;
  try {
    window.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return mutedState;
}

export function playSfx(name: SfxName): void {
  if (mutedState) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (name === 'click') tone(ctx, 520, 380, 0.055, 'triangle', 0.08);
    else if (name === 'pop') tone(ctx, 360, 680, 0.08, 'sine', 0.1);
    else if (name === 'bubble') {
      tone(ctx, 480, 760, 0.06, 'sine', 0.07, 0);
      tone(ctx, 640, 960, 0.07, 'sine', 0.07, 0.05);
    } else if (name === 'tape') noiseBurst(ctx, 0.14, 1800, 0.09);
    else if (name === 'cash') {
      tone(ctx, 784, 784, 0.09, 'triangle', 0.09, 0);
      tone(ctx, 1046, 1175, 0.16, 'triangle', 0.1, 0.08);
    } else if (name === 'warn') tone(ctx, 340, 260, 0.15, 'sawtooth', 0.055);
    else if (name === 'error') {
      tone(ctx, 240, 170, 0.12, 'square', 0.05, 0);
      tone(ctx, 190, 140, 0.14, 'square', 0.05, 0.1);
    }
  } catch {
    // Ignore Web Audio failures cleanly.
  }
}
