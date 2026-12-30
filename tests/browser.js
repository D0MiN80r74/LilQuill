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
    // Collapsed rose studies deliberately have no network request yet.
    await Promise.all([...document.images].filter(img =>
      img.loading !== 'lazy' || !img.closest('details:not([open])')).map(img => img.decode()));
    // Playwright fast-forwards finite animations when capturing. Waiting for
    // a visitor to land first can outlast the six-second session receipt.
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
  if (name === 'Thesaurus') await page.locator('.lookup').waitFor();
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
  assert.equal(await page.locator('progress').getAttribute('value'), '1000');
  await log(page, 'Planning', 15, '2026-05-13');
  assert.equal(await text('.balance'), '99 leaves');
  assert.equal(await page.locator('progress').getAttribute('value'), '1000');
  assert.equal(await text('.count strong'), '1,000');
  assert.equal(await page.locator('.worked').count(), 2);
  await press('Plan this week');
  await page.selectOption('[name=weekly]', '4');
  await press('Save changes');
  await log(page, 'Writing', 3400);
  assert.equal(await text('.week-count'), '3 of 4 days');
  await page.reload();
  await shot('progress');
  await nav('Garden');
  await shot('garden');
  await page.getByRole('link', {name:'Herbarium'}).click();
  assert.equal(await text('.plate-label h2'), 'Lavender');
  assert.equal(await page.locator('.plates button:enabled').count(), 2);
  assert.equal(await page.locator('.specimen.found').count(), 4);
  await press('View journal entry');
  assert.match(await text('dialog h2'), /Planning/);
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
  assert.equal(await text('.count strong'), '4,400');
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
  await page.locator('.data-tools summary').click();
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

async function separateGoals(width, height) {
  const page = await open(width, height);
  const press = name => click(page, name);
  const text = selector => page.locator(selector).innerText();
  const title = 'Test story', goal = 50000;
  const entry = (type, n, reward, date) => ({projectId:'original', type, n, reward, date});
  const original = {
    version:3, title, goal, night:true, activeId:'original',
    projects:[{id:'original', title, goal, rate:10}],
    logs:[entry('Writing', 17000, 850, '2026-05-13'), entry('Editing', 1200, 600, '2026-05-14'),
      entry('Editing', 780, 390, '2026-05-15')]
  };
  await seed(page, JSON.stringify(original));
  assert.deepEqual(await read(page), original);
  assert.equal(await text('.percent'), '34%');
  assert.equal(await page.locator('main progress').getAttribute('value'), '17000');
  assert.equal(await page.locator('main progress').getAttribute('max'), '50000');
  assert.match(await text('.time-summary'), /33h/);
  await capture(page, 'word-goal');
  await page.locator('.percent').click();
  assert.match(await text('.word-caption'), /17,000 of 50,000 words · 33,000 to go/);
  assert.match(await text('.breakdown'), /33h/);
  assert.doesNotMatch(await text('dialog'), /points|73.6%/);
  await capture(page, 'word-time');
  await press('Edit goals');
  await page.getByLabel('Editing hours').fill('40');
  await press('Save changes');
  await press('Close');
  await page.reload();
  assert.deepEqual((await read(page)).logs, original.logs);
  await page.locator('.time-summary').click();
  const editing = page.getByRole('progressbar', {name:'Editing time goal'});
  assert.equal(await editing.getAttribute('value'), '1980');
  assert.equal(await editing.getAttribute('max'), '2400');
  await capture(page, 'editing-target');
  await press('Close');
  await page.locator('.eyebrow').click();
  assert.match(await text('.projects'), /34% of word goal/);
  await press('Close');
  await navigate(page,'Journal');
  assert.match(await text('.current'), /34% of word goal/);
  await navigate(page,'Home');
  await log(page,'Editing',420);
  assert.match(await text('#notice'), /Editing time goal reached!/);
  assert.equal(await text('.percent'), '34%');
  await page.locator('.time-summary').click();
  await press('Edit goals');
  await page.getByLabel('Editing hours').fill('');
  await press('Save changes');
  assert.equal(await editing.count(), 0);
  assert.match(await text('.breakdown'), /40h/);
  await press('Close');
  await log(page,'Writing',33000);
  assert.match(await text('#notice'), /Word goal reached!/);
  assert.equal(await text('.percent'), '100%');
  await page.close();
  console.log('Passed legacy word goal, time targets and separate milestones', width);
}

