import React,{useState,useId} from 'react';
import type {NiloAppState} from '../types/nilo';
import {replayPortfolioLedger,type TickerCorporateAction} from '../utils/portfolioLedger';

export function CorporateActionForm({state,onAdd}:{state:NiloAppState;onAdd:(event:TickerCorporateAction)=>void}){
 const formId=useId();
 const [ticker,setTicker]=useState('');
 const [date,setDate]=useState('');
 const [kind,setKind]=useState<TickerCorporateAction['type']>('desdobramento');
 const [a,setA]=useState('');
 const [b,setB]=useState('');
 const [c,setC]=useState('');
 const [message,setMessage]=useState('');
 const tickers=[...new Set(state.portfolioTransactions.map(t=>t.ticker))].sort();
 const ratio=kind==='desdobramento'||kind==='grupamento';
 const field=(label:string,value:string,change:(v:string)=>void)=><label className="block text-sm text-texto">{label}<input required inputMode="decimal" value={value} onChange={e=>change(e.target.value)} className="block w-full min-h-[44px] border rounded-xl px-3 bg-white"/></label>;
 return <form className="space-y-3 rounded-2xl border p-4 bg-white" onSubmit={e=>{
   e.preventDefault();
   setMessage('');
   const n=(s:string)=>s.trim()?Number(s.replace(',','.')):NaN;
   const base={id:crypto.randomUUID(),ticker,date};
   const event:TickerCorporateAction=kind==='desdobramento'||kind==='grupamento'?{...base,type:kind,numerator:n(a),denominator:n(b)}:kind==='bonificacao'?{...base,type:kind,quantity:n(a),declaredUnitCost:n(b)}:kind==='subscricao'?{...base,type:kind,quantity:n(a),unitPrice:n(b),costs:n(c)}:{...base,type:'amortizacao',cashReceived:n(a)};
   if(!tickers.includes(ticker)){setMessage('Selecione um ativo com histórico.');return;}
   const result=replayPortfolioLedger(state.portfolioTransactions,[...(state.corporateActions??[]),event]);
   if(!result.ok){setMessage(result.reason);return;}
   onAdd(event);setA('');setB('');setC('');setMessage('Lançamento encaminhado para gravação.');
 }}>
 <h3 className="font-bold text-base text-texto">Registrar evento corporativo</h3>
 <p className="text-sm text-texto">Use os dados confirmados pela empresa ou administradora. Frações e eventos com operações na mesma data exigem conciliação.</p>
 <label className="block text-sm" htmlFor={`${formId}-ticker`}>Ativo</label><select id={`${formId}-ticker`} required value={ticker} onChange={e=>setTicker(e.target.value)} className="block w-full min-h-[44px] border rounded-xl bg-white"><option value="">Selecione</option>{tickers.map(t=><option key={t}>{t}</option>)}</select>
 <label className="block text-sm" htmlFor={`${formId}-kind`}>Evento</label><select id={`${formId}-kind`} value={kind} onChange={e=>{setKind(e.target.value as TickerCorporateAction['type']);setA('');setB('');setC('');setMessage('');}} className="block w-full min-h-[44px] border rounded-xl bg-white">{(['desdobramento','grupamento','bonificacao','subscricao','amortizacao'] as const).map(t=><option key={t} value={t}>{({desdobramento:'Desdobramento',grupamento:'Grupamento',bonificacao:'Bonificação',subscricao:'Subscrição',amortizacao:'Amortização'})[t]}</option>)}</select>
 <label className="block text-sm">Data efetiva<input required type="date" value={date} onChange={e=>setDate(e.target.value)} className="block w-full min-h-[44px] border rounded-xl bg-white"/></label>
 {field(ratio?'Unidades novas na proporção':kind==='amortizacao'?'Valor total recebido (R$)':'Quantidade recebida',a,setA)}
 {kind!=='amortizacao'&&field(ratio?'Unidades antigas na proporção':kind==='bonificacao'?'Custo unitário declarado (R$)':'Preço unitário (R$)',b,setB)}
 {kind==='subscricao'&&field('Custos totais (R$)',c,setC)}
 <button type="submit" disabled={!tickers.length} className="min-h-[44px] w-full rounded-xl bg-petroleo text-white font-bold">Registrar evento</button>
 {message&&<p role="status" className="text-sm text-texto">{message}</p>}
 </form>;
}
