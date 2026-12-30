import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sessionAmount} from '../session.js';
import {CATALOG, VISITORS, encounter, gardenPrint, goalFlower, planted, rotateSeeds, seasonOf, sightings, validPrint, visibleVisitors} from '../cultivation.js';
import {landscape} from '../landscape.js';
import {
  BACKUP, KEY, collectGoals, draftPace, weekReport, weekStart, weekMilestones, discoverySource, endpaper, selectGardenItem, activeLogs, calendar, dayKey, elapsed, finish, garden, newProject, pauseTimer,
  milestoneDates, monthCalendar, persist, progress, readJournal, rewardFor, timeMilestone, totals, validDay, weekOf
} from '../model.js';

const log = (n, type = 'Writing', extra = {}) =>
  ({type, n, reward: rewardFor(type, n), date: '1/2/2025', projectId: 'original', ...extra});
const old = {
  title: 'An open book', goal: 65000, night: true, weekly: 5, sound: true,
  owned: ['desk', 'cat'], placed: ['cat'], custom: {keep: 1},
  logs: [log(5000, 'Writing', {archived: true}), log(360), log(3, 'Planning')],
  books: [{title: 'The first', words: 5000, sessions: 1, minutes: 0, date: '1/1/2025'}]
};
const raw = JSON.stringify(old);

test('migration preserves the book, archived logs, purchases, extra fields and existing rewards', () => {
  const s = readJournal(raw);
  assert.equal(s.logs[0].projectId, s.books[0].projectId);
  assert.deepEqual(s.owned, old.owned);
  assert.deepEqual(s.placed, old.placed);
  assert.deepEqual(s.custom, old.custom);
  assert.equal(totals(activeLogs(s)).Writing, 360);
  assert.equal(garden(s).all.Writing, 5360);
  assert.equal(garden(s).balance, 30 + 100 + 250 + 18 + 1 - 200);
  assert.deepEqual(readJournal(JSON.stringify(s)), s);
});

test('initial saves need no books, timestamp or weekly settings', () => {
  const s = readJournal(JSON.stringify({title: 'Dawn', goal: 100, logs: [
    {n: 9, type: 'Planning', date: '20.11.2025', reward: 14}
  ]}));
  assert.equal(s.weekly, 3);
  assert.equal(s.logs[0].reward, 14);
  assert.equal(s.logs[0].date, '20.11.2025');
  assert.deepEqual(s.books, []);
});

test('read errors do not silently produce a blank journal', () => {
  for (const bad of ['null', '[]', '{', '{}', '', ...[
    {version: 80}, {logs: [{}]}, {logs: [log(-1)]}, {logs: [log(1.5)]},
    {weekly: 9}, {books: [{title:'missing fields'}]}, {placed:'desk'}
  ].map(v => JSON.stringify({...old, ...v}))]) assert.throws(() => readJournal(bad));
  const s = readJournal(raw);
  s.logs[1].projectId = 'wrong';
  assert.throws(() => readJournal(JSON.stringify(s)));
});

test('save is guarded against stale tabs and failed writes, with exact pre-migration and pre-restore copies', () => {
  const files = new Map([[KEY, raw]]);
  const storage = {getItem: key => files.get(key) ?? null, setItem: (k, v) => files.set(k, v)};
  const s = readJournal(raw);
  assert.throws(() => persist(storage, null, s), /another tab/);
  const failed = {...storage, setItem: () => { throw Error('Quota'); }};
  assert.throws(() => persist(failed, raw, s), /Quota/);
  assert.equal(files.get(KEY), raw);
  const first = persist(storage, raw, s);
  assert.equal(files.get(BACKUP), raw);
  persist(storage, first, readJournal(null), true);
  assert.equal(files.get('lq2.before-restore'), first);
  assert.equal(files.get(BACKUP), raw);
});

test('finish affects only the selected project and awards exactly 100 leaves', () => {
  const s = readJournal(raw);
  const before = garden(s);
  newProject(s, 'Second', 100);
  assert.throws(() => finish(s, {title: 'Empty'}));
  const id = s.activeId;
  s.logs.push(log(99, 'Writing', {projectId: id}), log(15, 'Editing', {projectId: id}), log(12, 'Planning', {projectId: id}));
  finish(s, {title: 'Second', author: 'A', color: '#135eff'});
  assert.equal(s.books[1].words, 99);
  assert.equal(s.books[1].minutes, 27);
  assert.equal(s.books[1].sessions, 3);
  assert.equal(totals(activeLogs(s)).Writing, 360);
  assert.equal(garden(s).all.Writing, before.all.Writing + 99);
  assert.equal(garden(s).balance, before.balance + 100 + 4 + 7 + 6);
  assert.deepEqual(readJournal(JSON.stringify(s)), s);
});

