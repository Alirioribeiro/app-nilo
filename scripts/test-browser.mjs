import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

if (
  process.env.NILO_TEST_DB !== '1' ||
  process.env.FIREBASE_PROJECT_ID !== 'demo-nilo' ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099'
) {
  throw Error('Somente ambiente isolado.');
}

const require = createRequire(resolve(process.env.NILO_TOOLS_DIR, 'package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  serviceWorkers: 'block',
});
const page = await ctx.newPage();
page.setDefaultTimeout(30000);
const base = process.env.NILO_API_URL ?? 'http://127.0.0.1:3100';
const email = () => `browser-${randomUUID()}@example.invalid`;
const aEmail = email();
const bEmail = email();

const get = async (token) => {
  const r = await fetch(base + '/api/me/state', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(r.status, 200);
  return r.json();
};

const put = async (token, state, version) =>
  fetch(base + '/api/me/state', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ state, version }),
  });

const waitSynced = () =>
  page.getByRole('status').filter({ hasText: 'Sincronizado.' }).waitFor();
const hidden = () =>
  page.getByRole('button', { name: 'Mostrar valores', exact: true }).first();
const shown = () =>
  page.getByRole('button', { name: 'Ocultar valores', exact: true }).first();
const login = (userEmail, create) =>
  page.evaluate(
    async ({ email: e, create: c }) =>
      (await import('/scripts/browser-auth-fixture.ts')).login(e, c),
    { email: userEmail, create }
  );
const logout = () =>
  page.evaluate(async () =>
    (await import('/scripts/browser-auth-fixture.ts')).logout()
  );

