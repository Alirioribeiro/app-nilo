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
 const post=await api('/api/community/posts',a.token,'POST',{content:'Publicação de homologação',group:'Iniciantes'});assert.equal(post.status,201);
 const id=post.data.post.id; const like=`/api/community/posts/${id}/like`;
 const repeated=await Promise.all([api(like,b.token,'POST',{liked:true}),api(like,b.token,'POST',{liked:true})]);
 for(const r of repeated){assert.equal(r.status,200);assert.deepEqual(r.data,{likes:1,likedByMe:true});}
 assert.equal((await api('/api/community/posts',a.token)).data.posts.find((p:any)=>p.id===id).likedByMe,false);
 for(let i=0;i<2;i++)assert.deepEqual((await api(like,b.token,'POST',{liked:false})).data,{likes:0,likedByMe:false});
 await api(like,b.token,'POST',{liked:true});
 assert.equal((await api(path,b.token,'DELETE')).status,200);
 assert.equal((await api('/api/community/posts',a.token)).data.posts.find((p:any)=>p.id===id).likes,0);
 assert.equal((await api(path,a.token,'DELETE')).status,200);
 assert.equal((await api(path,a.token)).status,401);
 assert.equal((await api(path,a.token,'PUT',{state:first,version:2})).status,401);
 assert.ok(!(await api('/api/community/posts')).data.posts.some((p:any)=>p.id===id));
 console.log('API: autenticação simulada, isolamento, backup inválido, conflito 409, curtidas e cascata aprovados.');
}finally{await Promise.all([api(path,a.token,'DELETE'),api(path,b.token,'DELETE')]);}