test('all activity grows the rose while ranks use writing only', () => {
  const s = readJournal(null);
  s.logs.push(log(990));
  assert.equal(garden(s).stage, 0);
  s.logs.push(log(1, 'Editing'));
  assert.equal(garden(s).stage, 1);
  assert.equal(garden(s).rank, 'First Quill');
  s.logs.push(log(400, 'Planning'));
  assert.equal(garden(s).stage, 2);
  assert.equal(garden(s).all.Writing, 990);
  assert.ok(garden(s).specimens[0].earned);
  s.logs.push(log(99500));
  assert.equal(garden(s).stage, 3);
  assert.equal(garden(s).rank, 'Literary Legend');
  assert.ok(garden(s).specimens[1].earned);
});

test('weekly goals use seven local calendar days, even across a year boundary', () => {
  const sunday = new Date(2026, 0, 4, 15);
  const week = weekOf(sunday);
  assert.equal(week[0].key, '2025-12-29');
  assert.equal(week.at(-1).key, dayKey(sunday));
  assert.equal(validDay('2025-02-29'), false);
  const days = calendar([
    log(2, 'Planning', {day:'2025-12-29'}),
    log(45, 'Editing', {date: week[0].date.toLocaleDateString()}),
    log(50, 'Writing', {stamp: sunday.getTime()}),
    log(40, 'Writing', {day:'2025-12-28'})
  ], sunday);
  assert.equal(days.filter(d => d.sessions).length, 2);
  assert.equal(days[0].minutes, 47);
  assert.equal(days[6].Writing, 50);
});

test('local calendars include leap days and archived entries without guessing ambiguous dates', () => {
  const entries = [
    log(10, 'Editing', {day:'2024-02-29'}),
    log(120, 'Writing', {archived:true, date:'2024-02-29'}),
    log(45, 'Research', {stamp:new Date(2024, 1, 29, 23, 59).getTime()}),
    log(5, 'Planning', {date:new Date(2024, 1, 29, 12).toLocaleDateString()}),
    log(400, 'Writing', {day:'2024-03-01'}),
    log(600, 'Writing', {date:'unknown'})
  ];
  const original = structuredClone(entries);
  const days = monthCalendar(entries,'2024-02');
  assert.equal(days.length,29);
  assert.equal(days.at(-1).sessions,4);
  assert.equal(days.at(-1).minutes,60);
  assert.equal(days.at(-1).Writing,120);
  assert.equal(monthCalendar(entries,'2024-03')[0].Writing,400);
  assert.equal(monthCalendar(entries,'2025-02').length,28);
  assert.equal(monthCalendar(entries,'2025-12').at(-1).key,'2025-12-31');
  assert.deepEqual(entries, original);
});

test('time milestones award the highest crossed mark once and follow backdated entries', () => {
  assert.equal(timeMilestone(0,14), undefined);
  assert.equal(timeMilestone(14,15), 15);
  assert.equal(timeMilestone(15,16), undefined);
  assert.equal(timeMilestone(16,120), 120);
  const entries = [log(45,'Editing',{day:'2026-04-04'}), log(20,'Editing',{day:'2026-03-28',archived:true})];
  assert.deepEqual([...milestoneDates(entries,[15,30,60,120])],
    [[15,'2026-03-28'],[30,'2026-04-04'],[60,'2026-04-04']]);
  assert.equal(milestoneDates([...entries, log(1,'Editing')],[15]).size,0);
});

test('the timer stays separate from logs and rewards until a session is saved', () => {
  const s = readJournal(null);
  const project = s.projects[0];
  const timer = {type:'Research', startedAt:1000, elapsedMs:2000, day:'2026-05-01', note:'Reference'};
  const initial = garden(s);
  project.timer = timer;
  assert.equal(elapsed(timer,0),2000);
  assert.equal(elapsed(timer,9000),10000);
  pauseTimer(timer,9000);
  assert.equal(elapsed(timer,300000),10000);
  assert.deepEqual(readJournal(JSON.stringify(s)),s);
  assert.deepEqual(garden(s),initial);
  assert.throws(() => finish(s, {}), /timer/);
  for (const invalid of [{type:'Other'}, {elapsedMs:-2}, {day:'2026-13-33'}, {note:false}, {startedAt:'soon'}]) {
    project.timer = {...timer, ...invalid};
    assert.throws(() => readJournal(JSON.stringify(s)));
  }
});

