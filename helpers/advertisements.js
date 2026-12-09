import { testboardURL } from '../configs/environment.js';

export const advertisementEndpoint = '/api/v1/advertisement';

const transientStatuses = new Set([408, 429, 500, 502, 503, 504]);
const rejectedCreationStatuses = new Set([400, 401, 403, 404, 405, 413, 415, 422]);
const uniqueTitle = /^Тест [0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isTransientNetworkError(error) {
  return error?.name === 'TimeoutError'
    || /\b(?:timeout|ECONNRESET|ETIMEDOUT|EAI_AGAIN|EPIPE|ECONNREFUSED)\b/i.test(error?.message ?? '');
}

export async function readCreationResponse(response) {
  if (!response) return { status: null, id: null, uncertain: true };
  const status = response.status();
  const ad = await response.json().catch(() => null);
  const id = typeof ad?.id === 'string' && ad.id.trim() ? ad.id : null;
  return { status, id, uncertain: status !== 201 ? Boolean(id) || !rejectedCreationStatuses.has(status) : !id };
}

export async function createAdvertisement(request, { title, description, price, quantity, photo }, { token }) {
  let response;
  try {
    response = await request.post(testboardURL(advertisementEndpoint), {
      headers: { Authorization: 'Bearer ' + token },
      multipart: { title, description, price, quantity, photos: photo },
      timeout: 30_000,
      maxRedirects: 0,
      maxRetries: 0,
    });
  } catch {
    // Сервер мог завершить публикацию после разрыва соединения.
  }
  return readCreationResponse(response);
}

async function findOwnedAdvertisementId(request, title, { user, token }) {
  let response;
  try {
    response = await request.get(testboardURL('/api/v1/my/advertisements'), {
      params: { search: title, limit: 50 },
      headers: { Authorization: 'Bearer ' + token },
      timeout: 12_000,
      maxRedirects: 0,
    });
  } catch {
    return null;
  }
  if (transientStatuses.has(response.status())) return null;
  if (response.status() !== 200) throw new Error('Поиск для очистки: HTTP ' + response.status());
  const data = await response.json().catch(() => null);
  if (!Array.isArray(data?.items) || data.has_next) {
    throw new Error('API не вернул полный список для проверки уникальности названия');
  }

  const matches = data.items.filter(ad => ad.title === title && ad.user_id === user.id);
  if (matches.length > 1) throw new Error('В списке продавца несколько объявлений с точным названием');
  const id = matches[0]?.id;
  return typeof id === 'string' && id.trim() ? id : null;
}

export async function resolvePublicationIds(outcomes, recover) {
  const ids = new Map();
  const ambiguous = [];
  const errors = [];

  for (const outcome of outcomes) {
    const { id, status, title } = outcome;
    if (id && status === 201 && uniqueTitle.test(title ?? '')) {
      ids.set(id, title);
    } else if (id || outcome.uncertain) {
      ambiguous.push(outcome);
    }
  }

  for (const [title, attempts] of Map.groupBy(
    ambiguous,
    outcome => outcome.title
  )) {
    let recoveredId;
    if (typeof title === 'string' && uniqueTitle.test(title)) {
      try {
        recoveredId = await recover(title);
      } catch (error) {
        errors.push('Поиск ID для «' + title + '»: ' + error.message);
      }
    }

    const isNew = recoveredId && !ids.has(recoveredId);
    if (isNew) ids.set(recoveredId, title);
    if (!isNew || attempts.length !== 1) {
      const label = title ? ' для «' + title + '»' : ' без уникального названия';
      errors.push('Очистка не подтверждена' + label + ': результат создания неизвестен');
    }
  }

  return { ids, errors };
}

export async function cleanupPublications({ api, session }, outcomes) {
  const { ids, errors } = await resolvePublicationIds(outcomes, async title => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const id = await findOwnedAdvertisementId(api, title, session);
      if (id) {
        console.log('Восстановлен ID объявления ' + id + ' для «' + title + '».');
        return id;
      }
    }
    return null;
  });

  const results = await Promise.allSettled([...ids].map(async ([id, title]) => {
    const result = await deleteOwnedAdvertisement(api, id, session, title);
    console.log('Очистка объявления ' + id + ': ' + result + '.');
  }));
  for (const result of results) {
    if (result.status === 'rejected') errors.push('Очистка не подтверждена: ' + result.reason.message);
  }
  return errors;
}

async function deleteOwnedAdvertisement(request, id, { user, token }, title) {
  if (!uniqueTitle.test(title ?? '')) throw new Error('У объявления ' + id + ' нет подтверждённого заголовка теста');

  const deadline = Date.now() + 60_000;

  async function send(method) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('Время безопасной очистки истекло: ' + id);

    try {
      return await request[method](testboardURL(advertisementEndpoint), {
        params: { id },
        headers: { Authorization: 'Bearer ' + token },
        timeout: Math.min(15_000, remaining),
        maxRedirects: 0,
      });
    } catch (error) {
      if (isTransientNetworkError(error)) return null;
      throw new Error('Сетевая ошибка при очистке объявления ' + id);
    }
  }

  async function getAdvertisement() {
    let response = await send('get');
    if (!response || transientStatuses.has(response.status())) {
      response = await send('get');
    }
    if (!response || ![200, 404].includes(response.status())) {
      throw new Error('Не удалось проверить объявление ' + id
        + ' (HTTP ' + (response?.status() ?? 'нет ответа') + ')');
    }
    return response;
  }

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const current = await getAdvertisement();
    if (current.status() === 404) return 'отсутствие подтверждено (HTTP 404)';

    const ad = await current.json().catch(() => null);
    if (ad?.id !== id || ad.user_id !== user.id || ad.title !== title) {
      throw new Error('ID, владелец или название объявления ' + id + ' не совпадают. Удаление остановлено');
    }

    const deletion = await send('delete');
    if (deletion?.status() === 204) return 'владелец подтверждён, удалено (HTTP 204)';
    if (deletion && !transientStatuses.has(deletion.status()) && deletion.status() !== 404) {
      throw new Error('Удаление объявления ' + id + ': HTTP ' + deletion.status());
    }
    // Перед возможным повтором DELETE снова проверяем существование и владельца.
  }

  const verification = await getAdvertisement();
  if (verification.status() === 404) return 'отсутствие подтверждено (HTTP 404)';
  throw new Error('После двух попыток не удалось подтвердить очистку объявления ' + id);
}
