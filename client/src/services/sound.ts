import { useUiStore } from '../stores/uiStore';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!useUiStore.getState().soundEnabled) return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export const sound = {
  click: () => {
    playTone(540, 0.045, 'triangle', 0.04);
  },
  diceRoll: () => {
    // 4 quick wooden clacks
    [0, 0.07, 0.15, 0.24].forEach((delay, idx) => {
      playTone(220 + idx * 45, 0.05, 'triangle', 0.06, delay);
    });
  },
  diceLand: () => {
    playTone(165, 0.09, 'sine', 0.09, 0);
    playTone(320, 0.06, 'triangle', 0.05, 0.03);
  },
  tokenStep: () => {
    playTone(460, 0.04, 'sine', 0.045);
  },
  purchase: () => {
    playTone(523.25, 0.12, 'triangle', 0.07, 0);
    playTone(659.25, 0.14, 'triangle', 0.07, 0.08);
    playTone(783.99, 0.2, 'triangle', 0.07, 0.16);
  },
  cash: () => {
    playTone(880, 0.09, 'sine', 0.06, 0);
    playTone(1174.66, 0.14, 'sine', 0.06, 0.07);
  },
  victory: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      playTone(freq, 0.25, 'triangle', 0.08, idx * 0.1);
    });
  },
};
