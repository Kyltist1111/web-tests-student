import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) loadEnvFile(envPath);

export const testboardOrigin = 'https://testboard.avito.com';
export const baseURL = process.env.BASE_URL ?? testboardOrigin;

export function assertTestboardOrigin(value = baseURL) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('BASE_URL должен быть корректным HTTPS-адресом Testboard');
  }
  if (url.origin !== testboardOrigin || url.username || url.password) {
    throw new Error('Авторизация разрешена только на подтверждённом HTTPS-адресе Testboard');
  }
  return testboardOrigin;
}

export function testboardURL(path) {
  const origin = assertTestboardOrigin();
  const url = new URL(path, origin);
  if (url.origin !== origin || url.username || url.password) {
    throw new Error('Запрос с учётными данными должен оставаться на Testboard');
  }
  return url.href;
}

export function loadCredentials() {
  assertTestboardOrigin();
  const email = process.env.E2E_USER_EMAIL?.trim();
  const password = process.env.E2E_USER_PASSWORD;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    throw new Error('Заполните E2E_USER_EMAIL и E2E_USER_PASSWORD учебного продавца в .env');
  }

  return { email, password };
}
