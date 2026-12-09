import { test, expect } from '../../fixtures/publication.fixture.js';
import { MainPage } from '../../pages/mainPage.js';
import { ProfilePage } from '../../pages/profilePage.js';
import { CreateAdvertisementPage } from '../../pages/createAdvertisementPage.js';
import { AdvertisementPage } from '../../pages/advertisementPage.js';

test('Продавец публикует объявление и находит его в профиле и каталоге', async ({
  authedPage,
  publicationDraft: ad,
  publicationObserver,
}) => {
  // Arrange — уникальные данные и объекты страниц.
  const main = new MainPage(authedPage);
  const form = new CreateAdvertisementPage(authedPage);
  const profile = new ProfilePage(authedPage);
  const detail = new AdvertisementPage(authedPage);

  // Act — публикация через форму.
  await main.openCreateAdvertisement();
  await form.fill(ad);
  const id = await publicationObserver.submit(() => form.publish(), {
    title: ad.title,
    expectCreated: true,
  });

  // Assert — объявление доступно в профиле, поиске и карточке.
  await main.openProfile();
  await profile.openMyAdvertisements();
  await expect(profile.advertisementTitle(ad.title), 'Точное название в разделе «Мои объявления»')
    .toBeVisible();

  await main.returnToCatalog();
  await expect(main.userMenuButton).toBeVisible();
  await main.searchAdvertisements(ad.title);
  await expect(main.cards, 'Выдача обновлена по уникальному названию').toHaveCount(1);
  const result = main.advertisementCard(ad.title);
  await expect(result, 'В каталоге найдена одна карточка с точным названием').toHaveCount(1);
  await expect(result, 'Карточка видна в выдаче').toBeVisible();
  const detailPath = `/advertisements/${id}`;
  await expect(result.getByRole('link'), 'Карточка ведёт на опубликованное объявление')
    .toHaveAttribute('href', detailPath);
  await main.openAdvertisement(ad.title, detailPath);

  await expect(detail.title, 'Название опубликованного объявления').toHaveText(ad.title);
  await expect(detail.description, 'Описание опубликованного объявления').toHaveText(ad.description);
  const formattedPrice = new Intl.NumberFormat('ru-RU').format(ad.price);
  await expect(detail.price, 'Цена опубликованного объявления').toHaveText(`${formattedPrice} ₽`);
  await expect(detail.quantity, 'Количество опубликованного объявления')
    .toHaveText(`В наличии ${ad.quantity} шт.`);
  const photo = detail.photo(ad.title);
  await expect(photo, 'Фотография объявления видна').toBeVisible();
  await expect(photo, 'Фотография объявления загрузилась').toHaveJSProperty('complete', true);
  await expect.poll(() => photo.evaluate(image => image.naturalWidth), {
    message: 'У фотографии объявления есть ненулевая ширина',
  }).toBeGreaterThan(0);
});