test('17,000 words and 33 hours of editing remain 34% of a 50,000-word goal', () => {
  const s = readJournal(null);
  const project = s.projects[0];
  project.goal = s.goal = 50000;
  project.rate = 10; // Legacy journals set a conversion rate.
  s.logs.push(log(17000), log(1200, 'Editing'), log(780, 'Editing'));
  const initial = progress(project, totals(activeLogs(s)));
  assert.equal(initial.wordPercent, 34);
  assert.deepEqual(initial.time, [
    {type: 'Editing', logged: 1980, target: 0},
    {type: 'Planning', logged: 0, target: 0},
    {type: 'Research', logged: 0, target: 0}
  ]);
  s.logs.push(log(60, 'Planning'), log(45, 'Research'));
  const before = garden(s);
  project.rate = 100;
  project.timeGoals = {Editing: 2400, Planning: 45, Research: 120};
  const updated = progress(project, totals(activeLogs(s)));
  assert.equal(updated.wordPercent, 34);
  assert.deepEqual(updated.time, [
    {type: 'Editing', logged: 1980, target: 2400},
    {type: 'Planning', logged: 60, target: 45},
    {type: 'Research', logged: 45, target: 120}
  ]);
  assert.equal(garden(s).balance, before.balance);
  assert.equal(garden(s).growth, before.growth);
  newProject(s, 'An essay', 2000);
  const empty = progress(s.projects[1], totals(activeLogs(s)));
  assert.equal(empty.wordPercent, 0);
  assert.ok(empty.time.every(item => !item.logged && !item.target));
  s.savedWords = ['glimmer', 'keen'];
  assert.deepEqual(readJournal(JSON.stringify(s)), s);
});

test('only whole positive minutes for known activities are valid time goals', () => {
  const s = readJournal(null);
  for (const goals of [[], null, '20', {Writing: 1}, {Editing: -2}, {Research: 0},
    {Planning: 1.5}, {Editing: '1'}, {Planning: Number.MAX_SAFE_INTEGER + 1}]) {
    s.projects[0].timeGoals = goals;
    assert.throws(() => readJournal(JSON.stringify(s)));
  }
});

test('research alone earns recognition and can be archived without adding manuscript words', () => {
  const s = readJournal(null);
  s.logs.push(log(30, 'Research'));
  assert.ok(garden(s).specimens[0].earned);
  assert.equal(garden(s).all.Writing, 0);
  assert.equal(garden(s).rank, 'New writer');
  finish(s, {title: 'Notes on winter'});
  assert.equal(s.books[0].words, 0);
  assert.equal(s.books[0].research, 30);
  assert.equal(totals(activeLogs(s)).minutes, 0);
});

test('all local dictionary sections have definitions, alternatives and the licence', async () => {
  const {readFile} = await import('node:fs/promises');
  const licence = await readFile('assets/words/LICENSE.txt', 'utf8');
  let total = 0;
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    const {license, words} = JSON.parse(await readFile('assets/words/' + letter + '.json', 'utf8'));
    assert.equal(license, licence.trim());
    for (const [word, senses] of Object.entries(words)) {
      assert.equal(word[0], letter);
      assert.ok(senses.length);
      for (const [pos, meaning, same, related, opposite] of senses) {
        assert.ok(['n', 'v', 'a', 'r'].includes(pos) && meaning.length, word);
        assert.ok(same.length + related.length + opposite.length, word);
      }
      total++;
    }
  }
  assert.ok(total > 78000);
});

test('the existing 34-hour editing journal is six hours from a Common blue', () => {
  const s = readJournal(JSON.stringify({title:'Test story',goal:50000,
    logs:[log(17000), log(1200,'Editing'), log(840,'Editing'), log(60,'Research')]}));
  const {next, visitors} = garden(s);
  assert.equal(next.image,'blue');
  assert.equal(next.at - next.value,360);
  assert.deepEqual(visitors.filter(v=>v.earned).map(v=>v.image),['bee','firefly','brimstone']);
  s.logs.push(log(360,'Editing'));
  assert.equal(garden(s).visitors.find(v=>v.image==='blue').earned,true);
  assert.equal(progress(s,totals(s.logs)).wordPercent,34);
});

test('every specimen and visitor has a source, including hidden arrivals', () => {
  const s = readJournal(null);
  s.logs.push(log(100000),log(4500,'Editing'),log(900,'Planning'),log(1200,'Research'));
  for (let i=0; i<94; i++) s.logs.push(log(1));
  for (let i=0; i<3; i++) {
    if (i) s.logs.push(log(1,'Planning',{projectId:s.activeId}));
    finish(s,{title:'Book '+(i+1)});
  }
  const {visitors, specimens, next} = garden(s);
  assert.equal(next,undefined);
  assert.equal(visitors.length,18);
  assert.equal(specimens.length,9);
  for (const item of [...visitors, ...specimens]) {
    assert.equal(item.earned,true,item.image);
    assert.ok(discoverySource(s,item).title.startsWith('Book '));
  }
  assert.equal(discoverySource(s,visitors.find(v=>v.image==='honeybee')).logIndex,99);
  assert.equal(discoverySource(s,visitors.find(v=>v.image==='goldfinch')).bookIndex,2);
  assert.deepEqual(readJournal(JSON.stringify(s)),s);
});

