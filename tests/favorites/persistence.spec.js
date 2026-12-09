import { test, expect } from '../../fixtures/favorites.fixture.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';
import { MainPage } from '../../pages/mainPage.js';

test('Гостевое избранное сохраняется после обновления страницы', async ({ page, prepareFavoriteAds }) => {
  // Arrange — добавить тестовое объявление и открыть избранное.
  const [ad] = await prepareFavoriteAds(1);
  const catalog = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await catalog.openCatalog();
  await favorites.waitForGuest();
  await catalog.addToFavorites(ad.title);
  await favorites.openFromHeader();
  await expect(favorites.card(ad.title)).toBeVisible();

  // Act — обновить страницу избранного.
  await favorites.reload();

  // Assert — сохранены карточка объявления и выбранное состояние.
  await expect(favorites.card(ad.title)).toBeVisible();
  await expect(favorites.cardLink(ad.title)).toHaveAttribute('href', '/advertisements/' + ad.id);
  await expect(favorites.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'true');
});
