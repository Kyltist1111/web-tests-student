import { test, expect } from '../../fixtures/favorites.fixture.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';

test('Гость впервые открывает пустое избранное', async ({ page }) => {
  // Arrange — чистая гостевая страница.
  const favorites = new FavoritesPage(page);

  // Act — открыть избранное.
  await favorites.open();

  // Assert — показано пустое состояние.
  await favorites.waitForGuest();
  await expect(favorites.heading).toBeVisible();
  await expect(favorites.emptyMessage).toBeVisible();
  await expect(favorites.cards).toHaveCount(0);
});
