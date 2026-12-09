import { test, expect } from '../../fixtures/favorites.fixture.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';
import { MainPage } from '../../pages/mainPage.js';

test('Гость удаляет объявление из избранного нажатием на сердечко', async ({ page, prepareFavoriteAds }) => {
  // Arrange — добавить объявление и открыть избранное.
  const [ad] = await prepareFavoriteAds(1);
  const catalog = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await catalog.openCatalog();
  await favorites.waitForGuest();
  await catalog.addToFavorites(ad.title);
  await favorites.openFromHeader();
  await expect(favorites.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'true');

  // Act — снять сердечко в избранном.
  await favorites.favoriteButton(ad.title).click();

  // Assert — избранное пусто, сердечко в каталоге снято.
  await expect(favorites.emptyMessage).toBeVisible();
  await expect(favorites.cards).toHaveCount(0);
  await catalog.openCatalog();
  await favorites.waitForGuest();
  await catalog.searchAdvertisements(ad.title);
  await expect(catalog.favoriteButton(ad.title)).toHaveAttribute('aria-pressed', 'false');
});
