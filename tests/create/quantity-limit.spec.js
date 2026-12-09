import { test, expect } from '../../fixtures/publication.fixture.js';
import { MainPage } from '../../pages/mainPage.js';
import { CreateAdvertisementPage } from '../../pages/createAdvertisementPage.js';

test('Количество 101 штука блокирует публикацию объявления', async ({
  authedPage,
  publicationDraft,
  publicationObserver,
}) => {
  // Arrange — заполнить все поля и приложить фото, превысив только количество.
  const main = new MainPage(authedPage);
  const form = new CreateAdvertisementPage(authedPage);
  const ad = { ...publicationDraft, quantity: 101 };
  await main.openCreateAdvertisement();
  await form.fill(ad);
  await expect(form.photoPreview).toBeVisible();
  await expect(form.photoPreview).toHaveAttribute('src', /^data:image\//);
  const photoPreview = await form.photoPreview.getAttribute('src');

  // Act — попытаться опубликовать объявление.
  await publicationObserver.submit(() => form.publish(), { title: ad.title });

  // Assert — форма сохраняет введённые данные и не отправляет запрос создания.
  await expect(form.root).toBeVisible();
  await expect(form.quantityError).toBeVisible();
  await expect(form.quantityError).toHaveText('Количество не должно превышать 100');
  await expect(form.title).toHaveValue(ad.title);
  await expect(form.description).toHaveValue(ad.description);
  await expect(form.price).toHaveValue(/^1\s*250$/);
  await expect(form.quantity).toHaveValue(String(ad.quantity));
  await expect(form.photoPreview).toBeVisible();
  await expect.poll(async () => (await form.photoPreview.getAttribute('src')) === photoPreview, {
    message: 'Превью выбранного фото осталось в форме',
  }).toBe(true);
  await publicationObserver.expectNoRequest();
});
