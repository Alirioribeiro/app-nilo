import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
if(process.env.NILO_TEST_DB!=='1'||process.env.FIREBASE_PROJECT_ID!=='demo-nilo'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw Error('Somente ambiente isolado.');
const require=createRequire(resolve(process.env.NILO_TOOLS_DIR,'package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
const page=await ctx.newPage();page.setDefaultTimeout(30000);
const base=process.env.NILO_API_URL??'http://127.0.0.1:3100';
const email=()=>`browser-${randomUUID()}@example.invalid`;
const aEmail=email(),bEmail=email();
const get=async token=>{const r=await fetch(base+'/api/me/state',{headers:{Authorization:`Bearer ${token}`}});assert.equal(r.status,200);return r.json();};
const put=async(token,state,version)=>fetch(base+'/api/me/state',{method:'PUT',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({state,version})});
const waitSynced=()=>page.getByRole('status').filter({hasText:'Sincronizado.'}).waitFor();
const hidden=()=>page.getByRole('button',{name:'Mostrar valores',exact:true}).first();
const shown=()=>page.getByRole('button',{name:'Ocultar valores',exact:true}).first();
const login=(email,create)=>page.evaluate(async ({email,create})=>(await import('/scripts/browser-auth-fixture.ts')).login(email,create),{email,create});
const logout=()=>page.evaluate(async ()=>(await import('/scripts/browser-auth-fixture.ts')).logout());
// Guest-only mobile regression: the same bundled mascot is reused across views.
async function verifyAvatar() {
 const mobile=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 try {
  const p=await mobile.newPage();p.setDefaultTimeout(30000);await p.goto(base);
  const photo=p.locator('.nilo-avatar-image').first();await photo.waitFor();
  await p.waitForFunction(()=>{const img=document.querySelector('.nilo-avatar-image');return img?.complete&&img.naturalWidth===512;});
  const source=await photo.getAttribute('src');assert.ok(source?.includes('idle'));
  assert.equal(await p.locator('.nilo-avatar-float').first().evaluate(el=>getComputedStyle(el).animationName),'none');
  const nav=p.getByRole('navigation',{name:'Navegação principal'});
  await nav.getByRole('button',{name:'Conecta',exact:true}).click();await p.getByRole('button',{name:'Jornada',exact:true}).click();
  assert.equal(await photo.getAttribute('src'),source);
  await nav.getByRole('button',{name:'Menu',exact:true}).click();await p.getByRole('button',{name:/Meu Avatar.*Personalize/}).click();
  assert.equal(await photo.getAttribute('src'),source);
  await p.getByRole('button',{name:'Loja de Avatares',exact:true}).click();
  const owl=p.locator('article').filter({has:p.getByRole('heading',{name:'Nilo (Padrão)',exact:true})});
  assert.equal(await owl.locator('.nilo-avatar-image').getAttribute('src'),source);
  const bull=p.locator('article').filter({has:p.getByRole('heading',{name:'Touro Investidor',exact:true})});
  assert.notEqual(await bull.locator('.nilo-avatar-image').getAttribute('src'),source);
  await bull.getByRole('button',{name:'Experimentar',exact:true}).click();
  await nav.getByRole('button',{name:'Início',exact:true}).click();assert.equal(await photo.getAttribute('src'),source);
  console.log('Avatar: mesma imagem entre telas, prévia sem equipar, movimento reduzido.');
 } finally {await mobile.close();}
}
let a,b;
try{
 await verifyAvatar();
 await page.goto(base);await shown().waitFor();await shown().click();await hidden().waitFor();
 a=await login(aEmail,true);await waitSynced();await shown().waitFor();assert.equal((await get(a.token)).state.hideValues,false);
 // Fail PUT repeatedly, then restore network and ensure the journal is sent.
 let failures=0;const block=async route=>{if(route.request().method()==='PUT'){failures++;await route.fulfill({status:503,contentType:'application/json',body:'{}'});}else await route.continue();};
 await page.route('**/api/me/state',block);await shown().click();await page.getByText('Sincronização pendente. Nova tentativa automática.',{exact:true}).waitFor();assert.ok(failures>0);await hidden().waitFor();
 await page.unroute('**/api/me/state',block);await waitSynced();assert.equal((await get(a.token)).state.hideValues,true);
 // A distinct session writes the same account while the browser holds unsent changes.
 await page.route('**/api/me/state',block);await hidden().click();await page.getByText('Sincronização pendente. Nova tentativa automática.',{exact:true}).waitFor();
 const old=await get(a.token);assert.equal((await put(a.token,{...old.state,theme:'dark'},old.version)).status,200);
 await page.unroute('**/api/me/state',block);await page.getByRole('button',{name:'Exportar backup local'}).waitFor();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Restaurar versão da nuvem'}).click();await hidden().waitFor();await waitSynced();
 await logout();await hidden().waitFor();
 b=await login(bEmail,true);await waitSynced();await shown().waitFor();assert.equal((await get(b.token)).state.hideValues,false);
 await logout();await hidden().waitFor();await login(aEmail,false);await waitSynced();await hidden().waitFor();
 // Deletion failure keeps auth and local state; the next successful request logs out.
 const blockDelete=async route=>route.request().method()==='DELETE'?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue();
 await page.route('**/api/me/state',blockDelete);
 await page.getByRole('button',{name:'Abrir menu da conta',exact:true}).click(); await page.getByRole('button',{name:'Conta Google & Nuvem',exact:true}).click();
 const deleteBtn=page.getByRole('button',{name:/Excluir meus dados/});const confirm=page.getByRole('button',{name:'Confirmar exclusão'});
 await deleteBtn.click();await confirm.click();await page.getByText('Exclusão não confirmada. Dados locais preservados.',{exact:false}).or(page.getByText('Exclusão não confirmada. Dados e sessão preservados.',{exact:true})).first().waitFor();assert.ok((await get(a.token)).state);
 await page.unroute('**/api/me/state',blockDelete);await deleteBtn.click();await confirm.click();
 await page.getByRole('button',{name:'Entrar com Google',exact:true}).waitFor();assert.equal((await get(a.token)).state,null);
 console.log('Navegador: visitante, troca de contas, reenvio após HTTP 503, conflito, restauração e exclusão confirmada.');
}catch(e){await page.screenshot({path:'/tmp/nilo-browser-failure.png',fullPage:true}).catch(()=>{});throw e;}finally{for(const u of [a,b])if(u)await fetch(base+'/api/me/state',{method:'DELETE',headers:{Authorization:`Bearer ${u.token}`}}).catch(()=>{});await browser.close();}
