import assert from 'node:assert/strict';
import { calculateTwr, calculateXirr, compoundObservedReturns, comparePeriodReturns, realPeriodReturn, indexLevelReturn } from '../src/utils/portfolioReturns.ts';
import { applyCorporateAction, type CorporateAction, type CorporatePosition } from '../src/utils/corporateActions.ts';
import { test } from 'node:test';
import { INITIAL_STATE } from '../src/data/initialState.ts';
import { freshAccount, validateState } from '../src/utils/stateValidation.ts';
import { calcPassiveIncomeCapital,calcFinancialIndependence,computeMonthlyCashflow,validatePortfolioTransactions } from '../src/utils/finance.ts';
import type { PortfolioTransaction } from '../src/types/nilo.ts';
const tx=(type:PortfolioTransaction['type'],quantity:number,date:string):PortfolioTransaction=>({id:`${type}${date}`,ticker:'ITSA4',type,quantity,date,unitPrice:10,costs:0});
test('venda acima do saldo e venda retroativa',()=>{const buy=tx('compra',10,'2026-01-01');const sell=tx('venda',7,'2026-03-01');assert.equal(validatePortfolioTransactions([buy,tx('venda',11,'2026-02-01')]),false);assert.equal(validatePortfolioTransactions([buy,sell,tx('venda',4,'2026-02-01')]),false);assert.equal(validatePortfolioTransactions([buy,sell,tx('venda',3,'2026-02-01')]),true);assert.equal(validatePortfolioTransactions([tx('venda',1,'2025-12-31'),buy]),false);});
test('taxa zero com meta positiva',()=>{assert.equal(calcPassiveIncomeCapital(1000,0).neededCapital,null);assert.deepEqual(calcFinancialIndependence(1000,0,1e6,1000,5),{neededCapital:null,months:0,reachable:false});assert.equal(calcPassiveIncomeCapital(0,0).neededCapital,0);});
test('competência do holerite',()=>{const s=freshAccount();s.payslip.referenceMonth='2026-01';s.payslip.netSalary=2000;s.transactions=[{id:'x',title:'Conta',amount:1000,type:'despesa',category:'Moradia',date:'2026-01-05',paid:true,recurring:false}];assert.equal(computeMonthlyCashflow(s,'2026-01').salaryCommitmentPct,50);assert.equal(computeMonthlyCashflow(s,'2026-02').salaryCommitmentPct,null);s.payslip.netSalary=0;assert.equal(computeMonthlyCashflow(s,'2026-01').salaryCommitmentPct,null);});
test('backup válido, legado e inválido',()=>{assert.ok(validateState(INITIAL_STATE));assert.ok(validateState({profile:INITIAL_STATE.profile,assets:[]}));assert.ok(validateState(freshAccount()));for(const bad of [{transactions:null},{assets:[null]},{portfolioTransactions:[{ticker:'ITSA4'}]},{gamification:{completedLessons:null}},{posts:[{id:'x'}]},{budget:{categoryLimits:null}},{version:999}])assert.equal(validateState({...INITIAL_STATE,...bad}),null);});

// Cotações determinísticas: não dependem da disponibilidade do Yahoo.
import { dailyVariation } from '../src/utils/marketQuote.ts';
test('variação B3 utiliza o fechamento da sessão anterior, não o início do mês',()=>{
 const t=(d:string)=>Date.parse(d)/1000;
 const meta={regularMarketTime:t('2026-11-30T20:00:00Z'),previousClose:9};
 const ts=[t('2026-11-25T20:00:00Z'),t('2026-11-27T20:00:00Z'),t('2026-11-30T20:00:00Z')];
 assert.equal(dailyVariation(11,meta,ts,[8,10,11]),10);
 assert.equal(dailyVariation(11,{...meta,regularMarketChangePercent:2.5},ts,[8,10,11]),2.5);
 assert.equal(dailyVariation(11,meta,[ts[2],ts[1],ts[0]],[11,10,8]),10);
 assert.equal(dailyVariation(11,{...meta,previousClose:10},[],[]),10);
});