test('the herbarium follows chronological work, including backdated entries and archived books', () => {
  const s = readJournal(null);
  s.logs.push(log(20,'Planning',{day:'2026-05-15'}),log(10,'Editing',{day:'2026-05-10'}));
  const lavender = garden(s).specimens[0];
  assert.equal(discoverySource(s,lavender).logIndex,0);
  finish(s,{title:'Garden journal'});
  assert.deepEqual(discoverySource(s,lavender),{
    logIndex:0, title:'Garden journal', day:'2026-05-15', date:'1/2/2025'
  });
  assert.equal(discoverySource(s,garden(s).specimens.find(p=>p.image==='cherry')),undefined);
});

test('purchases debit once and never change historical receipts or a bound book', () => {
  const s = readJournal(raw);
  assert.equal(endpaper(s,0).Writing,5000);
  assert.equal(endpaper(s,0).Planning,0);
  const original = garden(s).balance;
  assert.throws(()=>selectGardenItem(s,'unknown'));
  selectGardenItem(s,'lily');
  assert.equal(garden(s).balance,original-120);
  selectGardenItem(s,'lily');
  assert.deepEqual(s.gardenKit.choices,{});
  assert.throws(()=>selectGardenItem(s,'hearts'),/more leaves/);
  selectGardenItem(s,'lily');
  assert.equal(garden(s).balance,original-120);
  assert.deepEqual(s.owned,old.owned);
  finish(s,{title:'Last light'});
  const print = structuredClone(endpaper(s,1));
  assert.deepEqual(print.choices,{seed:'lily'});
  assert.equal(print.night,true);
  assert.equal(print.books,2);
  selectGardenItem(s,'himalayan');
  s.night = false;
  s.logs.push(log(300,'Research',{projectId:s.activeId}));
  assert.deepEqual(endpaper(readJournal(JSON.stringify(s)),1),print);
  assert.equal(garden(s).balance,original-120+100-80+150);
  for (const kit of [
    {owned:['lily','lily'],choices:{}}, {owned:[],choices:{seed:'lily'}},
    {owned:['lily'],choices:{palette:'lily'}}, {owned:['fake'],choices:{}}
  ]) assert.throws(()=>readJournal(JSON.stringify({...s,gardenKit:kit})),/Invalid journal/);
  s.books[1].endpaper.choices.seed = '<unknown>';
  assert.throws(()=>readJournal(JSON.stringify(s)),/Invalid journal/);
});

test('heirloom purchases use new sessions across projects and preserve the garden bound into a book', () => {
  const s = readJournal(JSON.stringify({title:'Summer', goal:50000, logs:[log(17500,'Writing',{reward:6970})]}));
  const restore = () => readJournal(JSON.stringify(s));
  assert.equal(garden(s).balance,7000);
  for (const id of ['orchid','moonflower','echinacea']) selectGardenItem(s,id);
  assert.equal(garden(s).balance,300);
  const saved = structuredClone(s);
  assert.throws(()=>selectGardenItem(s,'tiger'),/Choose a flower/);
  assert.throws(()=>selectGardenItem(s,'tiger','indigo'),/Choose a flower/);
  assert.throws(()=>selectGardenItem(s,'dahlia','orchid'),/more leaves/);
  assert.deepEqual(s,saved);
  selectGardenItem(s,'moonflower');
  selectGardenItem(s,'tiger');
  assert.deepEqual(planted(garden(restore()).print.choices),['orchid','tiger','echinacea']);
  s.logs.push(log(2,'Research'));
  newProject(s,'Autumn',30000);
  s.logs.push(log(2,'Editing',{projectId:s.activeId}));
  assert.equal(garden(restore()).print.companions,undefined);
  assert.deepEqual(garden(s).companions.map(c=>c.remaining),[1,1,1]);
  s.logs.push(log(2,'Planning',{projectId:s.activeId}));
  assert.deepEqual(garden(restore()).print.companions,['orchid','echinacea']);
  selectGardenItem(s,'moonflower','tiger');
  assert.equal(garden(s).balance,23);
  finish(s,{title:'Autumn'});
  selectGardenItem(s,'orchid');
  const print = endpaper(restore(),0);
  assert.deepEqual(print.companions,['orchid','moonflower','echinacea']);
  assert.deepEqual(garden(s).print.companions,['moonflower','echinacea']);
  for (const companions of [['lily'],['orchid','orchid'],['unknown'],null])
    assert.ok(!validPrint({...print,companions}));
  for (const change of [
    {sown:{}}, {sown:{...s.gardenKit.sown,orchid:5}}, {sown:{...s.gardenKit.sown,orchid:-1}},
    {sown:{...s.gardenKit.sown,tiger:1}}, {choices:{seed2:'tiger',seed3:'tiger'}},
    {choices:{seed4:'tiger'}}, {rotate:true}, {rotate:1}
  ]) assert.throws(()=>readJournal(JSON.stringify({...s,gardenKit:{...s.gardenKit,...change}})),/Invalid journal/);
});

