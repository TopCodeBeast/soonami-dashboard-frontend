const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { create, act } = require('react-test-renderer');
const axios = require('axios');
const { deferred, harness, loadSource } = require('./session-harness.cjs');

const manager = { id: 'old-manager', email: 'manager@example.test', role: 'manager', gem: 0, wallets: [] };

async function mount(t, responder) {
  const oldDocument = global.document, oldWindow = global.window;
  global.document = Object.assign(new EventTarget(), { hidden: false });
  global.window = new EventTarget();
  const h = harness(config => {
    if (config.url === '/users/profile') return { data: manager };
    if (config.url === '/auth/check-user') return { data: { exists: true, isActive: true } };
    if (config.url === '/auth/activity') return { data: {} };
    return responder(config);
  });
  const auth = loadSource('contexts/AuthContext.tsx', { '@/lib/api': h.moduleExports, 'js-cookie': h.jar });
  const redirects = [];
  const router = { replace: path => redirects.push(path) };
  const { default: Layout } = loadSource('app/(dashboard)/layout.tsx', {
    '@/contexts/AuthContext': auth, 'next/navigation': { useRouter: () => router },
    '@/components/Sidebar': () => null,
  });
  let current, root;
  function Probe() {
    current = auth.useAuth();
    return React.createElement(Layout, null, React.createElement('span', { id: 'staff-content' }, 'Private staff data'));
  }
  t.after(async () => {
    await act(async () => root?.unmount());
    if (oldDocument === undefined) delete global.document; else global.document = oldDocument;
    if (oldWindow === undefined) delete global.window; else global.window = oldWindow;
  });
  await act(async () => {
    root = create(React.createElement(auth.AuthProvider, null, React.createElement(Probe)));
  });
  assert.equal(current.user.id, manager.id);
  assert.equal(root.root.findAllByProps({ id: 'staff-content' }).length, 1);
  return { ...h, redirects, root, context: () => current };
}

for (const status of [401, 403]) {
  test('a non-heartbeat request clears React staff state when refresh fails with ' + status, async t => {
    const h = await mount(t, config => ({ status: config.url.endsWith('/auth/refresh') ? status : 401 }));
    await act(async () => { await assert.rejects(h.api.get('/users'), error => error.response?.status === status); });
    assert.equal(h.cookies.get('accessToken'), undefined);
    assert.equal(h.context().user, null);
    assert.equal(h.root.root.findAllByProps({ id: 'staff-content' }).length, 0);
    assert.deepEqual(h.redirects, ['/']);
  });
}

test('temporary renewal outage preserves both React login state and credentials', async t => {
  const h = await mount(t, config => ({ status: config.url.endsWith('/auth/refresh') ? 503 : 401 }));
  await act(async () => { await assert.rejects(h.api.get('/users'), error => error.response?.status === 503); });
  assert.equal(h.context().user.id, manager.id);
  assert.equal(h.cookies.get('refreshToken'), 'old-refresh');
  assert.equal(h.root.root.findAllByProps({ id: 'staff-content' }).length, 1);
  assert.deepEqual(h.redirects, []);
});

test('late old-session refresh rejection cannot clear a newer React login', async t => {
  const started = deferred(), refresh = deferred();
  const h = await mount(t, config => {
    if (config.url.endsWith('/auth/refresh')) { started.resolve(); return refresh.promise; }
    return { status: 401 };
  });
  let pending;
  await act(async () => {
    pending = h.api.get('/users').catch(error => error);
    await started.promise;
  });
  await act(async () => {
    await h.context().loginWithCode({ accessToken: 'new-access', refreshToken: 'new-refresh',
      user: { ...manager, id: 'new-manager' } });
  });
  await act(async () => { refresh.resolve({ status: 401 }); assert.equal(axios.isCancel(await pending), true); });
  assert.equal(h.context().user.id, 'new-manager');
  assert.equal(h.cookies.get('accessToken'), 'new-access');
  assert.equal(h.root.root.findAllByProps({ id: 'staff-content' }).length, 1);
  assert.deepEqual(h.redirects, []);
});

test('terminal protected 401 without a refresh credential clears the staff view', async t => {
  const h = await mount(t, () => ({ status: 401 }));
  h.cookies.delete('refreshToken');
  await act(async () => { await assert.rejects(h.api.get('/users')); });
  assert.equal(h.context().user, null);
  assert.equal(h.cookies.get('accessToken'), undefined);
  assert.deepEqual(h.redirects, ['/']);
});

test('a protected retry rejected after renewal clears React staff state', async t => {
  const h = await mount(t, config => config.url.endsWith('/auth/refresh')
    ? { data: { accessToken: 'renewed-access' } } : { status: 401 });
  await act(async () => { await assert.rejects(h.api.get('/users')); });
  assert.equal(h.context().user, null);
  assert.equal(h.cookies.get('accessToken'), undefined);
  assert.deepEqual(h.redirects, ['/']);
});

test('the dashboard menu opens both feedback views for admins and managers', t => {
  const previous = process.env.NEXT_PUBLIC_PYTHON_API_URL;
  process.env.NEXT_PUBLIC_PYTHON_API_URL = 'https://pc5.example.invalid/api/';
  let role = 'admin', root;
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_PYTHON_API_URL;
    else process.env.NEXT_PUBLIC_PYTHON_API_URL = previous;
    act(() => root?.unmount());
  });
  const { default: Sidebar } = loadSource('components/Sidebar.tsx', {
    '@/contexts/AuthContext': { useAuth: () => ({ user: { role } }) },
    'next/navigation': { useRouter: () => ({}), usePathname: () => '/dashboard' },
    'next/link': props => React.createElement('a', props),
    './ThemeToggle': () => null, '@/lib/admin-email': { isAdminEmail: () => false },
  });
  act(() => { root = create(React.createElement(Sidebar)); });
  for (role of ['admin', 'user', 'manager']) {
    act(() => root.update(React.createElement(Sidebar)));
    const links = root.root.findAll(node => node.type === 'a' && node.props.href.includes('#feedback/'));
    assert.deepEqual(links.map(link => [link.props['aria-label'], link.props.href]), role === 'user' ? [] : [
      ['Feedback Inbox', 'https://pc5.example.invalid/#feedback/inbox'],
      ['Feedback Database', 'https://pc5.example.invalid/#feedback/database'],
    ]);
  }
  const menuButton = () => root.root.find(node => node.type === 'button' && node.props['aria-controls'] === 'dashboard-sidebar');
  act(() => menuButton().props.onClick());
  assert.equal(menuButton().props['aria-expanded'], false);
  const drawer = root.root.findByProps({ id: 'dashboard-sidebar' });
  assert.equal(drawer.findAllByType('button').includes(menuButton()), false);
  assert.equal(drawer.findAll(node => node.type === 'span' && node.children[0] === 'Feedback Database').length, 1,
    'the desktop menu still has its label after closing the mobile drawer');
  act(() => menuButton().props.onClick());
  assert.equal(menuButton().props['aria-expanded'], true);
});
