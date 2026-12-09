import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test as base, expect } from './seller.fixture.js';
import { cleanupPublications, createAdvertisement } from '../helpers/advertisements.js';

export const test = base.extend({
  navigationTimeout: 30_000,
  prepareFavoriteAds: [async ({ seller }, use) => {
    const outcomes = [];
    try {
      await use(async count => {
        const photo = {
          name: 'test-photo.png',
          mimeType: 'image/png',
          buffer: await readFile(new URL('../assets/test-photo.png', import.meta.url)),
        };
        const ads = [];
        for (let index = 0; index < count; index += 1) {
          const title = 'Тест ' + randomUUID();
          const draft = {
            title,
            description: 'Объявление для проверки гостевого избранного на Testboard.',
            price: 1250,
            quantity: 2,
            photo,
          };
          console.log('Подготовка объявления «' + title + '».');
          const outcome = await createAdvertisement(seller.api, draft, seller.session);
          outcomes.push({ ...outcome, title });
          if (outcome.id) console.log('Подготовлено объявление ' + outcome.id + '.');
          expect(outcome.status, 'Ответ на создание объявления «' + title + '»').toBe(201);
          expect(outcome.id, 'ID объявления в ответе о создании').toBeTruthy();
          ads.push({ id: outcome.id, title });
        }
        return ads;
      });
    } finally {
      const errors = await cleanupPublications(seller, outcomes);
      if (errors.length) throw new Error(errors.join('\n'));
    }
  }, { timeout: 100_000 }],
});

export { expect };