// ALT-018.2: consent is explicit, versioned and never inherited by new accounts.
import { createFreshAccountState, hydrateNiloState, hasCurrentPrivacyConsent, updatePrivacyConsent } from '../src/services/storage.ts';
import { test as privacyTest } from 'node:test';
import privacyAssert from 'node:assert/strict';
privacyTest('privacy: new account, legacy consent, explicit acceptance and revocation', () => {
 const first = createFreshAccountState('A','a@example.invalid');
 const second = createFreshAccountState('B','b@example.invalid');
 privacyAssert.equal(hasCurrentPrivacyConsent(first.profile),false);
 const legacy = hydrateNiloState({...first,profile:{...first.profile,lgpdConsentAccepted:true,lgpdConsentDate:'2026-01-01'}});
 privacyAssert.equal(hasCurrentPrivacyConsent(legacy.profile),false);
 const accepted = updatePrivacyConsent(first.profile,true,new Date('2026-01-01T12:00:00Z'));
 privacyAssert.equal(hasCurrentPrivacyConsent(accepted),true);
 privacyAssert.equal(hasCurrentPrivacyConsent(hydrateNiloState({...first,profile:accepted}).profile),true);
 privacyAssert.equal(hasCurrentPrivacyConsent(second.profile),false);
 privacyAssert.equal(hasCurrentPrivacyConsent(updatePrivacyConsent(accepted,false)),false);
});

import { secureDatabaseUrl, requiresDatabaseTls } from '../src/db/connectionSecurity.ts';
test('TLS: remote and production connections require certificate verification',()=>{
 assert.equal(requiresDatabaseTls('localhost',{}),false);
 assert.equal(requiresDatabaseTls('localhost',{NODE_ENV:'production'}),true);
 assert.equal(requiresDatabaseTls('ep-example.neon.tech',{}),true);
 for(const mode of ['disable','require','prefer','verify-ca','verify-full']) {
  const url=new URL(secureDatabaseUrl('postgresql://test:fake@ep-example.neon.tech/test?sslmode='+mode+'&uselibpqcompat=true',{}));
  assert.equal(url.searchParams.get('sslmode'),'verify-full');
  assert.equal(url.searchParams.has('uselibpqcompat'),false);
 }
 assert.equal(new URL(secureDatabaseUrl('postgresql://test:fake@127.0.0.1/test',{})).searchParams.has('sslmode'),false);
});


test('integridade: conta nova e hidratação parcial não recebem dados demonstrativos', () => {
 const s = createFreshAccountState('Teste','teste@example.invalid');
 const partial = hydrateNiloState({profile:s.profile});
 for (const state of [s,partial]) {
   assert.equal(state.payslip.netSalary,0);
   assert.equal(state.payslip.grossSalary,0);
   assert.equal(state.profile.monthlyContributionGoal,0);
   assert.equal(state.budget.overallLimit,0);
   for (const key of ['transactions','goals','assets','portfolioTransactions','dividends','notifications','posts','otherAssets','portfolioSnapshots'] as const) assert.deepEqual(state[key],[]);
   assert.equal(state.gamification.xp,0);
   assert.equal(state.gamification.coins,0);
 }
});
test('integridade: hidratação mantém valores e registros legítimos', () => {
 const s = createFreshAccountState('Teste','teste@example.invalid');
 s.payslip.netSalary=1875;
 s.transactions=[{id:'real-test',title:'Despesa de teste',amount:73.5,type:'despesa',category:'Moradia',date:'2026-12-01',paid:true,recurring:false}];
 const restored = hydrateNiloState(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(restored.transactions,s.transactions);
 assert.equal(restored.payslip.netSalary,1875);
 assert.equal(restored.profile.email,s.profile.email);
 const second = createFreshAccountState('Outra conta','outra@example.invalid');
 assert.deepEqual(second.transactions,[]);
 assert.equal(second.payslip.netSalary,0);
});

import { DEMO_UID, GUEST_UID, startDemoSession, startLocalProfileSession, loadUserState, saveUserState } from '../src/services/storage.ts';
test('integridade: demonstração não sobrescreve perfil local nem legado', () => {
 const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const data = new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem:(key:string)=>data.get(key)??null,
   setItem:(key:string,value:string)=>{data.set(key,String(value));},
   removeItem:(key:string)=>{data.delete(key);}
 }});
 try {
   const local = startLocalProfileSession('Pessoa','pessoa@example.invalid');
   assert.equal(local.session.uid,GUEST_UID);
   local.state.payslip.netSalary=1830;
   saveUserState(GUEST_UID,local.state);
   const before=data.get('nilo_app_state_v1');
   const demo=startDemoSession();
   assert.equal(demo.session.uid,DEMO_UID);
   assert.notEqual(demo.session.uid,local.session.uid);
   assert.ok(demo.state.transactions.length>0);
   assert.equal(data.get('nilo_app_state_v1'),before);
   assert.equal(loadUserState(GUEST_UID).payslip.netSalary,1830);
   assert.equal(startLocalProfileSession('Pessoa','pessoa@example.invalid').state.payslip.netSalary,1830);
   assert.equal(loadUserState('new-real-account',true).transactions.length,0);
 } finally {
   if(original) Object.defineProperty(globalThis,'localStorage',original);
   else Reflect.deleteProperty(globalThis,'localStorage');
 }
});

