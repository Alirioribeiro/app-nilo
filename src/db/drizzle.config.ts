import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const useSsl = process.env.SQL_SSL === 'true';
const databaseUrl = process.env.DATABASE_URL?.trim();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: databaseUrl
    ? {
        url: databaseUrl,
      }
    : {
        host: process.env.SQL_HOST ?? 'localhost',
        port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
        user: process.env.SQL_ADMIN_USER ?? 'postgres',
        password: process.env.SQL_ADMIN_PASSWORD ?? '',
        database: process.env.SQL_DB_NAME ?? 'postgres',
        ssl: useSsl ? { rejectUnauthorized: false } : false,
      },
});
