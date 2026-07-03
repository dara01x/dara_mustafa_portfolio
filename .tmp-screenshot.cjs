const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1400, height: 1000 });

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push('PAGEERROR: ' + err.message));

  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });

  const outDir = 'C:\\Users\\DARAMU~1\\AppData\\Local\\Temp\\claude\\c--Users-Dara-Mustafa-Desktop-dara-mustafa-portfolio\\31623608-e81b-4f6a-85c9-fe5b5fe1e7d6\\scratchpad';

  await page.locator('#about').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: outDir + '\\about.png', fullPage: false });

  await page.locator('#experience').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: outDir + '\\experience-top.png', fullPage: false });

  await page.evaluate(() => window.scrollBy(0, 900));
  await page.waitForTimeout(400);
  await page.screenshot({ path: outDir + '\\experience-mid.png', fullPage: false });

  await page.evaluate(() => window.scrollBy(0, 900));
  await page.waitForTimeout(400);
  await page.screenshot({ path: outDir + '\\experience-bottom.png', fullPage: false });

  await page.locator('#skills').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: outDir + '\\skills-top.png', fullPage: false });

  await page.evaluate(() => window.scrollBy(0, 900));
  await page.waitForTimeout(400);
  await page.screenshot({ path: outDir + '\\skills-mid.png', fullPage: false });

  await page.evaluate(() => window.scrollBy(0, 900));
  await page.waitForTimeout(400);
  await page.screenshot({ path: outDir + '\\skills-bottom.png', fullPage: false });

  console.log('CONSOLE_ERRORS:', JSON.stringify(consoleErrors));

  await browser.close();
})();