test('a full collection rotates without losing purchases or changing the cover or balance', () => {
  const s = readJournal(JSON.stringify({title:'The birds',goal:50000,logs:[log(300000)]}));
  assert.equal(CATALOG.filter(c=>!c.companion).reduce((sum,c)=>sum+c.cost,0),1940);
  const pairs = CATALOG.filter(c=>c.companion);
  assert.equal(new Set(pairs.map(c=>c.companion.image)).size,6);
  for (const item of CATALOG) selectGardenItem(s,item.id,s.gardenKit?.choices.seed);
  const kit = s.gardenKit;
  const balance = garden(s).balance;
  const original = structuredClone(kit);
  rotateSeeds(kit);
  assert.deepEqual(kit,original);
  kit.rotate = true;
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    const last = planted(kit.choices);
    rotateSeeds(kit);
    const ids = planted(kit.choices);
    assert.equal(new Set(ids).size,3);
    assert.deepEqual(ids.slice(0,2),last.slice(1));
    assert.ok(!last.includes(ids[2]));
    seen.add(ids[2]);
    assert.equal(kit.choices.cover,'claret');
  }
  assert.deepEqual(seen,new Set(CATALOG.filter(item=>item.group==='seed').map(item=>item.id)));
  assert.deepEqual(kit.owned,original.owned);
  assert.equal(garden(readJournal(JSON.stringify(s))).balance,balance);
});

test('a weekly plan follows the dates of sessions across active and finished manuscripts', () => {
  const s = readJournal(null);
  const start = '2025-12-29';
  assert.equal(weekStart('2026-01-04'),start);
  assert.equal(weekStart('2026-01-04',1),'2026-01-05');
  assert.equal(weekStart('2026-03-30',-1),'2026-03-23');
  s.weeklyPlans = {
    [start]:{days:2, targets:{Writing:600,Editing:60}, focus:'Polish chapter one'},
    '2026-01-05':{days:0, targets:{}, reflection:'A week away'}
  };
  s.logs.push(log(500,'Writing',{day:start}),log(25,'Editing',{day:start}));
  finish(s,{title:'First book'});
  const item = log(35,'Editing',{projectId:s.activeId,day:'2026-01-04'});
  s.logs.push(item);
  const report = weekReport(s,item.day,'2026-01-06');
  assert.equal(report.active,2);
  assert.equal(report.data.Writing,500);
  assert.equal(report.data.Editing,60);
  assert.deepEqual(weekMilestones(report,item),{activity:true,days:true});
  assert.equal(totals(activeLogs(s)).Writing,0);
  const extra = {...item,n:10};
  s.logs.push(extra);
  assert.deepEqual(weekMilestones(weekReport(s,start),extra),{activity:false,days:false});
  assert.equal(weekReport(s,'2026-01-06').targetDays,0);
  assert.equal(weekReport(s,'2026-01-06').active,0);
  assert.equal(weekReport(s,'2026-01-12','2026-01-12').targetDays,3);
  assert.equal(weekReport(s,'2026-01-12','2026-01-30').targetDays,0);
  assert.deepEqual(readJournal(JSON.stringify(s)),s);
});

test('the draft pace uses inclusive calendar days and never changes progress', () => {
  const project = {goal:50000,draftBy:'2026-04-04'};
  assert.deepEqual(draftPace(project,17000,'2026-03-22'),{days:14,perWeek:16500});
  assert.deepEqual(draftPace(project,49990,'2026-04-04'),{days:1,perWeek:10});
  assert.deepEqual(draftPace(project,17000,'2026-04-05'),{past:true});
  assert.equal(draftPace(project,50001,'2026-04-05'),null);
  assert.equal(draftPace({goal:100},30,'2026-04-05'),null);
  assert.equal(progress(project,totals([log(17000)])).wordPercent,34);
});

test('writing duration is optional and only timed words contribute to hourly pace', () => {
  const s = readJournal(null);
  const step = {type:'Writing', text:'Finish the letter'};
  s.logs.push(log(400),log(500),log(15,'Planning'));
  const before = garden(s);
  Object.assign(s.logs[1],{writingMinutes:25,completedStep:step});
  const {all, balance, growth} = garden(s);
  assert.equal(all.Writing,900);
  assert.equal(all.timedWords,500);
  assert.equal(all.writingMinutes,25);
  assert.equal(all.minutes,15);
  assert.equal(balance,before.balance);
  assert.equal(growth,before.growth);
  Object.assign(s.projects[0],{draftBy:'2026-09-12',nextStep:step});
  finish(s,{title:'The letter'});
  assert.equal(s.books[0].writingMinutes,25);
  assert.equal(s.books[0].nextStep.text,step.text);
  assert.equal(s.projects[0].nextStep,undefined);
  assert.equal(s.projects[0].draftBy,undefined);
  assert.deepEqual(readJournal(JSON.stringify(s)),s);
});

