import express from 'express';
import cookieParser from 'cookie-parser';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import type { ClientMessage, ServerMessage } from './shared/types.js';
import { PiliPiliEngine } from './server/gameEngine.js';
import { registerDiscordAuthRoutes } from './server/discordAuth.js';

interface SocketMeta {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
}

const PORT = Number(process.env.PORT ?? 3000);
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = express();
  // Trust upstream reverse proxy so Secure + SameSite=None cookies work over HTTPS termination
  app.set('trust proxy', 1);
  app.use(express.json());
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  registerDiscordAuthRoutes(app);

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Set<SocketMeta>();

  const engine = new PiliPiliEngine((roomCode) => {
    for (const meta of clients) {
      if (meta.roomCode === roomCode && meta.playerId && meta.ws.readyState === WebSocket.OPEN) {
        const state = engine.getStateForPlayer(roomCode, meta.playerId);
        if (state) {
          send(meta.ws, { type: 'room:state', state });
        }
      }
    }
  });

  function send(ws: WebSocket, msg: ServerMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  wss.on('connection', (ws) => {
    const meta: SocketMeta = { ws, roomCode: null, playerId: null };
    clients.add(meta);

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        send(ws, { type: 'room:error', message: 'Message invalide.' });
        return;
      }

      try {
        switch (msg.type) {
          case 'ping':
            send(ws, { type: 'pong' });
            break;

          case 'room:create': {
            const { room, playerId } = engine.createRoom(msg.name, msg.sessionToken);
            meta.roomCode = room.code;
            meta.playerId = playerId;
            const state = engine.getStateForPlayer(room.code, playerId);
            if (state) send(ws, { type: 'room:state', state });
            break;
          }

          case 'room:join': {
            const { room, playerId } = engine.joinRoom(msg.code, msg.name, msg.sessionToken);
            meta.roomCode = room.code;
            meta.playerId = playerId;
            const state = engine.getStateForPlayer(room.code, playerId);
            if (state) send(ws, { type: 'room:state', state });
            break;
          }

          case 'room:rejoin': {
            const { room, playerId } = engine.rejoinRoom(msg.code, msg.sessionToken);
            meta.roomCode = room.code;
            meta.playerId = playerId;
            const state = engine.getStateForPlayer(room.code, playerId);
            if (state) send(ws, { type: 'room:state', state });
            break;
          }

          case 'room:leave': {
            if (meta.roomCode && meta.playerId) {
              engine.leaveRoom(meta.roomCode, meta.playerId);
              meta.roomCode = null;
              meta.playerId = null;
            }
            send(ws, { type: 'room:left' });
            break;
          }

          case 'room:updateSettings': {
            if (meta.roomCode && meta.playerId) {
              engine.updateSettings(meta.roomCode, meta.playerId, msg.settings);
            }
            break;
          }

          case 'room:updateHat': {
            if (meta.roomCode && meta.playerId) {
              engine.updateHat(meta.roomCode, meta.playerId, msg.hat);
            }
            break;
          }

          case 'room:updateColor': {
            if (meta.roomCode && meta.playerId) {
              engine.updateColor(meta.roomCode, meta.playerId, msg.color);
            }
            break;
          }

          case 'room:addBot': {
            if (meta.roomCode && meta.playerId) {
              engine.addBot(meta.roomCode, meta.playerId, msg.difficulty);
            }
            break;
          }

          case 'room:removePlayer': {
            if (meta.roomCode && meta.playerId) {
              engine.removePlayer(meta.roomCode, meta.playerId, msg.playerId);
            }
            break;
          }

          case 'room:startGame': {
            if (meta.roomCode && meta.playerId) {
              engine.startGame(meta.roomCode, meta.playerId);
            }
            break;
          }

          case 'game:continueFromMission': {
            if (meta.roomCode && meta.playerId) {
              engine.continueFromMission(meta.roomCode, meta.playerId);
            }
            break;
          }

          case 'game:placeBet': {
            if (meta.roomCode && meta.playerId) {
              engine.placeBet(meta.roomCode, meta.playerId, msg.bet);
            }
            break;
          }

          case 'game:pickMysteryCard': {
            if (meta.roomCode && meta.playerId) {
              engine.pickMysteryCard(meta.roomCode, meta.playerId, msg.cardId);
            }
            break;
          }

          case 'game:adjustBet': {
            if (meta.roomCode && meta.playerId) {
              engine.adjustBet(meta.roomCode, meta.playerId, msg.targetPlayerId, msg.delta);
            }
            break;
          }

          case 'game:passOneCard': {
            if (meta.roomCode && meta.playerId) {
              engine.passOneCard(meta.roomCode, meta.playerId, msg.cardId);
            }
            break;
          }

          case 'game:playCard': {
            if (meta.roomCode && meta.playerId) {
              engine.playCard(meta.roomCode, meta.playerId, msg.cardId, msg.jokerValue);
            }
            break;
          }

          case 'game:giftPili': {
            if (meta.roomCode && meta.playerId) {
              engine.giftPili(meta.roomCode, meta.playerId, msg.targetPlayerId);
            }
            break;
          }

          case 'game:swapPilis': {
            if (meta.roomCode && meta.playerId) {
              engine.swapPilis(meta.roomCode, meta.playerId, msg.targetPlayerId);
            }
            break;
          }

          case 'game:cheatAttempt': {
            if (meta.roomCode && meta.playerId) {
              engine.cheatAttempt(meta.roomCode, meta.playerId);
            }
            break;
          }

          case 'game:cheatAccuse': {
            if (meta.roomCode && meta.playerId) {
              engine.cheatAccuse(meta.roomCode, meta.playerId, msg.cheaterId);
            }
            break;
          }

          case 'game:nextRound': {
            if (meta.roomCode && meta.playerId) {
              engine.nextRound(meta.roomCode, meta.playerId);
            }
            break;
          }

          case 'game:rematch': {
            if (meta.roomCode && meta.playerId) {
              engine.rematch(meta.roomCode, meta.playerId);
            }
            break;
          }

          case 'game:backToLobby': {
            if (meta.roomCode && meta.playerId) {
              engine.backToLobby(meta.roomCode, meta.playerId);
            }
            break;
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Action refusée.';
        send(ws, { type: 'room:error', message });
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      if (meta.roomCode && meta.playerId) {
        engine.disconnectPlayer(meta.roomCode, meta.playerId);
      }
    });
  });

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Pili-Pili server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
