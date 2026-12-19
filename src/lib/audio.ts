let audioCtx: AudioContext | null = null;
let muted = false;

export function setMuted(next: boolean) {
  muted = next;
}

export function isMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function tone(freq: number, duration: number, type: OscillatorType = 'triangle', gainValue = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCardSound() {
  tone(320, 0.06, 'triangle', 0.07);
  tone(220, 0.08, 'sine', 0.04, 0.025);
}

export function playBetSound() {
  tone(440, 0.07, 'sine', 0.06);
  tone(554, 0.09, 'triangle', 0.05, 0.05);
}

export function playTrickWinSound() {
  tone(392, 0.12, 'triangle', 0.07, 0);
  tone(494, 0.12, 'triangle', 0.07, 0.08);
  tone(587, 0.18, 'triangle', 0.08, 0.16);
}

export function playMissionSound() {
  tone(262, 0.12, 'triangle', 0.07, 0);
  tone(330, 0.12, 'triangle', 0.07, 0.07);
  tone(523, 0.22, 'sine', 0.08, 0.14);
}

export function playPiliPenaltySound() {
  tone(240, 0.14, 'sawtooth', 0.045, 0);
  tone(180, 0.22, 'sawtooth', 0.045, 0.12);
}

export function playCheatAlertSound() {
  tone(660, 0.1, 'square', 0.035, 0);
  tone(520, 0.1, 'square', 0.035, 0.11);
}

export function playVictorySound() {
  tone(523, 0.14, 'triangle', 0.08, 0);
  tone(659, 0.14, 'triangle', 0.08, 0.11);
  tone(784, 0.18, 'triangle', 0.08, 0.22);
  tone(1047, 0.34, 'triangle', 0.09, 0.34);
}
