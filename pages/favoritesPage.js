import { BasePage } from './basePage.js';

export class FavoritesPage extends BasePage {
  constructor(page) {
    super(page);
    const main = page.getByRole('main');
    this.guestLink = page.locator('[data-marker="favorites-link-guest"]');
    this.heading = main.getByRole('heading', { name: 'Избранное', level: 1, exact: true });
    this.emptyMessage = main.getByRole('heading', { name: 'В избранном пока пусто', exact: true });
    this.searchInput = main.getByPlaceholder('Поиск по названию…', { exact: true });
    this.cards = main.locator('[data-marker="advertisement-card"]');
  }

  async open() {
    await this.page.goto('/favorites', { waitUntil: 'commit' });
  }

  async waitForGuest() {
    await this.guestLink.waitFor({ state: 'visible', timeout: 20_000 });
  }

  async openFromHeader() {
    await this.guestLink.click();
    await this.page.waitForURL('**/favorites');
  }

  async reload() {
    await this.page.reload({ waitUntil: 'commit' });
  }

  async search(title) {
    await this.searchInput.fill(title);
  }

  card(title) {
    return this.cards.filter({
      has: this.page.getByRole('heading', { name: title, level: 3, exact: true }),
    });
  }

  cardLink(title) {
    return this.card(title).getByRole('link');
  }

  favoriteButton(title) {
    return this.card(title).locator('[data-marker="favorite-button"]');
  }
}
