import type { NiloAppState } from '../types/nilo';
import { replayPortfolioLedger } from './portfolioLedger.ts';
import { INITIAL_STATE } from '../data/initialState.ts';
type Check = (v: unknown) => boolean;
const str: Check = v => typeof v === 'string';
const num: Check = v => typeof v === 'number' && Number.isFinite(v);
const nonneg: Check = v => num(v) && (v as number) >= 0;
const positive: Check = v => num(v) && (v as number) > 0;
const bool: Check = v => typeof v === 'boolean';
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (check: Check): Check => v => Array.isArray(v) && v.every(check);
const one = (...values: string[]): Check => v => typeof v === 'string' && values.includes(v);
const optional = (check: Check): Check => v => v === undefined || check(v);
const shape = (fields: Record<string, Check>, partial = false): Check => v => obj(v) && Object.entries(fields).every(([k, check]) => partial && !(k in v) || check(v[k]));
const month: Check = v => str(v) && /^\d{4}-(0[1-9]|1[0-2])$/.test(v as string);
const date: Check = v => str(v) && /^\d{4}-\d{2}-\d{2}$/.test(v as string) && !Number.isNaN(Date.parse(v as string)) && new Date(v as string).toISOString().slice(0,10) === v;
const categories = ['Moradia','Alimentação','Transporte','Saúde','Educação','Lazer','Dívidas','Investimentos','Outros'];
const asset = shape({ticker:str,name:str,assetClass:one('Ações','Units','FIIs','FIAGROs','ETFs','BDRs','Renda Fixa','Internacional'),sector:str,price:nonneg,dayChangePct:num,source:str,updatedAt:str,isIntegrated:bool,historyPoints:arr(shape({label:str,value:num})),dividendHistory:arr(shape({year:str,amount:nonneg})),risks:arr(str),sectorNote:str,
  ...Object.fromEntries('marketCapBi pl pvp dy12m sustainableDividendPerShare lpa vpa roe roic roce ebitMargin netMargin revenueGrowth5y earningsGrowth5y netDebtToEbitda basileiaIndex payout freeCashFlowMargin patrimonialValuePerShare monthlyDividend netEquityMi dailyLiquidityMi adminFeePct vacancyPhysicalPct vacancyFinancialPct propertiesCount statesCount topTenantSharePct defaultRatePct annualRatePct'.split(' ').map(k=>[k,optional(num)])), isBankOrInsurer:optional(bool), fiiSubtype:optional(one('Tijolo','Papel','Híbrido')), creditIndexers:optional(str), indexer:optional(str), maturityDate:optional(str)});