import { calcSyntheticCoveredCall } from '../src/utils/finance.ts';
test('CALL coberta: strike abaixo do custo pode limitar resultado a prejuízo',()=>{
 assert.equal(calcSyntheticCoveredCall(10,9,0.5).maxProfit,-0.5);
 assert.equal(calcSyntheticCoveredCall(10,10,0.5).maxProfit,0.5);
 assert.equal(calcSyntheticCoveredCall(10,12,0.5).maxProfit,2.5);
 assert.equal(calcSyntheticCoveredCall(10,9,0.5).breakEven,9.5);
});

import { hasStoredUserState } from '../src/services/storage.ts';
test('integridade: registro legado do visitante não é tratado como conta vazia',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const s=createFreshAccountState('Legado','legado@example.invalid');
 s.payslip.netSalary=2220;
 const entries=new Map<string,string>([['nilo_app_state_v1',JSON.stringify(s)]]);
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>entries.get(key)??null}});
 try {
   assert.equal(hasStoredUserState(GUEST_UID),true);
   assert.equal(loadUserState(GUEST_UID).payslip.netSalary,2220);
   assert.equal(hasStoredUserState(DEMO_UID),false);
   assert.equal(hasStoredUserState('other-account'),false);
 } finally {
   if(original) Object.defineProperty(globalThis,'localStorage',original);
   else Reflect.deleteProperty(globalThis,'localStorage');
 }
});


test('fluxo de caixa: previsão não equivale a recebimento; VA/VR fora do dinheiro',()=>{
 const s=freshAccount();
 s.payslip={...s.payslip,referenceMonth:'2026-12',netSalary:2000,benefits:500,otherIncome:100};
 assert.equal(computeMonthlyCashflow(s,'2026-12').totalIncomePlanned,2100);
 assert.equal(computeMonthlyCashflow(s,'2026-12').totalIncomeRealized,0);
 s.payslip.salaryReceived=true;
 assert.equal(computeMonthlyCashflow(s,'2026-12').totalIncomeRealized,2000);
 s.payslip.otherIncomeReceived=true;
 assert.equal(computeMonthlyCashflow(s,'2026-12').totalIncomeRealized,2100);
 assert.equal(computeMonthlyCashflow(s,'2027-01').totalIncomeRealized,0);
 assert.ok(validateState(s));
});

import { computePortfolioSummary } from '../src/utils/finance.ts';
test('carteira: ausência de cotação sinaliza estimativa sem fingir perda total',()=>{
 const purchase=tx('compra',2,'2026-12-01');
 const s=computePortfolioSummary([], [purchase], []);
 assert.deepEqual(s.missingQuoteTickers,['ITSA4']);
 assert.equal(s.positions[0].valuationEstimated,true);
 assert.equal(s.totalMarketValue,20);
 const asset=INITIAL_STATE.assets.find(a=>a.ticker==='ITSA4')!;
 assert.equal(computePortfolioSummary([{...asset,price:0}],[purchase],[]).positions[0].valuationEstimated,true);
 const valid=computePortfolioSummary([{...asset,price:12}],[purchase],[]);
 assert.deepEqual(valid.missingQuoteTickers,[]);
 assert.equal(valid.totalMarketValue,24);
});

