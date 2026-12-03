/** Corporate action values must be supplied from the issuer's confirmed records.
 * No inferred ratios, tax treatment or automatic entitlement calculation. */
export interface CorporatePosition {
  quantity: number;
  costBasis: number;
  realizedProfit: number;
  appliedEventIds: readonly string[];
}
type EventBase = { id: string; date: string };
export type CorporateAction = EventBase & (
  | { type: 'desdobramento' | 'grupamento'; numerator: number; denominator: number }
  | { type: 'bonificacao'; quantity: number; declaredUnitCost: number }
  | { type: 'subscricao'; quantity: number; unitPrice: number; costs: number }
  | { type: 'amortizacao'; cashReceived: number }
);
export type CorporateActionResult =
  | { ok: true; position: CorporatePosition; cashFlow: number }
  | { ok: false; reason: string };

const nonnegative = (n: number) => Number.isFinite(n) && n >= 0;
const positive = (n: number) => Number.isFinite(n) && n > 0;
const reject = (reason: string): CorporateActionResult => ({ok:false,reason});

/** Apply to a single ticker, in chronological order at confirmed effective dates.
 * Fractional entitlements requiring cash settlement must be reconciled separately.
 * Amortization reduces cost; excess is explicitly rejected pending documented treatment.
 * cashFlow is the actual external cash movement of the event, not a dividend.
 */
export function applyCorporateAction(position: CorporatePosition,event: CorporateAction):CorporateActionResult {
  if(!event.id.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(event.date) ||
     !Number.isFinite(Date.parse(event.date+'T00:00:00Z')) ||
     new Date(event.date+'T00:00:00Z').toISOString().slice(0,10)!==event.date)
    return reject('Identificador ou data inválida.');
  if(position.appliedEventIds.includes(event.id))return reject('Evento já registrado.');
  if(!positive(position.quantity)||!nonnegative(position.costBasis)||!Number.isFinite(position.realizedProfit))
    return reject('Posição inválida ou inexistente.');
  let quantity=position.quantity,costBasis=position.costBasis,cashFlow=0;
  switch(event.type){
    case 'desdobramento':
    case 'grupamento': {
      if(!Number.isSafeInteger(event.numerator)||!Number.isSafeInteger(event.denominator)||event.numerator<=0||event.denominator<=0)
        return reject('Proporção inválida.');
      const ratio=event.numerator/event.denominator;
      if(event.type==='desdobramento'?ratio<=1:ratio>=1)return reject('Proporção incompatível com o evento.');
      const next=quantity*ratio;
      if(!Number.isSafeInteger(next))return reject('Fração exige conciliação com o evento oficial.');
      quantity=next;
      break;
    }
    case 'bonificacao':
      if(!Number.isSafeInteger(event.quantity)||event.quantity<=0||!nonnegative(event.declaredUnitCost))return reject('Bonificação inválida.');
      quantity+=event.quantity;
      costBasis+=event.quantity*event.declaredUnitCost;
      break;
    case 'subscricao':
      if(!Number.isSafeInteger(event.quantity)||event.quantity<=0||!positive(event.unitPrice)||!nonnegative(event.costs))return reject('Subscrição inválida.');
      quantity+=event.quantity;
      cashFlow=-(event.quantity*event.unitPrice+event.costs);
      costBasis-=cashFlow;
      break;
    case 'amortizacao':
      if(!positive(event.cashReceived)||event.cashReceived>costBasis)return reject('Amortização inválida ou superior ao custo: requer conciliação.');
      cashFlow=event.cashReceived;
      costBasis-=cashFlow;
      break;
    default:return reject('Evento não suportado.');
  }
  if(!positive(quantity)||quantity>Number.MAX_SAFE_INTEGER||!nonnegative(costBasis)||!Number.isFinite(cashFlow))return reject('Resultado fora do intervalo válido.');
  return {ok:true,position:{quantity,costBasis,realizedProfit:position.realizedProfit,appliedEventIds:[...position.appliedEventIds,event.id]},cashFlow};
}
