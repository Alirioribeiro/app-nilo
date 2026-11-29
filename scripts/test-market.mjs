import assert from 'node:assert/strict';
const base=process.env.NILO_API_URL??'http://127.0.0.1:3000';
const response=await fetch(`${base}/api/market/quotes?tickers=ITSA4`,{signal:AbortSignal.timeout(30000)});
assert.equal(response.status,200);
const data=await response.json(),q=data.quotes?.ITSA4;
assert.ok(q,'Yahoo não retornou ITSA4: verifique conectividade e limites do provedor.');
assert.ok(Number.isFinite(q.price)&&q.price>0);assert.ok(Number.isFinite(q.dayChangePct));assert.match(q.source,/B3 via Yahoo Finance/);assert.ok(q.updatedAt);
console.log('Cotação ao vivo recebida via Yahoo:',q.ticker,q.price,q.updatedAt);