import { calcDiscountedEquityCashFlow } from '../src/utils/finance.ts';
test('FCD acionista: perpetuidade constante e projeções explícitas',()=>{
 const constant=calcDiscountedEquityCashFlow([1,1,1,1,1],10,0)!;
 assert.ok(Math.abs(constant.price-10)<1e-9);
 assert.ok(Math.abs(constant.price-constant.presentValueFlows-constant.presentValueTerminal)<1e-9);
 const one=calcDiscountedEquityCashFlow([2],12,2)!;
 assert.ok(Math.abs(one.price-(2+2*1.02/.10)/1.12)<1e-9);
 assert.equal(calcDiscountedEquityCashFlow([],10,2),null);
 assert.equal(calcDiscountedEquityCashFlow([1,0],10,2),null);
 assert.equal(calcDiscountedEquityCashFlow([1],10,10),null);
 assert.equal(calcDiscountedEquityCashFlow([NaN],10,2),null);
 assert.equal(calcDiscountedEquityCashFlow([1],10,-100),null);
});


test('metas persistentes: conta nova, legado, backup e validação',()=>{
 const a=freshAccount('Conta A','a@example.test');
 const b=freshAccount('Conta B','b@example.test');
 a.allocationTargets={ITSA4:40,CMIG4:60};
 assert.deepEqual(b.allocationTargets,{});
 assert.deepEqual(validateState(JSON.parse(JSON.stringify(a)))?.allocationTargets,a.allocationTargets);
 assert.deepEqual(validateState({profile:a.profile,assets:[]})?.allocationTargets,{});
 for(const bad of [{ITSA4:90},{ITSA4:-5,CMIG4:105},{ITSA4:'100'},JSON.parse('{"__proto__":100}'),null,[]]) assert.equal(validateState({...a,allocationTargets:bad}),null);
 assert.deepEqual(validateState({...a,allocationTargets:{}})?.allocationTargets,{});
});

test('TWR: encadeamento de retornos, aportes e dados inválidos',()=>{
 const close=(v:number|null,e:number)=>{assert.ok(v!==null);assert.ok(Math.abs(v-e)<1e-10);};
 close(calculateTwr([{openingValue:1000,closingValueBeforeExternalFlow:1100}]),.1);
 close(calculateTwr([{openingValue:1000,closingValueBeforeExternalFlow:1100},{openingValue:1600,closingValueBeforeExternalFlow:1760}]),.21);
 close(calculateTwr([{openingValue:1000,closingValueBeforeExternalFlow:900},{openingValue:1400,closingValueBeforeExternalFlow:1400}]),-.1);
 close(calculateTwr([{openingValue:1000,closingValueBeforeExternalFlow:0}]),-1);
 assert.equal(calculateTwr([]),null);
 assert.equal(calculateTwr([{openingValue:0,closingValueBeforeExternalFlow:100}]),null);
 assert.equal(calculateTwr([{openingValue:100,closingValueBeforeExternalFlow:-1}]),null);
 assert.equal(calculateTwr([{openingValue:100,closingValueBeforeExternalFlow:NaN}]),null);
});
test('XIRR ACT/365: lucro, perda, zero, fluxos simultâneos e ambiguidade',()=>{
 const close=(v:number|null,e:number)=>{assert.ok(v!==null);assert.ok(Math.abs(v-e)<1e-10);};
 const first={date:'2025-01-01',amount:-1000};
 close(calculateXirr([first,{date:'2026-01-01',amount:1100}]),.1);
 close(calculateXirr([first,{date:'2026-01-01',amount:900}]),-.1);
 close(calculateXirr([first,{date:'2026-01-01',amount:1000}]),0);
 close(calculateXirr([first,{date:'2025-07-01',amount:-500},{date:'2026-01-01',amount:1500}]),0);
 close(calculateXirr([{date:'2026-01-01',amount:1100},{...first,amount:-400},{...first,amount:-600}]),.1);
 assert.equal(calculateXirr([]),null);
 assert.equal(calculateXirr([first,{date:'2026-01-01',amount:-100}]),null);
 assert.equal(calculateXirr([first,{date:'2025-01-01',amount:1100}]),null);
 assert.equal(calculateXirr([first,{date:'2025-02-30',amount:1100}]),null);
 assert.equal(calculateXirr([first,{date:'2026-01-01',amount:NaN}]),null);
 assert.equal(calculateXirr([first,{date:'2026-01-01',amount:2300},{date:'2027-01-01',amount:-1320}]),null);
});

