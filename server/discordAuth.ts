import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

const DISCORD_AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';
const DISCORD_TOKEN_URL = 'https://discord.com/api/v10/oauth2/token';
const DISCORD_ME_URL = 'https://discord.com/api/v10/users/@me';
const DISCORD_SCOPE = 'identify';
const CALLBACK_PATH = '/api/auth/discord/callback';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;
const MAX_PROFILES = 10000;

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

const ALLOWED_FELTS = new Set(['emerald', 'crimson', 'ocean', 'obsidian', 'amethyst']);
const ALLOWED_CARD_BACKS = new Set(['classic', 'chili', 'gold', 'wave']);

export interface DiscordUserPublic {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface SyncedStats {
  gamesPlayed: number;
  wins: number;
  perfectBets: number;
  jokerWins: number;
  currentStreak: number;
  bestStreak: number;
}

export interface SyncedProfile {
  stats: SyncedStats;
  feltTheme: string;
  cardBack: string;
}

interface PendingStateEntry {
  nonceHash: string;
  expiresAt: number;
}

interface SessionEntry {
  user: DiscordUserPublic;
  accessToken: string; // Stored strictly server-side
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __piliOauthPendingStates?: Map<string, PendingStateEntry>;
  __piliOauthSessions?: Map<string, SessionEntry>;
  __piliDiscordProfiles?: Map<string, SyncedProfile>;
};

const pendingStates = (globalStore.__piliOauthPendingStates ??= new Map());
const sessions = (globalStore.__piliOauthSessions ??= new Map());
const discordProfiles = (globalStore.__piliDiscordProfiles ??= new Map());

function getAppUrl(): string {
  const raw =
    process.env['APP_URL'] ||
    process.env['RENDER_EXTERNAL_URL'] ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  return Boolean(originHeader && originHeader === getExpectedOrigin());
}

function getRedirectUri(): string {
  return `${getAppUrl()}${CALLBACK_PATH}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function createOAuthState(): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return false;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  return (
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf)
  );
}

function saveSession(sessionId: string, user: DiscordUserPublic, accessToken: string): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, { user, accessToken, expiresAt: now + SESSION_TTL_MS });
}

function getSession(sessionId: string | undefined): SessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

function deleteSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Connexion Discord refusée' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Connexion Discord réussie ! Cette fenêtre va se fermer automatiquement.'
    : 'Échec de la connexion Discord. Vous pouvez fermer cette fenêtre.';

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Connexion Discord — Pili-Pili</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #1c100c; color: #fbf6ec; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; text-align: center; padding: 24px; }
      p { max-width: 360px; line-height: 1.5; font-size: 14px; color: #e9dcc8; }
    </style>
  </head>
  <body>
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

function sanitizeCount(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(1_000_000, Math.floor(n));
}

function defaultProfile(): SyncedProfile {
  return {
    stats: {
      gamesPlayed: 0,
      wins: 0,
      perfectBets: 0,
      jokerWins: 0,
      currentStreak: 0,
      bestStreak: 0,
    },
    feltTheme: 'emerald',
    cardBack: 'classic',
  };
}

function buildDiscordAvatarUrl(id: string, avatarHash: string | null | undefined): string | null {
  if (!/^\d{10,25}$/.test(id)) return null;
  if (!avatarHash || !/^[a-zA-Z0-9_]{2,64}$/.test(avatarHash)) return null;
  const ext = avatarHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/avatars/${id}/${avatarHash}.${ext}?size=128`;
}

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: CALLBACK_PATH,
};

