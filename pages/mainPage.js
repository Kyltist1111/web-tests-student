//главная страница TestBoard
import { BasePage } from './basePage.js'; //баз. класс

export class MainPage extends BasePage {
  constructor(page) {
    super(page);
    // Локатор кнопки входа на главной странице
    this.loginButtonDesktop = page.locator('[data-marker="login-button-desktop"]');
    // Локаторы для меню пользователя
    this.userMenuButton = page.locator('[data-marker="user-menu-button"]');
    this.profileLink = page.locator('[data-marker="profile-link"]');
    this.createAdvertisementLink = page.getByRole('link', {
      name: 'Разместить объявление',
      exact: true,
    });
    this.searchInput = page.getByPlaceholder('Что ищем?', { exact: true });
    this.cards = page.locator('[data-marker="advertisement-card"]');
  }

  async openCreateAdvertisement() {
    await this.createAdvertisementLink.click();
    await this.page.waitForURL('**/advertisements/create');
  }

  async openCatalog() {
    await this.page.goto('/', { waitUntil: 'commit' });
  }

  async returnToCatalog() {
    await this.page.getByRole('banner').getByRole('link', { name: 'Logo TestBoard', exact: true }).click();
    await this.page.waitForURL(url => url.pathname === '/');
  }

  async searchAdvertisements(title) {
    const [response] = await Promise.all([
      this.page.waitForResponse(response => {
        const url = new URL(response.url());
        return url.origin === new URL(this.page.url()).origin
          && url.pathname === '/api/v1/advertisements'
          && url.searchParams.get('search') === title
          && response.request().method() === 'GET';
      }, { timeout: 30_000 }),
      this.searchInput.fill(title),
    ]);
    if (!response.ok()) throw new Error('Поиск объявления: HTTP ' + response.status());
  }

  advertisementCard(title) {
    return this.cards.filter({
      has: this.page.getByRole('heading', { level: 3, name: title, exact: true }),
    });
  }

  favoriteButton(title) {
    return this.advertisementCard(title).locator('[data-marker="favorite-button"]');
  }

  async addToFavorites(title) {
    await this.searchAdvertisements(title);
    await this.favoriteButton(title).click();
  }

  async openAdvertisement(title, path) {
    await this.advertisementCard(title).getByRole('link').click();
    await this.page.waitForURL(url => url.pathname === path);
  }

  //метод клика по кнопке с локатором выше
  async openLogin() {
    await this.loginButtonDesktop.click();
  }

  //метод для открытия профиля после входа
  async openProfile() {
    await this.userMenuButton.click();
    await this.profileLink.click();
  }
}