test('backups validate optional plans, next steps, date and duration fields', () => {
  for (const plan of [{days:8},{days:-1},{targets:{Writing:0}},{targets:{Other:20}},
    {targets:{Research:1.5}},{focus:false},{reflection:'a'.repeat(1001)},null]) {
    assert.throws(()=>readJournal(JSON.stringify({...old,weeklyPlans:{'2026-05-11':plan}})));
  }
  assert.throws(()=>readJournal(JSON.stringify({...old,weeklyPlans:{'2026-05-12':{days:2}}})));
  const s = readJournal(null);
  for (const extra of [{draftBy:'2026-02-30'},{nextStep:{type:'Writing',text:''}},
    {nextStep:{type:'Typos',text:'A note'}}]) {
    assert.throws(()=>readJournal(JSON.stringify({...s,projects:[{...s.projects[0],...extra}]})));
  }
  for (const entry of [log(200,'Writing',{writingMinutes:0}),log(200,'Writing',{writingMinutes:1441}),
    log(30,'Editing',{writingMinutes:30}),log(12,'Research',{completedStep:{type:'A',text:'B'}})]) {
    assert.throws(()=>readJournal(JSON.stringify({...s,logs:[entry]})));
  }
});

test('retired receipts stay valid, release exactly their cost and never enter new endpapers', () => {
  const s = readJournal(raw);
  s.logs.push(log(20000));
  const balance = garden(s).balance;
  const choices = {seed:'lily',cover:'indigo',setting:'water',palette:'heirloom'};
  const kit = {choices,owned:['lily','indigo','water','woodland','heirloom','autumn']};
  s.gardenKit = kit;
  const oldPrint = {...garden(s).print,version:1,choices};
  delete oldPrint.visiting;
  delete oldPrint.flowers;
  delete oldPrint.goals;
  s.books[0].endpaper = oldPrint;
  const next = readJournal(JSON.stringify(s));
  assert.deepEqual(next.gardenKit,kit);
  assert.deepEqual(endpaper(next,0),oldPrint);
  assert.equal(garden(next).balance,balance-120-75);
  assert.deepEqual(garden(next).print.choices,{seed:'lily',cover:'indigo'});
  for (const id of ['woodland','water','heirloom','autumn']) assert.throws(()=>selectGardenItem(next,id));
  selectGardenItem(next,'lily');
  finish(next,{title:'Another book'});
  const restored = readJournal(JSON.stringify(next));
  assert.deepEqual(endpaper(restored,1).choices,{cover:'indigo'});
  assert.deepEqual(endpaper(restored,0),oldPrint);
  assert.equal(garden(restored).balance,balance-120-75+100);
  assert.deepEqual(restored.gardenKit.owned,kit.owned);
});

test('weekly and manuscript goals grow independently, survive changes and stay with a book', () => {
  const s = readJournal(null);
  const day = '2025-12-31';
  const week = weekStart(day);
  s.weeklyPlans = {[week]:{days:1,targets:{Editing:45, Research:30, Planning:15, Writing:200}}};
  s.projects[0].timeGoals = {Editing:45, Research:30, Planning:15};
  s.goal = s.projects[0].goal = 200;
  s.logs.push(log(45,'Editing',{day}));
  assert.equal(collectGoals(s,day),3);
  assert.deepEqual(s.goalFlowers.map(f=>f.type),['Editing','Days','Editing']);
  assert.equal(progress(s,totals(s.logs)).wordPercent,0);
  assert.equal(collectGoals(s,day),0);
  s.weeklyPlans[week].targets.Editing = 90;
  s.projects[0].timeGoals.Editing = 120;
  assert.equal(collectGoals(s,day),0);
  s.logs.push(log(75,'Editing',{day}),log(200,'Writing',{day}),
    log(30,'Research',{day}),log(15,'Planning',{day}));
  assert.equal(collectGoals(s,day),6);
  assert.equal(s.goalFlowers[0].target,45);
  finish(s,{title:'A first draft'});
  assert.equal(endpaper(s,0).goals,9);
  s.logs.push(log(200,'Writing',{day,projectId:s.activeId}));
  assert.equal(collectGoals(s,day),1);
  const restored = readJournal(JSON.stringify(s));
  assert.equal(garden(restored).print.goals,10);
  assert.equal(endpaper(restored,0).goals,9);
  assert.deepEqual(restored.goalFlowers,s.goalFlowers);
});

