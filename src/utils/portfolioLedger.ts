import type { PortfolioTransaction } from '../types/nilo';
import { applyCorporateAction, type CorporateAction, type CorporatePosition } from './corporateActions';

export type TickerCorporateAction = CorporateAction & {ticker:string};
export type LedgerPosition = CorporatePosition & {amortizations:number; bonusDeclaredCost:number};
export type LedgerResult =
 | {ok:true; positions:Map<string,LedgerPosition>}
 | {ok:false; id:string; reason:string};

const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const empty=():LedgerPosition=>({quantity:0,costBasis:0,realizedProfit:0,appliedEventIds:[],amortizations:0,bonusDeclaredCost:0});

/** Replay without mutating inputs. Legacy same-day purchases precede sales.
 * Corporate actions sharing a ticker/date with another operation require
 * explicit reconciliation rather than an invented execution order.
 * Tax cost and economic performance must be distinguished by the caller.
 */
export function replayPortfolioLedger(transactions:readonly PortfolioTransaction[],events:readonly TickerCorporateAction[]):LedgerResult {
 const rows=[...transactions.map(tx=>({kind:'trade' as const,tx})),...events.map(tx=>({kind:'event' as const,tx}))];
 const ids=new Set<string>();
 const days=new Map<string,{count:number;hasEvent:boolean}>();
 for(const row of rows){
   const tx=row.tx;
   if(!tx.id.trim()||!tx.ticker.trim()||!validDate(tx.date)||ids.has(tx.id))return {ok:false,id:tx.id,reason:'Identificador, data ou ativo inválido ou duplicado.'};
   ids.add(tx.id);
   const key=tx.ticker+'|'+tx.date;
   const day=days.get(key)??{count:0,hasEvent:false};
   day.count++;day.hasEvent ||= row.kind==='event';days.set(key,day);
   if(day.count>1&&day.hasEvent)return {ok:false,id:tx.id,reason:'Evento e outra operação na mesma data: ordem exige conciliação.'};
 }
 rows.sort((a,b)=>a.tx.date.localeCompare(b.tx.date)||(a.tx.type==='compra'?0:1)-(b.tx.type==='compra'?0:1));
 const positions=new Map<string,LedgerPosition>();
 for(const row of rows){
   const tx=row.tx;
   const p=positions.get(tx.ticker)??empty();
   if(row.kind==='event'){
     const event=row.tx;
     const result=applyCorporateAction(p,event);
     if(!result.ok)return {ok:false,id:event.id,reason:result.reason};
     positions.set(event.ticker,{...result.position,amortizations:p.amortizations+(event.type==='amortizacao'?event.cashReceived:0),bonusDeclaredCost:p.bonusDeclaredCost+(event.type==='bonificacao'?event.quantity*event.declaredUnitCost:0)});
   }else{
     const trade=row.tx;
     const {quantity:q,unitPrice:price,costs}=trade;
     if(!Number.isFinite(q)||q<=0||!Number.isFinite(price)||price<=0||!Number.isFinite(costs)||costs<0)return {ok:false,id:trade.id,reason:'Operação inválida.'};
     const next={...p};
     if(trade.type==='compra'){
       next.quantity+=q;next.costBasis+=q*price+costs;
     }else if(trade.type==='venda'){
       if(q>p.quantity+1e-8||p.quantity<=0)return {ok:false,id:trade.id,reason:'Venda excede saldo disponível.'};
       const sold=Math.min(q,p.quantity),basis=sold*p.costBasis/p.quantity;
       next.quantity-=sold;next.costBasis=Math.max(0,p.costBasis-basis);
       next.realizedProfit+=sold*price-costs-basis;
       if(next.quantity<=1e-8){next.quantity=0;next.costBasis=0;}
     }else return {ok:false,id:trade.id,reason:'Operação não suportada.'};
     if(![next.quantity,next.costBasis,next.realizedProfit].every(Number.isFinite))return {ok:false,id:trade.id,reason:'Resultado numérico inválido.'};
     positions.set(trade.ticker,next);
   }
 }
 return {ok:true,positions};
}
