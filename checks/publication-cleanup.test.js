import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { cleanupPublications, readCreationResponse } from '../helpers/advertisements.js';

const session = { user: { id: 'seller' }, token: 'synthetic-token' };

function response(status, data) {
  return { status: () => status, json: async () => data };
}

test('HTTP 400 с ID другого объявления того же продавца не разрешает DELETE', async () => {
  const existing = { id: 'existing-ad', user_id: session.user.id, title: 'Объявление продавца' };
  const requests = [];
  const api = {
    get: async () => {
      requests.push('GET');
      return response(200, existing);
    },
    delete: async () => {
      requests.push('DELETE');
      return response(204);
    },
  };

  const outcome = await readCreationResponse(response(400, { id: existing.id }));
  assert.equal(outcome.id, existing.id);
  const errors = await cleanupPublications({ api, session }, [outcome]);

  assert.deepEqual(requests, []);
  assert.match(errors.join('\n'), /Очистка не подтверждена/);
});

test('HTTP 201 без уникального заголовка не разрешает DELETE', async () => {
  const api = {
    get: async () => assert.fail('Без заголовка нельзя проверять объявление для удаления'),
    delete: async () => assert.fail('DELETE без привязки к тесту запрещён'),
  };
  const outcome = await readCreationResponse(response(201, { id: 'ambiguous-ad' }));
  const errors = await cleanupPublications({ api, session }, [{ ...outcome, title: '' }]);
  assert.match(errors.join('\n'), /Очистка не подтверждена/);
});

test('HTTP 400 с ID и известным заголовком допускает только восстановление по заголовку', async () => {
  const title = 'Тест ' + randomUUID();
  const target = { id: 'created-ad', user_id: session.user.id, title };
  const api = {
    get: async (url, { params }) => {
      if (url.endsWith('/my/advertisements')) {
        assert.equal(params.search, title);
        return response(200, { items: [target], has_next: false });
      }
      assert.equal(params.id, target.id);
      return response(200, target);
    },
    delete: async (_url, { params }) => {
      assert.equal(params.id, target.id);
      return response(204);
    },
  };
  const outcome = await readCreationResponse(response(400, { id: 'existing-ad' }));
  assert.deepEqual(await cleanupPublications({ api, session }, [{ ...outcome, title }]), []);
});

test('ID из HTTP 201 удаляется после проверки владельца и точного заголовка', async () => {
  const title = 'Тест ' + randomUUID();
  const events = [];
  const api = {
    get: async (_url, { params }) => {
      events.push('GET');
      return response(200, { id: params.id, user_id: session.user.id, title });
    },
    delete: async () => {
      events.push('DELETE');
      return response(204);
    },
  };

  const outcome = await readCreationResponse(response(201, { id: 'created-ad' }));
  assert.deepEqual(await cleanupPublications({ api, session }, [{ ...outcome, title }]), []);
  assert.deepEqual(events, ['GET', 'DELETE']);
});
