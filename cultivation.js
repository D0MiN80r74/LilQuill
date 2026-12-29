// One shared set of thresholds for the garden, field guide and session rewards.
// Stored journals keep the underlying sessions. No unlock counters to migrate.
export const SPECIES = [
  ['lavender', 'Lavender', 'Lavandula angustifolia', 'minutes', 30, '30 minutes of editing, planning or research'],
  ['forget', 'Forget-me-not', 'Myosotis sylvatica', 'Writing', 10000, 'Write 10,000 words'],
  ['poppy', 'California poppy', 'Eschscholzia californica', 'books', 1, 'Finish a manuscript'],
  ['dogrose', 'Wild rose', 'Rosa canina', 'Writing', 1, 'Record your first writing session'],
  ['cornflower', 'Cornflower', 'Centaurea cyanus', 'Editing', 1, 'Record your first editing session'],
  ['calendula', 'Calendula', 'Calendula officinalis', 'Planning', 1, 'Record your first planning session'],
  ['violet', 'Sweet violet', 'Viola odorata', 'Research', 1, 'Record your first research session'],
  ['fern', 'Maidenhair fern', 'Adiantum capillus-veneris', 'Research', 600, 'Research for 10 hours'],
  ['cherry', 'Flowering cherry', 'Prunus serrulata', 'Writing', 100000, 'Write 100,000 words']
].map(([image, name, latin, metric, at, need]) => ({image, name, latin, metric, at, need}));

export const VISITORS = [
  ['bee', 'Bumblebee', 'sessions', 1, 'Record your first session'],
  ['ladybird', 'Seven-spot ladybird', 'Planning', 60, 'Plan for one hour'],
  ['firefly', 'Firefly', 'Research', 30, 'Research for 30 minutes', 'evening'],
  ['moth', 'Luna moth', 'Research', 300, 'Research for five hours', 'evening'],
  ['blue', 'Common blue', 'Editing', 2400, 'Edit for 40 hours'],
  ['robin', 'Nesting robin', 'books', 1, 'Finish a manuscript'],
  ['goldfinch', 'Goldfinch', 'books', 3, 'Finish three manuscripts'],
  ['honeybee', 'Honeybee colony', 'sessions', 100, 'Record 100 sessions', 'secret'],
  ['hummingbird', 'Ruby-throated hummingbird', 'Writing', 50000, 'Write 50,000 words', 'secret']
].map(([image, name, metric, at, need, kind]) => ({image, name, metric, at, need, kind}));

// Keep old receipts and bound books valid. Retired items have no cost,
// cannot be selected and are left out of new illustrations.
const retired = new Map([['heirloom','palette'], ['autumn','palette'], ['water','setting'], ['woodland','setting']]);
const groupOf = id => itemFor(id)?.group ?? retired.get(id);

export const GOAL_FLOWERS = [
  ['daisy', 'English daisy'], ['foxglove', 'Foxglove'], ['harebell', 'Harebell'],
  ['strawberry', 'Wild strawberry'], ['lace', 'Queen Anne’s lace'], ['buttercup', 'Buttercup'],
  ['primrose', 'Evening primrose'], ['clover', 'Red clover'], ['delphinium', 'Delphinium'],
  ['snowdrop', 'Snowdrop']
].map(([image, name]) => ({image, name}));

export const goalFlower = index => GOAL_FLOWERS[index % GOAL_FLOWERS.length];

export const CATALOG = [
  ['seed', 'himalayan', 'Himalayan blue poppy', 80, 'Cool blue petals with golden centres.'],
  ['seed', 'lily', 'Lily of the valley', 120, 'White bells among sweeping green leaves.'],
  ['seed', 'hearts', 'Bleeding heart', 160, 'A branch of arching pink hearts.'],
  ['cover', 'indigo', 'Midnight blue', 75, 'A cornflower on indigo cloth.'],
  ['cover', 'claret', 'Cherry orchard', 125, 'Blossoms on burgundy cloth.']
].map(([group, id, name, cost, description]) => ({group, id, name, cost, description}));

export const itemFor = id => CATALOG.find(item => item.id === id);

function validChoices(choices) {
  return choices && typeof choices === 'object' && !Array.isArray(choices)
    && Object.entries(choices).every(([group, id]) => groupOf(id) === group);
}

export function validKit(kit) {
  return kit && Array.isArray(kit.owned) && new Set(kit.owned).size === kit.owned.length
    && kit.owned.every(groupOf) && validChoices(kit.choices)
    && Object.values(kit.choices).every(id => kit.owned.includes(id));
}

export function adjustKit(state, id, balance) {
  const item = itemFor(id);
  if (!item) throw Error('Unknown garden item');
  const kit = state.gardenKit ?? {owned:[], choices:{}};
  if (!kit.owned.includes(id)) {
    if (balance < item.cost) throw Error('You need more leaves for this item.');
    kit.owned.push(id);
  }
  if (kit.choices[item.group] === id) delete kit.choices[item.group];
  else kit.choices[item.group] = id;
  state.gardenKit = kit;
}

// Small, versioned records freeze the garden at binding time. No imagery,
// manuscript text or references to mutable selections are stored in books.
export function gardenPrint(all, books, choices = {}, night = false, goals = 0) {
  const {Writing, Editing, Planning, Research, sessions} = all;
  return {version:1, Writing, Editing, Planning, Research, sessions, books,
    choices:Object.fromEntries(Object.entries(choices).filter(([,id]) => itemFor(id))),
    night:Boolean(night), goals};
}

export function validPrint(print) {
  return print && print.version === 1 && validChoices(print.choices) && typeof print.night === 'boolean'
    && (print.goals === undefined || (Number.isSafeInteger(print.goals) && print.goals >= 0))
    && ['Writing','Editing','Planning','Research','sessions','books']
      .every(key => Number.isSafeInteger(print[key]) && print[key] >= 0);
}

export function discoveries(print) {
  const values = {...print, minutes:print.Editing + print.Planning + print.Research};
  const unlock = item => ({...item, value:values[item.metric], earned:values[item.metric] >= item.at});
  const specimens = SPECIES.map(unlock);
  const visitors = VISITORS.map(unlock);
  const next = visitors.filter(v => !v.earned && v.kind !== 'secret')
    .sort((a,b) => b.value / b.at - a.value / a.at)[0];
  return {specimens, visitors, next};
}
