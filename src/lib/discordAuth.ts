import type { CardBackId, FeltThemeId, PlayerProfile, PlayerStats } from './profile';

export interface DiscordUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface DiscordAuthStatus {
  connected: boolean;
  user: DiscordUser | null;
  profile: {
    stats: PlayerStats;
    feltTheme: FeltThemeId;
    cardBack: CardBackId;
  } | null;
}

export async function fetchDiscordStatus(): Promise<DiscordAuthStatus> {
  try {
    const resp = await fetch('/api/auth/status', { credentials: 'include' });
    if (!resp.ok) return { connected: false, user: null, profile: null };
    return (await resp.json()) as DiscordAuthStatus;
  } catch {
    return { connected: false, user: null, profile: null };
  }
}

export async function requestDiscordAuthUrl(): Promise<string> {
  const resp = await fetch('/api/auth/url', { credentials: 'include' });
  const data = (await resp.json()) as { url?: string; error?: string };
  if (!resp.ok || !data.url) {
    throw new Error(data.error || 'Impossible de lancer la connexion Discord.');
  }
  return data.url;
}

export async function logoutDiscord(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function syncDiscordProfile(profile: PlayerProfile): Promise<PlayerProfile | null> {
  try {
    const resp = await fetch('/api/profile/sync', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { profile?: PlayerProfile };
    return data.profile ?? null;
  } catch {
    return null;
  }
}

export function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}
