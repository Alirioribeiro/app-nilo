import 'dotenv/config';
import { secureDatabaseUrl } from '../src/db/connectionSecurity.ts';

async function main() {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) throw new Error('DATABASE_URL ausente.');
  const url = new URL(raw);
  if (!['postgres:','postgresql:'].includes(url.protocol) || !url.hostname.endsWith('.neon.tech')) {
    throw new Error('Diagnóstico permitido apenas para endpoint Neon.');
  }
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
    throw new Error('Verificação TLS desativada no ambiente.');
  }
  process.env.DATABASE_URL = secureDatabaseUrl(raw,{...process.env,NODE_ENV:'production'});
  const { pool } = await import('../src/db/index.ts');
  if (!pool) throw new Error('Pool indisponível.');
  try {
    const client = await pool.connect();
    try {
      // node-postgres exposes its connection stream; check the client-side TLS
      // session because a managed proxy can terminate TLS before PostgreSQL.
      const stream = (client as unknown as {connection?:{stream?:{encrypted?:boolean;authorized?:boolean;getProtocol?:()=>string|null}}}).connection?.stream;
      if (!stream?.encrypted || !stream.authorized || !stream.getProtocol) throw new Error('TLS não verificado.');
      const protocol = stream.getProtocol();
      if (protocol !== 'TLSv1.2' && protocol !== 'TLSv1.3') throw new Error('Protocolo TLS inadequado.');
      const result = await client.query('SELECT 1 AS ok');
      if (result.rows[0]?.ok !== 1) throw new Error('Consulta de leitura falhou.');
      console.log(JSON.stringify({neon:true,tls:protocol,certificateAuthorized:true,readOnlyProbe:true}));
    } finally { client.release(); }
  } finally { await pool.end(); }
}
main().catch((error:unknown)=>{
  // Never emit a connection string, credentials or raw error messages.
  const code = (error as {code?:unknown})?.code;
  console.error('Diagnóstico Neon não aprovado.', typeof code==='string' && /^[A-Z0-9_]{1,80}$/.test(code) ? code : '');
  process.exitCode=1;
});
