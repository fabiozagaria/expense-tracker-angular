import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = 'http://expense-tracker.test';
const assets = new URL('../dist/expense-tracker/browser/', import.meta.url);
const movement = {
  id: 1, title: 'WWWWWWWWWWWWWWW', description: null, amount: 9876543.21,
  category: 'GROCERIES', date: '2026-12-10',
};
const results = (content) => ({ content, number: 0, size: 10, totalElements: content.length, totalPages: 1 });
const fixtures = new Map([
  ['/auth/refresh', { accessToken: 'fixture.eyJzdWIiOiJ1aS1maXh0dXJlIn0.fixture' }],
  ['/api/dashboard/summary', { totalIncome: 0, totalExpense: movement.amount, balance: -movement.amount }],
  ['/api/expenses/search', results([movement])],
  ['/api/incomes/search', results([])],
]);
const contentTypes = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const checks = [];

try {
  for (const width of [360, 390, 1280]) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      try {
        await context.addInitScript((value) => localStorage.setItem('color-theme', value), theme);
        await context.route('**/*', async (route) => {
          const request = route.request();
          const { origin: requestOrigin, pathname } = new URL(request.url());
          // Serve only the built frontend and these fixtures; never contact the shared demo.
          if (requestOrigin !== origin) return route.abort();
          if (fixtures.has(pathname)) return route.fulfill({ json: fixtures.get(pathname) });
          if (request.method() !== 'GET' || pathname.startsWith('/api/') || pathname.startsWith('/auth/')) {
            return route.abort();
          }
          const filename = request.isNavigationRequest() ? 'index.csr.html' : pathname.slice(1);
          try {
            const body = await readFile(new URL(filename, assets));
            return route.fulfill({ contentType: contentTypes[filename.split('.').pop()], body });
          } catch (error) {
            if (error.code !== 'ENOENT') throw error;
            return route.fulfill({ status: 404 });
          }
        });
        const page = await context.newPage();
        await page.goto(origin + '/dashboard');
        const movementLink = page.getByRole('link', { name: movement.title, exact: true });
        await movementLink.waitFor();
        await page.evaluate(() => document.fonts.ready);
        const geometry = await movementLink.evaluate((link) => {
          const table = link.closest('table');
          const scrollArea = table.parentElement;
          const amount = link.closest('tr').querySelector('.amount-column');
          const text = document.createRange();
          text.selectNodeContents(amount);
          const visible = scrollArea.getBoundingClientRect();
          const bounds = text.getBoundingClientRect();
          return {
            theme: document.documentElement.dataset.theme,
            tableOverflow: scrollArea.scrollWidth - scrollArea.clientWidth,
            amountOverflow: Math.max(visible.left - bounds.left, bounds.right - visible.right, 0),
            pageOverflow: document.documentElement.scrollWidth - innerWidth,
          };
        });
        const label = `${width} px / ${theme}`;
        checks.push({ label, expectedTheme: theme, ...geometry });
      } finally {
        await context.close();
      }
    }
  }
  console.table(checks);
  for (const check of checks) {
    assert.equal(check.theme, check.expectedTheme, check.label);
    assert.ok(check.amountOverflow <= 1, `${check.label}: importo tagliato`);
    assert.ok(check.tableOverflow <= 1, `${check.label}: scorrimento orizzontale nella tabella`);
    assert.ok(check.pageOverflow <= 1, `${check.label}: scorrimento orizzontale nella pagina`);
  }
} finally {
  await browser.close();
}
