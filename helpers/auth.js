import { assertTestboardOrigin, testboardURL } from '../configs/environment.js';

const protectedPages = new WeakSet();
const redirectStatuses = new Set([300, 301, 302, 303, 305, 307, 308]);

export async function login(request, credentials) {
  const endpoint = testboardURL('/api/v1/auth/login');
  let response;
  try {
    response = await request.post(endpoint, {
      data: credentials,
      timeout: 30_000,
      maxRedirects: 0,
      maxRetries: 0,
    });
  } catch (error) {
    const reason = /\btimeout\b/i.test(error.message)
      ? 'тайм-аут 30 секунд'
      : 'сетевая ошибка входа';
    throw new Error('Ошибка входа: ' + reason);
  }
  if (!response.ok()) throw new Error('Ошибка входа: HTTP ' + response.status());

  const auth = await response.json().catch(() => null);
  if (!auth?.user?.id || !auth.token) throw new Error('Ответ входа не содержит данных сессии');
  return auth;
}

export async function protectSessionRequests(page, origin, allowRequest = () => true) {
  await page.route('**/*', async route => {
    const request = route.request();
    if (!allowRequest(request)) return route.abort();
    if (new URL(request.url()).origin !== origin) {
      const headers = await request.allHeaders();
      if (headers.authorization || headers.cookie) return route.abort();
    }
    return route.fallback();
  });

  // Chromium продолжает исходный запрос с бинарным multipart.
  // Проверка ответа до redirect не требует переотправлять файл через route.fetch().
  const protocol = await page.context().newCDPSession(page);
  protocol.on('Fetch.requestPaused', event => {
    const { requestId, responseStatusCode } = event;
    const blocked = redirectStatuses.has(responseStatusCode);
    if (blocked) {
      console.warn('Перенаправление запроса сессии заблокировано (HTTP ' + responseStatusCode + ').');
    }
    const method = blocked ? 'Fetch.failRequest'
      : responseStatusCode === undefined ? 'Fetch.continueRequest' : 'Fetch.continueResponse';
    const params = blocked ? { requestId, errorReason: 'BlockedByClient' } : { requestId };
    void protocol.send(method, params).catch(() => {
      if (!page.isClosed()) console.warn('Не удалось завершить проверку ответа Testboard.');
    });
  });
  await protocol.send('Fetch.enable', {
    patterns: [{ urlPattern: origin + '/*', requestStage: 'Response' }],
  });
}

export async function applyAuthToLocalStorage(page, { user, token }, allowRequest) {
  const origin = assertTestboardOrigin();
  if (!protectedPages.has(page)) {
    await protectSessionRequests(page, origin, allowRequest);
    await page.addInitScript(({ origin, user, token }) => {
      if (location.origin !== origin) return;
      const state = JSON.stringify({ state: { user, token }, version: 0 });
      localStorage.setItem('auth-storage', state);
      localStorage.setItem('auth_user', JSON.stringify(user));
      localStorage.setItem('auth_token', token);
    }, { origin, user, token });
    protectedPages.add(page);
  }
  await page.goto(testboardURL('/'), { waitUntil: 'domcontentloaded', timeout: 30_000 });
}