// Regressão mobile no padrão Nilo 2.0 Signature (4 abas + Menu no topo + mascote consistente)
async function verifyAvatarAndNav() {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  try {
    const p = await mobile.newPage();
    p.setDefaultTimeout(30000);
    await p.goto(base);
    const photo = p.locator('img[alt="Coruja Nilo"]').first();
    await photo.waitFor();
    await p.waitForFunction(() => {
      const img = document.querySelector('img[alt="Coruja Nilo"]');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    const nav = p.getByRole('navigation', { name: 'Navegação inferior' });
    await nav.getByRole('button', { name: 'Academia', exact: true }).click();
    await p.getByRole('button', { name: 'Abrir Menu', exact: true }).click();
    await nav.getByRole('button', { name: 'Início', exact: true }).click();
    await photo.waitFor();
    console.log('Avatar e navegação Nilo 2.0 Signature validados no mobile.');

    await nav.getByRole('button', { name: 'Finanças', exact: true }).click();
    await p.getByRole('tab', { name: 'Movimentações', exact: true }).click();
    const input = p.getByLabel('Selecionar arquivo CSV');
    const file = {name:'extrato-teste.csv',mimeType:'text/csv',buffer:Buffer.from('data;descricao;valor;tipo;categoria\n01/12/2026;Mercado QA CEO-009;35,90;despesa;Alimentação')};
    const imported = () => p.evaluate(async () => {
      const { loadUserState, GUEST_UID } = await import('/src/services/storage.ts');
      return loadUserState(GUEST_UID).transactions.filter(tx => tx.title === 'Mercado QA CEO-009');
    });
    await input.setInputFiles(file);
    await p.getByText('1 novos • 0 possíveis duplicados excluídos • 0 inválidos',{exact:true}).waitFor();
    const confirm = p.getByRole('button',{name:'Confirmar importação de 1 registros',exact:true});
    assert.equal(await confirm.isEnabled(),false);
    assert.equal((await imported()).length,0);
    await p.getByRole('checkbox',{name:'Revisei os lançamentos, tipos e categorias.'}).check();
    await confirm.click();
    // Poll the actual persisted snapshot, not an async predicate that can be
    // treated as a truthy Promise before the debounced write completes.
    await p.waitForFunction(() => {
      const raw = localStorage.getItem('nilo_user_state_v1_guest_offline');
      if (!raw) return false;
      const rows = JSON.parse(raw).transactions.filter(tx => tx.title === 'Mercado QA CEO-009');
      return rows.length === 1 && rows[0].amount === 35.9;
    });
    assert.equal((await imported()).length,1);
    await input.setInputFiles(file);
    await p.getByText('0 novos • 1 possíveis duplicados excluídos • 0 inválidos',{exact:true}).waitFor();
    assert.equal(await p.getByRole('button',{name:'Confirmar importação de 0 registros',exact:true}).isEnabled(),false);
    assert.equal((await imported()).length,1);
    console.log('CSV CEO-009: prévia, confirmação explícita, persistência local e reimportação sem duplicação validadas.');

  } finally {
    await mobile.close();
  }
}

let a;
let b;
try {
  // ALT-020: independent visual laboratory, no financial data or API traffic.
  const labContext = await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  try {
    const lab = await labContext.newPage();
    const apiRequests = [];
    lab.on('request', req => { if (new URL(req.url()).pathname.startsWith('/api/')) apiRequests.push(req.url()); });
    await lab.goto(base + '/design-lab.html');
    await lab.getByRole('heading',{name:'Nilo Design Lab'}).waitFor();
    const btn = lab.getByRole('button',{name:'Testar interação'});
    await btn.click();
    await lab.getByRole('status').filter({hasText:'Toques: 1'}).waitFor();
    assert.equal(await lab.getByRole('button',{name:'Indisponível'}).isDisabled(),true);
    assert.ok(await btn.evaluate(el=>el.getBoundingClientRect().height >= 44),'Área de toque mínima');
    assert.ok(await lab.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),'Sem overflow horizontal');
    assert.equal(await lab.evaluate(()=>localStorage.length),0);
    assert.deepEqual(apiRequests,[]);
    console.log('Design Lab: renderização, interação, botão desabilitado, toque e isolamento aprovados.');
  } finally { await labContext.close(); }
  await verifyAvatarAndNav();

  // E1-01/E1-03: regressão explícita de carteira sem ativos.
  for (const width of [320, 390]) {
    const emptyContext = await browser.newContext({
      viewport: { width, height: 844 }, serviceWorkers: 'block',
    });
    try {
      const p = await emptyContext.newPage();
      const errors = [];
      p.on('pageerror', error => errors.push(error.message));
      await p.goto(base);
      await p.evaluate(async () => {
        const { saveUserState, createFreshAccountState, GUEST_UID } = await import('/src/services/storage.ts');
        const state = createFreshAccountState('QA', '');
        state.assets = [];
        state.portfolioTransactions = [];
        saveUserState(GUEST_UID, state);
      });
      await p.reload();
      await p.getByRole('navigation', { name: 'Navegação inferior' }).getByRole('button', { name: 'Investir', exact: true }).click();
      await p.getByRole('tablist', { name: 'Seções de Investir' }).getByRole('tab', { name: 'Carteira', exact: true }).click();
      await p.getByText('Minha Carteira', { exact: true }).first().waitFor();
      assert.equal(await p.getByText('Algo deu errado', { exact: false }).count(), 0);
      assert.deepEqual(errors, [], 'Erros JavaScript na carteira vazia');
      console.log('Carteira vazia validada em ' + width + ' px.');
    } finally {
      await emptyContext.close();
    }
  }

  // Guest fixture: use real form controls and confirm the saved records.
  const corporateCtx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  try {
    const p=await corporateCtx.newPage();
    // Seed on a same-origin blank document before React mounts, so pagehide cannot overwrite the fixture.
    const fixtureUrl = new URL('/__nilo_qa_fixture__', base).href;
    await p.route(fixtureUrl, route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA fixture</title>'}));
    await p.goto(fixtureUrl);
    await p.evaluate(async ()=>{
      const {saveUserState,createFreshAccountState,GUEST_UID,loadUserState,readUserStateFromIndexedDB}=await import('/src/services/storage.ts');
      const s=createFreshAccountState('QA','');
      s.portfolioTransactions=[{id:'form-buy',ticker:'ITSA4',type:'compra',quantity:100,unitPrice:10,costs:0,date:'2026-01-01'}];
      saveUserState(GUEST_UID,s);
      if(loadUserState(GUEST_UID).portfolioTransactions[0]?.id!=='form-buy') throw new Error('Invalid corporate fixture in localStorage');
      const deadline=Date.now()+5000;
      while(Date.now()<deadline){
        if((await readUserStateFromIndexedDB(GUEST_UID))?.portfolioTransactions[0]?.id==='form-buy') return;
        await new Promise(resolve=>setTimeout(resolve,50));
      }
      throw new Error('Corporate fixture not persisted in IndexedDB');
    });
    await p.goto(base);
    await p.getByRole('navigation',{name:'Navegação inferior'}).getByRole('button',{name:'Investir',exact:true}).click();
    await p.getByRole('tablist',{name:'Seções de Investir'}).getByRole('tab',{name:'Carteira',exact:true}).click();
    await p.getByRole('tablist',{name:'Seções da Carteira'}).getByRole('tab',{name:'ativos',exact:true}).click();
    const form=p.locator('form').filter({has:p.getByRole('heading',{name:'Registrar evento corporativo',exact:true})});
    await form.getByLabel('Ativo',{exact:true}).selectOption('ITSA4');
    const cases=[
      ['desdobramento','2026-02-01',['2','1']],
      ['grupamento','2026-03-01',['1','2']],
      ['bonificacao','2026-04-01',['10','0']],
      ['subscricao','2026-05-01',['10','8','0']],
      ['amortizacao','2026-06-01',['50']]
    ];
    for(let i=0;i<cases.length;i++){
      const [kind,date,values]=cases[i];
      await form.getByLabel('Evento',{exact:true}).selectOption(kind);
      await form.getByLabel('Data efetiva',{exact:true}).fill(date);
      for(let k=0;k<values.length;k++)await form.locator('input[inputmode="decimal"]').nth(k).fill(values[k]);
      await form.getByRole('button',{name:'Registrar evento',exact:true}).click();
      await p.waitForFunction(({count,kind})=>{
        const raw=localStorage.getItem('nilo_user_state_v1_guest_offline');
        const events=raw?JSON.parse(raw).corporateActions:undefined;
        return events?.length===count&&events[count-1].type===kind;
      },{count:i+1,kind});
    }
    await p.reload();
    const saved=await p.evaluate(async ()=>{
      const {loadUserState,GUEST_UID}=await import('/src/services/storage.ts');
      const {computePortfolioSummary}=await import('/src/utils/finance.ts');
      const s=loadUserState(GUEST_UID);
      const summary=computePortfolioSummary(s.assets,s.portfolioTransactions,s.dividends,undefined,s.corporateActions);
      return {kinds:s.corporateActions.map(e=>e.type),quantity:summary.positions[0].quantity,cost:summary.totalInvested,error:summary.ledgerError};
    });
    assert.deepEqual(saved,{kinds:cases.map(c=>c[0]),quantity:120,cost:1030,error:null});
    console.log('Cinco formulários corporativos: preenchimento, gravação, reabertura e recálculo aprovados.');
  } finally {await corporateCtx.close();}

  // Real Chromium IndexedDB, separate disposable account keys.
  const offline = await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
  try {
    const p = await offline.newPage();
    await p.goto(base);
    const uid='qa-corporate-'+randomUUID();
    const other=uid+'-other';
    const result=await p.evaluate(async ({uid,other})=>{
      const {saveUserState,readUserStateFromIndexedDB,createFreshAccountState}=await import('/src/services/storage.ts');
      const s=createFreshAccountState('QA','qa@example.invalid');
      s.portfolioTransactions=[{id:'idb-buy',ticker:'ITSA4',type:'compra',quantity:100,unitPrice:10,costs:0,date:'2026-01-01'}];
      s.corporateActions=[{id:'idb-split',ticker:'ITSA4',type:'desdobramento',date:'2026-02-01',numerator:2,denominator:1}];
      saveUserState(uid,s);
      saveUserState(other,createFreshAccountState('Other','other@example.invalid'));
      for(let i=0;i<100;i++){
        const a=await readUserStateFromIndexedDB(uid);
        const b=await readUserStateFromIndexedDB(other);
        if(a?.corporateActions?.length===1 && b){
          localStorage.removeItem('nilo_user_state_v1_'+uid);
          return {saved:a.corporateActions,isolated:b.corporateActions};
        }
        await new Promise(r=>setTimeout(r,50));
      }
      throw Error('IndexedDB não persistiu os eventos');
    },{uid,other});
    assert.equal(result.saved[0].id,'idb-split');
    assert.deepEqual(result.isolated,[]);
    await p.reload();
    const recovered=await p.evaluate(async uid=>{
      const {readUserStateFromIndexedDB}=await import('/src/services/storage.ts');
      const {computePortfolioSummary}=await import('/src/utils/finance.ts');
      const state=await readUserStateFromIndexedDB(uid);
      if(!state)throw Error('Evento não recuperado do IndexedDB');
      const s=computePortfolioSummary(state.assets,state.portfolioTransactions,state.dividends,undefined,state.corporateActions);
      return {events:state.corporateActions.length,quantity:s.positions[0].quantity,avgPrice:s.positions[0].avgPrice,error:s.ledgerError,local:localStorage.getItem('nilo_user_state_v1_'+uid)};
    },uid);
    assert.deepEqual(recovered,{events:1,quantity:200,avgPrice:5,error:null,local:null});
    console.log('IndexedDB real: recuperação após reload sem cópia localStorage e isolamento de eventos aprovados.');
  } finally { await offline.close(); }

  await page.goto(base);
  await shown().waitFor();
  await shown().click();
  await hidden().waitFor();

  a = await login(aEmail, true);
  await waitSynced();
  await shown().waitFor();
  assert.equal((await get(a.token)).state.hideValues, false);

  const openPrivacy = async () => {
    await page.getByRole('button', { name: 'Abrir perfil e privacidade', exact: true }).click();
    await page.getByRole('button', { name: 'Conta Google & Nuvem', exact: true }).click();
    return page.getByRole('checkbox', { name: /Concordo com o armazenamento dos meus registros financeiros/ });
  };
  const closePrivacy = () => page.getByRole('button', { name: 'Fechar tela de conta' }).click();
  const waitConsent = async (token, accepted) => {
    for (let i=0;i<60;i++) {
      const profile = (await get(token)).state.profile;
      if (profile.lgpdConsentAccepted === accepted &&
          (accepted ? profile.lgpdConsentVersion === 'nilo-privacy-v1' && Number.isFinite(Date.parse(profile.lgpdConsentDate)) : !profile.lgpdConsentVersion && !profile.lgpdConsentDate)) return;
      await new Promise(resolve => setTimeout(resolve,500));
    }
    throw Error('Consentimento não persistiu conforme esperado');
  };
  let consent = await openPrivacy();
  assert.equal(await consent.isChecked(),false);
  await consent.check();
  await closePrivacy();
  await waitConsent(a.token,true);

  // Simula falha HTTP 503 repetida no PUT, restaura rede e valida reenvio automático
  let failures = 0;
  const block = async (route) => {
    if (route.request().method() === 'PUT') {
      failures++;
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: '{}',
      });
    } else {
      await route.continue();
    }
  };
  await page.route('**/api/me/state', block);
  await shown().click();
  await page
    .getByRole('status')
    .filter({ hasText: 'Sincronização pendente. Nova tentativa automática.' })
    .waitFor();
  assert.ok(failures > 0);
  await hidden().waitFor();
  await page.unroute('**/api/me/state', block);
  await waitSynced();
  assert.equal((await get(a.token)).state.hideValues, true);

  // Outra sessão grava na nuvem enquanto o navegador tem alteração pendente offline/503
  await page.route('**/api/me/state', block);
  await hidden().click();
  await page
    .getByRole('status')
    .filter({ hasText: 'Sincronização pendente. Nova tentativa automática.' })
    .waitFor();
  const old = await get(a.token);
  assert.equal(
    (await put(a.token, { ...old.state, hideValues: true }, old.version)).status,
    200
  );
  await page.unroute('**/api/me/state', block);
  await page
    .getByRole('status')
    .filter({ hasText: 'Conflito: alterações locais preservadas.' })
    .waitFor();

  await page.getByRole('button', { name: 'Abrir perfil e privacidade', exact: true }).click();
  await page.getByRole('button', { name: 'Conta Google & Nuvem', exact: true }).click();
  await page.getByRole('button', { name: 'Restaurar versão da nuvem' }).first().click();
  await page.getByRole('button', { name: 'Confirmar restauração' }).click();
  await page.getByRole('button', { name: 'Fechar tela de conta' }).click();
  await hidden().waitFor();
  await waitSynced();

  await logout();
  await hidden().waitFor();
  b = await login(bEmail, true);
  await waitSynced();
  await shown().waitFor();
  assert.equal((await get(b.token)).state.hideValues, false);
  consent = await openPrivacy();
  assert.equal(await consent.isChecked(),false);
  await closePrivacy();
  await waitConsent(b.token,false);

  await logout();
  await hidden().waitFor();
  await login(aEmail, false);
  await waitSynced();
  await hidden().waitFor();

  consent = await openPrivacy();
  assert.equal(await consent.isChecked(),true);
  await consent.uncheck();
  await closePrivacy();
  await waitConsent(a.token,false);
  console.log('LGPD: aceite persistido, isolamento entre contas e revogação no navegador aprovados.');

  // Falha no DELETE preserva sessão e dados; próximo DELETE confirmado encerra sessão
  const blockDelete = async (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })
      : route.continue();
  await page.route('**/api/me/state', blockDelete);
  await page.getByRole('button', { name: 'Abrir perfil e privacidade', exact: true }).click();
  await page.getByRole('button', { name: 'Conta Google & Nuvem', exact: true }).click();
  const deleteBtn = page.getByRole('button', { name: /Excluir meus dados/ });
  const confirmBtn = page.getByRole('button', { name: 'Confirmar exclusão' });
  await deleteBtn.click();
  await confirmBtn.click();
  await page
    .getByText('Exclusão não confirmada. Dados e sessão preservados.', { exact: false })
    .first()
    .waitFor();
  assert.ok((await get(a.token)).state);

  await page.unroute('**/api/me/state', blockDelete);
  await deleteBtn.click();
  await confirmBtn.click();
  await page.getByRole('button', { name: 'Abrir perfil e privacidade', exact: true }).click();
  await page.getByRole('button', { name: 'Conta e Sincronização', exact: true }).click();
  await page.getByRole('button', { name: 'Entrar com Google', exact: true }).waitFor();
  // Account deletion invalidates its Firebase credential. A second account remains intact.
  const deletedAccount = await fetch(base + '/api/me/state', {
    headers: { Authorization: `Bearer ${a.token}` },
  });
  assert.equal(deletedAccount.status, 401);
  assert.equal((await get(b.token)).state.hideValues, false);

  console.log(
    'Navegador: visitante, troca de contas, reenvio após HTTP 503, conflito, restauração e exclusão confirmada.'
  );
} catch (e) {
  await page.screenshot({ path: '/tmp/nilo-browser-failure.png', fullPage: true }).catch(() => {});
  throw e;
} finally {
  for (const u of [a, b]) {
    if (u) {
      await fetch(base + '/api/me/state', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${u.token}` },
      }).catch(() => {});
    }
  }
  await browser.close();
}
