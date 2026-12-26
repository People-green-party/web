import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const source = (path: string) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

// Exercise the actual handlers without mounting any network effects or loading .env.
function load(path: string, modules: Record<string, unknown> = {}, globals = {}) {
  const { outputText } = ts.transpileModule(source(path), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React, esModuleInterop: true },
  });
  const exports: Record<string, unknown> = {};
  runInNewContext(outputText, { exports, require: (key: string) => modules[key] ?? {}, ...globals });
  return exports;
}

type Element = { type: unknown; props: Record<string, unknown>; children: Element[] };
function view() {
  const elements: Element[] = [];
  const react = {
    createElement(type: unknown, props: Element['props'], ...children: Element[]) {
      const element = { type, props: props || {}, children };
      elements.push(element);
      return element;
    },
    useMemo: (fn: () => unknown) => fn(),
    useEffect: () => {},
    useRef: () => ({ current: null }),
    useState: (value: unknown) => [value, () => {}],
  };
  const byId = (id: string) => {
    const el = elements.find(e => e.props.id === id);
    assert.ok(el, id);
    return el.props;
  };
  return { react, elements, byId };
}

test('both languages link to the intended five public destinations', () => {
  const { translations } = load('components/translations.ts', { '@/data/visionData': { visionCards: [] } });
  const routes = ['/join', '/rajasthan-bill', '/corruption-free', '/nature-conservation', '/donation'];
  for (const copy of Object.values(translations as Record<string, {quickLinks: {path: string}[]}>)) {
    assert.deepEqual(Array.from(copy.quickLinks, link => link.path), routes);
  }
  for (const route of routes) assert.ok(existsSync('src/app' + route + '/page.tsx'));
});

test('portal phone and OTP controls keep their labels, length gates and submit handlers', () => {
  const { react, elements, byId } = view();
  const render = load('components/PortalLoginScreen.tsx', { react }).PortalLoginScreen as (props: unknown) => void;
  const onSend = () => {};
  const onVerify = () => {};
  for (const variant of ['member', 'union', 'youth', 'internship']) {
    for (const language of ['en', 'hi']) {
      for (const step of ['phone', 'otp']) {
        for (const valid of [false, true]) {
          elements.length = 0;
          render({ language, variant, step, onSend, onVerify, loading: false,
            phone: valid ? '9100000000' : '9100', otp: valid ? '000000' : '00' });
          const id = 'portal-' + step;
          assert.equal(byId(id).inputMode, 'numeric');
          assert.ok(elements.some(e => e.type === 'label' && e.props.htmlFor === id));
          assert.equal(elements.find(e => e.type === 'form')?.props.onSubmit, step === 'phone' ? onSend : onVerify);
          assert.equal(elements.find(e => e.type === 'button')?.props.disabled, !valid);
        }
      }
    }
  }
});

test('membership keeps local numbers starting with 91, accepts +91, and requires every field', async () => {
  const { react, elements, byId } = view();
  let form = { firstName: 'Test', lastName: 'Member', loksabhaId: '1', vidhansabhaId: '2', localUnitId: '3', mobile: '' };
  const requests: string[] = [];
  const page = load('app/join/page.tsx', {
    '../../lib/authDevMode': { isAuthDevMode: () => false },
    '../../lib/api': { fetchApi: (route: string) => { requests.push(route); return { exists: false }; } },
    '../../lib/supabaseClient': { supabase: { auth: {
      signInWithOtp: ({phone}: {phone: string}) => { requests.push(phone); return {}; },
    } } },
    react: { ...react, useState: (value: unknown) => value && typeof value === 'object' && 'mobile' in value
      ? [form, (next: typeof form) => { form = next; }] : react.useState(value) },
    'next/navigation': { useRouter: () => ({}), useSearchParams: () => new URLSearchParams() },
    '../../components/LanguageContext': { useLanguage: () => ({ language: 'hi' }) },
    '../../lib/donationAuthReturn': { allowedDonationReturnPath: () => null },
  }).default as () => Element;
  const render = () => {
    elements.length = 0;
    const content = page().children[0].type as () => Element;
    content();
    const send = elements.find(e => e.type === 'button' && typeof e.props.disabled === 'boolean');
    assert.ok(send);
    return send.props.disabled;
  };
  assert.equal(render(), true);
  for (const value of ['91', '9100000000', '+91 91000 00000']) {
    (byId('member-mobile').onChange as (event: unknown) => void)({ target: { value } });
    assert.equal(form.mobile, value === '91' ? '91' : '9100000000');
    assert.equal(render(), value === '91');
  }
  for (const key of Object.keys(form)) {
    const previous = form;
    form = { ...form, [key]: '' };
    assert.equal(render(), true, key);
    form = previous;
  }
  assert.equal(render(), false);
  const send = elements.find(e => e.type === 'button' && e.props.disabled === false);
  assert.ok(send);
  await (send.props.onClick as (event: unknown) => Promise<void>)({ preventDefault() {} });
  assert.deepEqual(requests, ['users/check-phone', '+919100000000']);
});

