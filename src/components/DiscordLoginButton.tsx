import React, { useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import {
  isTrustedOAuthOrigin,
  logoutDiscord,
  requestDiscordAuthUrl,
  type DiscordUser,
} from '../lib/discordAuth';

const DiscordGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

interface DiscordLoginButtonProps {
  user: DiscordUser | null;
  onAuthChanged: () => void;
  compact?: boolean;
}

export const DiscordLoginButton: React.FC<DiscordLoginButtonProps> = ({
  user,
  onAuthChanged,
  compact = false,
}) => {
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const onAuthChangedRef = useRef(onAuthChanged);
  onAuthChangedRef.current = onAuthChanged;

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(null);
        onAuthChangedRef.current();
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(data.error || 'Connexion Discord refusée.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      stopPolling();
    };
  }, []);

  const handleConnect = async () => {
    setError(null);
    setConnecting(true);
    try {
      const url = await requestDiscordAuthUrl();
      const popup = window.open(url, 'discord_oauth', 'width=520,height=720');
      if (!popup) {
        setConnecting(false);
        setError('Popup bloquée — autorisez les fenêtres pop-up pour vous connecter.');
        return;
      }
      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(() => {
        if (!popupRef.current || popupRef.current.closed) {
          stopPolling();
          popupRef.current = null;
          setConnecting(false);
          onAuthChangedRef.current();
        }
      }, 600);
    } catch (err) {
      setConnecting(false);
      setError(err instanceof Error ? err.message : 'Erreur de connexion Discord.');
    }
  };

  const handleLogout = async () => {
    setError(null);
    try {
      await logoutDiscord();
    } catch {
      // ignore
    }
    onAuthChangedRef.current();
  };

  if (user) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#5865F2]/20 border border-[#5865F2]/45 text-xs text-[#e0e7ff] min-w-0">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="w-5 h-5 rounded-full shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <DiscordGlyph className="w-4 h-4 text-[#818cf8] shrink-0" />
          )}
          <span className="font-semibold truncate max-w-[120px]">{user.displayName}</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-[#d8c8b0] hover:text-[#fca5a5] hover:bg-[#dc2626]/20 transition-colors cursor-pointer"
          title="Déconnecter Discord"
          aria-label="Déconnecter Discord"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleConnect}
        disabled={connecting}
        className={`flex items-center justify-center gap-2 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] disabled:opacity-60 text-white font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-3 py-1.5 text-xs' : 'w-full px-4 py-2.5 text-sm'
        }`}
      >
        <DiscordGlyph className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>{connecting ? 'Connexion…' : 'Connexion Discord'}</span>
      </button>
      {error && (
        <p className="text-[11px] text-[#fca5a5] leading-snug">{error}</p>
      )}
    </div>
  );
};
