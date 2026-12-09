import { test, expect } from '@playwright/test';
import { CreateAdvertisementPage } from '../../pages/createAdvertisementPage.js';
import { LoginPage } from '../../pages/loginPage.js';

test('Гость при открытии формы публикации перенаправляется на страницу входа', async ({ page }) => {
  // Arrange — обычная page открывается в чистом гостевом контексте.
  const form = new CreateAdvertisementPage(page);
  const login = new LoginPage(page);

  // Act — открыть защищённую страницу напрямую.
  await form.openForGuest();

  // Assert — сайт перевёл гостя на страницу входа и показал заголовок.
  await expect(page).toHaveURL(url => url.pathname === '/auth/login');
  await expect(login.heading).toBeVisible();
});
