/**
 * decodeCsvBytes adapted from Actual Budget (MIT), commit 9ca0bbbc9d8c69513831f39719e9dc162150534f.
 * Source: https://github.com/actualbudget/actual/blob/9ca0bbbc9d8c69513831f39719e9dc162150534f/packages/loot-core/src/server/transactions/import/parse-file.ts
 *
 * Copyright James Long
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import type { Transaction } from '../types/nilo';

export function decodeCsvBytes(bytes: Uint8Array, encoding = 'auto'): string {
  if (encoding !== 'auto') {
    // Per the WHATWG encoding spec, the iso-8859-1 label resolves to the
    // windows-1252 decoder; no browser provides a true ISO-8859-1 decoder,
    // and windows-1252 gives better results for legacy CSV content anyway.
    return new TextDecoder(encoding).decode(bytes);
  }

  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes);
  }

  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes);
  }

  return new TextDecoder('utf-8').decode(bytes);
}

export type ImportRow = Omit<Transaction, 'id'>;
export const MAX_IMPORT_BYTES = 1024 * 1024;
const MAX_ROWS = 1000;
const categories = ['Moradia','Alimentação','Transporte','Saúde','Educação','Lazer','Dívidas','Investimentos','Outros'] as const;

// Nilo: explicit semicolon-delimited BRL format; never infer the currency or transaction type.
function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false, closed = false;
  function pushField() { row.push(field); field = ''; closed = false; }
  function pushRow() {
    pushField();
    if (row.some(v => v.trim())) rows.push(row);
    if (rows.length > MAX_ROWS + 1) throw Error('Limite de 1.000 lançamentos por arquivo.');
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else field += ch;
    } else if (ch === ';') pushField();
    else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      pushRow();
    } else if (ch === '"' && field.length === 0 && !closed) quoted = true;
    else {
      if (closed || ch === '"') throw Error('CSV com aspas inválidas.');
      field += ch;
    }
  }
  if (quoted) throw Error('CSV com aspas não fechadas.');
  if (field || row.length || closed) pushRow();
  return rows;
}

function parseDate(raw: string): string | null {
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  const iso = br ? br[3] + '-' + br[2] + '-' + br[1] : raw;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === iso ? iso : null;
}

function parseCents(raw: string): number | null {
  // Explicit Brazilian positive amounts. Direction is defined by the type field.
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw)) return null;
  const [whole, fraction = ''] = raw.replaceAll('.', '').split(',');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 100_000_000_000 ? cents : null;
}

export function importFingerprint(row: ImportRow): string {
  return JSON.stringify([row.date, row.title.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' '), row.type, Math.round(row.amount * 100)]);
}

export function filterNewImportRows(rows: readonly ImportRow[], existing: readonly Transaction[]) {
  const seen = new Set(existing.map(importFingerprint));
  const accepted: ImportRow[] = [];
  let duplicates = 0;
  for (const row of rows) {
    const key = importFingerprint(row);
    if (seen.has(key)) { duplicates++; continue; }
    seen.add(key);
    accepted.push(row);
  }
  return { accepted, duplicates };
}

export function previewStatement(bytes: Uint8Array, existing: readonly Transaction[] = [], encoding = 'auto') {
  if (bytes.byteLength > MAX_IMPORT_BYTES) throw Error('Arquivo maior que 1 MB.');
  const table = splitCsv(decodeCsvBytes(bytes, encoding));
  const header = table.shift()?.map(v => v.trim().toLowerCase());
  if (header?.join(';') !== 'data;descricao;valor;tipo;categoria') throw Error('Cabeçalho esperado: data;descricao;valor;tipo;categoria');
  const valid: ImportRow[] = [];
  const errors: { row: number; message: string }[] = [];
  table.forEach((cols, index) => {
    const [dateRaw='',titleRaw='',amountRaw='',typeRaw='',categoryRaw=''] = cols.map(x=>x.trim());
    const date = parseDate(dateRaw), cents = parseCents(amountRaw);
    const type = typeRaw.toLowerCase();
    const category = categories.find(c=>c.toLowerCase() === categoryRaw.toLowerCase());
    if (cols.length !== 5 || !date || cents === null || !titleRaw || titleRaw.length > 200 ||
      /[\u0000-\u001f\u007f\ufffd]/.test(titleRaw) || !category ||
      (type !== 'receita' && type !== 'despesa' && type !== 'aporte' && type !== 'reserva')) {
      errors.push({row:index+2,message:'Data, descrição, valor, tipo ou categoria inválida.'}); return;
    }
    valid.push({title:titleRaw,amount:cents/100,type,category,date,paid:true,recurring:false});
  });
  const {accepted,duplicates} = filterNewImportRows(valid,existing);
  return { rows:accepted, duplicates, errors };
}
