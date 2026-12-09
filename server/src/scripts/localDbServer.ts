import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../../../.pglite-data');

async function main() {
  process.on('uncaughtException', (err: NodeJS.ErrnoException) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') {
      return;
    }
    console.error('[DB] Uncaught exception:', err);
    process.exit(1);
  });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const port = Number(process.env.PG_LOCAL_PORT || 5432);
  const server = new PGLiteSocketServer({
    db,
    port,
    host: '127.0.0.1',
  });

  await server.start();
  console.log(`Local PGlite PostgreSQL server listening on 127.0.0.1:${port}`);
  console.log(
    `Connection URL: postgresql://postgres:postgres@127.0.0.1:${port}/postgres?schema=public&connection_limit=1`
  );

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start local DB server:', err);
  process.exit(1);
});
