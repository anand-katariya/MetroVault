import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../..');
const dataDir = path.resolve(rootDir, '.pglite-data');

const LOCAL_DB_URL =
  'postgresql://postgres:postgres@127.0.0.1:5432/postgres?schema=public&sslmode=disable&connection_limit=1';

function runOnce(cmd: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: rootDir,
      env,
      shell: true,
      stdio: 'inherit',
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

async function main() {
  process.on('uncaughtException', (err: NodeJS.ErrnoException) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') {
      return; // Ignore abrupt TCP resets when dev server restarts or clients disconnect
    }
    console.error('[DB] Uncaught exception:', err);
    process.exit(1);
  });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const pgServer = new PGLiteSocketServer({
    db,
    port: 5432,
    host: '127.0.0.1',
  });
  await pgServer.start();
  console.log('[DB] Embedded PostgreSQL listening on 127.0.0.1:5432');

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_URL: LOCAL_DB_URL,
    DIRECT_URL: LOCAL_DB_URL,
  };

  await runOnce(
    'npx',
    ['prisma', 'db', 'push', '--skip-generate', '--schema=prisma/schema.prisma'],
    env
  );

  const serverProc = spawn('npm', ['run', 'dev:server'], {
    cwd: rootDir,
    env,
    shell: true,
    stdio: 'inherit',
  });

  const clientProc = spawn('npm', ['run', 'dev:client'], {
    cwd: rootDir,
    env,
    shell: true,
    stdio: 'inherit',
  });

  const shutdown = async () => {
    serverProc.kill();
    clientProc.kill();
    await pgServer.stop();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start local stack:', err);
  process.exit(1);
});
