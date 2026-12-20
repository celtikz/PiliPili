import React, { useEffect, useRef, useState } from 'react';
import { Bell, SlidersHorizontal, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  getAudioSettings,
  playCardSound,
  playTurnBellSound,
  subscribeAudioSettings,
  updateAudioSettings,
  type AudioSettings,
} from '../lib/audio';

export const AudioSettingsMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [audio, setAudio] = useState<AudioSettings>(() => getAudioSettings());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => subscribeAudioSettings(setAudio), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const effectiveMuted = audio.muted || audio.masterVolume <= 0.001;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 p-1.5 rounded-lg transition-colors cursor-pointer ${
          open
            ? 'bg-[#3e261d] text-[#f5c419]'
            : 'text-[#d8c8b0] hover:text-[#fbf6ec] hover:bg-white/10'
        }`}
        aria-label="Réglages sonores"
        aria-expanded={open}
        title="Volume et effets sonores"
      >
        {effectiveMuted ? <VolumeX className="w-4 h-4 text-[#fca5a5]" /> : <Volume2 className="w-4 h-4" />}
        <SlidersHorizontal className="w-3 h-3 opacity-75 hidden sm:inline" />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#f5d6a5]/25 bg-[rgba(26,14,10,0.96)] shadow-[0_18px_42px_rgba(0,0,0,0.72)] p-4 z-50 space-y-4 animate-fade-up"
          role="dialog"
          aria-label="Menu des volumes"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm text-[#fbf6ec]">Ambiance sonore</span>
            <button
              type="button"
              onClick={() => updateAudioSettings({ muted: !audio.muted })}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                audio.muted
                  ? 'bg-[#dc2626]/25 border-[#f87171]/60 text-[#fecaca]'
                  : 'bg-[#188a65]/25 border-[#34d399]/50 text-[#a7f3d0]'
              }`}
            >
              {audio.muted ? 'Muet' : 'Actif'}
            </button>
          </div>

          <div className="space-y-3">
            <VolumeSlider
              label="Volume général"
              icon={<Volume2 className="w-3.5 h-3.5 text-[#f5c419]" />}
              value={audio.masterVolume}
              disabled={audio.muted}
              onChange={(v) => updateAudioSettings({ masterVolume: v, muted: v === 0 ? true : false })}
            />
            <VolumeSlider
              label="Effets de table"
              icon={<Sparkles className="w-3.5 h-3.5 text-[#34d399]" />}
              value={audio.sfxVolume}
              disabled={audio.muted}
              onChange={(v) => updateAudioSettings({ sfxVolume: v })}
            />
            <VolumeSlider
              label="Tour & chrono"
              icon={<Bell className="w-3.5 h-3.5 text-[#fbbf24]" />}
              value={audio.alertVolume}
              disabled={audio.muted}
              onChange={(v) => updateAudioSettings({ alertVolume: v })}
            />
          </div>

          <div className="flex gap-2 pt-2 border-t border-[#f5d6a5]/12">
            <button
              type="button"
              onClick={() => {
                if (audio.muted) updateAudioSettings({ muted: false });
                playCardSound();
              }}
              className="flex-1 py-1.5 rounded-lg bg-[#352019] hover:bg-[#442a20] border border-[#f5d6a5]/15 text-[11px] font-semibold text-[#fbf6ec] transition-colors cursor-pointer"
            >
              Tester carte
            </button>
            <button
              type="button"
              onClick={() => {
                if (audio.muted) updateAudioSettings({ muted: false });
                playTurnBellSound();
              }}
              className="flex-1 py-1.5 rounded-lg bg-[#352019] hover:bg-[#442a20] border border-[#f5d6a5]/15 text-[11px] font-semibold text-[#f5c419] transition-colors cursor-pointer"
            >
              Tester cloche
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const VolumeSlider: React.FC<{
  label: string;
  icon: React.ReactNode;
  value: number;
  disabled: boolean;
  onChange: (next: number) => void;
}> = ({ label, icon, value, disabled, onChange }) => {
  const pct = Math.round(value * 100);
  return (
    <label className={`block space-y-1.5 ${disabled ? 'opacity-45' : ''}`}>
      <div className="flex items-center justify-between text-[11px]">
        <span className="flex items-center gap-1.5 text-[#e9dcc8] font-medium">
          {icon}
          {label}
        </span>
        <span className="font-mono tabular-nums text-[#f5c419]">{pct}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full h-1.5 rounded-full bg-[#3a2219] accent-[#f5c419] cursor-pointer disabled:cursor-not-allowed"
      />
    </label>
  );
};
