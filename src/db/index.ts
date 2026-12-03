import { requiresDatabaseTls, secureDatabaseUrl } from './connectionSecurity.ts';
import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

const databaseUrl = process.env.DATABASE_URL?.trim() || '';
const sqlHost = process.env.SQL_HOST?.trim() || '';
export const isSqlConfigured = databaseUrl.length > 0 || sqlHost.length > 0;

const useSsl = requiresDatabaseTls(sqlHost || 'localhost', process.env);

export const pool: Pool | null = isSqlConfigured
  ? databaseUrl.length > 0
    ? new Pool({
        connectionString: secureDatabaseUrl(databaseUrl, process.env),
        max: 10,
        connectionTimeoutMillis: 15000,
      })
    : new Pool({
        host: sqlHost,
        port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        ssl: useSsl ? { rejectUnauthorized: true } : false,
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
