import { test, expect } from '../../fixtures/auth.fixture.js';
import { loadCredentials } from '../../configs/environment.js';
import { MainPage } from '../../pages/mainPage.js';
import { LoginPopupPage } from '../../pages/loginPopupPage.js';
import { ProfilePage } from '../../pages/profilePage.js';

// Тест 1 гостевой — использует обычную page
test('Пустая форма показывает ошибки email и пароля', async ({ page }) => {
  // Arrange — подготовка
  const main = new MainPage(page);
  await main.open();
  await main.openLogin();
  const popup = new LoginPopupPage(page);

  // Act — действие
  await popup.submit();

  // Assert — проверка
  await expect(popup.emailError).toHaveText('Email обязателен');
  await expect(popup.passwordError).toHaveText('Пароль обязателен');
});

// Тест 2 авторизованный — использует authedPage из фикстуры
test('Вход через API: профиль показывает email учебного аккаунта', async ({ authedPage }) => {
  // Arrange — подготовка (страница уже авторизована фикстурой)
  const { email } = loadCredentials();
  const main = new MainPage(authedPage);
  const profile = new ProfilePage(authedPage);

  // Act — действие
  await main.openProfile();

  // Assert — проверка
  await expect(profile.email).toBeVisible();
  await expect(profile.email).toHaveText(email);
});