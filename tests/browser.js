import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.js';

const {server, url} = await startServer();
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
const errors = [];
await mkdir('screenshots', {recursive:true});

async function open(width, height) {
  const page = await browser.newPage({
    viewport:{width, height}, locale:'en-GB', timezoneId:'Europe/London',
    isMobile: width < 600, hasTouch: width < 600,
    reducedMotion: width < 600 ? 'reduce' : 'no-preference'
  });
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.clock.setFixedTime(new Date('2026-05-15T12:00:00Z'));
  await page.goto(url);
  return page;
}

async function layout(page) {
  const dimensions = await page.evaluate(() => {
    const dialog = document.querySelector('dialog[open]');
    return {
      width: innerWidth, pageWidth: document.documentElement.scrollWidth,
      dialogWidth: dialog?.clientWidth, dialogContent: dialog?.scrollWidth
    };
  });
  assert.ok(dimensions.pageWidth <= dimensions.width, JSON.stringify(dimensions));
  if (dimensions.dialogWidth) assert.ok(dimensions.dialogContent <= dimensions.dialogWidth, JSON.stringify(dimensions));
}

async function capture(page, name, audit = true) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
    await Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})));
  });
  await layout(page);
  const label = `${name}-${page.viewportSize().width}`;
  const modal = await page.locator('dialog').isVisible();
  await page.screenshot({path:`screenshots/${label}.png`, fullPage:!modal, animations:'disabled'});
  if (audit) {
    if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
    const issues = await page.evaluate(async () => {
      const results = await window.axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
      return results.violations.map(rule => [rule.id, rule.nodes.map(n => [n.target, n.failureSummary])]);
    });
    if (issues.length) {
      errors.push([label, issues]);
      console.error(label, JSON.stringify(issues));
    }
  }
}

const button = (page, name) => page.getByRole('button', {name, exact:true});
const click = (page, name) => button(page, name).click();
const navigate = async (page, name) => {
  await page.getByRole('navigation').getByRole('link', {name}).click();
  await page.locator('nav [aria-current]').filter({hasText:name}).waitFor();
};
const read = page => page.evaluate(() => JSON.parse(localStorage.getItem('lq2')));
const seed = async (page, data) => {
  await page.evaluate(input => localStorage.setItem('lq2', input), data);
  await page.reload();
};
async function log(page, type, n, date) {
  await click(page, 'Log session');
  if (type !== 'Writing') await page.locator('.types label').filter({hasText:type}).click();
  await page.fill('#amount', String(n));
  if (date) await page.fill('input[type=date]', date);
  await click(page, 'Save session');
  await page.locator('dialog').waitFor({state:'hidden'});
}