async function writersTools(width, height) {
  const page = await open(width, height);
  const requests = [];
  page.on('request', req => requests.push(req.url()));
  const text = selector => page.locator(selector).innerText();
  const value = () => page.locator('main progress').getAttribute('value');
  const press = name => click(page, name);
  await press('Edit manuscript');
  await page.fill('[name=title]', 'The Salt Garden');
  await page.fill('[name=goal]', '10000');
  await capture(page, 'edit-goal');
  await press('Save changes');
  await log(page, 'Research', 30);
  assert.doesNotMatch(await text('#notice'), /%/);
  assert.match(await text('#notice'), /30 min research · 30 min all time/);
  assert.equal(await value(), '0');
  assert.equal(await text('.count strong'), '0');
  assert.equal(await text('.percent'), '0%');
  assert.equal(await page.locator('.worked').count(), 1);
  assert.equal(await text('.balance'), '45 leaves');
  await log(page, 'Writing', 3000);
  await log(page, 'Planning', 15);
  await log(page, 'Editing', 45);
  await page.reload();
  assert.equal(await value(), '3000');
  assert.equal(await text('.percent'), '30%');
  await capture(page, 'activities');
  await page.locator('.percent').click();
  assert.match(await text('.breakdown'), /30 min/);
  assert.match(await text('.breakdown'), /45 min/);
  assert.doesNotMatch(await text('.breakdown'), /%/);
  await press('Edit goals');
  await page.getByLabel('Editing hours').fill('1');
  await page.getByLabel('Editing minutes').fill('30');
  await page.getByLabel('Research hours').fill('4');
  await page.getByLabel('Research minutes').fill('60');
  await press('Save changes');
  assert.equal((await read(page)).projects[0].timeGoals, undefined);
  await page.getByLabel('Research minutes').fill('30');
  await capture(page, 'time-goals');
  await press('Save changes');
  assert.deepEqual((await read(page)).projects[0].timeGoals, {Editing:90, Research:270});
  const meter = name => page.getByRole('progressbar', {name:name + ' time goal'});
  assert.equal(await meter('Editing').getAttribute('value'), '45');
  assert.equal(await meter('Editing').getAttribute('max'), '90');
  assert.equal(await meter('Planning').count(), 0);
  await capture(page, 'breakdown');
  await press('Close');
  await page.reload();
  assert.equal(await value(), '3000');
  assert.equal(await text('.count strong'), '3,000');
  await log(page, 'Research', 260);
  assert.match(await text('#notice'), /Research time goal reached!/);
  assert.doesNotMatch(await text('#notice'), /Word goal reached/);
  assert.equal(await text('.percent'), '30%');
  await page.locator('.time-summary').click();
  assert.match(await text('.breakdown'), /4h 50m of 4h 30m\s+2 sessions · Goal met/);
  assert.equal(await meter('Research').getAttribute('value'), '270');
  await press('Close');
  await capture(page, 'time-met');
  await navigate(page, 'Journal');
  assert.match(await text('[data-period=all]'), /4h 50m/);
  await press('Finish manuscript');
  await press('Add to library');
  await page.waitForURL('**/#library');
  assert.match(await text('.book-details'), /4h 50m/);
  const s = await read(page);
  assert.equal(s.books[0].words, 3000);
  assert.equal(s.books[0].research, 290);
  assert.equal(s.books[0].minutes, 350);
  await press('Close');
  await navigate(page,'Home');
  assert.equal(await value(), '0');
  assert.equal(await page.locator('.time-summary').count(), 0);
  assert.ok(!requests.some(url => url.includes('/words/')));

  await navigate(page, 'Thesaurus');
  assert.ok(await page.locator('.lookup button').evaluate(el => el.clientHeight < 60));
  const input = page.getByRole('searchbox');
  async function search(word) {
    await input.fill(word);
    await input.press('Enter');
  }
  await capture(page, 'thesaurus');
  await page.locator('.phrase-samples [data-lookup="said quietly"]').click();
  await page.locator('.entries [data-copy=whispered]').waitFor();
  assert.equal(await text('.sense .example strong'),'whispered');
  assert.match(await text('.sense'), /under the breath/);
  await capture(page,'phrase');
  await page.locator('.entries [data-lookup=whispered]').click();
  await page.locator('.entries [data-return]').click();
  assert.equal(await input.inputValue(),'said quietly');
  assert.ok(await page.locator('.entries [data-lookup=whispered]').evaluate(el => el === document.activeElement));
  await input.fill('');
  await page.locator('[data-lookup=quiet]').click();
  await page.locator('[data-save=hushed]').first().waitFor();
  await capture(page, 'synonyms');
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.locator('[data-copy=hushed]').first().click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'hushed');
  await page.locator('[data-save=hushed]').first().click();
  assert.deepEqual((await read(page)).savedWords, ['hushed']);
  if (width < 600) {
    await press('Saved');
    assert.ok(await page.locator('.shelf h2').evaluate(h => h === document.activeElement));
  }
  await page.locator('.entries summary').click();
  assert.ok(await page.locator('.entries details[open]').isVisible());
  await page.locator('.entries [data-lookup=tranquil]').first().click();
  await page.getByRole('heading',{name:'tranquil', exact:true}).waitFor();
  assert.match(await text('.entries'), /placid/);
  await page.locator('[data-return]').click();
  assert.ok(await page.locator('.entries details[open]').isVisible());
  await search('  HAPPY!  ');
  await page.getByRole('heading',{name:'happy', exact:true}).waitFor();
  assert.match(await text('.entries'), /joyful/);
  await search('  wrote ');
  await page.getByRole('heading',{name:'write',exact:true}).waitFor();
  assert.match(await text('.entries'), /compose/);
  await search('bAnK');
  await page.getByRole('heading',{name:'bank', exact:true}).waitFor();
  await page.selectOption('.entries .part','n');
  assert.match(await text('.entries'), /financial institution/);
  assert.match(await text('.entries'), /riverbank/);
  await search('Walked');
  await page.locator('.entries [data-copy=strolled]').first().click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'strolled');
  await page.locator('.entries [data-save=strolled]').first().click();
  assert.deepEqual((await read(page)).savedWords,['strolled','hushed']);
  await page.locator('.shelf [data-save=strolled]').click();
  await page.reload();
  assert.deepEqual((await read(page)).savedWords,['hushed']);
  await search('crying');
  await page.locator('.entries [data-copy=sobbing]').first().waitFor();
  await page.selectOption('.part','v');
  assert.match(await text('.entries > .sense:first-of-type'),/weeping/);
  await capture(page,'inflected-verbs');
  await search('tired');
  await page.getByRole('heading',{name:'tired',exact:true}).waitFor();
  assert.ok(await page.locator('.entries [data-copy=exhausted]').first().isVisible());
  const picker = page.getByRole('combobox',{name:'Choose a meaning'});
  await picker.selectOption({label:'Adjective · Repeated too often'});
  assert.match(await text('.sense'),/overused/);
  assert.equal(await page.locator('.entries [data-copy=exhausted]').count(),0);
  assert.ok(await picker.evaluate(el => el === document.activeElement));
  await capture(page,'meaning');
  await navigate(page,'Home');
  await navigate(page,'Thesaurus');
  assert.equal(await picker.locator('option:checked').innerText(),'Adjective · Repeated too often');
  assert.equal(await page.locator('.sense').count(),1);
  await page.locator('.entries [data-lookup=overused]').first().click();
  await page.locator('[data-return]').click();
  assert.equal(await picker.locator('option:checked').innerText(),'Adjective · Repeated too often');
  assert.equal(await page.locator('.sense').count(),1);
  await picker.selectOption('');
  await search('wistful');
  await page.getByRole('heading',{name:'wistful',exact:true}).waitFor();
  await picker.selectOption({label:'Adjective · Full of longing or yearning'});
  assert.match(await text('.sense'),/desirous/);
  assert.equal(await page.locator('.sense').getAttribute('data-kind'),'wiktionary');
  await search('give-up');
  await page.getByRole('heading',{name:'give up',exact:true}).waitFor();
  assert.ok(await page.locator('[data-copy=quit]').first().isVisible());
  await search('said');
  await page.getByRole('heading',{name:'said',exact:true}).waitFor();
  assert.match(await text('.entries'),/barely audible/);
  await capture(page,'dialogue');
  await page.locator('.entries [data-lookup="said angrily"]').click();
  await page.locator('.entries [data-copy=snapped]').first().click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'snapped');
  await search('scurried');
  await page.locator('.entries [data-copy=scampered]').first().waitFor();
  assert.equal(await page.locator('[data-return]').count(),0);
  await search('very tired');
  await page.locator('.entries [data-save="worn out"]').click();
  assert.deepEqual((await read(page)).savedWords,['worn out','hushed']);
  await page.locator('.shelf [data-save="worn out"]').click();
  await search('said quielty');
  await page.locator('.entries [data-lookup="said quietly"]').click();
  await page.locator('.entries [data-copy=whispered]').waitFor();
  await search('sitting quietly');
  await page.locator('.entries [data-lookup=quietly]').click();
  await page.getByRole('heading',{name:'quietly', exact:true}).waitFor();
  await search('smell of rain');
  await page.locator('.entries [data-lookup=petrichor]').click();
  await page.getByRole('heading',{name:'petrichor',exact:true}).waitFor();
  assert.match(await text('.sense'),/scent of damp earth/);
  await page.locator('[data-return]').click();
  await capture(page,'rain');
  await search('walked slowly');
  await page.locator('.entries [data-copy=trudged]').first().waitFor();
  await capture(page, 'slowly');
  await search('walked');
  await page.getByRole('heading',{name:'walk',exact:true}).waitFor();
  assert.match(await text('.entries'),/trudged/);
  await capture(page,'walked');
  await navigate(page, 'Home');
  await navigate(page, 'Thesaurus');
  assert.equal(await input.inputValue(), 'walked');
  assert.equal(await text('.headword h2'), 'walk');
  assert.ok(await page.locator('.shelf [data-lookup=walked]').isVisible());
  if (width < 600) {
    await page.setViewportSize({width:320,height:640});
    await search('extremely important');
    await page.locator('.entries [data-copy=crucial]').waitFor();
    await layout(page);
    await search('uncharacteristically');
    await page.locator('.entries h2').first().waitFor();
    await layout(page);
    await search('light');
    await page.getByRole('heading',{name:'light',exact:true}).waitFor();
    await page.locator('.entries summary').click();
    await layout(page);
    await page.setViewportSize({width,height});
  }
  await search('hapy');
  await page.locator('.entries [data-lookup=happy]').waitFor();
  assert.ok(requests.some(req => req.endsWith('/wiktionary/verbs.json?v=10')));
  assert.ok(requests.filter(req=>req.includes('/wiktionary/')).every(req=>/\/wiktionary\/(?:[a-z]|verbs)\.json\?v=10$/.test(req)));
  // Out-of-order loads must not replace a newer search.
  await page.route('**/words/z.json', async route => {
    await new Promise(resolve => setTimeout(resolve, 450));
    await route.continue();
  });
  await search('zeal');
  await search('happy');
  await page.getByRole('heading', {name:'happy', exact:true}).waitFor();
  await page.waitForLoadState('networkidle');
  assert.equal(await text('.headword h2'), 'happy');
  await search('<img src=x>');
  await page.getByText(/No match for/).waitFor();
  assert.equal(await page.locator('.entries img').count(), 0);
  assert.ok(requests.every(req => req.startsWith(url)));
  assert.ok(requests.filter(req => req.includes('/words/')).every(req => /\/words\/[a-z]\.json$/.test(req)));
  await page.reload();
  assert.match(await text('.shelf'), /hushed/);
  await page.locator('.shelf [data-save=hushed]').click();
  assert.deepEqual((await read(page)).savedWords, []);
  const savedWords = ['hushed','still','wistful','overused','worn out','café','whispered'];
  await seed(page, JSON.stringify({...await read(page), savedWords}));
  const filter = page.getByRole('searchbox',{name:'Filter saved words'});
  await filter.fill('CAFE');
  assert.equal(await page.locator('.shelf li:visible').count(),1);
  assert.equal(await text('.shelf li:visible .word'),'café');
  await filter.fill('no matches');
  assert.match(await text('.filter-status'),/No saved words/);
  await filter.fill('w');
  await capture(page,'saved-filter');
  await page.locator('.shelf [data-save=whispered]').click();
  assert.equal(await filter.inputValue(),'w');
  assert.equal(await page.locator('.shelf li:visible').count(),2);
  assert.deepEqual((await read(page)).savedWords,savedWords.slice(0,-1));
  await page.close();
  console.log('Passed separate time goals, thesaurus search and bookmarks', width);
}


