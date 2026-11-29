import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { INITIAL_STATE } from '../data/initialState';
import { freshAccount, validateState } from '../utils/stateValidation';
import type { NiloAppState } from '../types/nilo';
const GUEST = 'nilo_app_state_v1';
const prefix = 'nilo_google_state_v2_';
type Draft = { state: NiloAppState; version: number | null; pending: boolean; conflict?: boolean; inflight?: { state: NiloAppState; version: number }; savedAt?: number };
type Context = { user: User | null; key: string; draft: Draft; paused: boolean; running?: Promise<void> };
function read<T>(key: string): T | null { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } }
function write(key: string, data: unknown) { localStorage.setItem(key, JSON.stringify(data)); }
function guest(): Context { return {user:null,key:GUEST,draft:{state:validateState(read(GUEST)) ?? structuredClone(INITIAL_STATE),version:null,pending:false},paused:false}; }
// Per-tab journal prevents a second tab from overwriting this tab's unsent edits.
function tabId() { const id=crypto.randomUUID(); let previous:string|null=null;try { previous=sessionStorage.getItem('nilo_tab_id');sessionStorage.setItem('nilo_tab_id',id); }catch{} return {id,previous}; }
function recover(key:string,previous:string|null):Draft|null {
 const own=previous?read<Draft>(`${key}_draft_${previous}`):null;
 if(own?.pending||own?.conflict)return own;
 try { const drafts:Draft[]=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(key+'_draft_')){const d=read<Draft>(k);if(d?.pending||d?.conflict)drafts.push(d);}}if(drafts.length)return drafts.sort((a,b)=>(b.savedAt??0)-(a.savedAt??0))[0]; }catch{}
 return read<Draft>(key)??own;
}
function same(a: unknown,b: unknown): boolean { const canon=(v:unknown):unknown=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,canon(x)])):v; return JSON.stringify(canon(a))===JSON.stringify(canon(b)); }
export function useAccountState() {
 const [{id,previous:previousTab}] = useState(tabId);
 const [initial] = useState(guest);
 const ctx=useRef(initial);
 const [state,render]=useState(initial.draft.state);
 const [user,setUser]=useState<User|null>(null);
 const [status,setStatus]=useState('');
 const [conflict,setConflict]=useState(false);
 const [deleting,setDeleting]=useState(false);
 const [authLoading,setAuthLoading]=useState(Boolean(auth));
 const journal=(c:Context)=>`${c.key}_draft_${id}`;
 const publish=(c:Context)=>{ if(ctx.current===c){render(c.draft.state);setConflict(Boolean(c.draft.conflict));} };
 const persist=(c:Context)=>{try { if(c.user){c.draft.savedAt=Date.now();write(journal(c),c.draft); if(!c.draft.pending&&!c.draft.conflict) {write(c.key,c.draft);for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k!==journal(c)&&k.startsWith(c.key+'_draft_')){const d=read<Draft>(k);if(d&&same(d.state,c.draft.state))localStorage.removeItem(k);}}}} else write(GUEST,c.draft.state); } catch { if(ctx.current===c)setStatus('Armazenamento local indisponível. Exporte um backup antes de sair.'); } };
 const renderedContext=ctx.current;
 const setState=(action: NiloAppState | ((s:NiloAppState)=>NiloAppState))=>{const c=ctx.current;if(c!==renderedContext||c.paused||authLoading)return;const next=typeof action==='function'?action(c.draft.state):action;if(next===c.draft.state)return;c.draft={...c.draft,state:next,pending:!!c.user};if(c.user&&!c.draft.conflict)setStatus('Alterações pendentes.');persist(c);publish(c);};
 const request=async(c:Context,method='GET',body?:unknown)=>fetch('/api/me/state',{method,cache:'no-store',headers:{Authorization:`Bearer ${await c.user!.getIdToken()}`,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const sync=async(c:Context)=>{
  if(!c.user||c.paused||c.running||c.draft.conflict||!navigator.onLine)return;
  const run=async()=>{try{
   if(c.draft.version===null || !c.draft.pending){
    const res=await request(c);if(!res.ok)throw Error(`HTTP ${res.status}`);const data=await res.json();if(ctx.current!==c||c.paused)return;
    const remote=data.state===null?null:validateState(data.state);if(data.state!==null&&!remote)throw Error('Estado da nuvem inválido');
    if(!Number.isSafeInteger(data.version)||data.version<0)throw Error('Versão inválida');
    if((c.draft.pending && remote && c.draft.version!==data.version && !same(remote,c.draft.state)) || (!remote && (c.draft.version??0)>0)){c.draft.conflict=true;persist(c);publish(c);setStatus('Conflito: alterações locais preservadas.');return;}
    if(remote){if(!c.draft.pending||same(remote,c.draft.state))c.draft={state:remote,version:data.version,pending:false};else c.draft.version=data.version;}else{c.draft={...c.draft,version:0,pending:true};}
    persist(c);publish(c);
   }
   if(!c.draft.pending){if(ctx.current===c)setStatus('Sincronizado.');return;}if(c.paused||ctx.current!==c)return;
   const sent=c.draft.inflight??{state:c.draft.state,version:c.draft.version!};c.draft.inflight=sent;persist(c);
   const snapshot=sent.state;const version=sent.version;
   const res=await request(c,'PUT',{state:snapshot,version});
   if(res.status===409){
    // A response may have been lost after commit: accept only an identical remote state.
    const remoteRes=await request(c);if(!remoteRes.ok)throw Error(`HTTP ${remoteRes.status}`);const data=await remoteRes.json();
    if(data.state&&same(validateState(data.state),snapshot)&&Number.isSafeInteger(data.version)){c.draft.version=data.version;c.draft.pending=!same(c.draft.state,snapshot);delete c.draft.inflight;}else c.draft.conflict=true;
   }else{if(!res.ok)throw Error(`HTTP ${res.status}`);const data=await res.json();if(!Number.isSafeInteger(data.version))throw Error('Versão inválida');c.draft.version=data.version;c.draft.pending=!same(c.draft.state,snapshot);delete c.draft.inflight;}
   persist(c);publish(c);if(ctx.current===c)setStatus(c.draft.conflict?'Conflito: alterações locais preservadas.':c.draft.pending?'Alterações pendentes.':'Sincronizado.');
  }catch(e){if(ctx.current===c)setStatus('Sincronização pendente. Nova tentativa automática.');}};
  c.running=run();try{await c.running;}finally{c.running=undefined;}
 };
 useEffect(()=>{if(!auth)return;return onAuthStateChanged(auth,u=>{
  const previous=ctx.current;if(previous.user?.uid===u?.uid&&u){previous.user=u;setUser(u);setAuthLoading(false);return;}
  previous.paused=true;
  if(!u)ctx.current=guest();else{
   const key=prefix+encodeURIComponent(u.uid);const candidate=read<Draft>(`${key}_draft_${id}`)??recover(key,previousTab);const valid=validateState(candidate?.state);
   ctx.current={user:u,key,draft:valid&&candidate?{...candidate,state:valid}:{state:freshAccount(u.displayName??'Investidor',u.email??''),version:null,pending:false},paused:false};
  }
  setUser(u);setStatus(ctx.current.draft.conflict?'Conflito: alterações locais preservadas.':'');setDeleting(false);setAuthLoading(false);publish(ctx.current);if(ctx.current.user)persist(ctx.current);void sync(ctx.current);
 });},[]);
 useEffect(()=>{const tick=()=>void sync(ctx.current);const timer=window.setInterval(tick,3000);window.addEventListener('online',tick);return()=>{clearInterval(timer);window.removeEventListener('online',tick);};},[]);
 const restore=async()=>{const c=ctx.current;if(!c.user||c.paused||c.running||!window.confirm('Substituir alterações locais pela versão da nuvem? Exporte um backup antes.'))return;c.paused=true;try{const res=await request(c);if(!res.ok)throw Error();const data=await res.json();if(ctx.current!==c)return;const remote=data.state===null?freshAccount(c.user.displayName??'Investidor',c.user.email??''):validateState(data.state);if(!remote||!Number.isSafeInteger(data.version))throw Error();const discarded=c.draft.state;for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith(c.key+'_draft_')&&same(read<Draft>(k)?.state,discarded))localStorage.removeItem(k);}c.draft={state:remote,version:data.version,pending:false};persist(c);publish(c);setStatus('Versão da nuvem restaurada.');}catch{setStatus('Não foi possível restaurar. Dados locais preservados.');}finally{c.paused=false;}};
 const deleteData=async()=>{const c=ctx.current;if(c.paused)return false;c.paused=true;setDeleting(true);try{await c.running;if(c.user){const res=await request(c,'DELETE');if(!res.ok)throw Error(`HTTP ${res.status}`);const data=await res.json();if(!data.ok)throw Error();for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k===c.key||k?.startsWith(c.key+'_draft_'))localStorage.removeItem(k); }c.draft={state:freshAccount(),version:null,pending:false};publish(c);}else{localStorage.removeItem(GUEST);ctx.current=guest();ctx.current.draft.state=freshAccount();persist(ctx.current);publish(ctx.current);}return true;}catch{c.paused=false;if(ctx.current===c)setStatus('Exclusão não confirmada. Dados e sessão preservados.');return false;}finally{if(ctx.current===c||!c.user)setDeleting(false);}};
 return {state,setState,user,status,conflict,restore,deleteData,deleting,authLoading,accountRef:ctx};
}