test('internship clears the old application cache while retaining sign-in and logout', () => {
  const values = new Map([['intern_application', 'old data'], ['intern_access_token', 'existing']]);
  const localStorage = { getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k) };
  const session = load('lib/internApi.ts', {}, { window: { localStorage } }) as Record<string, (...args: unknown[]) => unknown>;
  assert.equal(session.getInternToken(), 'existing');
  assert.equal(values.has('intern_application'), false);
  session.setInternSession('new', { name: 'fixture' });
  assert.equal(session.getInternToken(), 'new');
  assert.equal(values.has('intern_application'), false);
  session.clearInternSession();
  assert.equal(values.size, 0);
});

test('registration forms retain privacy links and associated field labels', () => {
  assert.match(source('components/RegistrationPrivacyNotice.tsx'), /href="\/privacy-policy"/);
  for (const route of ['join/page', 'union/join/page', 'youth-front/join/page', 'internship/apply/ApplyClient']) {
    const page = source('app/' + route + '.tsx');
    assert.match(page, /<RegistrationPrivacyNotice \/>/);
    assert.doesNotMatch(page, /console\.\w+\([^\n]*userData/);
    const labels = Array.from(page.matchAll(/<FormFieldLabel htmlFor="([^"]+)"/g));
    assert.ok(labels.length > 0);
    for (const [, id] of labels) assert.equal(page.split('id="' + id + '"').length, 2, id);
  }
});

test('homepage rotates every four seconds without play/pause buttons and respects reduced motion', () => {
  const { react, elements } = view();
  const { translations } = load('components/translations.ts', { '@/data/visionData': { visionCards: [] } });
  const states: unknown[] = [];
  let current = 0;
  const timers = new Set<() => void>();
  const listeners = new Set<() => void>();
  const motion = {
    matches: true,
    addEventListener(_: string, fn: () => void) { listeners.add(fn); },
    removeEventListener(_: string, fn: () => void) { listeners.delete(fn); },
  };
  const effects: Array<() => void> = [];
  const page = load('app/page.tsx', {
    react: { ...react,
      useState(initial: unknown) {
        const i = current++;
        if (i === states.length) states.push(initial);
        return [states[i], (next: unknown) => { states[i] = typeof next === 'function' ? next(states[i]) : next; }];
      },
      useEffect(effect: () => void) { effects.push(effect); },
    },
    '@/components/translations': { translations },
    '@/components/LanguageContext': { useLanguage: () => ({ language: 'en', t: (translations as {en: unknown}).en }) },
  }, {
    window: { matchMedia(query: string) { assert.equal(query, '(prefers-reduced-motion: reduce)'); return motion; } },
    setInterval(fn: () => void, ms: number) { assert.equal(ms, 4000); timers.add(fn); return fn; },
    clearInterval(fn: () => void) { timers.delete(fn); },
  }).default as () => Element;
  function render() {
    current = elements.length = effects.length = 0;
    (page().type as () => Element)();
    const headings = elements.filter(e => e.type === 'h1');
    assert.equal(headings.length, 1);
    return headings[0].children[0];
  }
  const first = render();
  assert.ok(!elements.some(e => e.type === 'button' && /slideshow/i.test(String(e.props['aria-label']))));
  const unsubscribe = effects[0]() as unknown as () => void;
  effects[1]();
  assert.equal(timers.size, 0);
  motion.matches = false;
  listeners.forEach(update => update());
  render();
  const stop = effects[1]() as unknown as () => void;
  assert.equal(timers.size, 1);
  timers.forEach(tick => tick());
  const second = render();
  assert.notEqual(first, second);
  const preference = elements.find(e => e.type === 'input' && e.props.type === 'checkbox');
  assert.ok(preference);
  (preference.props.onChange as (event: unknown) => void)({ target: { checked: false } });
  stop();
  assert.equal(render(), second);
  effects[1]();
  assert.equal(timers.size, 0);
  unsubscribe();
  assert.equal(listeners.size, 0);
});

test('member login requires verified OTP before storing a session and opening the dashboard', async () => {
  const { react } = view();
  const calls: string[] = [];
  const state: unknown[] = [];
  let index = 0;
  const page = load('app/login/page.tsx', {
    '@/lib/errorMessage': load('lib/errorMessage.ts'),
    react: { ...react, useState(initial: unknown) {
      const i = index++;
      if (state.length === i) state.push(initial);
      return [state[i], (updated: unknown) => { state[i] = updated; }];
    } },
    'next/navigation': {
      useSearchParams: () => new URLSearchParams(),
      useRouter: () => ({ push: (route: string) => calls.push(route) }),
    },
    '../../components/LanguageContext': { useLanguage: () => ({ language: 'en' }) },
    '../../lib/donationAuthReturn': { allowedDonationReturnPath: () => null },
    '../../lib/authDevMode': { isAuthDevMode: () => false },
    '../../lib/api': { fetchApi: (route: string) => { calls.push(route); return { exists: true }; } },
    '../../lib/supabaseClient': { supabase: { auth: {
      signInWithOtp: () => { calls.push('send'); return {}; },
      verifyOtp: ({token}: {token: string}) => token === '000001'
        ? { data: { session: { access_token: 'fixture' } } } : { error: new Error('Rejected') },
    } } },
    '../../lib/completeOtpLogin': { completeOtpLogin: () => { calls.push('complete'); return { access_token: 'fixture' }; } },
    '../../lib/portalAuth': { setPortalToken: (portal: string) => calls.push(portal) },
  }).default as () => Element;
  const render = () => {
    index = 0;
    return (page().children[0].type as () => Element)().props as {
      step: string; error: string; onPhoneChange: (s: string) => void; onOtpChange: (s: string) => void;
      onSend: () => Promise<void>; onVerify: (e: unknown) => Promise<void>;
    };
  };
  render().onPhoneChange('9100000000');
  await render().onSend();
  assert.equal(render().step, 'otp');
  render().onOtpChange('000000');
  await render().onVerify({ preventDefault() {} });
  assert.equal(render().error, 'Rejected');
  assert.deepEqual(calls, ['users/check-phone', 'send']);
  render().onOtpChange('000001');
  await render().onVerify({ preventDefault() {} });
  assert.deepEqual(calls, ['users/check-phone', 'send', 'complete', 'party', '/dashboard']);
});

test('donation tax notes refer to the current Act without promising a deduction', () => {
  const donation = source('app/donation/page.tsx');
  assert.match(donation, /Section 137 of the Income-tax Act, 2025/);
  assert.match(donation, /आयकर अधिनियम, 2025 की धारा 137/);
  assert.match(donation, /1 April 2026/);
  assert.match(donation, /tax regime/);
  assert.doesNotMatch(donation + source('components/donation/DonationModal.tsx'), /80GGC/i);
});

test('the archive shows newer dates first without rewriting dates or article IDs', () => {
  const news = source('components/NewsAndMedia.tsx');
  const raw = JSON.parse(source('data/news_items.json')) as {id: number; date: string}[];
  const sorted = raw.slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  assert.match(news, /timestamp\(b\) - timestamp\(a\)/);
  assert.equal(new Set(sorted.map(a => a.id)).size, raw.length);
  assert.ok(sorted.every(item => Number.isFinite(Date.parse(item.date))));
  assert.match(news, /NEWS ARCHIVE/);
  assert.match(news, /समाचार संग्रह/);
});

test('disclosure links point to the election register and existing audit PDFs only', () => {
  const footer = source('components/Footer.tsx');
  assert.match(footer, /www\.eci\.gov\.in\/eci-backend.+#page=37/);
  assert.match(footer, /entry 759/);
  const years = JSON.parse(footer.match(/const auditYearEnds = (\[[^\]]+\])/u)![1]) as number[];
  assert.deepEqual(years, [2025, 2024, 2023, 2022, 2021, 2020, 2018, 2017, 2016]);
  for (const year of years) assert.ok(existsSync('public/' + year + '.pdf'));
});

test('API errors preserve supplied messages and leave unknown failures to the caller fallback', () => {
  const { errorMessage } = load('lib/errorMessage.ts') as { errorMessage: (e: unknown) => string };
  assert.equal(errorMessage(new Error('Rejected')), 'Rejected');
  assert.equal(errorMessage({ message: 'Try again' }), 'Try again');
  for (const input of [null, undefined, {}, 'unexpected', { message: 123 }]) {
    assert.equal(errorMessage(input), '');
  }
});

test('admin guard withholds content on the server and checks the same local and session tokens', () => {
  for (const [store, key, token] of [
    ['local', 'adminToken', 'test'],
    ['session', 'admin_access_token', 'test'],
    ['session', 'adminToken', 'test'],
    ['session', 'adminToken', '  '],
    ['local', 'unrelated', 'test'],
  ]) {
    const { react } = view();
    const redirects: string[] = [];
    const storage = (kind: string) => ({
      getItem: (name: string) => store === kind && name === key ? token : null,
    });
    let server = true;
    const guard = load('components/RequireAdmin.tsx', {
      react: {
        ...react,
        useSyncExternalStore: (_: unknown, current: () => boolean, initial: () => null) =>
          server ? initial() : current(),
        useEffect: (effect: () => void) => { if (!server) effect(); },
      },
      'next/navigation': {
        useRouter: () => ({ replace: (url: string) => redirects.push(url) }),
        usePathname: () => '/admin/users',
      },
    }, { window: { localStorage: storage('local'), sessionStorage: storage('session') } })
      .RequireAdmin as (props: { children: Element }) => Element;
    const child = react.createElement('section', {});
    const render = () => guard({ children: child }).children.includes(child);
    assert.equal(render(), false);
    server = false;
    const allowed = key !== 'unrelated' && !!token.trim();
    assert.equal(render(), allowed);
    assert.deepEqual(redirects, allowed ? [] : ['/admin/login?next=%2Fadmin%2Fusers']);
  }
});
