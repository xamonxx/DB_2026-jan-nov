import { expect, test } from '@playwright/test';

test.describe('Putra BI Dashboard 2026 — End-to-End Verification', () => {
  test('navigates all 8 modules, verifies workbook parity, filters, overlays, virtualization, and zero errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Overview exact KPI parity + self-hosted Plus Jakarta Sans font loaded
    await expect(page.getByRole('heading', { level: 1, name: 'Ringkasan Eksekutif' })).toBeVisible();
    const fontLoaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('600 18px "Plus Jakarta Sans Variable"');
    });
    expect(fontLoaded).toBe(true);
    await expect(page.getByText('13.077', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('1.928', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('559', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Rp21,63 M', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('11.333', { exact: true })).toBeVisible();

    // Verify chart canvas rendered and Table fallback toggle works
    await expect(page.locator('canvas').first()).toBeVisible();
    const tableToggle = page.getByRole('button', { name: 'Tabel' }).first();
    await tableToggle.click();
    await expect(page.getByRole('cell', { name: 'Januari 2026' })).toBeVisible();
    await page.getByRole('button', { name: 'Grafik' }).first().click();

    // Screenshot Overview desktop
    await page.screenshot({ path: 'tests/e2e/screenshots/overview-1440.png', fullPage: true });

    // 2. Global Cascading Filter + Search Query Reset + Popover Bounding Check
    await page.getByRole('button', { name: 'Filter Provinsi' }).click();
    const popover = page.locator('[role="dialog"]').last();
    await expect(popover).toBeVisible();
    const box = await popover.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440);

    // Type search query, close with Escape, reopen and ensure query was reset
    const provSearch = popover.getByRole('searchbox', { name: 'Cari Provinsi' });
    await provSearch.fill('Jawa');
    await expect(provSearch).toHaveValue('Jawa');
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await page.getByRole('button', { name: 'Filter Provinsi' }).click();
    await expect(popover).toBeVisible();
    await expect(popover.getByRole('searchbox', { name: 'Cari Provinsi' })).toHaveValue('');

    await popover.getByRole('button', { name: 'Jawa Barat', exact: true }).click();
    await expect(page.getByText('6.839 Konsul').first()).toBeVisible();

    await page.getByRole('button', { name: 'Filter Kota/Kab' }).click();
    await page.getByRole('button', { name: 'Kota Bandung', exact: true }).click();
    await expect(page.getByText('1.326 Konsul').first()).toBeVisible();
    await expect(page.getByText('109 Deal').first()).toBeVisible();

    // Navigate to Analisis Wilayah while filter persists
    await page.getByRole('button', { name: 'Analisis Wilayah' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Analisis Wilayah' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Breadcrumb wilayah' })).toContainText('Kota Bandung');
    await expect(page.getByText('Kiaracondong').first()).toBeVisible();
    await expect(page.getByText('Sampel Kecil').first()).toBeVisible();
    await page.screenshot({ path: 'tests/e2e/screenshots/regional-1440.png', fullPage: true });

    // Clear all filters
    await page.getByRole('button', { name: 'Reset Filter' }).click();
    await expect(page.getByText('13.077 Konsul').first()).toBeVisible();

    // Verify Basis Periode switch works cleanly without body scroll-lock flicker
    await page.getByRole('button', { name: 'Ringkasan Eksekutif' }).click();
    const widthBeforeOpen = await page.evaluate(() => document.documentElement.clientWidth);
    await page.getByRole('combobox', { name: 'Basis Periode Laporan' }).click();
    const listbox = page.getByRole('listbox', { name: 'Basis Periode Laporan' });
    await expect(listbox).toBeVisible();
    const scrollLockState = await page.evaluate(() => ({
      bodyOverflow: getComputedStyle(document.body).overflow,
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollLockState.bodyOverflow).not.toBe('hidden');
    expect(scrollLockState.htmlOverflow).not.toBe('hidden');
    expect(scrollLockState.clientWidth).toBe(widthBeforeOpen);
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'tests/e2e/screenshots/filter-dropdown-1440.png' });
    await page.getByRole('option', { name: 'Basis: Kohort Konsul' }).click();
    await expect(page.getByText('Basis: Kohort Konsul').first()).toBeVisible();
    await page.getByRole('button', { name: 'Reset Filter' }).click();

    // 3. Performa Akun + Modal Focus Trap & Escape
    await page.getByRole('button', { name: 'Performa Akun' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Performa Akun' })).toBeVisible();
    await expect(page.getByText('HOME PUTRA INTERIOR').first()).toBeVisible();
    await expect(page.getByText('PUTRA MOULDING').first()).toBeVisible();

    await page.getByRole('button', { name: 'HOME PUTRA INTERIOR', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('HOME PUTRA INTERIOR');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // 4. Kategori Kebutuhan
    await page.getByRole('button', { name: 'Kategori Kebutuhan' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Kategori Kebutuhan' })).toBeVisible();
    await page.getByRole('cell', { name: 'Full Home', exact: true }).click();
    await expect(page.getByRole('complementary', { name: 'Detail Kategori Terpilih' })).toContainText('Full Home');

    // 5. Analisis Fullhome
    await page.getByRole('button', { name: 'Analisis Fullhome' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Analisis Fullhome' })).toBeVisible();
    await expect(page.getByText('925').first()).toBeVisible();
    await expect(page.getByText('2,54×').first()).toBeVisible();

    // 6. Tren Bulanan
    await page.getByRole('button', { name: 'Tren Bulanan' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Tren Bulanan' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'April 2026' })).toBeVisible();

    // 7. Eksplorasi Data (Virtualized DOM check + Search + Detail)
    await page.getByRole('button', { name: 'Eksplorasi Data' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Eksplorasi Data' })).toBeVisible();
    await expect(page.getByText('Menampilkan 13.142 baris terfilter')).toBeVisible();
    await page.screenshot({ path: 'tests/e2e/screenshots/explorer-1440.png', fullPage: true });

    // Virtualizer proof: DOM has far fewer rows than 13,142
    const renderedRows = await page.locator('tbody tr').count();
    expect(renderedRows).toBeGreaterThan(5);
    expect(renderedRows).toBeLessThan(80);

    await page.getByRole('searchbox', { name: 'Cari di Eksplorasi Data' }).fill('SAVOY INTERIOR');
    await expect(page.getByText('SAVOY INTERIOR').first()).toBeVisible();
    await page.locator('tbody tr').first().click();
    await expect(page.getByRole('dialog')).toContainText('Rincian Data:');
    await page.keyboard.press('Escape');

    // Switch to Detail Akun/Bulan tab
    await page.getByRole('searchbox', { name: 'Cari di Eksplorasi Data' }).fill('');
    await page.getByRole('tab', { name: /Detail Akun\/Bulan/ }).click();
    await expect(page.getByText('Menampilkan 7.929 baris terfilter')).toBeVisible();

    // 8. Audit & Integritas (Parity + Sanitized paths)
    await page.getByRole('button', { name: 'Audit & Integritas' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Audit & Integritas' })).toBeVisible();
    await expect(page.getByText('14.500').first()).toBeVisible();
    await expect(page.getByText('Cocok 100% dgn Sheet 01').first()).toBeVisible();
    const auditBody = await page.locator('main').innerText();
    expect(auditBody).not.toMatch(/C:\\Users\\/i);

    await page.getByRole('tab', { name: /Rekonsiliasi Saldo/ }).click();
    await expect(page.getByText('01_PC_I-2026')).toBeVisible();

    // 9. Multi-Viewport Overflow & Responsive Checks
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ];

    await page.getByRole('button', { name: 'Ringkasan Eksekutif' }).click();
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Horizontal overflow detected at ${vp.width}x${vp.height}`).toBe(false);
    }

    await expect(page.getByText('13.077', { exact: true }).first()).toBeVisible();

    // Mobile inline filter panel & nested dropdown accessibility check (no modal trap)
    await page.getByRole('button', { name: 'Filter Global' }).click();
    const mobilePanelOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobilePanelOverflow, 'Horizontal overflow when mobile filter panel open').toBe(false);
    await page.getByRole('button', { name: 'Filter Provinsi' }).click();
    const mobileProvPopover = page.locator('[role="dialog"]').last();
    await expect(mobileProvPopover).toBeVisible();
    const mobileBox = await mobileProvPopover.boundingBox();
    expect(mobileBox).not.toBeNull();
    expect(mobileBox!.y).toBeGreaterThanOrEqual(0);
    expect(mobileBox!.x + mobileBox!.width).toBeLessThanOrEqual(390);
    await page.keyboard.press('Escape');
    await expect(mobileProvPopover).toBeHidden();
    await page.getByRole('button', { name: 'Filter Global' }).click();

    await page.screenshot({ path: 'tests/e2e/screenshots/overview-390.png', fullPage: true });

    // 10. Dark Mode Switch, Persistence & Visual Contrast Coverage
    await page.setViewportSize({ width: 1440, height: 900 });
    const themeSwitch = page.getByRole('switch', { name: 'Aktifkan Mode Gelap' });
    await expect(themeSwitch).toHaveAttribute('aria-checked', 'false');
    await themeSwitch.click();
    await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');

    const darkColors = await page.evaluate(() => ({
      hasDarkClass: document.documentElement.classList.contains('dark'),
      bg: getComputedStyle(document.body).backgroundColor,
      fg: getComputedStyle(document.body).color,
    }));
    expect(darkColors.hasDarkClass).toBe(true);
    expect(darkColors.bg).toBe('rgb(14, 14, 17)');
    expect(darkColors.fg).toBe('rgb(245, 245, 247)');

    // Reload persistence check (no flash/reset to light)
    await page.reload();
    await expect(page.getByText('13.077', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Aktifkan Mode Gelap' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'tests/e2e/screenshots/overview-dark-1440.png', fullPage: true });

    // Dark Mode elevated filter dropdown screenshot
    await page.getByRole('combobox', { name: 'Basis Periode Laporan' }).click();
    await expect(page.getByRole('listbox', { name: 'Basis Periode Laporan' })).toBeVisible();
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'tests/e2e/screenshots/dropdown-dark-1440.png' });
    await page.keyboard.press('Escape');

    // Dark Mode Analisis Wilayah (Heatmap & Scatter contrast)
    await page.getByRole('button', { name: 'Analisis Wilayah' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Analisis Wilayah' })).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'tests/e2e/screenshots/regional-dark-1440.png', fullPage: true });

    // Dark Mode Kategori Kebutuhan (Treemap tiles contrast)
    await page.getByRole('button', { name: 'Kategori Kebutuhan' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Kategori Kebutuhan' })).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'tests/e2e/screenshots/category-dark-1440.png' });

    // Dark Mode Analisis Fullhome (Donut labels & status badges)
    await page.getByRole('button', { name: 'Analisis Fullhome' }).click();
    await expect(page.getByText('925').first()).toBeVisible();
    await expect(page.getByText('2,54×').first()).toBeVisible();
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'tests/e2e/screenshots/fullhome-dark-1440.png' });

    // Dark Mode Mobile 390px overflow + header toggle check
    await page.getByRole('button', { name: 'Ringkasan Eksekutif' }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    const darkMobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(darkMobileOverflow).toBe(false);
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'tests/e2e/screenshots/overview-dark-390.png', fullPage: true });

    // Toggle back to Light Mode
    await page.getByRole('switch', { name: 'Aktifkan Mode Gelap' }).click();
    await expect(page.getByRole('switch', { name: 'Aktifkan Mode Gelap' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    const restoredLightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(restoredLightBg).toBe('rgb(245, 245, 247)');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('verifies Fokus 5 Area Jabar analytics, multi-filters, insights, dark mode, and mobile layout', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Fokus 5 Area Jabar' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Fokus 5 Area Jabar' })).toBeVisible();
    await expect(page.getByText('257', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('31', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('15', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Rp638,4 jt', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Purwakarta memimpin leads/i)).toBeVisible();

    // Toggle 7 Kota/Kab view and verify Sukabumi/Cirebon split
    await page.getByRole('tab', { name: '7 Kota/Kab (Terpisah)' }).click();
    await expect(page.getByText('Kab. Sukabumi').first()).toBeVisible();
    await expect(page.getByText('Kota Cirebon').first()).toBeVisible();
    await page.getByRole('tab', { name: '5 Area (Gabungan)' }).click();

    // Quick area pill filter to Purwakarta
    await page.getByRole('button', { name: 'Purwakarta', exact: true }).click();
    await expect(page.getByText('75', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('7', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Reset Filter Lokal' }).click();
    await expect(page.getByText('257', { exact: true }).first()).toBeVisible();

    // Switch category/item tab and account matrix tab
    await page.getByRole('tab', { name: /Item Fullhome/ }).click();
    await expect(page.getByText(/walking closet/i).first()).toBeVisible();
    await page.getByRole('tab', { name: 'Matriks × Wilayah' }).click();
    await expect(page.locator('canvas').nth(2)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'tests/e2e/screenshots/jabar-focus-1440.png', fullPage: true });

    // Free-text item search + detail modal
    await page.getByRole('searchbox', { name: 'Cari di Fokus 5 Area Jabar' }).fill('walking closet');
    await expect(page.getByText('NISCALA FURNITURE').first()).toBeVisible();
    await page.getByText('NISCALA FURNITURE').last().click();
    await expect(page.getByRole('dialog')).toContainText('Rincian Lead:');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Reset Filter Lokal' }).click();

    // Global region conflict notice + 1-click reset
    await page
      .getByRole('group', { name: 'Filter wilayah berjenjang' })
      .getByRole('button', { name: 'Filter Kota/Kab' })
      .click();
    await page.getByRole('button', { name: 'Kota Bandung', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Reset Filter Wilayah Global' })).toBeVisible();
    await page.getByRole('button', { name: 'Reset Filter Wilayah Global' }).click();
    await expect(page.getByText('257', { exact: true }).first()).toBeVisible();

    // Dark Mode + Mobile 390px overflow verification
    await page.getByRole('switch', { name: 'Aktifkan Mode Gelap' }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'tests/e2e/screenshots/jabar-focus-dark-1440.png', fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobileOverflow, 'Horizontal overflow on Fokus 5 Area Jabar at 390px').toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });
});
