import { BasePage } from './basePage.js';

export class CreateAdvertisementPage extends BasePage {
  constructor(page) {
    super(page);
    this.root = page.locator('[data-marker="create-ad-form"]');
    this.titleError = this.root.locator('[data-marker="title-error"]');
    this.descriptionError = this.root.locator('[data-marker="description-error"]');
    this.photoError = this.root.locator('[data-marker="photo-error"]');
    this.priceError = this.root.locator('[data-marker="price-error"]');
    this.quantityError = this.root.locator('[data-marker="quantity-error"]');
    this.title = page.getByLabel(/^Название объявления/);
    this.description = page.getByLabel(/^Описание/);
    this.price = page.getByLabel('Цена', { exact: true });
    this.quantityToggle = page.locator('[data-marker="quantity-toggle"]');
    this.quantity = page.getByLabel('Количество', { exact: true });
    this.photo = page.locator('[data-marker="photo-input"]');
    this.photoPreview = this.root.locator('[data-marker="new-photo-preview-0"]').locator('img');
    this.publishButton = page.getByRole('button', { name: 'Опубликовать', exact: true });
  }

  async openForGuest() {
    await this.page.goto('/advertisements/create', { waitUntil: 'commit', timeout: 30_000 });
  }

  async fill({ title, description, price, quantity, photoPath }) {
    await this.title.fill(title);
    await this.description.fill(description);
    await this.price.fill(String(price));
    await this.quantityToggle.click();
    await this.quantity.fill(String(quantity));
    await this.photo.setInputFiles(photoPath);
  }

  async publish() {
    await this.publishButton.click();
  }
}