test('comparativos: capitalização, retorno real, índice e equivalência temporal',()=>{
 const close=(v:number|null,e:number)=>{assert.ok(v!==null);assert.ok(Math.abs(v-e)<1e-10);};
 close(compoundObservedReturns([.01,.02]),.0302);
 assert.equal(compoundObservedReturns([]),null);
 assert.equal(compoundObservedReturns([NaN]),null);
 assert.equal(compoundObservedReturns([-1.01]),null);
 close(indexLevelReturn(100000,110000),.1);
 assert.equal(indexLevelReturn(0,110000),null);
 const p={startDate:'2025-01-01',endDate:'2026-01-01',returnFraction:.12};
 const b={...p,returnFraction:.06};
 close(comparePeriodReturns(p,b)?.differencePercentagePoints??null,6);
 close(realPeriodReturn(p,b),1.12/1.06-1);
 assert.equal(comparePeriodReturns(p,{...b,endDate:'2026-02-01'}),null);
 assert.equal(comparePeriodReturns(p,{...b,returnFraction:NaN}),null);
 assert.equal(realPeriodReturn(p,{...b,returnFraction:-1}),null);
});
test('eventos corporativos: quantidade, custo, fluxo e idempotência',()=>{
 const initial:CorporatePosition={quantity:100,costBasis:1000,realizedProfit:0,appliedEventIds:[]};
 const date='2026-01-10';
 const apply=(p:CorporatePosition,e:CorporateAction)=>{const result=applyCorporateAction(p,e);assert.ok(result.ok);return result;};
 const split=apply(initial,{id:'split',date,type:'desdobramento',numerator:2,denominator:1});
 assert.equal(split.position.quantity,200);
 assert.equal(split.position.costBasis,1000);
 assert.equal(split.position.costBasis/split.position.quantity,5);
 assert.equal(split.cashFlow,0);
 const reverse=apply(split.position,{id:'reverse',date,type:'grupamento',numerator:1,denominator:4});
 assert.equal(reverse.position.quantity,50);
 assert.equal(reverse.position.costBasis,1000);
 const bonus=apply(reverse.position,{id:'bonus',date,type:'bonificacao',quantity:10,declaredUnitCost:3});
 assert.equal(bonus.position.quantity,60);
 assert.equal(bonus.position.costBasis,1030);
 assert.equal(bonus.cashFlow,0);
 const subscription=apply(bonus.position,{id:'subscription',date,type:'subscricao',quantity:10,unitPrice:8,costs:2});
 assert.equal(subscription.position.quantity,70);
 assert.equal(subscription.position.costBasis,1112);
 assert.equal(subscription.cashFlow,-82);
 const amortization=apply(subscription.position,{id:'amortization',date,type:'amortizacao',cashReceived:112});
 assert.equal(amortization.position.costBasis,1000);
 assert.equal(amortization.position.quantity,70);
 assert.equal(amortization.cashFlow,112);
 assert.equal(amortization.position.realizedProfit,0);
 assert.equal(applyCorporateAction(amortization.position,{id:'amortization',date,type:'amortizacao',cashReceived:112}).ok,false);
 assert.equal(applyCorporateAction(initial,{id:'fraction',date,type:'grupamento',numerator:1,denominator:3}).ok,false);
 assert.equal(applyCorporateAction(initial,{id:'excess',date,type:'amortizacao',cashReceived:1001}).ok,false);
 assert.equal(applyCorporateAction(initial,{id:'bad',date:'2026-02-30',type:'bonificacao',quantity:1,declaredUnitCost:0}).ok,false);
 assert.equal(applyCorporateAction(initial,{id:'bad',date,type:'desdobramento',numerator:1,denominator:2}).ok,false);
 assert.equal(initial.quantity,100);
 assert.deepEqual(initial.appliedEventIds,[]);
});

import { replayPortfolioLedger, type TickerCorporateAction } from '../src/utils/portfolioLedger.ts';

