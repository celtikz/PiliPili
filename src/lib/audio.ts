export interface AudioSettings {
  muted: boolean;
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  alertVolume: number; // 0..1
}

type AudioCategory = 'sfx' | 'alert';

const STORAGE_KEY = 'pilipili_audio_v1';

const DEFAULT_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 0.8,
  sfxVolume: 0.85,
  alertVolume: 0.75,
};

function clamp01(v: number, fallback: number): number {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
}

function loadSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: Boolean(parsed.muted),
      masterVolume: clamp01(Number(parsed.masterVolume), DEFAULT_SETTINGS.masterVolume),
      sfxVolume: clamp01(Number(parsed.sfxVolume), DEFAULT_SETTINGS.sfxVolume),
      alertVolume: clamp01(Number(parsed.alertVolume), DEFAULT_SETTINGS.alertVolume),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

let audioCtx: AudioContext | null = null;
let settings: AudioSettings = loadSettings();
const listeners = new Set<(next: AudioSettings) => void>();

function persistAndNotify() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
  const snapshot = { ...settings };
  for (const fn of listeners) fn(snapshot);
}

export function getAudioSettings(): AudioSettings {
  return { ...settings };
}

export function updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
  settings = {
    muted: patch.muted !== undefined ? Boolean(patch.muted) : settings.muted,
    masterVolume:
      patch.masterVolume !== undefined
        ? clamp01(patch.masterVolume, settings.masterVolume)
        : settings.masterVolume,
    sfxVolume:
      patch.sfxVolume !== undefined
        ? clamp01(patch.sfxVolume, settings.sfxVolume)
        : settings.sfxVolume,
    alertVolume:
      patch.alertVolume !== undefined
        ? clamp01(patch.alertVolume, settings.alertVolume)
        : settings.alertVolume,
  };
  persistAndNotify();
  return { ...settings };
}

export function subscribeAudioSettings(fn: (next: AudioSettings) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function setMuted(next: boolean) {
  updateAudioSettings({ muted: next });
}

export function isMuted(): boolean {
  return settings.muted;
}

function getCtx(): AudioContext | null {
  if (settings.muted || settings.masterVolume <= 0.001 || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainValue = 0.08,
  delay = 0,
  category: AudioCategory = 'sfx',
) {
  const ctx = getCtx();
  if (!ctx) return;
  const catVol = category === 'alert' ? settings.alertVolume : settings.sfxVolume;
  const finalGain = gainValue * settings.masterVolume * catVol;
  if (finalGain <= 0.0005) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(finalGain, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.025);
}

export function playCardSound() {
  tone(320, 0.06, 'triangle', 0.09, 0, 'sfx');
  tone(220, 0.08, 'sine', 0.055, 0.025, 'sfx');
}

export function playBetSound() {
  tone(440, 0.07, 'sine', 0.08, 0, 'sfx');
  tone(554, 0.09, 'triangle', 0.065, 0.05, 'sfx');
}

export function playTrickWinSound() {
  tone(392, 0.12, 'triangle', 0.085, 0, 'sfx');
  tone(494, 0.12, 'triangle', 0.085, 0.08, 'sfx');
  tone(587, 0.18, 'triangle', 0.095, 0.16, 'sfx');
}

export function playMissionSound() {
  tone(262, 0.12, 'triangle', 0.085, 0, 'sfx');
  tone(330, 0.12, 'triangle', 0.085, 0.07, 'sfx');
  tone(523, 0.22, 'sine', 0.095, 0.14, 'sfx');
}

export function playPiliPenaltySound() {
  tone(240, 0.14, 'sawtooth', 0.055, 0, 'sfx');
  tone(175, 0.24, 'sawtooth', 0.055, 0.12, 'sfx');
}

export function playCheatAlertSound() {
  tone(660, 0.1, 'square', 0.045, 0, 'alert');
  tone(520, 0.1, 'square', 0.045, 0.11, 'alert');
}

export function playTurnBellSound() {
  tone(880, 0.16, 'sine', 0.065, 0, 'alert');
  tone(1318, 0.24, 'sine', 0.04, 0.04, 'alert');
}

export function playTickSound(urgent = false) {
  tone(urgent ? 980 : 720, 0.055, 'triangle', urgent ? 0.075 : 0.045, 0, 'alert');
}

export function playVictorySound() {
  tone(523, 0.14, 'triangle', 0.095, 0, 'sfx');
  tone(659, 0.14, 'triangle', 0.095, 0.11, 'sfx');
  tone(784, 0.18, 'triangle', 0.095, 0.22, 'sfx');
  tone(1047, 0.34, 'triangle', 0.11, 0.34, 'sfx');
}

export function playMissionIntroSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const finalGain = 0.08 * settings.masterVolume * settings.sfxVolume;
  if (finalGain <= 0.0005) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.55);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(finalGain * 0.5, now + 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.75);
}

export function playMissionSlamSound() {
  tone(130, 0.18, 'sine', 0.12, 0, 'sfx');
  tone(523, 0.14, 'triangle', 0.08, 0.01, 'sfx');
  tone(784, 0.24, 'triangle', 0.06, 0.06, 'sfx');
}