const nested: Record<string, Record<string, Check>> = {
 profile:{name:str,email:str,objective:one('Renda passiva','Crescimento patrimonial','Estratégia híbrida','Proteção patrimonial'),monthlyContributionGoal:nonneg,lgpdConsentAccepted:bool,lgpdConsentDate:optional(str),lgpdConsentVersion:optional(str)},
 payslip:{salaryReceived:optional(bool),otherIncomeReceived:optional(bool),referenceMonth:month,grossSalary:nonneg,netSalary:nonneg,discounts:nonneg,benefits:nonneg,otherIncome:nonneg,payday:v=>num(v)&&Number.isInteger(v)&&(v as number)>=1&&(v as number)<=31},
 budget:{overallLimit:nonneg,alertThresholdPercent:nonneg,categoryLimits:shape(Object.fromEntries(categories.map(k=>[k,nonneg])),true)},
 valuationSettings:Object.fromEntries(Object.keys(INITIAL_STATE.valuationSettings).map(k=>[k,num])),
 prioritizationWeights:Object.fromEntries(Object.keys(INITIAL_STATE.prioritizationWeights).map(k=>[k,nonneg])),
 gamification:{xp:nonneg,coins:nonneg,completedLessons:arr(str),passedQuizzes:arr(str),completedChallenges:arr(str),unlockedItems:arr(str),history:arr(shape({id:str,label:str,xp:num,coins:num,date:str}))},
 avatar:{characterId:one('coruja','touro','urso','lobo','leao','tubarao','tartaruga','aguia','formiga','castor','cisne'),outfitId:str,accessoryId:str,scenarioId:str,animationsEnabled:bool,showOnHome:bool},
 notificationPrefs:Object.fromEntries(Object.keys(INITIAL_STATE.notificationPrefs).map(k=>[k,bool])),
};
const fields: Record<string, Check> = {
 version:v=>v===1, theme:one('light','dark'), hideValues:bool,
 widgets:arr(shape({id:str,label:str,visible:bool})),
 transactions:arr(shape({id:str,title:str,amount:nonneg,type:one('receita','despesa','aporte','reserva'),category:one(...categories),date, dueDate:optional(date),paid:bool,recurring:bool,isSubscription:optional(bool),notes:optional(str)})),
 goals:arr(shape({id:str,name:str,targetAmount:nonneg,currentAmount:nonneg,deadline:str,monthlyContribution:nonneg,isEmergencyReserve:optional(bool)})),
 otherAssets:arr(shape({id:str,name:str,category:str,estimatedValue:nonneg,updatedAt:str})),assets:arr(asset),
 portfolioTransactions:arr(shape({id:str,ticker:str,type:one('compra','venda'),quantity:positive,unitPrice:positive,costs:nonneg,date})),
 corporateActions:optional(arr(v=>obj(v)&&shape({id:str,ticker:str,date})(v)&&(
   (one('desdobramento','grupamento')(v.type)&&shape({numerator:positive,denominator:positive})(v))||
   (v.type==='bonificacao'&&shape({quantity:positive,declaredUnitCost:nonneg})(v))||
   (v.type==='subscricao'&&shape({quantity:positive,unitPrice:positive,costs:nonneg})(v))||
   (v.type==='amortizacao'&&shape({cashReceived:positive})(v))
 ))),
 dividends:arr(shape({id:str,ticker:str,amount:nonneg,date,kind:one('Dividendo','JCP','Rendimento FII')})),
 allocationTargets:optional(v=>obj(v)&&Object.entries(v).every(([k,p])=>/^[A-Z0-9]{1,20}$/.test(k)&&num(p)&&(p as number)>=0&&(p as number)<=100)&&(Object.keys(v).length===0||Math.abs(Object.values(v).reduce<number>((sum,p)=>sum+Number(p),0)-100)<1e-6)),
 favorites:arr(str),radar:arr(str),pausedTickers:arr(str),blockedAuthors:arr(str),
 portfolioSnapshots:arr(shape({month:str,marketValue:nonneg,invested:nonneg})),
 posts:arr(shape({id:str,authorName:str,authorHandle:str,isOfficial:bool,group:str,createdAt:str,content:str,likes:nonneg,likedByMe:optional(bool),isLocalDraft:optional(bool),reported:optional(bool),sharedAllocation:optional(arr(shape({label:str,pct:nonneg}))),comments:arr(shape({id:str,author:str,text:str,createdAt:str,isLocal:optional(bool)}))})),
 notifications:arr(shape({id:str,category:str,title:str,message:str,timestamp:str,sourceNote:optional(str),read:bool})),
};
for (const [key, checks] of Object.entries(nested)) fields[key] = shape(checks,true);
export function freshAccount(name='Investidor',email=''): NiloAppState {
 const s = structuredClone(INITIAL_STATE);
 return {...s,profile:{...s.profile,name,email,monthlyContributionGoal:0,lgpdConsentAccepted:false,lgpdConsentDate:undefined,lgpdConsentVersion:undefined},payslip:{...s.payslip,grossSalary:0,netSalary:0,discounts:0,benefits:0,otherIncome:0},budget:{...s.budget,overallLimit:0,categoryLimits:Object.fromEntries(categories.map(k=>[k,0])) as NiloAppState['budget']['categoryLimits']},transactions:[],goals:[],otherAssets:[],assets:[],posts:[],blockedAuthors:[],portfolioTransactions:[],corporateActions:[],dividends:[],favorites:[],radar:[],pausedTickers:[],allocationTargets:{},portfolioSnapshots:[],gamification:{...s.gamification,xp:0,coins:0,history:[]},notifications:[]};
}
export function validateState(v: unknown): NiloAppState | null {
 if (!obj(v) || !obj(v.profile) || !Array.isArray(v.assets)) return null;
 if (!shape(fields,true)(v)) return null;
 const base = freshAccount();
 const result = {...base,...v} as NiloAppState;
 for (const key of Object.keys(nested)) Object.assign(result,{[key]:{...(base as unknown as Record<string,object>)[key],...(v[key] as object ?? {})}});
 result.budget.categoryLimits={...base.budget.categoryLimits,...result.budget.categoryLimits};
 if(!replayPortfolioLedger(result.portfolioTransactions,result.corporateActions??[]).ok) return null;
 return result;
}
