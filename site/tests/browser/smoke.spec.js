import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('опубликованный дневник сохраняет вакансии после обновления', async ({ page, request }) => {
  const { GITHUB_SHA, SMOKE_BASE_URL, SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD } = process.env;
  if (!SMOKE_BASE_URL || !SMOKE_TEST_EMAIL || !SMOKE_TEST_PASSWORD) {
    throw new Error('Для smoke-теста укажите SMOKE_BASE_URL, SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD.');
  }

  test.setTimeout(75_000);
  if (GITHUB_SHA) {
    const base = SMOKE_BASE_URL.endsWith('/') ? SMOKE_BASE_URL : `${SMOKE_BASE_URL}/`;
    const releaseUrl = new URL('release.json', base);
    releaseUrl.searchParams.set('sha', GITHUB_SHA);
    await expect.poll(async () => {
      const response = await request.get(releaseUrl.href, { headers: { 'Cache-Control': 'no-cache' } });
      return response.ok() ? (await response.json()).sha : null;
    }, { timeout: 30_000 }).toBe(GITHUB_SHA);
  }

  const company = `Проверка выпуска ${randomUUID()}`;
  await page.goto(SMOKE_BASE_URL);
  await page.getByLabel('Почта').fill(SMOKE_TEST_EMAIL);
  await page.getByLabel('Пароль').fill(SMOKE_TEST_PASSWORD);
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await page.getByRole('button', { name: '+ Вакансия', exact: true }).click();
  await page.getByLabel('Компания').fill(company);
  await page.getByLabel('Должность').fill('Тестовая вакансия');
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();

  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: company }) });
  try {
    await expect(card).toBeVisible();
    await page.reload();
    await expect(card).toBeVisible();
  } finally {
    if (await card.isVisible()) {
      await card.getByRole('button', { name: 'Удалить', exact: true }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить', exact: true }).click();
      await expect(card).toHaveCount(0);
    }
  }
});