async function stopwatch(width, height) {
  const page = await open(width, height);
  const press = name => click(page, name);
  const text = selector => page.locator(selector).innerText();
  const time = date => page.clock.setFixedTime(new Date(date));
  await time('2026-05-15T22:50:00Z'); // 23:50 in London
  await press('Log session');
  assert.equal(await button(page,'Start timer').count(), 1);
  await page.locator('.types label').filter({hasText:'Editing'}).click();
  await page.fill('input[type=date]', '2026-05-14');
  assert.equal(await button(page,'Start timer').count(), 0);
  await page.fill('input[type=date]', '2026-05-15');
  await page.fill('#amount','11');
  assert.equal(await button(page,'Start timer').count(), 0);
  await page.fill('#amount','');
  await page.fill('textarea','Tighten the last scene.');
  await capture(page, 'timer-start');
  await press('Start timer');
  assert.equal(await text('[role=timer]'),'00:00:00');
  assert.equal((await read(page)).logs.length,0);
  await time('2026-05-15T23:03:00Z');
  await page.reload();
  assert.match(await text('#timing'), /00:13:00/);
  await page.locator('#timing button').click();
  await capture(page,'timer');
  await press('Pause timer');
  await time('2026-05-15T23:08:00Z');
  await press('Close');
  await page.locator('.eyebrow').click();
  await press('New manuscript');
  await page.fill('[name=title]','A different book');
  await press('Start manuscript');
  assert.equal(await text('#timing'),'');
  await page.locator('.eyebrow').click();
  assert.match(await text('.projects'),/Editing timer paused/);
  await page.locator('.projects button').first().click();
  assert.match(await text('#timing'),/00:13:00/);
  await navigate(page,'Journal');
  await press('Finish manuscript');
  await press('Open timer');
  await press('Resume timer');
  await time('2026-05-15T23:10:40Z');
  await press('Review session');
  assert.equal(await page.inputValue('#amount'), '16');
  assert.equal(await page.inputValue('input[type=date]'),'2026-05-15');
  assert.equal(await page.inputValue('textarea'),'Tighten the last scene.');
  await capture(page,'timer-review');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError'); }; });
  await press('Save session');
  assert.match(await text('dialog [role=alert]'), /Couldn’t save/);
  const retry = await read(page);
  assert.equal(retry.logs.length,0);
  assert.equal(retry.projects[0].timer.elapsedMs,940000);
  assert.equal(retry.projects[0].timer.startedAt,null);
  await page.reload();
  await page.locator('#timing button').click();
  await press('Review session');
  await page.fill('#amount','15');
  await press('Save session');
  assert.equal(await text('#timing'),'');
  assert.match(await text('#notice'),/Editing milestone · 15 min/);
  assert.equal(await text('.balance'),'37 leaves');
  const saved = await read(page);
  assert.equal(saved.projects[0].timer,undefined);
  assert.equal(saved.logs.length,1);
  assert.equal(saved.logs[0].day,'2026-05-15');
  assert.equal(saved.logs[0].n,15);
  assert.equal(saved.logs[0].type,'Editing');
  assert.equal(saved.logs[0].projectId,saved.projects[0].id);
  assert.equal(await text('.note-preview'),'Tighten the last scene.');
  await press('Dismiss celebration');
  await navigate(page,'Home');
  assert.equal(await text('.percent'),'0%');
  await press('Log session');
  await page.locator('.types label').filter({hasText:'Research'}).click();
  await press('Start timer');
  await press('Review session');
  assert.equal(await page.inputValue('#amount'),'');
  await press('Close');
  await page.locator('#timing button').click();
  await press('Discard timer');
  await press('Keep timer');
  await press('Discard timer');
  await press('Discard timer');
  assert.deepEqual(await read(page),saved);
  await page.close();
  console.log('Passed stopwatch, midnight, review, recovery, project switching and discard',width);
}

async function flowerCalendar(width, height) {
  const page = await open(width, height);
  const press = name => click(page,name);
  const text = selector => page.locator(selector).innerText();
  const original = {
    night:width === 390, title:'The Salt Garden', goal:50000,
    books:[{title:'The Sundial', words:0, sessions:1, minutes:40, date:'2026-04-30'}],
    logs:[
      {type:'Editing', n:40, date:'2026-04-30', archived:true, note:'Reworked the ending.'},
      {type:'Writing', n:17000, date:'2026-05-01'},
      {type:'Planning', n:15, date:'2026-05-02'},
      {type:'Research', n:35, date:'2026-05-03'},
      {type:'Writing', n:240, date:'2026-05-05'},
      {type:'Planning', n:40, date:'2026-05-05'},
      {type:'Writing', n:530, date:'2026-05-07'},
      {type:'Research', n:10, date:'2026-05-08'},
      {type:'Research', n:10, date:'2026-05-08'},
      {type:'Planning', n:10, date:'2026-05-11'},
      {type:'Research', n:30, date:'2026-05-12'},
      {type:'Writing', n:230, date:'2026-05-13'}
    ]
  };
  await seed(page, JSON.stringify(original));
  assert.deepEqual(await read(page), original);
  assert.equal(await text('.percent'), '36%');
  assert.ok(await page.locator('.days [data-day="2026-05-16"]').isDisabled());
  await log(page, 'Editing',20);
  assert.equal(await text('.percent'), '36%');
  assert.match(await text('#notice'), /Editing milestone · 1h/);
  assert.equal(await page.locator('.imprint img').getAttribute('alt'), 'Cornflower');
  assert.equal(await page.locator('.today .stamp').count(), 1);
  if (width < 600) assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await capture(page,'flower-reward');
  await page.locator('.days .today').click();
  assert.match(await text('.day-summary'), /20 min editing/);
  await press('Close');
  await capture(page,'flower-week');
  await navigate(page,'Journal');
  const day = key => page.locator(`.month [data-day="${key}"]`);
  assert.equal(await page.locator('.month-grid button').count(), 31);
  assert.ok(await button(page, 'Next month').isDisabled());
  assert.match(await text('.month-caption'), /10 active days · 12 sessions/);
  assert.equal(await day('2026-05-08').locator('img').count(), 2);
  assert.ok(await day('2026-05-16').isDisabled());
  assert.match(await text('.flower-key'), /20 min/);
  await capture(page,'flower-calendar');
  await press('Previous month');
  assert.equal(await text('.month h2'),'April 2026');
  await day('2026-04-30').click();
  assert.match(await text('.day-entries'),/The Sundial/);
  assert.match(await text('.day-entries'),/Reworked the ending/);
  await press('Log a session for this day');
  assert.equal(await page.inputValue('input[type=date]'),'2026-04-30');
  assert.equal(await text('dialog .subtitle'),original.title);
  await page.locator('.types label').filter({hasText:'Planning'}).click();
  await page.fill('#amount','10');
  await page.fill('textarea','Outline the harbour scene <b>here</b>');
  await press('Save session');
  assert.equal(await text('.month h2'),'April 2026');
  assert.equal((await read(page)).logs.at(-1).day, '2026-04-30');
  assert.equal(await day('2026-04-30').locator('img').count(), 2);
  await day('2026-04-30').click();
  assert.equal(await page.locator('.day-entries b').count(), 0);
  assert.match(await text('.day-entries'), /harbour scene <b>here/);
  await capture(page,'flower-day');
  await press('Close');
  await press('Next month');
  await press('Previous month');
  await press('Today');
  assert.equal(await text('.month h2'),'May 2026');
  await navigate(page,'Home');
  for (const type of ['Editing','Editing','Planning','Research','Writing']) await log(page,type,3);
  assert.equal(await page.locator('.days .today img').count(), 4);
  const stamps = await page.locator('.days .today img').evaluateAll(images => images.map(img=>img.src));
  assert.equal(new Set(stamps).size, 4);
  await page.reload();
  await page.locator('.days .today').click();
  assert.equal(await page.locator('.day-entries li').count(), 6);
  assert.match(await text('.day-summary'), /3 words · 26 min editing · 3 min planning · 3 min research/);
  await press('Close');
  await navigate(page,'Garden');
  await capture(page,'flower-garden');
  await page.locator('summary').filter({hasText:'Activity milestones'}).click();
  const tracks = page.locator('.activity-collection button');
  assert.equal(await tracks.count(), 4);
  await tracks.nth(1).click();
  assert.equal(await text('dialog h2'),'Editing milestones');
  assert.equal(await page.locator('.ranks .earned').count(), 3);
  assert.match(await text('.flower-heading'), /1h 6m/);
  await capture(page,'flower-milestones');
  await page.locator('.ranks .earned button').first().click();
  assert.match(await text('dialog h2'), /15 May 2026/);
  await press('Close');
  await tracks.first().click();
  assert.match(await text('dialog form > .ranks'),/Story Gardener/);
  await page.close();
  console.log('Passed flowers, time milestones, calendar and dated notes',width);
}

