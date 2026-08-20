const puppeteer = require('puppeteer-core');

const url = process.argv[2];
if (!url) {
  throw new Error('Usage: node scripts/measure.cjs <url>');
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const apiRequests = [];
  const consoleMessages = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/products')) apiRequests.push({ type: 'started', url: request.url() });
  });
  page.on('requestfinished', (request) => {
    if (request.url().includes('/api/products')) apiRequests.push({ type: 'finished', url: request.url() });
  });
  page.on('requestfailed', (request) => {
    if (request.url().includes('/api/products')) apiRequests.push({ type: 'failed', url: request.url(), error: request.failure()?.errorText });
  });
  page.on('console', (message) => consoleMessages.push(message.text()));

  const navigationStarted = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('img').length > 0, { timeout: 15000 });
  const productsReadyAt = Date.now();
  const initialCardCount = await page.evaluate(() => document.querySelectorAll('div.bg-white.border.border-slate-200.shadow-sm.rounded-3xl.overflow-hidden').length);

  const searchMeasurement = await page.evaluate(() => {
    const input = document.querySelector('input[type="text"]');
    const start = performance.now();
    input.value = 'Premium Product 1';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const synchronousHandlerDuration = performance.now() - start;
    return { synchronousHandlerDuration };
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  const postSearchCardCount = await page.evaluate(() => document.querySelectorAll('div.bg-white.border.border-slate-200.shadow-sm.rounded-3xl.overflow-hidden').length);
  const loadMoreVisible = await page.evaluate(() => Boolean([...document.querySelectorAll('button')].find((button) => button.textContent.includes('Load More'))));

  console.log(JSON.stringify({
    url,
    navigationToProductsMs: productsReadyAt - navigationStarted,
    apiRequests,
    completedApiCalls: apiRequests.filter((request) => request.type === 'finished').length,
    failedApiCalls: apiRequests.filter((request) => request.type === 'failed').length,
    initialCardCount,
    postSearchCardCount,
    loadMoreVisible,
    searchMeasurement,
    productRenderLogs: consoleMessages.filter((message) => message.startsWith('Rendering ProductCard')).length,
  }, null, 2));

  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
