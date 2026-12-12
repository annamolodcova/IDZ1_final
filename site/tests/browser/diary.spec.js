import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const user = { id: 'a34a6789-3b71-4548-9635-01aa12345678', email: 'browser@example.test', user_metadata: {} };
const token = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: user.id })).toString('base64url'), 'test'].join('.');

async function mockApi(page) {
  const records = [];
  await page.route('https://career-diary-test.supabase.co/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/auth/v1/token' || url.pathname === '/auth/v1/signup') {
      await route.fulfill({ json: {
        user, access_token: token, refresh_token: 'test-refresh', token_type: 'bearer',
        expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600,
      } });
      return;
    }
    if (url.pathname === '/rest/v1/vacancies' && request.method() === 'POST') {
      const record = {
        ...request.postDataJSON(),
        id: 'b92a6789-3b71-4548-9635-01aa12345678',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      records.push(record);
      await route.fulfill({ status: 201, json: record });
      return;
    }
    if (url.pathname === '/rest/v1/vacancies' && request.method() === 'GET') {
      await route.fulfill({ json: records });
      return;
    }
    await route.fulfill({ status: 404, json: { message: 'Непредусмотренный запрос теста' } });
  });
  return records;
}

async function mockDiary(page) {
  const records = await mockApi(page);
  await page.goto('/');
  await page.getByLabel('Почта').fill(user.email);
  await page.getByLabel('Пароль').fill('browser-test-password');
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await page.getByRole('button', { name: '+ Вакансия', exact: true }).click();
  return records;
}

test('сохранение показывает карточку и восстанавливает её после обновления', async ({ page }) => {
  const records = await mockDiary(page);
  await page.getByLabel('Компания').fill('Учебная компания');
  await page.getByLabel('Должность').fill('Стажёр');
  await page.getByLabel('Дедлайн тестового').fill('2026-12-15');
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Учебная компания' })).toBeVisible();
  expect(records).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Учебная компания' })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'В календарь' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('career-diary.ics');
  expect(await readFile(await file.path(), 'utf8')).toContain('DTSTART;VALUE=DATE:20261215');
});

test('форма показывает ошибки и не отправляет пустую вакансию', async ({ page }) => {
  const records = await mockDiary(page);
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(page.getByText('Укажите компанию', { exact: true })).toBeVisible();
  await expect(page.getByText('Укажите должность', { exact: true })).toBeVisible();
  expect(records).toHaveLength(0);
});

test('сбой сохранения оставляет введённые поля в форме', async ({ page }) => {
  await mockDiary(page);
  await page.route('https://career-diary-test.supabase.co/rest/v1/vacancies*', async (route) => {
    await route.fulfill({ status: 503, json: { message: 'Тестовая недоступность сервера' } });
  });
  const company = page.getByLabel('Компания');
  await company.fill('Учебная компания');
  await page.getByLabel('Должность').fill('Стажёр');
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Не удалось сохранить вакансию. Попробуйте ещё раз.');
  await expect(company).toHaveValue('Учебная компания');
});

async function fillRegistration(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Регистрация', exact: true }).click();
  await page.getByLabel('Почта').fill(user.email);
  await page.getByLabel('Пароль').fill('browser-test-password');
}

test('регистрация создаёт сессию и открывает пустой дневник', async ({ page }) => {
  await mockApi(page);
  await fillRegistration(page);
  const signup = page.waitForRequest('**/auth/v1/signup');
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();
  expect((await signup).postDataJSON().email).toBe(user.email);
  await expect(page.getByText('Пока ни одной вакансии', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: '+ Вакансия', exact: true })).toBeVisible();
});

test('повторная регистрация предлагает войти и сохраняет введённую почту', async ({ page }) => {
  await mockApi(page);
  await page.route('**/auth/v1/signup', (route) => route.fulfill({
    status: 422,
    json: { error_code: 'user_already_exists', msg: 'User already registered' },
  }));
  await fillRegistration(page);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();
  await expect(page.getByRole('alert')).toHaveText('Аккаунт с этой почтой уже есть. Войдите в него.');
  await expect(page.getByLabel('Почта')).toHaveValue(user.email);
  await page.getByRole('button', { name: 'Вход', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible();
});