test('conciliação cronológica: compra, desdobramento, venda e amortização',()=>{
 const purchase={...tx('compra',100,'2026-01-01'),id:'buy'};
 const sale={...tx('venda',150,'2026-03-01'),id:'sale',unitPrice:6};
 const split:TickerCorporateAction={id:'split-ledger',ticker:'ITSA4',date:'2026-02-01',type:'desdobramento',numerator:2,denominator:1};
 const amortization:TickerCorporateAction={id:'amort-ledger',ticker:'ITSA4',date:'2026-04-01',type:'amortizacao',cashReceived:50};
 const result=replayPortfolioLedger([sale,purchase],[amortization,split]);
 assert.ok(result.ok);
 const p=result.positions.get('ITSA4')!;
 assert.equal(p.quantity,50);
 assert.equal(p.costBasis,200);
 assert.equal(p.realizedProfit,150);
 assert.equal(p.amortizations,50);
 assert.equal(replayPortfolioLedger([purchase,sale],[]).ok,false);
 assert.equal(replayPortfolioLedger([purchase,sale],[split,split]).ok,false);
 assert.equal(replayPortfolioLedger([purchase,sale],[{...split,date:sale.date}]).ok,false);
 assert.equal(replayPortfolioLedger([],[split]).ok,false);
 assert.equal(purchase.quantity,100);
});

test('persistência de eventos: backup, conta nova, histórico inválido e recálculo',()=>{
 const purchase={...tx('compra',100,'2026-01-01'),id:'persist-buy',ticker:'ITSA4',unitPrice:10,costs:0};
 const split:TickerCorporateAction={id:'persist-split',ticker:'ITSA4',date:'2026-02-01',type:'desdobramento',numerator:2,denominator:1};
 const state={...freshAccount(),portfolioTransactions:[purchase],corporateActions:[split]};
 const recovered=validateState(JSON.parse(JSON.stringify(state)));
 assert.ok(recovered);
 assert.deepEqual(recovered.corporateActions,[split]);
 assert.deepEqual(freshAccount().corporateActions,[]);
 const summary=computePortfolioSummary([],recovered.portfolioTransactions,[],undefined,recovered.corporateActions);
 assert.equal(summary.ledgerError,null);
 assert.equal(summary.positions[0].quantity,200);
 assert.equal(summary.positions[0].avgPrice,5);
 assert.equal(summary.totalInvested,1000);
 assert.equal(validateState({...state,corporateActions:[split,split]}),null);
 assert.equal(validateState({...state,corporateActions:[{...split,numerator:0}]}),null);
 assert.equal(validateState({...state,corporateActions:[{...split,date:'2026-01-01'}]}),null);
 assert.equal(validateState({...state,corporateActions:null}),null);
 assert.ok(validateState({...state,corporateActions:undefined}));
});

test('eventos corporativos sobrevivem à reabertura local e não vazam entre contas',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const data=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem:(key:string)=>data.get(key)??null,
   setItem:(key:string,value:string)=>{data.set(key,String(value));},
   removeItem:(key:string)=>{data.delete(key);}
 }});
 try{
   const purchase={...tx('compra',100,'2026-01-01'),id:'local-buy',ticker:'ITSA4',unitPrice:10,costs:0};
   const event:TickerCorporateAction={id:'local-split',ticker:'ITSA4',date:'2026-02-01',type:'desdobramento',numerator:2,denominator:1};
   const account={...freshAccount(),portfolioTransactions:[purchase],corporateActions:[event]};
   saveUserState('corporate-test-a',account);
   saveUserState('corporate-test-b',freshAccount());
   const reopened=loadUserState('corporate-test-a');
   assert.deepEqual(reopened.corporateActions,[event]);
   assert.deepEqual(loadUserState('corporate-test-b').corporateActions,[]);
   const result=computePortfolioSummary(reopened.assets,reopened.portfolioTransactions,reopened.dividends,undefined,reopened.corporateActions);
   assert.equal(result.ledgerError,null);
   assert.equal(result.positions[0].quantity,200);
   assert.equal(result.positions[0].avgPrice,5);
   assert.equal(result.totalInvested,1000);
 }finally{
   if(original)Object.defineProperty(globalThis,'localStorage',original);
   else Reflect.deleteProperty(globalThis,'localStorage');
 }
});
