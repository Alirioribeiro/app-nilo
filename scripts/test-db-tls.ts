import assert from 'node:assert/strict';
import { pool } from '../src/db/index.ts';

// Real PostgreSQL TLS handshake, exclusively on the isolated CI database.
const url = new URL(process.env.DATABASE_URL ?? '');
assert.equal(process.env.NILO_TEST_DB,'1');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
assert.equal(url.pathname,'/nilo_test');
assert.ok(pool);
const expected = process.env.NILO_TLS_EXPECT;
assert.ok(expected === 'trusted' || expected === 'untrusted');
try {
  if (expected === 'trusted') {
    const result = await pool.query('SELECT ssl, version FROM pg_stat_ssl WHERE pid=pg_backend_pid()');
    assert.equal(result.rows[0]?.ssl,true);
    assert.match(result.rows[0]?.version ?? '', /^TLSv/);
    console.log('TLS PostgreSQL real: certificado confiável aceito, sessão criptografada.');
  } else {
    await assert.rejects(pool.query('SELECT 1'), (error: unknown) => {
      const code = (error as {code?:string}).code;
      return ['UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY','SELF_SIGNED_CERT_IN_CHAIN','DEPTH_ZERO_SELF_SIGNED_CERT'].includes(code ?? '');
    });
    console.log('TLS PostgreSQL real: certificado não confiável rejeitado.');
  }
} finally { await pool.end(); }