async function planning(width,height) {
  const page = await open(width,height);
  const press = name => click(page,name);
  const text = selector => page.locator(selector).innerText();
  const fill = (name,value) => page.fill('[name="'+name+'"]',String(value));
  const shot = name => capture(page,name);
  const clock = date => page.clock.setFixedTime(new Date(date));
  const original = {title:'The Salt Garden',goal:50000,night:width<600,
    logs:[{type:'Writing',n:16300,date:'2026-04-20'},{type:'Writing',n:700,date:'2026-05-11'},
      {type:'Editing',n:25,date:'2026-05-12'},{type:'Planning',n:20,date:'2026-05-12'}]};
  await seed(page,JSON.stringify(original));
  await press('Edit manuscript');
  await fill('draftBy','2026-08-22');
  await press('Save changes');
  assert.match(await text('.pace'), /2,310 words per week/);
  await press('Plan this week');
  await fill('focus','Make the harbour feel like home.');
  await page.selectOption('[name=weekly]','4');
  await fill('Writing',2000);
  await fill('Editing',45);
  await fill('Planning',20);
  await fill('Research',-4);
  await press('Save changes');
  assert.equal((await read(page)).weeklyPlans,undefined);
  await fill('Research',30);
  await shot('plan');
  await press('Save changes');
  await press('Set next step');
  await fill('step','Trim the dialogue on the pier.');
  await fill('stepDay','2026-05-15');
  await page.selectOption('[name=stepType]','Editing');
  await shot('next-step');
  await press('Save next step');
  assert.equal(await page.locator('.step-note time').getAttribute('datetime'),'2026-05-15');
  await page.reload();
  assert.match(await text('.week'), /2 of 4 days/);
  assert.equal(await text('.percent'),'34%');
  await shot('planned-home');
  await press('Log session');
  assert.equal(await page.locator('.types :checked').inputValue(),'Editing');
  await fill('amount',20);
  assert.equal(await text('#session-preview'),'45 min of 45 min this week');
  await fill('date','2026-05-08');
  assert.equal(await text('#session-preview'),'45 min on this draft');
  await fill('date','2026-05-15');
  await fill('note','The silence works better here.');
  await page.check('[name=done]');
  await page.locator('.session-step summary').click();
  await fill('step','Draft the letter in the last scene.');
  await fill('stepDay','2026-05-17');
  await page.selectOption('[name=stepType]','Writing');
  await shot('step-log');
  await press('Save session');
  assert.match(await text('#notice'),/Weekly editing goal reached/);
  assert.match(await text('#notice'),/Foxglove in bloom/);
  assert.equal((await read(page)).goalFlowers.length,2);
  assert.match(await text('#notice'),/Step finished/);
  await press('Dismiss celebration');
  assert.match(await text('.step-note'),/Draft the letter/);
  assert.equal(await page.locator('.step-note time').getAttribute('datetime'),'2026-05-17');
  assert.equal((await read(page)).logs.at(-1).completedStep.plannedDay,'2026-05-15');
  assert.equal(await text('.percent'),'34%');
  assert.equal(await text('.week-count'),'3 of 4 days');
  assert.equal(await page.getByRole('progressbar',{name:'Weekly editing goal'}).getAttribute('value'),'45');
  await press('Weekly review');
  assert.match(await text('.week-review'),/Trim the dialogue/);
  await press('Add reflection');
  await fill('reflection','The shorter conversation lands <better>.');
  await press('Save reflection');
  await shot('review');
  assert.match(await text('.week-review'),/<better>/);
  await press('Plan next week');
  await press('Use this week’s goals');
  assert.equal(await page.inputValue('[name=Writing]'),'2000');
  assert.equal(await page.inputValue('[name=focus]'),'');
  await page.selectOption('[name=weekly]','0');
  for (const type of ['Writing','Editing','Research','Planning']) await fill(type,'');
  await fill('focus','Walk by the sea.');
  await press('Save changes');
  await press('Previous week');
  assert.match(await text('.week-review'),/The shorter conversation/);
  await press('Close');
  await press('Log session');
  await press('Start timer');
  await clock('2026-05-15T12:25:00Z');
  await page.reload();
  assert.match(await text('#timing'), /Writing timer.*00:25:00/s);
  await page.locator('#timing button').click();
  await press('Review session');
  assert.equal(await page.inputValue('#amount'),'');
  assert.equal(await page.inputValue('[name=writingMinutes]'),'25');
  await press('Save session');
  assert.equal((await read(page)).logs.length,5);
  await fill('amount',500);
  await page.check('[name=done]');
  await shot('timed-writing');
  await press('Save session');
  assert.equal(await text('.count strong'),'17,500');
  assert.equal(await text('.percent'),'35%');
  const saved = await read(page);
  assert.equal(saved.projects[0].nextStep,undefined);
  assert.equal(saved.logs.at(-1).writingMinutes,25);
  assert.equal(saved.logs.at(-1).reward,25);
  assert.equal(saved.weekly,3);
  await navigate(page,'Journal');
  await page.selectOption('#period','week');
  assert.match(await text('[data-period=week]'), /1,200 words per hour/);
  assert.match(await text('[data-period=week]'), /45 min/);
  await shot('week-journal');
  await press('Find sessions');
  await fill('query','SILENCE');
  assert.equal(await page.locator('.sessions li:visible').count(),1);
  assert.match(await text('#filters p'), /1 session · 20 min editing/);
  await page.selectOption('[name=activity]', 'Writing');
  assert.match(await text('#filters p'), /No sessions found/);
  await fill('query','GARDEN letter');
  assert.match(await text('#filters p'), /1 session · 500 words/);
  await press('Clear filters');
  assert.equal(await page.locator('.sessions li:visible').count(),6);
  await page.selectOption('[name=activity]', 'Editing');
  assert.equal(await page.locator('#filters [name=manuscript]').count(),0);
  assert.match(await text('#filters p'), /2 sessions · 45 min editing/);
  await page.locator('#filters').scrollIntoViewIfNeeded();
  await shot('find-sessions');
  await press('Find sessions');
  assert.equal(await page.locator('.sessions li:visible').count(),6);
  await press('Weekly review');
  assert.match(await text('.week-review'),/Draft the letter/);
  await press('Close');
  await clock('2026-05-18T08:00:00Z');
  await navigate(page,'Home');
  assert.match(await text('.week'),/Walk by the sea/);
  assert.equal(await text('.week-count'),'Open week');
  await log(page,'Research',30,'2026-05-14');
  assert.match(await text('#notice'), /Weekly research goal reached/);
  assert.equal(await text('.week-count'),'Open week');
  await press('Weekly review');
  await press('Previous week');
  assert.match(await text('.week-review'), /4 of 4 days/);
  assert.match(await text('.week-headline'), /Day goal met/);
  assert.match(await text('.week-review'), /1,200 of 2,000 words/);
  assert.equal(await page.locator('.week-review .weekly-list .sr').count(),3);
  assert.match(await text('.week-review'), /The shorter conversation/);
  await press('Close');
  await press('Log session');
  await press('Start timer');
  await clock('2026-05-18T08:12:00Z');
  await press('Review session');
  await fill('amount',320);
  const activity = page.getByLabel('Activity for this session');
  await activity.selectOption('Research');
  assert.equal(await page.inputValue('#amount'),'12');
  await fill('amount',11);
  await activity.selectOption('Writing');
  assert.equal(await page.inputValue('#amount'),'320');
  assert.equal(await page.inputValue('[name=writingMinutes]'),'11');
  await activity.selectOption('Planning');
  await press('Save session');
  assert.equal(await text('.count strong'),'17,500');
  const reclassified = (await read(page)).logs.at(-1);
  assert.equal(reclassified.n,11);
  assert.equal(reclassified.type,'Planning');
  assert.equal(reclassified.writingMinutes,undefined);
  assert.equal(await text('.week-count'),'1 day');
  await page.reload();
  await press('Edit manuscript');
  await fill('draftBy','2026-05-11');
  await press('Save changes');
  assert.match(await text('.pace'),/whenever you’re ready/);
  await press('Edit manuscript');
  await fill('draftBy','');
  await press('Save changes');
  assert.equal(await page.locator('.pace').count(),0);
  if (width < 600) {
    await page.setViewportSize({width:320,height:640});
    await press('Edit week');
    await layout(page);
    await press('Close');
    await press('Log session');
    await layout(page);
    await press('Close');
    await press('Weekly review');
    await press('Previous week');
    await layout(page);
  }
  await page.close();
  console.log('Passed weekly planning, next steps, reviews, writing timer, rest and backdating',width);
}


