import { BasePage } from './basePage.js';

export class ProfilePage extends BasePage {
  constructor(page) {
    super(page);
    this.myAdvertisementsLink = page.getByRole('link', { name: 'Мои объявления', exact: true });
    this.myAdvertisements = page.locator('[data-marker="my-ads-page"]');
    // Адрес email отображается текстом без отдельного маркера.
    this.email = page.getByText(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  }

  async openMyAdvertisements() {
    await this.myAdvertisementsLink.click();
    await this.page.waitForURL('**/my/advertisements');
  }

  advertisementTitle(title) {
    return this.myAdvertisements.locator('[data-marker="my-ad-card"]').getByText(title, { exact: true });
  }
}
