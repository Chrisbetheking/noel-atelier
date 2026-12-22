import { expect, test } from '@playwright/test';

test('edit a scene, switch languages and retain settings', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#scene-canvas')).toBeVisible();
  await page.locator('[data-palette="frost"]').click();
  await expect(page.locator('[data-palette="frost"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-mode="ornaments"]').click();
  await page.locator('[data-tab="copy"]').click();
  await page.locator('[data-copy="title"]').fill('冬日相聚');
  await page.locator('[data-action="language"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('[data-action="language"]').click();
  await page.locator('[data-tab="copy"]').click();
  await expect(page.locator('[data-copy="title"]')).toHaveValue('冬日相聚');
  await page.reload();
  await page.locator('[data-tab="copy"]').click();
  await expect(page.locator('[data-copy="title"]')).toHaveValue('冬日相聚');
  expect(errors).toEqual([]);
});

test('preview controls and export options', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-action="play"]').click();
  await page.locator('#timeline').fill('6');
  await expect(page.locator('#time-label')).toContainText('00:06');
  await page.locator('#view-aspect').selectOption('portrait');
  await page.locator('[data-action="clean"]').first().click();
  await expect(page.locator('#viewer')).toHaveClass(/clean/);
  await page.locator('.clean-exit').click();
  await page.locator('[data-action="export"]').click();
  await expect(page.locator('dialog')).toBeVisible();
  await page.locator('[data-option="format"][data-value="webm"]').click();
  await page.locator('[data-option="resolution"][data-value="720"]').click();
  await expect(page.locator('[data-option="format"][data-value="webm"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('dialog [data-action="close"]').first().click();
  await expect(page.locator('dialog')).not.toBeVisible();
});

test('local photos can be stored and removed', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-tab="photos"]').click();
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#a7e4ff'; ctx.fillRect(0, 0, 32, 32);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const png = Buffer.from(image, 'base64');
  await page.locator('#file-input').setInputFiles({ name: 'winter.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.photo-item', { hasText: 'winter.png' })).toBeVisible();
  await page.reload();
  await page.locator('[data-tab="photos"]').click();
  const item = page.locator('.photo-item', { hasText: 'winter.png' });
  await expect(item).toBeVisible();
  await item.locator('[data-delete]').click();
  await page.locator('[data-action="confirm-delete"]').click();
  await expect(item).toHaveCount(0);
});
