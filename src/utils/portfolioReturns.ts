/** Returns are decimal fractions, not percentage points. Null means unavailable. */
export interface ReturnInterval {
  openingValue: number;
  closingValueBeforeExternalFlow: number;
}

/** Each interval must start after the previous external flow and end before the next. */
export function calculateTwr(intervals: readonly ReturnInterval[]): number | null {
  if (!intervals.length) return null;
  let factor = 1;
  for (const {openingValue, closingValueBeforeExternalFlow} of intervals) {
    if (!Number.isFinite(openingValue) || openingValue <= 0 ||
        !Number.isFinite(closingValueBeforeExternalFlow) || closingValueBeforeExternalFlow < 0) return null;
    factor *= closingValueBeforeExternalFlow / openingValue;
    if (!Number.isFinite(factor)) return null;
  }
  return factor - 1;
}

export interface DatedCashFlow { date: string; amount: number; }
function utcDay(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === date ? t / 86400000 : null;
}

/** ACT/365. Conservatively reject more than one chronological sign change:
 * multiple sign changes may admit multiple economically ambiguous roots.
 * Terminal valuation must be supplied by the caller as a positive flow.
 * Solve in log(1+r), within a documented numerical range.
 */
export function calculateXirr(flows: readonly DatedCashFlow[]): number | null {
  const grouped = new Map<number,number>();
  for (const flow of flows) {
    const day = utcDay(flow.date);
    if (day === null || !Number.isFinite(flow.amount)) return null;
    const total = (grouped.get(day) ?? 0) + flow.amount;
    if (!Number.isFinite(total)) return null;
    grouped.set(day,total);
  }
  const rows = [...grouped].filter(([,v])=>v!==0).sort((a,b)=>a[0]-b[0]);
  if (rows.length<2) return null;
  const changes = rows.slice(1).filter((row,i)=>Math.sign(row[1])!==Math.sign(rows[i][1])).length;
  if (changes!==1 || rows[0][1]>=0 || rows[rows.length-1][1]<=0) return null;
  const base = rows[0][0];
  const scale = Math.max(...rows.map(([,v])=>Math.abs(v)));
  const points = rows.map(([d,v])=>({t:(d-base)/365,a:v/scale}));
  // Normalize exponents so no positive exponential argument is needed.
  const value = (x:number) => {
    const shift = Math.max(...points.map(p=>-p.t*x));
    return points.reduce((sum,p)=>sum+p.a*Math.exp(-p.t*x-shift),0);
  };
  let lo=-20, hi=20;
  const low=value(lo), high=value(hi);
  if (!(low>0 && high<0)) return null;
  for(let i=0;i<160;i++){
    const mid=(lo+hi)/2;
    const v=value(mid);
    if(v===0){lo=hi=mid;break;}
    if(v>0)lo=mid;else hi=mid;
    if(hi-lo<1e-13)break;
  }
  const result=Math.expm1((lo+hi)/2);
  return Number.isFinite(result)&&result>-1?result:null;
}

/** Accumulate observed period returns as fractions. Caller must verify complete coverage. */
export function compoundObservedReturns(rates: readonly number[]): number | null {
  if (!rates.length || rates.some(r=>!Number.isFinite(r)||r < -1)) return null;
  const factor=rates.reduce((acc,r)=>acc*(1+r),1);
  return Number.isFinite(factor)?factor-1:null;
}
export interface ObservedPeriodReturn { startDate:string; endDate:string; returnFraction:number; }
/** Reject mismatched periods instead of comparing annualized and accumulated rates. */
export function comparePeriodReturns(portfolio: ObservedPeriodReturn, benchmark: ObservedPeriodReturn): {
  differencePercentagePoints:number; relativeReturn:number|null
}|null {
  const start=utcDay(portfolio.startDate), end=utcDay(portfolio.endDate);
  if(start===null||end===null||end<=start||portfolio.startDate!==benchmark.startDate||portfolio.endDate!==benchmark.endDate)return null;
  const p=portfolio.returnFraction,b=benchmark.returnFraction;
  if(!Number.isFinite(p)||!Number.isFinite(b)||p < -1||b < -1)return null;
  const differencePercentagePoints=(p-b)*100;
  const relative=b===-1?null:(1+p)/(1+b)-1;
  if(!Number.isFinite(differencePercentagePoints)||(relative!==null&&!Number.isFinite(relative)))return null;
  return {differencePercentagePoints,relativeReturn:relative};
}
/** Inflation-adjusted return using the Fisher identity over matching periods. */
export function realPeriodReturn(portfolio: ObservedPeriodReturn,inflation: ObservedPeriodReturn):number|null {
  return comparePeriodReturns(portfolio,inflation)?.relativeReturn ?? null;
}
/** Index return from observed positive closing levels, e.g. Ibovespa. */
export function indexLevelReturn(start:number,end:number):number|null {
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<=0||end<0)return null;
  const result=end/start-1;
  return Number.isFinite(result)?result:null;
}
