import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from './seller.fixture.js';
import { testboardOrigin } from '../configs/environment.js';
import { applyAuthToLocalStorage } from '../helpers/auth.js';
import { advertisementEndpoint, cleanupPublications, readCreationResponse } from '../helpers/advertisements.js';
import { MainPage } from '../pages/mainPage.js';

function isPublicationRequest(request) {
  const url = new URL(request.url());
  return url.origin === testboardOrigin
    && url.pathname === advertisementEndpoint
    && request.method() === 'POST';
}

async function publicationOutcome(request) {
  let timer;
  try {
    return await Promise.race([
      request.response().then(readCreationResponse),
      new Promise(resolve => {
        timer = setTimeout(() => resolve({ status: null, id: null, uncertain: true }), 30_000);
      }),
    ]);
  } catch {
    return { status: null, id: null, uncertain: true };
  } finally {
    clearTimeout(timer);
  }
}

export const test = base.extend({
  authedPage: [async ({ page, seller }, use) => {
    const allowRequest = request => new URL(request.url()).origin === testboardOrigin
      && (['GET', 'HEAD'].includes(request.method()) || isPublicationRequest(request));

    try {
      await applyAuthToLocalStorage(page, seller.session, allowRequest);
    } catch (error) {
      if (error?.name !== 'TimeoutError') throw error;
      console.warn('Главная Testboard не загрузилась за 30 секунд. Повторяем только GET.');
      await applyAuthToLocalStorage(page, seller.session, allowRequest);
    }

    const sessionMatches = await page.evaluate(({ id, token }) => {
      try {
        const { state } = JSON.parse(localStorage.getItem('auth-storage'));
        const user = JSON.parse(localStorage.getItem('auth_user'));
        return state.user.id === id && user.id === id
          && state.token === token && localStorage.getItem('auth_token') === token;
      } catch {
        return false;
      }
    }, { id: seller.session.user.id, token: seller.session.token });
    expect(sessionMatches, 'В браузере установлена сессия учебного продавца').toBe(true);
    await expect(new MainPage(page).userMenuButton, 'В интерфейсе доступно меню продавца')
      .toBeVisible({ timeout: 20_000 });
    await use(page);
  }, { timeout: 85_000 }],

  publicationDraft: async ({}, use) => {
    await use({
      title: 'Тест ' + randomUUID(),
      description: 'Проверка публикации объявления на Testboard.',
      price: 1250,
      quantity: 2,
      photoPath: fileURLToPath(new URL('../assets/test-photo.png', import.meta.url)),
    });
  },

  publicationObserver: [async ({ authedPage, seller }, use) => {
    const requests = new Map();
    let title;
    let expectedCount;

    function observe(request) {
      if (!isPublicationRequest(request)) return;
      requests.set(request, publicationOutcome(request).then(outcome => {
        if (outcome.id) console.log('Сохранён ID объявления ' + outcome.id + ' (HTTP ' + outcome.status + ').');
        return outcome;
      }));
    }

    authedPage.on('request', observe);
    try {
      await use({
        async submit(action, options = {}) {
          if (expectedCount !== undefined) throw new Error('Повторная отправка формы запрещена');
          title = options.title;
          expectedCount = options.expectCreated ? 1 : 0;
          if (!options.expectCreated) return action();

          const [request, click] = await Promise.allSettled([
            authedPage.waitForRequest(isPublicationRequest, { timeout: 30_000 }),
            action(),
          ]);
          if (request.status === 'rejected') throw request.reason;
          const outcome = await requests.get(request.value);
          if (click.status === 'rejected') throw click.reason;
          expect(outcome.status, 'HTTP-статус ответа публикации').toBe(201);
          expect(outcome.id, 'ID из ответа публикации').toBeTruthy();
          return outcome.id;
        },
        async expectNoRequest() {
          if (!requests.size) {
            try {
              await authedPage.waitForRequest(isPublicationRequest, { timeout: 1_000 });
            } catch (error) {
              if (error?.name !== 'TimeoutError') throw error;
            }
          }
          expect(requests.size, 'Число POST-запросов создания объявления').toBe(0);
        },
      });
    } finally {
      authedPage.off('request', observe);
      const outcomes = (await Promise.all(requests.values())).map(outcome => ({ ...outcome, title }));
      const errors = await cleanupPublications(seller, outcomes);
      if (expectedCount !== undefined && requests.size !== expectedCount) {
        errors.push('Число POST-запросов при завершении теста: ожидалось ' + expectedCount
          + ', получено ' + requests.size);
      }
      if (errors.length) throw new Error(errors.join('\n'));
    }
  }, { timeout: 125_000 }],
});

export { expect };