async function run(width, height) {
  const page = await open(width, height);
  const text = selector => page.locator(selector).innerText();
  const press = name => click(page, name);
  const nav = name => navigate(page, name);
  const shot = (name, audit) => capture(page, name, audit);
  const close = () => press('Close');
  const waitForNotice = () => page.locator('#notice').waitFor({state:'hidden'});
  await shot('home');
  assert.equal(await text('.balance'), '30 leaves');
  assert.ok(await page.evaluate(() => document.querySelector('.primary').getBoundingClientRect().bottom <= innerHeight));
  await press('Edit manuscript');
  await page.fill('[name=goal]', '0');
  await press('Save changes');
  assert.equal(await read(page), null);
  await page.fill('[name=goal]', '60000');
  await page.fill('[name=title]', 'The Salt Garden');
  await press('Save changes');
  assert.equal((await read(page)).title, 'The Salt Garden');
  await press('Log session');
  assert.ok(await page.locator('#amount').evaluate(el => document.activeElement === el));
  await shot('log');
  for (const invalid of ['', '0', '-1', '0.5', '100001']) {
    await page.fill('#amount', invalid);
    await press('Save session');
    assert.equal((await read(page)).logs.length, 0);
  }
  await page.fill('#amount', '1000');
  await page.fill('input[type=date]', '2026-05-16');
  await press('Save session');
  assert.equal((await read(page)).logs.length, 0);
  await page.fill('input[type=date]', '2026-05-11');
  await page.fill('textarea', 'Chapter one <b>notes</b>');
  await press('Save session');
  assert.equal(await text('.balance'), '80 leaves');
  assert.match(await text('#notice'), /Ink Sprout/);
  assert.match(await text('.count'), /1,000/);
  assert.ok(await page.locator('.plate.bloom').isVisible());
  if (width < 600) assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await page.reload();
  assert.equal(await page.locator('progress').getAttribute('value'), '1000');
  await press('Log session');
  await page.locator('.types label').filter({hasText:'Editing'}).click();
  await page.fill('#amount', '1441');
  await press('Save session');
  assert.equal((await read(page)).logs.length, 1);
  await page.keyboard.press('Escape');
  await log(page, 'Editing', 25, '2026-05-13');
  await log(page, 'Planning', 15, '2026-05-13');
  assert.equal(await text('.balance'), '99 leaves');
  assert.equal(await page.locator('progress').getAttribute('value'), '1000');
  assert.equal(await page.locator('.worked').count(), 2);
  await page.locator('.week .link').click();
  await page.selectOption('[name=weekly]', '4');
  await press('Save changes');
  await log(page, 'Writing', 3400);
  assert.equal(await text('.week .link'), '3 of 4 days');
  await page.reload();
  await shot('progress');
  await nav('Garden');
  assert.equal(await page.locator('.plates button:enabled').count(), 2);
  assert.equal(await page.locator('.specimen:enabled').count(), 1);
  await shot('garden');
  await page.locator('.specimen:enabled').click();
  assert.equal(await text('dialog h2'), 'Lavender');
  await close();
  await nav('Journal');
  assert.match(await text('.current'), /2,200 words per writing day/);
  await shot('journal');
  await page.selectOption('#period', 'today');
  assert.match(await text('[data-period=today]'), /3,400/);
  await page.selectOption('#period', 'month');
  assert.match(await text('[data-period=month]'), /4,400/);
  await page.locator('.sessions button').last().click();
  assert.equal(await text('dialog .note'), 'Chapter one <b>notes</b>');
  assert.equal(await page.locator('dialog b').count(), 0);
  await close();

  await page.locator('.eyebrow').click();
  await press('New manuscript');
  await page.fill('[name=title]', 'Side project');
  await press('Start manuscript');
  await page.waitForURL('**/#home');
  await log(page, 'Writing', 200);
  assert.equal(await page.locator('progress').getAttribute('value'), '200');
  assert.ok(await page.locator('.plate.butterfly').isVisible());
  await page.locator('.eyebrow').click();
  await page.locator('.projects button').first().click();
  assert.equal(await page.locator('progress').getAttribute('value'), '4400');
  await nav('Journal');
  await page.selectOption('#period', 'project');
  assert.match(await text('[data-period=project]'), /4,400/);
  await press('Finish manuscript');
  await page.fill('[name=author]', 'Rowan Vale');
  await page.fill('[name=dedication]', 'For those who waited.');
  await page.locator('[title=Indigo]').click();
  await shot('bind');
  await press('Add to library');
  await page.waitForURL('**/#library');
  await waitForNotice();
  await shot('completion');
  assert.match(await text('dialog'), /For those who waited/);
  await page.reload();
  const saved = await read(page);
  assert.equal(saved.title, 'Side project');
  assert.equal(saved.books[0].minutes, 40);
  assert.equal(saved.books[0].words, 4400);
  assert.equal(saved.books[0].sessions, 4);
  assert.equal(saved.books[0].color, '#3e5069');
  assert.equal(await text('.balance'), '379 leaves');
  await shot('library');
  await page.locator('.books button').click();
  assert.match(await text('dialog'), /Rowan Vale/);
  await close();
  await nav('Home');
  assert.equal(await page.locator('progress').getAttribute('value'), '200');
  assert.match(await text('.sessions'), /The Salt Garden/);
  await press('Settings');
  await page.check('input[name=night]');
  await press('Save changes');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'evening');
  await shot('evening');
  await press('Settings');
  await shot('settings');
  const downloaded = page.waitForEvent('download');
  await press('Export backup');
  const file = await readFile(await (await downloaded).path());
  assert.deepEqual(JSON.parse(file), await read(page));
  await close();
  await log(page, 'Writing', 30000);
  assert.ok(await page.locator('.plate.hips').isVisible());
  await press('Settings');
  const upload = buffer => page.setInputFiles('#import', {name:'backup.json', mimeType:'application/json', buffer});
  await upload(Buffer.from('{}'));
  await page.locator('[role=alert]').filter({hasText:'unchanged'}).waitFor();
  assert.equal((await read(page)).logs.length, 6);
  await upload(file);
  await press('Cancel');
  assert.equal((await read(page)).logs.length, 6);
  await press('Settings');
  await upload(file);
  await press('Replace journal');
  await page.reload();
  assert.deepEqual(await read(page), JSON.parse(file));
  await page.close();
  console.log('Passed writing, garden, library and backups', width);
}

