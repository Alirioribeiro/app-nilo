import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Download } from 'lucide-react';
import type { Transaction } from '../types/nilo';
import { MAX_IMPORT_BYTES, previewStatement, type ImportRow } from '../services/statementImport';
import { formatBRL } from '../utils/finance';

export function StatementImport({transactions, hideValues, onImport}: {
  transactions: Transaction[];
  hideValues: boolean;
  onImport: (rows: ImportRow[]) => void;
}) {
  const [encoding, setEncoding] = useState('auto');
  const [result, setResult] = useState<ReturnType<typeof previewStatement> | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const request = useRef(0);
  const committed = useRef(false);
  const control = 'min-h-[44px] rounded-xl border border-divisor px-3 py-2 text-texto bg-fundo';
  async function choose(file?: File) {
    const sequence = ++request.current;
    committed.current = false;
    setResult(null); setError(''); setConfirmed(false);
    if (!file) {setBusy(false); return;}
    if (file.size > MAX_IMPORT_BYTES) {setError('Arquivo maior que 1 MB.');setBusy(false);return;}
    setBusy(true);
    try {
      const preview = previewStatement(new Uint8Array(await file.arrayBuffer()), transactions, encoding);
      if (sequence === request.current) setResult(preview);
    } catch (e) {
      if (sequence === request.current) setError(e instanceof Error ? e.message : 'Não foi possível ler o arquivo.');
    } finally { if(sequence === request.current) setBusy(false); }
  }
  return <section className="rounded-2xl border border-divisor bg-superficie p-4 space-y-3">
    <div className="flex items-center gap-3"><FileSpreadsheet size={24} className="shrink-0 text-acao" aria-hidden="true"/><div className="min-w-0"><h2 className="font-bold text-texto text-base">Importar extrato CSV</h2><p className="text-sm text-texto-secundario">Conciliação de movimentações</p></div></div>
    <p className="text-sm text-texto-secundario">O arquivo é lido neste dispositivo. Use o modelo abaixo e classifique cada linha antes de importar. Não inclua transferências entre contas nem pagamentos de faturas já lançadas.</p>
    <details className="text-sm text-texto">
      <summary className="min-h-[44px] cursor-pointer py-2">Ver modelo de arquivo</summary>
      <pre className="overflow-x-auto whitespace-pre-wrap break-all text-xs bg-fundo rounded-lg p-2">{'data;descricao;valor;tipo;categoria\n01/12/2026;Mercado;35,90;despesa;Alimentação\n02/12/2026;Salário;1500,00;receita;Outros'}</pre>
      <a download="modelo-extrato-nilo.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('data;descricao;valor;tipo;categoria\n01/12/2026;Mercado;35,90;despesa;Alimentação\n02/12/2026;Salário;1500,00;receita;Outros')} className="inline-flex items-center gap-2 min-h-[44px] font-semibold text-acao"><Download size={18} aria-hidden="true"/>Baixar modelo CSV</a>
      <p>Valores positivos em reais, separados por vírgula decimal. Tipos: receita, despesa, aporte, reserva. Limite de 1 MB e 1.000 registros. CSV personalizado; não é um leitor universal de bancos.</p>
    </details>
    <label className="block text-sm text-texto">Codificação
      <select className={control+' w-full mt-1'} value={encoding} disabled={busy} onChange={e=>{setEncoding(e.target.value);setResult(null);setConfirmed(false);setError('');}}>
        <option value="auto">Automática (UTF-8 ou UTF-16 com BOM)</option>
        <option value="windows-1252">Windows-1252</option>
      </select>
    </label>
    <label className="block text-sm text-texto">Selecionar arquivo CSV
      <input className={control+' block w-full min-w-0 mt-1 text-sm'} type="file" accept=".csv,text/csv" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';void choose(f);}}/>
    </label>
    {busy && <p role="status">Lendo arquivo…</p>}
    {error && <p role="alert" className="text-sm text-negativo">{error}</p>}
    {result && <div className="space-y-3 rounded-xl bg-fundo border border-divisor p-3">
      <p role="status" className="text-sm text-texto">{result.rows.length} novos • {result.duplicates} possíveis duplicados excluídos • {result.errors.length} inválidos</p>
      {result.duplicates > 0 && <p className="text-sm text-texto-secundario">Confira as coincidências. Lançamentos legítimos idênticos podem ser incluídos manualmente.</p>}
      {result.errors.length > 0 && <p role="alert" className="text-sm text-negativo">Corrija os registros inválidos (registros {result.errors.slice(0,10).map(x=>x.row).join(', ')}) e selecione o arquivo novamente. Nenhum registro será importado.</p>}
      <div className="max-h-64 overflow-y-auto divide-y divide-divisor">
        {result.rows.map((row,i)=><div key={i} className="py-2 flex items-start gap-2 text-sm"><div className="min-w-0 flex-1 break-words"><p>{row.title}</p><p className="text-xs text-texto-secundario">{row.date} · {row.type} · {row.category}</p></div><strong>{formatBRL(row.amount,hideValues)}</strong></div>)}
      </div>
      <label className="flex gap-2 items-center min-h-[44px] text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Revisei os lançamentos, tipos e categorias.</label>
      <button type="button" className="min-h-[44px] w-full rounded-xl bg-acao text-white font-semibold disabled:opacity-40" disabled={!confirmed || !!result.errors.length || !result.rows.length} onClick={()=>{
        if(committed.current || !confirmed || result.errors.length || !result.rows.length) return;
        committed.current=true;onImport(result.rows);setResult(null);setConfirmed(false);
      }}>Confirmar importação de {result.rows.length} registros</button>
      <button type="button" className={control+' w-full'} onClick={()=>{setResult(null);setConfirmed(false);}}>Cancelar</button>
    </div>}
  </section>;
}
