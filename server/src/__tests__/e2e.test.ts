import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { io as ioClient, Socket } from 'socket.io-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../..');

const TEST_PG_PORT = 5499;
const TEST_DB_URL = `postgresql://postgres:postgres@127.0.0.1:${TEST_PG_PORT}/postgres?schema=public&sslmode=disable&connection_limit=1`;

function runAsyncCommand(
  cmd: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, env, shell: true, stdio: 'pipe' });
    let stderr = '';
    child.stderr?.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with ${code}: ${stderr}`));
    });
  });
}

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DB_URL;
process.env.DIRECT_URL = TEST_DB_URL;
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.CLIENT_URL = '*';

let pgliteDb: PGlite;
let pgSocketServer: PGLiteSocketServer;
let appClose: () => Promise<void>;
let baseUrl = '';
const activeSockets: Socket[] = [];

function waitForEvent<T = any>(socket: Socket, event: string, timeoutMs = 5000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for socket event "${event}"`));
    }, timeoutMs);
    const handler = (data: T) => {
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(data);
    };
    socket.on(event, handler);
  });
}

describe('MetroVault Full-Stack Multiplayer E2E', () => {
  before(async () => {
    pgliteDb = new PGlite();
    await pgliteDb.waitReady;

    pgSocketServer = new PGLiteSocketServer({
      db: pgliteDb,
      port: TEST_PG_PORT,
      host: '127.0.0.1',
    });
    await pgSocketServer.start();

    await runAsyncCommand(
      'npx',
      ['prisma', 'db', 'push', '--skip-generate', '--schema=prisma/schema.prisma'],
      rootDir,
      { ...process.env, DATABASE_URL: TEST_DB_URL, DIRECT_URL: TEST_DB_URL }
    );

    const { seedDatabase } = await import('../../../prisma/seed.js');
    const { prisma } = await import('../config/prisma.js');
    await seedDatabase(prisma);

    const { createServerApp } = await import('../app.js');
    const srv = createServerApp({ corsOrigin: '*' });
    appClose = srv.close;

    await new Promise<void>((resolve) => {
      srv.server.listen(0, '127.0.0.1', () => {
        const addr = srv.server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    for (const s of activeSockets) {
      try {
        s.disconnect();
      } catch {
        // ignore
      }
    }
    await new Promise((r) => setTimeout(r, 150));
    const { prisma } = await import('../config/prisma.js');
    if (appClose) await appClose();
    await prisma.$disconnect();
    if (pgSocketServer) await pgSocketServer.stop();
    if (pgliteDb) await pgliteDb.close();
  });

  it('runs a complete 2-player multiplayer session over HTTP + Socket.IO + PostgreSQL', async () => {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string; db: string };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.db, 'connected');

    // 2. Guest auth (Alice) & Registered auth (Bob)
    const aliceAuthRes = await fetch(`${baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Alice', avatar: '🦊' }),
    });
    assert.equal(aliceAuthRes.status, 200);
    const aliceAuth = (await aliceAuthRes.json()) as { token: string; user: { id: string } };

    const bobAuthRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bob@example.com',
        password: 'password123',
        displayName: 'Bob',
        avatar: '🦁',
      }),
    });
    assert.equal(bobAuthRes.status, 201);
    const bobAuth = (await bobAuthRes.json()) as { token: string; user: { id: string } };

    // 3. Alice creates a private room
    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aliceAuth.token}`,
      },
      body: JSON.stringify({
        playerName: 'Alice',
        avatar: '🦊',
        token: 'crown',
        tokenColor: '#8B70E8',
        settings: {
          isPrivate: true,
          randomizeOrder: false,
          startingCash: 2000,
          auctionEnabled: true,
        },
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      room: { code: string; settings: { startingCash: number } };
      playerId: string;
    };
    const roomCode = created.room.code;
    assert.equal(roomCode.length, 6);
    assert.equal(created.room.settings.startingCash, 2000);

    // 4. Bob joins via room code
    const joinRes = await fetch(`${baseUrl}/api/rooms/${roomCode}/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bobAuth.token}`,
      },
      body: JSON.stringify({
        playerName: 'Bob',
        avatar: '🦁',
        token: 'rocket',
        tokenColor: '#39C982',
      }),
    });
    assert.equal(joinRes.status, 200);
    const joined = (await joinRes.json()) as {
      room: { players: Array<{ id: string }> };
      playerId: string;
    };
    assert.equal(joined.room.players.length, 2);

    // 5. Connect Socket.IO clients
    const aliceSocket = ioClient(baseUrl, {
      auth: { token: aliceAuth.token },
      transports: ['websocket'],
    });
    const bobSocket = ioClient(baseUrl, {
      auth: { token: bobAuth.token },
      transports: ['websocket'],
    });
    activeSockets.push(aliceSocket, bobSocket);

    await Promise.all([
      waitForEvent(aliceSocket, 'connect'),
      waitForEvent(bobSocket, 'connect'),
    ]);

    const aliceRoomProm = waitForEvent(aliceSocket, 'room:updated');
    const bobRoomProm = waitForEvent(bobSocket, 'room:updated');
    aliceSocket.emit('room:join_socket', { roomCode });
    bobSocket.emit('room:join_socket', { roomCode });
    await Promise.all([aliceRoomProm, bobRoomProm]);

    // 6. Real-time chat works
    const bobChatProm = waitForEvent<{ message: { content: string; senderName: string } }>(
      bobSocket,
      'chat:new'
    );
    aliceSocket.emit('chat:send', { roomCode, content: 'Good luck Bob!' });
    const chatEv = await bobChatProm;
    assert.equal(chatEv.message.content, 'Good luck Bob!');
    assert.equal(chatEv.message.senderName, 'Alice');

    // 7. Non-host Bob cannot start the game
    const bobErrProm = waitForEvent<{ error: string }>(bobSocket, 'error');
    bobSocket.emit('room:start_game', { roomCode });
    const bobErr = await bobErrProm;
    assert.ok(bobErr.error.toLowerCase().includes('host'));

    // 8. Host Alice starts the game
    const aliceStartProm = waitForEvent<{ gameState: any }>(aliceSocket, 'game:state');
    const bobStartProm = waitForEvent<{ gameState: any }>(bobSocket, 'game:state');
    aliceSocket.emit('room:start_game', { roomCode, actionId: 'e2e-start' });
    const [aStart, bStart] = await Promise.all([aliceStartProm, bobStartProm]);
    assert.equal(aStart.gameState.phase, 'ROLLING_DICE');
    assert.equal(bStart.gameState.players[created.playerId].cash, 2000);

    // 9. Alice rolls dice
    const rollPromA = waitForEvent<{ gameState: any }>(aliceSocket, 'game:state');
    const rollPromB = waitForEvent<{ gameState: any }>(bobSocket, 'game:state');
    aliceSocket.emit('game:roll', { roomCode, actionId: 'e2e-roll-1' });
    const [afterRoll] = await Promise.all([rollPromA, rollPromB]);
    assert.ok(afterRoll.gameState.lastDice !== null);

    // If Alice landed on an unowned property, decline to test live Auction -> Bob bids -> Alice passes!
    if (afterRoll.gameState.phase === 'BUYING_PROPERTY') {
      const aucPromA = waitForEvent<{ gameState: any }>(aliceSocket, 'game:state');
      const aucPromB = waitForEvent<{ gameState: any }>(bobSocket, 'game:state');
      aliceSocket.emit('game:decline', { roomCode, actionId: 'e2e-decline-1' });
      const [aucState] = await Promise.all([aucPromA, aucPromB]);
      assert.equal(aucState.gameState.phase, 'AUCTION');

      const minBid = aucState.gameState.activeAuction.startingPrice;
      const bidPromA = waitForEvent<{ gameState: any }>(aliceSocket, 'game:state');
      const bidPromB = waitForEvent<{ gameState: any }>(bobSocket, 'game:state');
      bobSocket.emit('game:auction_bid', {
        roomCode,
        amount: minBid,
        actionId: 'e2e-bid-1',
      });
      await Promise.all([bidPromA, bidPromB]);

      const winPromA = waitForEvent<{ gameState: any }>(aliceSocket, 'game:state');
      const winPromB = waitForEvent<{ gameState: any }>(bobSocket, 'game:state');
      aliceSocket.emit('game:auction_pass', { roomCode, actionId: 'e2e-pass-1' });
      const [, wonState] = await Promise.all([winPromA, winPromB]);
      assert.equal(wonState.gameState.phase, 'MANAGING_PROPERTIES');
      assert.equal(wonState.gameState.players[joined.playerId].cash, 2000 - minBid);
    }

    // 10. Bob disconnects and reconnects -> recovers state seamlessly
    bobSocket.disconnect();
    await new Promise((r) => setTimeout(r, 150));
    const bobReconnect = ioClient(baseUrl, {
      auth: { token: bobAuth.token },
      transports: ['websocket'],
    });
    activeSockets.push(bobReconnect);
    await waitForEvent(bobReconnect, 'connect');
    const recoveredStateProm = waitForEvent<{ gameState: any }>(bobReconnect, 'game:state');
    bobReconnect.emit('room:join_socket', { roomCode });
    const recovered = await recoveredStateProm;
    assert.equal(recovered.gameState.roomCode, roomCode);

    // 11. Host Alice disconnects -> host privileges transfer to Bob!
    const hostTransferProm = waitForEvent<{ room: { hostPlayerId: string } }>(
      bobReconnect,
      'room:updated'
    );
    aliceSocket.disconnect();
    const transferred = await hostTransferProm;
    assert.equal(transferred.room.hostPlayerId, joined.playerId);

    bobReconnect.disconnect();
    await new Promise((r) => setTimeout(r, 150));
  });

  it('seeds Incredible India idempotently and runs a synchronized multiplayer game on mapId="india"', async () => {
    // 1. Re-running seedDatabase is idempotent
    const { seedDatabase } = await import('../../../prisma/seed.js');
    const { prisma } = await import('../config/prisma.js');
    await seedDatabase(prisma);
    const dbMaps = await prisma.boardMap.findMany({ orderBy: { id: 'asc' } });
    assert.equal(dbMaps.length, 4);
    const indiaDb = dbMaps.find((m) => m.id === 'india');
    assert.ok(indiaDb);
    assert.equal(indiaDb.name, 'Incredible India');
    assert.equal(indiaDb.isDefault, false);

    const classicDb = dbMaps.find((m) => m.id === 'classic-world');
    assert.equal(classicDb?.isDefault, true);

    // 2. /api/maps exposes Incredible India
    const mapsRes = await fetch(`${baseUrl}/api/maps`);
    assert.equal(mapsRes.status, 200);
    const mapsJson = (await mapsRes.json()) as { maps: Array<{ id: string; name: string }> };
    assert.ok(mapsJson.maps.some((m) => m.id === 'india' && m.name === 'Incredible India'));

    // 3. Create & join a room configured with mapId: 'india'
    const p1Auth = (await (
      await fetch(`${baseUrl}/api/auth/guest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: 'Aarav', avatar: '🦁' }),
      })
    ).json()) as { token: string };
    const p2Auth = (await (
      await fetch(`${baseUrl}/api/auth/guest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: 'Diya', avatar: '🦚' }),
      })
    ).json()) as { token: string };

    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${p1Auth.token}`,
      },
      body: JSON.stringify({
        playerName: 'Aarav',
        avatar: '🦁',
        token: 'crown',
        tokenColor: '#FF9933',
        settings: { mapId: 'india', randomizeOrder: false, startingCash: 1500 },
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      room: { code: string; settings: { mapId: string } };
      playerId: string;
    };
    assert.equal(created.room.settings.mapId, 'india');

    const joinRes = await fetch(`${baseUrl}/api/rooms/${created.room.code}/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${p2Auth.token}`,
      },
      body: JSON.stringify({
        playerName: 'Diya',
        avatar: '🦚',
        token: 'gem',
        tokenColor: '#14B8A6',
      }),
    });
    assert.equal(joinRes.status, 200);
    const joined = (await joinRes.json()) as { room: { settings: { mapId: string } } };
    assert.equal(joined.room.settings.mapId, 'india');

    const s1 = ioClient(baseUrl, { auth: { token: p1Auth.token }, transports: ['websocket'] });
    const s2 = ioClient(baseUrl, { auth: { token: p2Auth.token }, transports: ['websocket'] });
    activeSockets.push(s1, s2);
    await Promise.all([waitForEvent(s1, 'connect'), waitForEvent(s2, 'connect')]);

    const r1 = waitForEvent(s1, 'room:updated');
    const r2 = waitForEvent(s2, 'room:updated');
    s1.emit('room:join_socket', { roomCode: created.room.code });
    s2.emit('room:join_socket', { roomCode: created.room.code });
    await Promise.all([r1, r2]);

    const g1 = waitForEvent<{ gameState: any }>(s1, 'game:state');
    const g2 = waitForEvent<{ gameState: any }>(s2, 'game:state');
    s1.emit('room:start_game', { roomCode: created.room.code, actionId: 'in-start' });
    const [started1, started2] = await Promise.all([g1, g2]);
    assert.equal(started1.gameState.mapId, 'india');
    assert.equal(started2.gameState.mapId, 'india');

    // Roll dice on Incredible India
    const roll1 = waitForEvent<{ gameState: any }>(s1, 'game:state');
    const roll2 = waitForEvent<{ gameState: any }>(s2, 'game:state');
    s1.emit('game:roll', { roomCode: created.room.code, actionId: 'in-roll' });
    const [, rolled2] = await Promise.all([roll1, roll2]);
    assert.equal(rolled2.gameState.mapId, 'india');
    assert.ok(rolled2.gameState.players[created.playerId].position > 0);

    // Reconnection preserves mapId === 'india'
    s2.disconnect();
    await new Promise((r) => setTimeout(r, 100));
    const s2Re = ioClient(baseUrl, { auth: { token: p2Auth.token }, transports: ['websocket'] });
    activeSockets.push(s2Re);
    await waitForEvent(s2Re, 'connect');
    const recProm = waitForEvent<{ gameState: any }>(s2Re, 'game:state');
    s2Re.emit('room:join_socket', { roomCode: created.room.code });
    const rec = await recProm;
    assert.equal(rec.gameState.mapId, 'india');

    s1.disconnect();
    s2Re.disconnect();
    await new Promise((r) => setTimeout(r, 100));
  });
});
