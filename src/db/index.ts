import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined,
  host: process.env.SQL_HOST,
  user: process.env.SQL_USER,
  password: process.env.SQL_PASSWORD,
  database: process.env.SQL_DB_NAME,
  max: 10,
  connectionTimeoutMillis: 15000,
});

export const db = drizzle(pool, { schema });
