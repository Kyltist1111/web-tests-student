import { test as base, expect } from './auth.fixture.js';
import { assertTestboardOrigin, loadCredentials } from '../configs/environment.js';
import { login } from '../helpers/auth.js';

export const test = base.extend({
  seller: [async ({ playwright }, use) => {
    const baseURL = assertTestboardOrigin();
    const api = await playwright.request.newContext({
      baseURL,
      timeout: 30_000,
      maxRedirects: 0,
    });
    try {
      const session = await login(api, loadCredentials());
      await use({ api, session });
    } finally {
      await api.dispose();
    }
  }, { timeout: 35_000 }],
});

export { expect };
