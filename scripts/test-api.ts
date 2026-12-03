import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { freshAccount } from '../src/utils/stateValidation.ts';
if(process.env.NILO_TEST_DB!=='1'||process.env.FIREBASE_PROJECT_ID!=='demo-nilo'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099') throw Error('Execute somente no ambiente isolado de homologação.');
const base=process.env.NILO_API_URL??'http://127.0.0.1:3100';
const emulatorAdmin = getAuth(initializeApp({projectId:'demo-nilo'}));
async function createAccount(){
 const email=`test-${randomUUID()}@example.invalid`;
 const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-emulator-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'Nilo-test-password-1',returnSecureToken:true})});
 assert.equal(r.status,200,await r.clone().text());const j=await r.json();
 const unverifiedToken=j.idToken as string;
 await emulatorAdmin.updateUser(j.localId,{emailVerified:true});
 const login=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-emulator-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'Nilo-test-password-1',returnSecureToken:true})});
 assert.equal(login.status,200,await login.clone().text());
 return {email,unverifiedToken,token:(await login.json()).idToken as string};
}
async function api(path:string,token?:string,method='GET',body?:unknown){const r=await fetch(base+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,data:await r.json()};}
const a=await createAccount(),b=await createAccount();const path='/api/me/state';
try{
 assert.equal((await api(path)).status,401);
 assert.equal((await api(path,'invalid')).status,401);
 assert.equal((await api(path,a.unverifiedToken)).status,403);
 assert.deepEqual((await api(path,a.token)).data,{state:null,version:0,updatedAt:null});
 const first=freshAccount('Conta A',a.email); const other=freshAccount('Conta B',b.email);
 assert.equal((await api(path,a.token,'PUT',{state:{...first,transactions:null},version:0})).status,400);
 assert.equal((await api(path,a.token,'PUT',{state:first})).status,400);
 assert.equal((await api(path,a.token,'PUT',{state:first,version:-1})).status,400);
 assert.equal((await api(path,a.token,'PUT',{state:first,version:0})).status,200);
 assert.equal((await api(path,b.token)).data.state,null);
 assert.equal((await api(path,b.token,'PUT',{state:other,version:0})).status,200);
 const changes=[{...first,hideValues:true},{...first,theme:'dark'}];
 const writes=await Promise.all(changes.map(state=>api(path,a.token,'PUT',{state,version:1})));
 assert.deepEqual(writes.map(x=>x.status).sort(),[200,409]);
 const winner=(await api(path,a.token)).data; assert.equal(winner.version,2);
 assert.equal((await api(path,a.token,'PUT',{state:winner.state,version:1})).status,409);
 assert.deepEqual((await api(path,a.token)).data.state,winner.state);
 assert.equal((await api(path,b.token)).data.state.profile.name,'Conta B');
 const purchase={id:'qa-buy',ticker:'ITSA4',type:'compra',quantity:100,unitPrice:10,costs:0,date:'2026-01-01'};
 const corporateActions=[
  {id:'qa-split',ticker:'ITSA4',type:'desdobramento',date:'2026-02-01',numerator:2,denominator:1},
  {id:'qa-reverse',ticker:'ITSA4',type:'grupamento',date:'2026-03-01',numerator:1,denominator:2},
  {id:'qa-bonus',ticker:'ITSA4',type:'bonificacao',date:'2026-04-01',quantity:10,declaredUnitCost:0},
  {id:'qa-sub',ticker:'ITSA4',type:'subscricao',date:'2026-05-01',quantity:10,unitPrice:8,costs:0},
  {id:'qa-amort',ticker:'ITSA4',type:'amortizacao',date:'2026-06-01',cashReceived:50}
 ];
 const corporateState={...winner.state,portfolioTransactions:[purchase],corporateActions};
 assert.equal((await api(path,a.token,'PUT',{state:corporateState,version:2})).status,200);
 const saved=await api(path,a.token);
 assert.equal(saved.data.version,3);
 assert.deepEqual(saved.data.state.corporateActions,corporateActions);
 assert.deepEqual((await api(path,b.token)).data.state.corporateActions,[]);
 assert.equal((await api(path,a.token,'PUT',{state:{...corporateState,corporateActions:[...corporateActions,corporateActions[0]]},version:3})).status,400);
 assert.equal((await api(path,a.token,'PUT',{state:corporateState,version:2})).status,409);
 assert.deepEqual((await api(path,a.token)).data.state.corporateActions,corporateActions);
 console.log('Eventos corporativos: gravação e leitura PostgreSQL via API, isolamento, duplicidade e versão aprovados.');

 assert.equal((await api('/api/community/posts')).status,404);
 assert.equal((await api('/api/community/posts',a.token)).status,404);
 assert.equal((await api('/api/community/posts',a.token,'POST',{content:'Teste',group:'Iniciantes'})).status,404);
 assert.equal((await api('/api/community/posts/1/like',a.token,'POST',{liked:true})).status,404);
 assert.equal((await api(path,b.token,'DELETE')).status,200);
 assert.equal((await api(path,a.token,'DELETE')).status,200);
 assert.equal((await api(path,a.token)).status,401);
 assert.equal((await api(path,a.token,'PUT',{state:first,version:2})).status,401);
 assert.equal((await api('/api/community/posts')).status,404);
 console.log('API: autenticação simulada, isolamento, backup inválido, conflito 409, rotas sociais desativadas e exclusão de contas de teste aprovados.');
}finally{await Promise.all([api(path,a.token,'DELETE'),api(path,b.token,'DELETE')]);}
