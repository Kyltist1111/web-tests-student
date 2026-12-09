import { test, expect } from '../../fixtures/favorites.fixture.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';
import { MainPage } from '../../pages/mainPage.js';

test('Поиск без совпадений скрывает гостевое избранное до очистки поля', async ({ page, prepareFavoriteAds }) => {
  // Arrange — добавить два уникальных объявления.
  const ads = await prepareFavoriteAds(2);
  const catalog = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await catalog.openCatalog();
  await favorites.waitForGuest();
  for (const ad of ads) {
    await catalog.addToFavorites(ad.title);
  }
  await favorites.openFromHeader();
  await expect(favorites.cards).toHaveCount(2);
  for (const ad of ads) {
    await expect(favorites.card(ad.title)).toBeVisible();
  }

  // Act — искать слово, которого нет ни в одном названии.
  await favorites.search('нетсовпадений');

  // Assert — временно показано пустое состояние.
  await expect(favorites.emptyMessage).toBeVisible();
  await expect(favorites.cards).toHaveCount(0);

  // Act — очистить поиск.
  await favorites.search('');

  // Assert — обе карточки вернулись и по-прежнему отмечены сердечками.
  await expect(favorites.cards).toHaveCount(2);
  for (const ad of ads) {
    await expect(favorites.card(ad.title)).toBeVisible();
    await expect(favorites.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'true');
  }
});
