import { test, expect } from '../../fixtures/publication.fixture.js';
import { MainPage } from '../../pages/mainPage.js';
import { CreateAdvertisementPage } from '../../pages/createAdvertisementPage.js';

test('Пустая форма публикации показывает три ошибки обязательных полей', async ({
  authedPage,
  publicationObserver,
}) => {
  // Arrange — открыть пустую форму от имени продавца.
  const main = new MainPage(authedPage);
  const form = new CreateAdvertisementPage(authedPage);
  await main.openCreateAdvertisement();

  // Act — отправить форму и проследить за возможным запросом публикации.
  await publicationObserver.submit(() => form.publish());

  // Assert — форма остаётся открытой и показывает три точных сообщения.
  await expect(form.root).toBeVisible();
  await expect(form.titleError).toBeVisible();
  await expect(form.titleError).toHaveText('Введите название объявления');
  await expect(form.descriptionError).toBeVisible();
  await expect(form.descriptionError).toHaveText('Добавьте описание');
  await expect(form.photoError).toBeVisible();
  await expect(form.photoError).toHaveText('Загрузите хотя бы одну фотографию');
  await publicationObserver.expectNoRequest();
});
