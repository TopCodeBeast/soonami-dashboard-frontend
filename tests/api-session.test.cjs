const { test } = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const { deferred, harness } = require('./session-harness.cjs');

for (const change of ['logout', 'new-login']) {
  test('delayed refresh cannot overwrite ' + change, async () => {
    const started = deferred(), refresh = deferred();
    const h = harness(async config => {
      if (config.url.endsWith('/auth/refresh')) { started.resolve(); return refresh.promise; }
      return config.headers.Authorization === 'Bearer renewed-old-access' ? { data: {} } : { status: 401 };
    });
    const pending = h.api.get('/users/profile').catch(error => error);
    await started.promise;
    if (change === 'logout') h.clear(); else h.login('new-access', 'new-refresh');
    refresh.resolve({ data: { accessToken: 'renewed-old-access' } });
    assert.equal(axios.isCancel(await pending), true);
    assert.equal(h.cookies.get('accessToken'), change === 'logout' ? undefined : 'new-access');
  });
}

test('temporary refresh outage preserves login and exposes a retryable failure', async () => {
  const h = harness(async config => ({ status: config.url.endsWith('/auth/refresh') ? 503 : 401 }));
  await assert.rejects(h.api.get('/users/profile'), error => error.response?.status === 503);
  assert.equal(h.cookies.get('refreshToken'), 'old-refresh');
});

test('concurrent expired requests share one refresh', async () => {
  const started = deferred(), refresh = deferred();
  let calls = 0;
  const h = harness(async config => {
    if (config.url.endsWith('/auth/refresh')) { calls++; started.resolve(); return refresh.promise; }
    return config.headers.Authorization === 'Bearer renewed-access' ? { data: { ok: true } } : { status: 401 };
  });
  const a = h.api.get('/users/profile'), b = h.api.get('/auth/activity');
  await started.promise;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 1);
  refresh.resolve({ data: { accessToken: 'renewed-access' } });
  assert.equal((await a).data.ok, true);
  assert.equal((await b).data.ok, true);
});

for (const status of [200, 401]) {
  test('old session response ' + status + ' cannot affect a new login', async () => {
    const started = deferred(), response = deferred();
    let requests = 0;
    const h = harness(async () => { requests++; started.resolve(); return response.promise; });
    const pending = h.api.get('/users/profile').catch(error => error);
    await started.promise;
    h.login('new-access', 'new-refresh');
    response.resolve({ status, data: { id: 'old-user' } });
    assert.equal(axios.isCancel(await pending), true);
    assert.equal(requests, 1);
    assert.equal(h.cookies.get('accessToken'), 'new-access');
  });
}

for (const action of ['verify-code', 'revoke-all-sessions']) {
  test('invalid email code does not refresh or retry ' + action, async () => {
    let requests = 0;
    const h = harness(async () => { requests++; return { status: 401 }; });
    await assert.rejects(h.api.post('/auth/' + action, { code: '000000' }));
    assert.equal(requests, 1);
    assert.equal(h.cookies.get('accessToken'), 'old-access');
  });
}

test('invalid refresh response never saves an undefined access token', async () => {
  const h = harness(async config => config.url.endsWith('/auth/refresh') ? { data: {} } : { status: 401 });
  await assert.rejects(h.api.get('/users/profile'));
  assert.equal(h.cookies.get('accessToken'), 'old-access');
});

test('logout clears locally before HTTP and cannot clear a later login', async () => {
  const started = deferred(), response = deferred();
  const h = harness(async config => {
    assert.equal(config.headers.Authorization, 'Bearer old-access');
    started.resolve(); return response.promise;
  });
  const logout = h.logoutSession();
  assert.equal(h.cookies.get('accessToken'), undefined);
  await started.promise;
  h.login('new-access', 'new-refresh');
  response.resolve({ status: 401 });
  await logout;
  assert.equal(h.cookies.get('accessToken'), 'new-access');
});
