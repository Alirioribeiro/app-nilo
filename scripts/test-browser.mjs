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
  } finally {
    await mobile.close();
  }
}

let a;
let b;
try {
  await verifyAvatarAndNav();
  await page.goto(base);
  await shown().waitFor();
  await shown().click();
  await hidden().waitFor();

  a = await login(aEmail, true);
  await waitSynced();
  await shown().waitFor();
  assert.equal((await get(a.token)).state.hideValues, false);

  // Uma alteração feita durante a leitura manual deve chegar à nuvem.
  let releaseRead;
  const readRelease = new Promise((resolve) => { releaseRead = resolve; });
  const delayRead = async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await readRelease;
    await route.continue();
  };
  await page.route('**/api/me/state', delayRead);
  try {
    await page.getByRole('button', { name: 'Abrir perfil e privacidade', exact: true }).click();
    await page.getByRole('button', { name: 'Conta Google & Nuvem', exact: true }).click();
    const status = page.getByRole('status');
    const reading = page.waitForRequest((request) =>
      request.method() === 'GET' && new URL(request.url()).pathname === '/api/me/state'
    );
    await page.getByRole('button', { name: 'Sincronizar agora', exact: true }).click();
    await reading;
    await page.getByRole('button', { name: 'Fechar tela de conta' }).click();
    await shown().click();
    await status.filter({ hasText: 'Alterações pendentes.' }).waitFor();
    const writing = page.waitForResponse((response) =>
      response.request().method() === 'PUT' && new URL(response.url()).pathname === '/api/me/state'
    );
    releaseRead();
    assert.equal((await writing).status(), 200);
    await waitSynced();
    assert.equal((await get(a.token)).state.hideValues, true);
  } finally {
    releaseRead();
    await page.unroute('**/api/me/state', delayRead);
  }
  const resetPreference = page.waitForResponse((response) =>
    response.request().method() === 'PUT' && new URL(response.url()).pathname === '/api/me/state'
  );
  await hidden().click();
  assert.equal((await resetPreference).status(), 200);
  await waitSynced();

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

  await logout();
  await hidden().waitFor();
  await login(aEmail, false);
  await waitSynced();
  await hidden().waitFor();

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
  const deleted = await fetch(base + '/api/me/state', {
    headers: { Authorization: `Bearer ${a.token}` },
  });
  assert.equal(deleted.status, 401);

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