export function registerDiscordAuthRoutes(app: Express): void {
  // 1. Return Discord authorization URL and bind CSRF state nonce cookie
  app.get('/api/auth/url', (_req: Request, res: Response) => {
    const clientId = process.env['DISCORD_CLIENT_ID'];
    if (!clientId) {
      res.status(500).json({ error: 'DISCORD_CLIENT_ID non configuré.' });
      return;
    }

    const { state, nonce } = createOAuthState();
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_BASE,
      maxAge: STATE_TTL_MS,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri(),
      response_type: 'code',
      scope: DISCORD_SCOPE,
      state,
    });

    res.json({ url: `${DISCORD_AUTHORIZE_URL}?${params.toString()}` });
  });

  // 2. OAuth callback handler (registered with and without trailing slash)
  app.get([CALLBACK_PATH, `${CALLBACK_PATH}/`], async (req: Request, res: Response) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

    if (error || !code || !consumeOAuthState(state, stateNonce)) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, error || 'Validation de sécurité expirée ou invalide.'));
      return;
    }

    const clientId = process.env['DISCORD_CLIENT_ID'];
    const clientSecret = process.env['DISCORD_CLIENT_SECRET'];
    if (!clientId || !clientSecret) {
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Identifiants Discord manquants sur le serveur.'));
      return;
    }

    try {
      const tokenResp = await fetch(DISCORD_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: getRedirectUri(),
        }),
      });

      const tokenData = (await tokenResp.json()) as { access_token?: string; error?: string };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error || 'Token exchange failed');
      }

      const meResp = await fetch(DISCORD_ME_URL, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json',
        },
      });
      if (!meResp.ok) {
        throw new Error('Failed to fetch Discord user profile');
      }

      const me = (await meResp.json()) as {
        id?: string;
        username?: string;
        global_name?: string | null;
        avatar?: string | null;
      };

      if (!me.id || !me.username) {
        throw new Error('Incomplete Discord user payload');
      }

      const user: DiscordUserPublic = {
        id: me.id,
        username: me.username,
        displayName: (me.global_name && me.global_name.trim()) || me.username,
        avatarUrl: buildDiscordAvatarUrl(me.id, me.avatar),
      };

      const sessionId = crypto.randomBytes(32).toString('hex');
      saveSession(sessionId, user, tokenData.access_token);
      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_COOKIE_OPTIONS,
        maxAge: SESSION_TTL_MS,
      });

      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('Discord OAuth callback error:', err instanceof Error ? err.message : 'unknown');
      // Never return 502/503/504 from callback (proxy replaces with warmup.html)
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Échec de l’échange Discord.'));
    }
  });

  // 3. Check current authenticated Discord session & synced profile
  app.get('/api/auth/status', (req: Request, res: Response) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.json({ connected: false, user: null, profile: null });
      return;
    }
    const profile = discordProfiles.get(session.user.id) ?? defaultProfile();
    res.json({ connected: true, user: session.user, profile });
  });

  // 4. Sync profile stats & cosmetic preferences for authenticated Discord user
  app.post('/api/profile/sync', (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Origine refusée.' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Non connecté.' });
      return;
    }

    const body = req.body as Partial<SyncedProfile> | undefined;
    const existing = discordProfiles.get(session.user.id) ?? defaultProfile();
    const incomingStats = body?.stats;

    const mergedStats: SyncedStats = {
      gamesPlayed: Math.max(existing.stats.gamesPlayed, sanitizeCount(incomingStats?.gamesPlayed)),
      wins: Math.max(existing.stats.wins, sanitizeCount(incomingStats?.wins)),
      perfectBets: Math.max(existing.stats.perfectBets, sanitizeCount(incomingStats?.perfectBets)),
      jokerWins: Math.max(existing.stats.jokerWins, sanitizeCount(incomingStats?.jokerWins)),
      currentStreak: sanitizeCount(incomingStats?.currentStreak ?? existing.stats.currentStreak),
      bestStreak: Math.max(existing.stats.bestStreak, sanitizeCount(incomingStats?.bestStreak)),
    };

    const feltTheme =
      typeof body?.feltTheme === 'string' && ALLOWED_FELTS.has(body.feltTheme)
        ? body.feltTheme
        : existing.feltTheme;
    const cardBack =
      typeof body?.cardBack === 'string' && ALLOWED_CARD_BACKS.has(body.cardBack)
        ? body.cardBack
        : existing.cardBack;

    if (!discordProfiles.has(session.user.id) && discordProfiles.size >= MAX_PROFILES) {
      const oldestKey = discordProfiles.keys().next().value;
      if (oldestKey) discordProfiles.delete(oldestKey);
    }

    const next: SyncedProfile = { stats: mergedStats, feltTheme, cardBack };
    discordProfiles.set(session.user.id, next);
    res.json({ ok: true, profile: next });
  });

  // 5. Logout (CSRF origin-checked)
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Origine refusée.' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    deleteSession(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.json({ ok: true });
  });
}