async function legacyAndErrors() {
  const page = await open(390, 844);
  const raw = JSON.stringify({
    title:'Old manuscript', goal:80000, logs:[
      {n:410, type:'Writing', reward:20, date:'1/3/2024', archived:true},
      {n:42, type:'Editing', reward:21, date:'3/4/2024', archived:true},
      {n:750, type:'Writing', reward:37, date:'5/8/2024'}
    ], books:[{title:'Archive', words:410, sessions:2, minutes:42, date:'4/4/2024',
      color:'#b99a5e', dedication:'For you'}], owned:['desk'], placed:['desk'], weekly:6
  });
  await seed(page, raw);
  assert.equal(await page.evaluate(() => localStorage.lq2), raw);
  assert.equal(await page.locator('.balance').innerText(), '98 leaves');
  await log(page,'Writing',250);
  assert.equal(await page.evaluate(() => localStorage['lq2.before-journal']), raw);
  assert.equal(await page.locator('progress').getAttribute('value'), '1000');
  await page.reload();
  await navigate(page, 'Library');
  await page.locator('.books button').click();
  assert.match(await page.locator('dialog').innerText(), /42 min/);
  await capture(page, 'legacy-book');
  await click(page,'Close');
  await navigate(page,'Home');
  await click(page,'Log session');
  await page.fill('#amount', '51');
  await page.evaluate(() => localStorage.setItem('lq2','concurrent change'));
  await click(page,'Save session');
  assert.match(await page.locator('dialog [role=alert]').innerText(), /another tab/);
  assert.equal(await page.evaluate(() => localStorage.lq2), 'concurrent change');
  await page.reload();
  assert.match(await page.locator('main').innerText(), /Nothing has been overwritten/);
  assert.equal(await page.evaluate(() => localStorage.lq2), 'concurrent change');
  await page.setInputFiles('#import', {name:'old.json', mimeType:'application/json', buffer:Buffer.from(raw)});
  await click(page,'Replace journal');
  assert.equal((await read(page)).logs.length, 3);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError'); }; });
  await click(page,'Log session');
  await page.fill('#amount','1000');
  await click(page,'Save session');
  assert.match(await page.locator('dialog [role=alert]').innerText(), /Couldn’t save/);
  assert.equal((await read(page)).logs.length, 3);
  await page.close();
  console.log('Passed legacy migration and recovery checks');
}

async function narrowLayouts() {
  const page = await open(320, 640);
  const title = 'A'.repeat(90);
  await seed(page, JSON.stringify({title, goal:75000, logs:[{n:90000,type:'Writing',date:'1/1/2022',reward:4500}],
    books:[{title, words:120000, sessions:40, minutes:862, date:'1/1/2020', author:title}]}));
  for (const width of [320, 375, 691, 768, 821, 1024]) {
    await page.setViewportSize({width, height:760});
    for (const name of ['Home','Journal','Garden','Library']) {
      await navigate(page,name);
      await layout(page);
      if (name === 'Home') assert.match(await page.locator('.percent').innerText(), /120%/);
      if (name === 'Library') {
        await page.locator('.books button').click();
        await layout(page);
        await click(page,'Close');
      }
    }
  }
  await page.close();
  console.log('Passed narrow layouts, long titles and over-goal counts');
}

try {
  await run(390, 844);
  await run(1280, 900);
  await legacyAndErrors();
  await narrowLayouts();
  assert.deepEqual(errors, []);
  console.log('No console errors, runtime exceptions, missing resources or automated accessibility violations.');
} finally {
  await browser.close();
  server.close();
}