test('backfill only known goals and reject malformed or duplicate flower records', () => {
  const week = '2025-03-03';
  const s = readJournal(JSON.stringify({title:'Traces', goal:50000, weekly:1,
    weeklyPlans:{[week]:{targets:{Research:30}}},
    logs:[log(30,'Research',{day:week}),log(200,'Writing',{day:'2025-03-12'})]}));
  assert.deepEqual(s.goalFlowers,[{type:'Research',week,target:30}]);
  const item = s.goalFlowers[0];
  for (const goalFlowers of [null,[item,item],[{...item,alternate:'true'}],[{...item,week:'2025-03-04'}],[{...item,target:0}],
    [{...item,type:'Homework'}],[{...item,projectId:'original'}],[{type:'Writing',target:50,projectId:'missing'}]]) {
    assert.throws(()=>readJournal(JSON.stringify({...s,goalFlowers})));
  }
});

test('all visitors take turns without crowding the garden or changing old prints', () => {
  const all = {Writing:110000, Editing:4600, Planning:1000, Research:1250, sessions:101};
  const seen = new Set();
  for (let sessions = 101; sessions <= 120; sessions++) {
    const render = () => gardenPrint({...all,sessions}, 3, {}, true, [], {type:'Writing',n:1});
    const print = render();
    assert.ok(validPrint(print));
    assert.deepEqual(render(),print);
    assert.equal(print.visiting.length,5);
    for (const v of visibleVisitors(print)) seen.add(v.image);
    const day = gardenPrint({...all,sessions}, 3);
    assert.ok(visibleVisitors(day).every(v => v.kind !== 'evening'));
  }
  assert.deepEqual(seen,new Set(VISITORS.map(v => v.image)));
  const print = gardenPrint(all, 3, {}, true, [], {type:'Editing',n:101});
  assert.ok(print.visiting.includes('hedgehog'));
  const multiple = gardenPrint({...all, Research:300}, 3, {}, true, [], {type:'Research',n:300});
  assert.ok(multiple.visiting.includes('moth'));
  const old = {...print, version:1};
  delete old.visiting;
  delete old.flowers;
  assert.ok(validPrint(old));
  assert.deepEqual(visibleVisitors(old).map(v=>v.image),
    ['bee','ladybird','firefly','moth','blue','robin','goldfinch','honeybee','hummingbird']);
  assert.ok(!validPrint({...print,night:false}));
  assert.ok(!validPrint({...print,visiting:['bee','bee']}));
  assert.ok(!validPrint({...print,visiting:['magpie']}));
  assert.ok(!validPrint({...print,goals:1,flowers:['crocus']}));
});

test('seasons repeat on saved work alone, across projects and after all discoveries', () => {
  const s = readJournal(null);
  assert.equal(seasonOf(garden(s).print),undefined);
  const seen = new Set();
  const visits = Array(12).fill(0);
  let leaves = garden(s).balance;
  for (let i = 0; i < 144; i++) {
    if (i === 16) newProject(s,'Another story',50000);
    const entry = log(10,['Planning','Research','Editing','Writing'][i%4],{
      projectId:s.activeId, day: i%2 ? '2026-01-09' : '2026-01-01'
    });
    s.logs.push(entry);
    leaves += entry.reward;
    const {print,balance} = garden(s);
    assert.equal(balance,leaves);
    assert.ok(validPrint(print));
    const turn = Math.floor(i/12);
    assert.equal(seasonOf(print).name,['Spring','Summer','Autumn','Winter'][turn%4]);
    const visitor = encounter(print);
    if (visitor) {
      visits[turn]++;
      seen.add(visitor.name);
      assert.equal(discoverySource(s,visitor).logIndex,i);
      assert.ok(visibleVisitors(print).length < 5);
      assert.ok(landscape(print).includes(visitor.image+'.webp'));
    }
    assert.deepEqual(new Set(sightings(print)),seen);
    assert.deepEqual(garden(readJournal(JSON.stringify(s))).print,print);
  }
  assert.deepEqual(visits,Array(12).fill(1));
  assert.deepEqual([...seen],['White peacock','Silver fox','Golden stag']);
});

test('only new books bind seasonal art and sightings, and their illustration stays fixed', () => {
  const s = readJournal(null);
  s.logs = Array.from({length:47},()=>log(12,'Planning'));
  finish(s,{title:'Winter'});
  const print = endpaper(s,0);
  const frozen = landscape(print);
  assert.match(frozen,/goldenstag.webp/);
  assert.match(frozen,/wintergreen.webp/);
  s.logs.push(log(100,'Writing',{projectId:s.activeId}));
  s.night = !s.night;
  assert.equal(encounter(garden(s).print),undefined);
  assert.equal(landscape(endpaper(readJournal(JSON.stringify(s)),0)),frozen);
  for (const version of [1,2]) {
    s.books[0].endpaper = {...print,version};
    const legacy = endpaper(readJournal(JSON.stringify(s)),0);
    assert.equal(legacy.version,version);
    assert.doesNotMatch(landscape(legacy),/seasonal|goldenstag|wintergreen/);
  }
  assert.ok(!validPrint({...print,version:4}));
  assert.ok(!validPrint({...print,sessions:-1}));
});

