import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

const sqlHost = process.env.SQL_HOST?.trim() || '';
const connectionString = process.env.DATABASE_URL?.trim();
export const isSqlConfigured = Boolean(connectionString || sqlHost);

const useSsl = process.env.SQL_SSL === 'true';

export const pool: Pool | null = isSqlConfigured
  ? new Pool({
      ...(connectionString ? { connectionString } : { host: sqlHost,
      port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME }),
      ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
      max: 10,
      connectionTimeoutMillis: 15000,
    })
  : null;

if (pool) {
  pool.on('error', (err) => {
    console.warn('[Nilo DB] Erro inesperado no pool PostgreSQL:', err.message);
  });
}

export const db: NodePgDatabase<typeof schema> | null = pool
  ? drizzle(pool, { schema })
  : null;
