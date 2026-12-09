import { test, expect } from '../../fixtures/favorites.fixture.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';
import { MainPage } from '../../pages/mainPage.js';

test('Гость добавляет объявление из каталога в избранное', async ({ page, prepareFavoriteAds }) => {
  // Arrange — учебный продавец создаёт объявление через API.
  const [ad] = await prepareFavoriteAds(1);
  const catalog = new MainPage(page);
  const favorites = new FavoritesPage(page);
  await catalog.openCatalog();
  await favorites.waitForGuest();

  // Act — найти объявление и нажать сердечко.
  await catalog.searchAdvertisements(ad.title);
  const heart = catalog.favoriteButton(ad.title);
  await heart.click();

  // Assert — карточка с тем же названием и ID есть в избранном.
  await expect(heart, 'Сердечко в каталоге выбрано').toHaveAttribute('aria-pressed', 'true');
  await favorites.openFromHeader();
  await expect(favorites.card(ad.title)).toBeVisible();
  await expect(favorites.cardLink(ad.title), 'Ссылка карточки содержит ID тестового объявления')
    .toHaveAttribute('href', '/advertisements/' + ad.id);
});