test('goals alternate species, preserving earlier receipts and the exact garden at binding', () => {
  const weeks = ['2025-04-07','2025-04-14','2025-04-21','2025-04-28'];
  const s = readJournal(JSON.stringify({title:'Seasons', goal:50000,
    weeklyPlans:Object.fromEntries(weeks.map(day=>[day,{days:1,
      targets:{Writing:100,Editing:30,Planning:30,Research:30}}])),
    logs:weeks.flatMap(day=>['Writing','Editing','Planning','Research'].map(type=>log(100,type,{day})))
  }));
  const records = s.goalFlowers;
  assert.equal(records.length,20);
  assert.equal(new Set(records.map((_,i) => goalFlower(records,i).image)).size,20);
  assert.equal(goalFlower(records).name,'English daisy');
  const original = readJournal(JSON.stringify({...s,goalFlowers:records.map(({alternate,...f})=>f)}));
  assert.equal(goalFlower(original.goalFlowers,10).name,'English daisy');
  assert.equal(goalFlower(original.goalFlowers).name,'Wood anemone');
  assert.equal(garden(original).print.flowers[0],'daisy');
  finish(s,{title:'Seasons'});
  const frozen = structuredClone(endpaper(s,0));
  assert.equal(frozen.flowers[0],'anemone');
  assert.ok(frozen.visiting.includes('robin'));
  const day = '2025-05-05';
  s.weeklyPlans[day] = {days:1};
  s.logs.push(log(20,'Editing',{day,projectId:s.activeId}));
  assert.equal(collectGoals(s,day),1);
  const restored = readJournal(JSON.stringify(s));
  assert.equal(garden(restored).print.flowers[0],'daisy');
  assert.deepEqual(endpaper(restored,0),frozen);
});

test('word goal labels stay concise and never announce a goal early', async () => {
  const {percent} = await import('../format.js');
  assert.equal(percent(0),'0%');
  assert.equal(percent(.002),'<0.1%');
  assert.equal(percent(100 * 4400 / 60000),'7.3%');
  assert.equal(percent(99.999),'>99.9%');
  assert.equal(percent(100),'100%');
  assert.equal(percent(121),'121%');
});

test('optional return dates are local calendar days and survive finishing a book', () => {
  const s = readJournal(raw);
  const nextStep = {text:'Check the map', type:'Research', plannedDay:'2028-02-29'};
  s.projects[0].nextStep = nextStep;
  assert.deepEqual(readJournal(JSON.stringify(s)).projects[0].nextStep,nextStep);
  finish(s,{title:'A journey'});
  assert.deepEqual(readJournal(JSON.stringify(s)).books.at(-1).nextStep,nextStep);
  nextStep.plannedDay = '2027-02-29';
  assert.throws(()=>readJournal(JSON.stringify(s)));
});

test('manuscript totals award only the increase and apply the word limit to the session', () => {
  const previous = 155600;
  assert.equal(sessionAmount('Writing','155900','total',previous),300);
  assert.equal(sessionAmount('Writing','300','added',previous),300);
  assert.equal(sessionAmount('Writing','300',undefined,0),300);
  assert.equal(sessionAmount('Writing','255600','total',previous),100000);
  for (const entry of ['155600','155599','155600.5','255601','','-20','NaN']) {
    assert.equal(sessionAmount('Writing',entry,'total',previous),null);
  }
  assert.equal(sessionAmount('Writing',2000,'unknown',previous),null);
  for (const type of ['Editing','Research','Planning']) {
    assert.equal(sessionAmount(type,'15','total',previous),15);
    assert.equal(sessionAmount(type,'1441',undefined,previous),null);
  }
});

test('count methods round-trip with their manuscript and a paused writing timer', () => {
  const s = readJournal(raw);
  const project = s.projects[0];
  project.wordMode = 'total';
  project.timer = {type:'Writing',wordMode:'added',note:'',day:'2026-05-12',startedAt:null,elapsedMs:60000};
  newProject(s,'Second story',50000);
  assert.equal(s.projects.find(p=>p.id===s.activeId).wordMode,undefined);
  assert.deepEqual(readJournal(JSON.stringify(s)),s);
  project.timer.wordMode = 'wrong';
  assert.throws(()=>readJournal(JSON.stringify(s)));
  delete project.timer;
  project.wordMode = 'wrong';
  assert.throws(()=>readJournal(JSON.stringify(s)));
});
