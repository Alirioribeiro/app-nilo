import type { NiloAppState, Transaction } from '../types/nilo';
import { validateBackupState } from './finance.ts';
import { validateState } from './stateValidation.ts';

const BACKUP_FORMAT = 'nilo-backup';
const BACKUP_VERSION = 1;

export function serializeBackup(state: NiloAppState, exportedAt: string): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, state }, null, 2);
}

export function parseBackup(raw: string): { state: NiloAppState; exportedAt?: string } {
  const parsed = JSON.parse(raw);
  if (parsed && Object.hasOwn(parsed, 'format')) {
    if (parsed.format !== BACKUP_FORMAT || parsed.version !== BACKUP_VERSION) {
      throw new Error('Formato ou versão de backup incompatível.');
    }
    if (typeof parsed.exportedAt !== 'string' || !Number.isFinite(Date.parse(parsed.exportedAt))) {
      throw new Error('O backup não contém uma data de exportação válida.');
    }
  }
  const legacy = validateBackupState(parsed);
  if (!legacy.valid) throw new Error(legacy.error ?? 'Arquivo de backup inválido.');
  const state = validateState(legacy.state);
  if (!state) throw new Error('O backup contém dados inválidos.');
  for (const records of [state.transactions, state.portfolioTransactions, state.dividends, state.goals]) {
    if (new Set(records.map(({ id }) => id)).size !== records.length) {
      throw new Error('O backup contém registros duplicados.');
    }
  }
  return { state, exportedAt: parsed?.format === BACKUP_FORMAT ? parsed.exportedAt : undefined };
}

export function exportTransactionsCsv(transactions: readonly Transaction[]): string {
  const cell = (value: string) => {
    const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(value) ? "'" + value : value;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  const rows = transactions.map((tx) => [
    tx.date, tx.title, tx.type, tx.category, tx.amount.toFixed(2).replace('.', ','), tx.paid ? 'Sim' : 'Não',
  ].map(cell).join(';'));
  return '\uFEFF' + ['Data;Descrição;Tipo;Categoria;Valor (R$);Pago', ...rows].join('\r\n') + '\r\n';
}

export function downloadDataFile(content: string, type: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