async function narrowLayouts() {
  const page = await open(320, 640);
  const title = 'A'.repeat(90);
  await seed(page, JSON.stringify({title, goal:75000, logs:[{n:90000,type:'Writing',date:'1/1/2022',reward:4500}],
    books:[{title, words:120000, sessions:40, minutes:862, date:'1/1/2020', author:title}]}));
  for (const width of [320, 375, 691, 768, 821, 960, 1001, 1024]) {
    await page.setViewportSize({width, height:760});
    for (const name of ['Home','Journal','Garden','Library','Thesaurus']) {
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
  await page.setViewportSize({width:320, height:640});
  await navigate(page,'Library');
  await page.locator('.books button').click();
  await click(page,'View garden endpapers');
  assert.match(await page.locator('.endpaper').innerText(), /From this book’s records/);
  await layout(page);
  await click(page,'Close');
  await navigate(page,'Garden');
  for (const row of await page.locator('.garden-row summary').all()) await row.click();
  await layout(page);
  await page.locator('.garden-heading a').click();
  await page.locator('.specimen[href$="/dogrose"]').click();
  await page.locator('.source-line').waitFor();
  await layout(page);
  await page.locator('.balance').click();
  for (const tab of ['Rare seeds','Heirlooms','Covers']) {
    await page.getByRole('link',{name:tab,exact:true}).click();
    await page.locator('.shop-tabs [aria-current]').filter({hasText:tab}).waitFor();
    await layout(page);
    await page.locator('.catalog button').first().click();
    await layout(page);
    await click(page, 'Close');
  }
  await navigate(page, 'Home');
  await page.locator('.eyebrow').click();
  await click(page, 'New manuscript');
  await page.fill('[name=title]', 'A second draft');
  await page.locator('.time-settings summary').click();
  await page.getByLabel('Planning minutes').fill('45');
  await page.getByLabel('Research hours').fill('12');
  await page.getByLabel('Editing hours').fill('100');
  await capture(page, 'new-time-goals');
  await click(page, 'Start manuscript');
  await page.waitForURL('**/#home');
  await log(page, 'Planning', 45);
  assert.match(await page.locator('#notice').innerText(), /Planning time goal reached!/);
  assert.equal(await page.locator('.percent').innerText(), '0%');
  await capture(page, 'time-only');
  await page.locator('.time-summary').click();
  assert.match(await page.locator('.breakdown').innerText(), /45 min of 45 min\s+1 session · Goal met/);
  await capture(page, 'time-details');
  await click(page, 'Close');
  await page.locator('.eyebrow').click();
  await page.locator('.projects button').first().click();
  assert.equal(await page.locator('.time-summary').count(), 0);
  await page.close();
  console.log('Passed narrow layouts, long titles and over-goal counts');
}

async function sessionEntry(width, height) {
  const page = await open(width,height);
  const press = name => click(page,name);
  const shot = name => capture(page,name);
  const choose = name => page.locator('.types label').filter({hasText:name}).click();
  const amount = page.locator('#amount');
  const method = page.getByRole('combobox',{name:'Word count method'});
  const preview = () => page.locator('#session-preview').innerText();
  const original = {
    version:3, title:'The Salt Garden', goal:50000, activeId:'first',
    palette:width === 320 ? 'sand' : 'blue', night:width === 390,
    projects:[{id:'first',title:'The Salt Garden',goal:50000,timeGoals:{Editing:2400,Planning:90,Research:120}},
      {id:'second',title:'Autumn',goal:80000}],
    weeklyPlans:{'2026-05-11':{targets:{Research:60}}},
    logs:[{type:'Writing',n:17000,reward:850,date:'2026-05-03',projectId:'first'},
      {type:'Writing',n:6800,reward:340,date:'2026-05-04',projectId:'second'},
      {type:'Editing',n:2040,reward:1020,date:'2026-05-08',projectId:'first'},
      {type:'Research',n:15,reward:7,date:'2026-05-11',projectId:'first'}]
  };
  await seed(page,JSON.stringify(original));
  await press('Log session');
  assert.equal(await method.inputValue(),'added');
  await amount.fill('500');
  assert.equal(await preview(),'17,500 of 50,000 words · 35%');
  await choose('Editing');
  assert.equal(await amount.inputValue(),'');
  await amount.fill('30');
  assert.match(await preview(),/34h 30m of 40h/);
  await shot('edit-preview');
  await choose('Research');
  await amount.fill('20');
  assert.equal(await preview(),'35 min of 2h · 29.2%');
  await choose('Planning');
  await amount.fill('20');
  assert.equal(await preview(),'20 min of 1h 30m · 22.2%');
  await page.fill('[name=date]', '2026-05-06');
  assert.equal(await preview(),'20 min of 1h 30m · 22.2%');
  await page.fill('[name=date]', '2026-05-15');
  await choose('Editing');
  assert.equal(await amount.inputValue(),'30');
  await choose('Writing');
  assert.equal(await amount.inputValue(),'500');
  await method.selectOption('total');
  assert.equal(await amount.inputValue(),'');
  for (const invalid of ['0','16999','17000','17001.5','117001']) {
    await amount.fill(invalid);
    await press('Save session');
    assert.deepEqual(await read(page),original);
  }
  await amount.evaluate(input => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain','17,500');
    input.dispatchEvent(new ClipboardEvent('paste',{clipboardData,cancelable:true}));
  });
  assert.equal(await amount.inputValue(),'17500');
  assert.equal(await preview(),'+500 words from 17,000 · 35%');
  await shot('count-preview');
  await press('Save session');
  const after = await read(page);
  assert.equal(after.logs.length,5);
  assert.equal(after.logs.at(-1).n,500);
  assert.equal(after.logs.at(-1).reward,25);
  assert.equal(after.logs.at(-1).projectId,'first');
  assert.equal(after.projects[0].wordMode,'total');
  assert.equal(after.projects[1].wordMode,undefined);
  assert.deepEqual(after.logs.slice(0,4),original.logs);
  await page.reload();
  assert.equal(await page.locator('.percent').innerText(),'35%');
  const bars = page.locator('.time-line i');
  assert.equal(await bars.first().evaluate(el => el.style.width),'85%');
  const tops = await bars.evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
  assert.equal(tops.length,3);
  assert.equal(new Set(tops).size,1);
  await shot('draft-progress');
  await press('Log session');
  assert.equal(await method.inputValue(),'total');
  await amount.fill('17500');
  await press('Save session');
  assert.deepEqual(await read(page),after);
  await amount.fill('');
  await page.locator('.session-step summary').click();
  await page.fill('[name=stepDay]','2026-05-17');
  assert.equal(await button(page,'Start timer').count(),0);
  await page.fill('[name=stepDay]','');
  await press('Start timer');
  await page.clock.setFixedTime(new Date('2026-05-15T12:10:00Z'));
  await page.reload();
  await page.locator('#timing button').click();
  await press('Review session');
  assert.equal(await method.inputValue(),'total');
  assert.equal(await page.inputValue('[name=writingMinutes]'),'10');
  await amount.fill('17750');
  await page.locator('[name=type]').selectOption('Planning');
  assert.equal(await amount.inputValue(),'10');
  assert.equal(await method.count(),0);
  await page.locator('[name=type]').selectOption('Writing');
  assert.equal(await amount.inputValue(),'17750');
  assert.match(await preview(),/^\+250 words/);
  await press('Save session');
  const session = (await read(page)).logs.at(-1);
  assert.equal(session.n,250);
  assert.equal(session.writingMinutes,10);
  await press('Log session');
  await method.selectOption('added');
  await amount.fill('250');
  await press('Save session');
  assert.equal((await read(page)).projects[0].wordMode,undefined);
  await press('Log session');
  assert.equal(await method.inputValue(),'added');
  await page.locator('.session-step summary').click();
  await page.fill('[name=step]','Return to the lighthouse.');
  if (width < 600) await page.setViewportSize({width,height:430});
  await page.locator('[name=stepDay]').focus();
  await layout(page);
  for (const name of ['Save session','Close']) {
    const box = await button(page,name).boundingBox();
    assert.ok(box.y >= 0 && box.y+box.height <= page.viewportSize().height);
  }
  await page.close();
  console.log('Passed total entry, safe previews, activity changes and timed word counts',width);
}


async function appearance(width,height) {
  const page = await open(width,height);
  const press = name => click(page,name);
  const pick = colour => page.locator('.colours label').filter({hasText:colour}).click();
  const appearance = () => page.locator('html').evaluate(el => [
    el.dataset.palette,el.dataset.theme,document.querySelector('meta[name="theme-color"]').content
  ]);
  const title = 'The Orchard Path';
  const original = {title, goal:50000, night:true, version:3,activeId:'original',
    projects:[{id:'original',title,goal:50000,nextStep:{text:'Revisit the first letter.',type:'Editing',plannedDay:'2026-05-17'}}],
    gardenKit:{owned:['autumn','lily'],choices:{palette:'autumn',seed:'lily'}},
    logs:[['Writing',17000],['Editing',2040],['Planning',45],['Research',60]].map(([type,n],i)=>
      ({type,n,date:'2026-05-'+(11+i),reward:Math.floor(n/(type==='Writing'?20:2)),projectId:'original'}))};
  await seed(page,JSON.stringify(original));
  assert.deepEqual(await appearance(),['sage','evening','#202923']);
  await press('Settings');
  await pick('Blue');
  await page.uncheck('[name=night]');
  assert.deepEqual(await appearance(),['blue','paper','#edf4fa']);
  await capture(page,'colour-settings');
  await page.keyboard.press('Escape');
  await page.waitForSelector('html[data-palette=sage][data-theme=evening]');
  assert.deepEqual(await read(page),original);
  await press('Settings');
  await pick('Honey');
  await press('Close');
  await page.waitForSelector('html[data-palette=sage]');
  assert.deepEqual(await read(page),original);
  const papers = new Set();
  const colours = ['Sage','Sand','White','Honey','Lilac','Blue'];
  for (const name of colours) {
    await press('Settings');
    await pick(name);
    const evening = width < 600;
    await page.locator('[name=night]').setChecked(evening);
    await press('Save changes');
    await page.reload();
    const [palette,theme,paper] = await appearance();
    assert.equal(palette,name.toLowerCase());
    assert.equal(theme,evening ? 'evening' : 'paper');
    papers.add(paper);
    assert.equal(await page.locator('.percent').innerText(),'34%');
    assert.match(await page.locator('.count').innerText(),/Word goal/);
    assert.deepEqual((await read(page)).logs,original.logs);
    assert.deepEqual((await read(page)).gardenKit,original.gardenKit);
    assert.deepEqual((await read(page)).projects,original.projects);
    await capture(page,'paper-'+palette);
  }
  assert.equal(papers.size,colours.length);
  for (const section of ['Journal','Garden','Library','Thesaurus']) {
    await navigate(page,section);
    assert.equal((await appearance())[0],'blue');
    await capture(page,'blue-'+section.toLowerCase());
  }
  await press('Settings');
  await pick('Sand');
  await capture(page,'sand-settings');
  await page.locator('.data-tools summary').click();
  const pending = page.waitForEvent('download');
  await press('Export backup');
  const buffer = await readFile(await (await pending).path());
  assert.equal(JSON.parse(buffer).palette,'blue');
  await press('Save changes');
  await press('Settings');
  await page.locator('.data-tools summary').click();
  await page.setInputFiles('#import',{name:'palette.json',mimeType:'application/json',buffer});
  await press('Replace journal');
  await page.reload();
  assert.equal((await appearance())[0],'blue');
  assert.deepEqual(await read(page),JSON.parse(buffer));
  await page.close();
  console.log('Passed colour previews, all six palettes, navigation and restore',width);
}


async function gardenVariety(width,height) {
  const page = await open(width,height);
  const press = name => click(page,name);
  const text = selector => page.locator(selector).innerText();
  const weeks = ['2026-04-13','2026-04-20','2026-04-27','2026-05-04'];
  const journal = {
    title:'The Orchard Path', goal:50000, night:width<600,
    weeklyPlans:Object.fromEntries(weeks.map(start=>[start,{days:1,
      targets:{Writing:4000,Editing:120,Planning:90,Research:60}}])),
    logs:weeks.flatMap(date=>[{type:'Writing',n:6500,date},{type:'Editing',n:600,date},
      {type:'Planning',n:225,date},{type:'Research',n:300,date,note:'Birds of the wood'}])
  };
  await seed(page,JSON.stringify(journal));
  await navigate(page,'Garden');
  const plate = page.locator('.living-garden');
  assert.equal(await plate.locator('.goal-flower').count(),10);
  for (const key of ['crocus','lupin','anemone','salvia']) assert.ok(await plate.locator('.'+key).isVisible());
  assert.equal(await plate.locator('.owl').count(),width<600 ? 1 : 0);
  await capture(page,'second-bloom');
  await press('Goal flowers 20 earned');
  assert.match(await text('.flower-record'),/Crocus/);
  await press('Earlier');
  assert.match(await text('.flower-record'),/Wood anemone/);
  assert.match(await text('.flower-record'),/Snowdrop/);
  await press('Close');
  await page.locator('a[href="#garden/visitors"]').click();
  await page.locator('.visitor-grid').first().waitFor();
  assert.equal(await page.locator('.visitor-grid .found').count(),12);
  await capture(page,'visitor-collection');
  await press('Tawny owl');
  assert.match(await text('dialog'),/evening theme/);
  await press('View journal entry');
  assert.match(await text('dialog'),/Birds of the wood/);
  await press('Close');
  await press('Hedgehog');
  assert.match(await text('dialog'),/40h of 75h editing/);
  await press('Close');
  await page.locator('.balance').click();
  await page.locator('.catalog.seed').waitFor();
  const lily = page.locator('.catalog button').filter({hasText:'Tiger lily'});
  await lily.click();
  assert.ok(await page.locator('.studies .tiger').isVisible());
  await capture(page,'new-seed');
  await press('Current');
  assert.ok(await button(page,'Get for 280 leaves').isDisabled());
  await press('Close');
  assert.deepEqual(await read(page),journal);
  await lily.click();
  await press('Get for 280 leaves');
  await page.reload();
  assert.equal(await text('.balance'),'3,298 leaves');
  const record = await read(page);
  assert.equal(record.goalFlowers.length,20);
  assert.equal(record.gardenKit.choices.seed,'tiger');
  await navigate(page,'Home');
  assert.ok(await page.locator('.plate .tiger').isVisible());
  // A rare seed should never disappear under a visiting animal.
  const visitor = await page.locator(width < 600 ? '.plate .owl' : '.plate .wren').boundingBox();
  const seedBox = await page.locator('.plate .tiger').boundingBox();
  assert.ok(seedBox.x + seedBox.width < visitor.x);
  await log(page,'Research',5);
  assert.equal(await text('.percent'),'52%');
  await page.reload();
  assert.equal((await read(page)).goalFlowers.length,20);
  await capture(page,'garden-after-session');
  await page.close();
  console.log('Passed second set of goal flowers, visitors and new seed purchases',width);
}


async function goalGarden(width,height) {
  const page = await open(width,height);
  const press = name => click(page,name);
  const text = selector => page.locator(selector).innerText();
  const oldKit = {owned:['water','woodland','autumn','heirloom','lily','indigo'],
    choices:{setting:'water',palette:'autumn',seed:'lily',cover:'indigo'}};
  const plan = {days:1,targets:{Writing:1000,Editing:60,Planning:30,Research:30}};
  const original = {title:'The Salt Garden',goal:50000,night:width<600,gardenKit:oldKit,
    weeklyPlans:{'2026-04-27':plan,'2026-05-04':plan,'2026-05-11':{days:0,targets:{Research:10}}},
    logs:['2026-04-27','2026-05-04'].flatMap((date,i)=>[
      {type:'Writing',n:i?9500:8000,date},{type:'Editing',n:1020,date},
      {type:'Planning',n:30,date},{type:'Research',n:30,date}])};
  await seed(page,JSON.stringify(original));
  await navigate(page,'Home');
  assert.equal(await text('.balance'),'1,790 leaves');
  assert.equal(await text('.percent'),'35%');
  assert.equal(await page.locator('.plate .goal-flower').count(),10);
  assert.equal(await page.locator('.landscape .horizon, .landscape.autumn').count(),0);
  assert.ok(await page.locator('.plate .lily').isVisible());
  await capture(page,'flowering-home');
  await navigate(page,'Garden');
  await capture(page,'flowering-garden');
  await press('Goal flowers 10 earned');
  await capture(page,'goal-flowers');
  assert.match(await text('.flower-record'),/Snowdrop/);
  await press('Earlier');
  assert.match(await text('.flower-record'),/English daisy\s*1,000 words · Week of 27 Apr 2026/);
  await press('Newer');
  assert.match(await text('.flower-record'),/Snowdrop/);
  await press('Close');
  for (const category of ['setting','palette']) {
    await page.goto(url+'#garden/cabinet/'+category);
    await page.locator('.catalog.seed').waitFor();
    assert.deepEqual(await page.locator('.shop-tabs a').allTextContents(),['Rare seeds','Heirlooms','Covers']);
  }
  assert.deepEqual(await read(page),original);
  await navigate(page,'Home');
  await log(page,'Research',10);
  assert.match(await text('#notice'),/Weekly research goal reached!/);
  assert.match(await text('#notice'),/Wood anemone in bloom/);
  assert.ok(await page.locator('.plate .anemone.opening').isVisible());
  if (width < 600) assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
  await capture(page,'goal-reward');
  await page.reload();
  assert.equal(await text('.balance'),'1,795 leaves');
  assert.equal(await text('.percent'),'35%');
  assert.equal((await read(page)).goalFlowers.length,11);
  assert.deepEqual((await read(page)).gardenKit,oldKit);
  await page.close();
  console.log('Passed retired items, goal flower collection, earlier weeks and growth',width);
}


async function livingGarden(width, height) {
  const page = await open(width, height);
  const press = name => click(page, name);
  const text = selector => page.locator(selector).innerText();
  const link = name => page.getByRole('link', {name, exact:true}).click();
  const inspect = i => page.locator(`.catalog [data-action=inspect][data-index="${i}"]`).click();
  await navigate(page,'Garden');
  assert.equal(await page.locator('.living-garden .bee').count(),0);
  await page.locator('.balance').click();
  await inspect(0);
  assert.match(await text('dialog'),/Collect 50 more/);
  assert.equal(await page.locator('dialog [type=submit]').count(),0);
  await press('Current');
  assert.equal(await page.locator('.studies .himalayan').isVisible(),false);
  await press('Preview');
  assert.ok(await page.locator('.studies .himalayan').isVisible());
  await press('Close');
  assert.equal(await read(page),null);
  const logs = [['Writing',17000],['Editing',1200],['Editing',840],['Research',60]]
    .map(([type,n], i) => ({type,n,date:'2026-05-' + (10+i),note:'Entry '+i}));
  const journal = {title:'Test story',goal:50000,logs,night:width < 600};
  await seed(page, JSON.stringify(journal));
  await navigate(page,'Garden');
  assert.match(await text('.next-visitor'),/Common blue/);
  assert.match(await text('.next-visitor'),/34h of 40h editing/);
  for (const key of ['dogrose','cornflower','violet','bee']) {
    assert.ok(await page.locator('.living-garden .'+key).isVisible());
  }
  assert.equal(await page.locator('.living-garden .blue, .living-garden .calendula').count(),0);
  assert.equal(await page.locator('.living-garden .firefly').count(),width < 600 ? 3 : 0);
  if (width < 600) assert.equal(await page.evaluate(() => document.getAnimations().length),0);
  await capture(page,'garden-journal');
  const milestones = page.locator('summary').filter({hasText:'Activity milestones'});
  await milestones.click();
  assert.match(await text('.activity-collection'),/6h until Common blue arrives/);
  assert.match(await text('.activity-collection'),/First milestone at 15 min/);
  assert.match(await text('.activity-collection'),/Next milestone at 2h/);
  await capture(page,'garden-tracks');
  await milestones.click();
  await page.locator('.next-visitor').click();
  assert.match(await text('dialog'),/34h of 40h editing/);
  await press('Close');
  await link('Herbarium');
  await capture(page,'herbarium');
  assert.equal(await text('.plate-label h2'),'Lavender');
  await link('Next specimen');
  await page.locator('.plate-label h2').filter({hasText:'Forget-me-not'}).waitFor();
  await link('Previous specimen');
  await page.locator('.plate-label h2').filter({hasText:'Lavender'}).waitFor();
  await page.locator('.specimen[href$="/calendula"]').click();
  await page.locator('.press.sketch').waitFor();
  assert.equal(await page.locator('.acquisition button').count(),0);
  await page.locator('.specimen[href$="/cornflower"]').click();
  await press('View journal entry');
  assert.equal(await text('dialog h2'),'Editing');
  assert.match(await text('dialog'),/Entry 1/);
  await press('Close');
  await page.locator('.garden-heading a').click();
  await page.locator('.shop-link').click();
  await page.locator('.catalog').waitFor();
  assert.equal(await page.locator('.catalog .landscape').count(),0);
  assert.equal(await page.locator('.catalog img').count(),9);
  await capture(page,'seed-cabinet');
  await inspect(0);
  await press('Current');
  assert.ok(await button(page,'Get for 80 leaves').isDisabled());
  await button(page,'Preview').press('Enter');
  assert.ok(await button(page,'Get for 80 leaves').isEnabled());
  await capture(page,'garden-compare');
  await press('Close');
  assert.deepEqual(await read(page),journal);
  await inspect(0);
  await press('Get for 80 leaves');
  assert.equal(await text('.balance'),'1,850 leaves');
  await inspect(0);
  assert.equal(await button(page,'Current').getAttribute('aria-pressed'),'true');
  await press('Without');
  assert.equal(await page.locator('.studies .himalayan').isVisible(),false);
  assert.equal((await read(page)).gardenKit.choices.seed,'himalayan');
  await press('Put away');
  assert.deepEqual((await read(page)).gardenKit.choices,{});
  await inspect(0);
  await press('Use in garden');
  assert.equal(await text('.balance'),'1,850 leaves');
  assert.deepEqual(await page.locator('.shop-tabs a').allTextContents(), ['Rare seeds','Heirlooms','Covers']);
  await inspect(1);
  await press('Current');
  assert.ok(await page.locator('.studies .himalayan:visible').isVisible());
  assert.ok(await button(page,'Get for 120 leaves').isDisabled());
  await press('Preview');
  assert.ok(await page.locator('.studies .lily:visible').isVisible());
  await page.keyboard.press('Escape');
  await link('Covers');
  await page.locator('.catalog.cover').waitFor();
  await capture(page,'cabinet-covers');
  await inspect(3);
  assert.equal(await page.locator('.comparison').count(),0);
  await press('Get for 75 leaves');
  await page.reload();
  assert.equal(await text('.balance'),'1,775 leaves');
  const kit = {seed:'himalayan',cover:'indigo'};
  assert.deepEqual((await read(page)).gardenKit.choices,kit);
  await navigate(page,'Home');
  await log(page,'Editing',360);
  assert.match(await text('#notice'),/Common blue and Garden snail discovered/);
  assert.match(await page.locator('.imprint img').getAttribute('src'),/blue.webp/);
  await capture(page,'garden-arrival');
  assert.match(await text('.percent'),/34%/);
  assert.equal(await page.locator('.plate .blue').count(),1);
  await press('Dismiss celebration');
  await log(page,'Planning',60);
  assert.match(await text('#notice'),/Seven-spot ladybird/);
  await navigate(page,'Garden');
  for (const key of ['blue','ladybird','calendula','himalayan','daisy']) {
    assert.ok(await page.locator('.living-garden .'+key).isVisible());
  }
  await page.locator('a[href="#garden/visitors"]').click();
  await page.locator('.visitor-grid').first().waitFor();
  assert.equal(await page.locator('.visitor-grid button').count(),16);
  assert.match(await text('.surprises'),/Two surprise/);
  await capture(page,'garden-visitors');
  await press('Common blue');
  await press('View journal entry');
  assert.equal(await text('dialog h2'),'Editing');
  assert.match(await text('dialog'),/6h/);
  await press('Close');
  await navigate(page,'Journal');
  await press('View journal cover');
  await capture(page,'journal-cover');
  await press('Close');
  await press('Finish manuscript');
  await press('Add to library');
  await page.waitForURL('**/#library');
  await press('View garden endpapers');
  assert.ok(await page.locator('.endpaper .robin').isVisible());
  assert.ok(await page.locator('.endpaper .poppy').isVisible());
  const print = (await read(page)).books[0].endpaper;
  assert.deepEqual(print.choices,kit);
  await capture(page,'endpaper');
  await press('Back to book');
  await press('Close');
  await navigate(page,'Home');
  await log(page,'Writing',50000);
  await page.reload();
  assert.ok(await page.locator('.plate .hummingbird').isVisible());
  await navigate(page,'Library');
  await page.locator('.books button').click();
  await press('View garden endpapers');
  assert.deepEqual((await read(page)).books[0].endpaper,print);
  assert.equal(await page.locator('.endpaper .hummingbird').count(),0);
  await press('Close');
  await navigate(page,'Garden');
  await link('Herbarium');
  await page.locator('.specimen[href$="/poppy"]').click();
  await press('View book');
  assert.match(await text('dialog'),/Test story/);
  await page.close();
  console.log('Passed garden growth, discoveries, cabinet, journal covers and endpapers',width);
}


async function heirlooms(width, height) {
  const page = await open(width, height);
  const press = name => click(page,name);
  const inspect = name => page.locator('.catalog button').filter({hasText:name}).click();
  const text = selector => page.locator(selector).innerText();
  const cabinet = async () => {
    await page.locator('.balance').click();
    await page.getByRole('link',{name:'Heirlooms'}).click();
    await page.locator('.catalog.heirloom').waitFor();
  };
  const original = {title:'The Glass Orchard',goal:50000,night:width===390,
    gardenKit:{owned:['lily','indigo'],choices:{seed:'lily',cover:'indigo'}},
    logs:[{type:'Writing',n:17500,date:'2026-05-04',reward:7165}]};
  await seed(page, JSON.stringify(original));
  await cabinet();
  assert.equal(await text('.balance'),'7,000 leaves');
  assert.equal(await page.locator('.catalog.heirloom button').count(),6);
  await capture(page,'heirloom-cabinet');
  await inspect('Cattleya orchid');
  const scene = page.locator('.studies > div[aria-hidden=false]');
  assert.equal(await scene.locator('.planted-seed').count(),2);
  assert.ok(await scene.locator('.morpho').isVisible());
  await press('Current');
  assert.ok(await button(page,'Get for 3,600 leaves').isDisabled());
  assert.equal(await scene.locator('.planted-seed').count(),1);
  await press('Close');
  assert.deepEqual(await read(page),original);
  await inspect('Cattleya orchid');
  await press('Get for 3,600 leaves');
  await inspect('Purple coneflower');
  await press('Get for 1,000 leaves');
  await page.reload();
  assert.equal(await text('.balance'),'2,400 leaves');
  assert.equal(await page.locator('.border-flower').count(),3);
  await inspect('Apricot dahlia');
  assert.match(await text('dialog'),/Collect 300 more/);
  assert.equal(await page.locator('dialog [type=submit]').count(),0);
  await press('Close');
  await inspect('Blue larkspur');
  await page.selectOption('dialog select','orchid');
  assert.equal(await scene.locator('.orchid').count(),0);
  assert.ok(await scene.locator('.larkspur').isVisible());
  assert.ok(await scene.locator('.lily').isVisible());
  await capture(page,'choose-planting');
  await press('Get for 1,500 leaves');
  assert.equal(await text('.balance'),'900 leaves');
  assert.deepEqual((await read(page)).gardenKit.choices,{seed:'lily',seed2:'larkspur',seed3:'echinacea',cover:'indigo'});
  await navigate(page,'Home');
  assert.equal(await page.locator('.plate .companion').count(),0);
  await log(page,'Editing',20);
  await log(page,'Planning',10);
  await page.reload();
  await cabinet();
  assert.equal(await page.locator('.catalog .pair-name').filter({hasText:'1 session to go'}).count(),3);
  await navigate(page,'Home');
  await log(page,'Research',10);
  assert.match(await text('#notice'),/3 heirloom visitors discovered/);
  assert.equal(await text('.percent'),'35%');
  assert.equal(await page.locator('.plate .companion').count(),2);
  await cabinet();
  await inspect('Cattleya orchid');
  assert.equal(await scene.locator('.companion').count(),3);
  await press('Use in garden');
  assert.equal(await text('.balance'),'920 leaves');
  assert.equal(await page.locator('#rotate-seeds').isChecked(),false);
  await page.check('#rotate-seeds');
  await page.reload();
  assert.ok(await page.locator('#rotate-seeds').isChecked());
  await capture(page,'heirlooms-planted');
  await navigate(page,'Home');
  assert.equal(await page.locator('.plate .planted-seed').count(),3);
  assert.equal(await page.locator('.plate .companion').count(),3);
  await capture(page,'heirloom-home');
  await navigate(page,'Garden');
  await capture(page,'heirloom-garden');
  await page.locator('a[href="#garden/visitors"]').click();
  await button(page,'Blue morpho Cattleya orchid').click();
  assert.match(await text('dialog'),/3 sessions after bringing home the Cattleya orchid/);
  await capture(page,'heirloom-visitor');
  await press('View journal entry');
  assert.match(await text('dialog'),/Research/);
  await press('Close');
  await navigate(page,'Home');
  await log(page,'Writing',100);
  assert.equal(await text('.balance'),'925 leaves');
  assert.deepEqual((await read(page)).gardenKit.choices,{seed:'larkspur',seed2:'echinacea',seed3:'lily',cover:'indigo'});
  await cabinet();
  await press('Manage Blue larkspur');
  await press('Put away');
  assert.equal(await page.locator('#rotate-seeds').count(),0);
  await page.reload();
  assert.equal((await read(page)).gardenKit.choices.seed,undefined);
  assert.equal(await text('.balance'),'925 leaves');
  await page.close();
  console.log('Passed heirloom pairs, three plantings, free swaps and rotation',width);
}

async function longJournal(width,height) {
  const page = await open(width,height);
  const press = name => click(page,name);
  const requests = [];
  page.on('request', req => requests.push(req.url()));
  await page.reload();
  await page.locator('.plate').waitFor();
  const loadedWords = () => requests.some(url => /\/(thesaurus|lexicon|writer-words|word-guide|phrases)\.js/.test(url));
  assert.ok(requests.some(url => url.includes('/app.js')));
  assert.ok(!loadedWords());
  assert.equal(await page.locator('.spread .sessions, .spread .empty').count(),0);
  await navigate(page,'Journal');
  assert.equal(await page.locator('#period, #find').count(),0);
  await capture(page,'empty-journal');
  await navigate(page,'Home');
  await seed(page,JSON.stringify({title:'Four activities',goal:50000,
    logs:['Writing','Editing','Planning','Research'].map((type,i) => ({type,n:[70,16,5,5][i],date:'2026-05-15'}))}));
  await page.locator('.week-note span').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const separated = await page.locator('.week-note span').evaluateAll(items =>
    items.slice(0,-1).some(item => {
      const comma = document.createRange();
      comma.setStart(item.nextSibling,0);
      comma.setEnd(item.nextSibling,1);
      return comma.getBoundingClientRect().top >= item.getBoundingClientRect().bottom;
    }));
  assert.equal(separated,false,'Weekly summary punctuation should stay with the activity');
  await navigate(page,'Journal');
  const original = {
    version:3, activeId:'a', title:'The Glass Orchard', goal:50000,
    projects:[{id:'a',title:'The Glass Orchard',goal:50000},{id:'b',title:'Winter',goal:30000}],
    logs:Array.from({length:1000},(_,i)=>({
      type:i%2 ? 'Editing' : 'Writing', n:20, reward:1, projectId:i%5 ? 'a' : 'b',
      date:'2026-05-11', note:i === 5 ? 'Café scene in the rain' : 'Chapter '+i
    }))
  };
  original.logs[0].date = '2026-05-15';
  await seed(page,JSON.stringify(original));
  const rows = page.locator('.history .sessions li');
  assert.equal(await rows.count(),20);
  assert.match(await rows.first().locator('.note-preview').innerText(),/^Chapter 0$/);
  assert.match(await rows.nth(1).locator('.note-preview').innerText(),/^Chapter 999$/);
  assert.equal(await page.locator('[data-period]').count(),1);
  await page.selectOption('#period','today');
  assert.equal(await page.locator('[data-period=today] dd').first().innerText(),'20');
  await press('Show more sessions');
  assert.equal(await rows.count(),40);
  assert.equal(await page.locator('.sessions button:focus').getAttribute('data-index'),'980');
  await press('Find sessions');
  await page.selectOption('[name=manuscript]','b');
  assert.match(await page.locator('#filters p').innerText(),/200 sessions/);
  assert.equal(await rows.count(),20);
  await page.selectOption('[name=activity]','Editing');
  await press('Show more sessions');
  assert.equal(await rows.count(),40);
  await page.fill('#filters [name=query]','RAIN cafe');
  assert.equal(await rows.count(),1);
  assert.equal(await button(page,'Show more sessions').count(),0);
  await capture(page,'older-session');
  await rows.first().locator('button').click();
  assert.equal(await page.locator('dialog .note').innerText(),'Café scene in the rain');
  await press('Close');
  await press('Clear filters');
  assert.equal(await rows.count(),20);
  assert.match(await page.locator('#filters p').innerText(),/1000 sessions/);
  await navigate(page,'Home');
  assert.equal(await page.locator('.sessions li').count(),3);
  assert.match(await page.locator('.sessions .note-preview').first().innerText(),/^Chapter 0$/);
  await navigate(page,'Garden');
  await page.getByRole('link',{name:'Herbarium'}).click();
  await page.locator('.plant-index').waitFor();
  const study = page.locator('.plates img[src$="/bloom.webp"]');
  assert.equal(await study.evaluate(img=>img.naturalWidth),0);
  await page.locator('.garden-row summary').click();
  await study.scrollIntoViewIfNeeded();
  await capture(page,'rose-studies');
  assert.ok(await study.evaluate(img=>img.naturalWidth > 0));
  assert.ok(!loadedWords());
  await navigate(page,'Thesaurus');
  assert.ok(loadedWords());
  assert.deepEqual(await read(page),original);
  await page.close();
  console.log('Passed deferred resources and full-history search with 1,000 sessions',width);
}

async function seasons(width, height) {
  const page = await open(width, height);
  const load = count => seed(page, JSON.stringify({
    title:'The Glass Orchard', goal:50000, night:width < 600,
    logs:Array.from({length:count}, (_, i) => ({
      type:i === 0 ? 'Writing' : ['Editing','Planning','Research'][i%3],
      n:i === 0 ? 17500 : 20, date:'2026-05-10'
    }))
  }));
  const controls = () => page.locator('main button, main a, main input, main summary').count();
  await load(6);
  await navigate(page,'Garden');
  const count = await controls();
  await navigate(page,'Home');
  assert.ok(await page.locator('.plate .sweetshoot').isVisible());
  await log(page,'Editing',10,'2026-05-01');
  const guest = page.locator('.plate .fresh .whitepeacock');
  assert.ok(await guest.isVisible());
  assert.equal(await guest.evaluate(el=>getComputedStyle(el).animationName),width<600 ? 'none' : 'ink');
  if (width < 600) assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
  assert.equal(await page.locator('.plate .snail').count(),0);
  assert.equal(await page.locator('.percent').innerText(),'35%');
  await capture(page,'spring-home');
  await navigate(page,'Garden');
  assert.equal(await controls(),count);
  assert.equal(await page.locator('.fresh').count(),0);
  assert.match(await page.locator('.next-visitor').innerText(),/White peacock/);
  await capture(page,'spring-garden');
  await page.locator('.next-visitor').click();
  assert.match(await page.locator('.source-line').innerText(),/1 May 2026/);
  await click(page,'View journal entry');
  assert.equal(await page.locator('dialog h2').innerText(),'Editing');
  await click(page,'Close');
  await page.reload();
  assert.ok(await page.locator('.living-garden .whitepeacock').isVisible());
  assert.equal(await page.locator('.fresh').count(),0);
  await navigate(page,'Home');
  await log(page,'Planning',5);
  assert.equal(await page.locator('.plate .guest').count(),0);
  assert.ok(await page.locator('.plate .snail').isVisible());
  await navigate(page,'Garden');
  await page.locator('a[href="#garden/visitors"]').click();
  await page.locator('.visitor-grid').first().waitFor();
  assert.match(await page.locator('main').innerText(),/white peacock/i);
  await navigate(page,'Home');
  for (const [before,type,season,plant] of [
    [12,'Planning','Summer','coreopsis'], [21,'Editing','Summer','silverfox'],
    [24,'Research','Autumn','rowan'], [36,'Writing','Winter','wintergreen'],
    [46,'Research','Winter','goldenstag'], [48,'Planning','Spring','appleblossom']
  ]) {
    await load(before);
    await log(page,type,10);
    const plate = page.locator('.plate .landscape');
    assert.match(await plate.getAttribute('aria-label'),new RegExp(season));
    assert.ok(await plate.locator('.'+plant).isVisible());
    assert.ok(await plate.locator(before < 24 ? '.sweetbud' : '.sweetpea').isVisible());
    assert.equal(await page.locator('progress').getAttribute('value'),type==='Writing'?'17510':'17500');
    await navigate(page,'Garden');
    assert.equal(await controls(),count);
    await capture(page,'garden-'+plant,plant==='goldenstag');
    if (before === 46) {
      await navigate(page,'Journal');
      await click(page,'Finish manuscript');
      await click(page,'Add to library');
      await page.waitForURL('**/#library');
      await click(page,'View garden endpapers');
      assert.ok(await page.locator('.endpaper .goldenstag').isVisible());
      assert.ok(await page.locator('.endpaper .wintergreen').isVisible());
      await capture(page,'winter-endpaper');
      await click(page,'Close');
    }
    await navigate(page,'Home');
  }
  await page.close();
  console.log('Passed seasons, visitor memories, word progress, motion and endpapers',width);
}

try {
  await planning(390, 844);
  await seasons(390, 844);
  await seasons(1280, 900);
  await longJournal(390, 844);
  await longJournal(1280, 900);
  await heirlooms(390, 844);
  await heirlooms(1280, 900);
  await heirlooms(320, 640);
  await sessionEntry(390, 844);
  await sessionEntry(1280, 900);
  await sessionEntry(320, 640);
  await appearance(390, 844);
  await appearance(1280, 900);
  await goalGarden(390, 844);
  await goalGarden(1280, 900);
  await gardenVariety(390, 844);
  await gardenVariety(1280, 900);
  await planning(1280, 900);
  await livingGarden(390, 844);
  await livingGarden(1280, 900);
  await stopwatch(390, 844);
  await stopwatch(1280, 900);
  await flowerCalendar(390, 844);
  await flowerCalendar(1280, 900);
  await separateGoals(390, 844);
  await separateGoals(1280, 900);
  await writersTools(390, 844);
  await writersTools(1280, 900);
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
