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
  ['hummingbird', 'Ruby-throated hummingbird', 'Writing', 50000, 'Write 50,000 words', 'secret'],
  ['snail', 'Garden snail', 'sessions', 5, 'Record five sessions'],
  ['brimstone', 'Brimstone', 'Editing', 120, 'Edit for two hours'],
  ['dragonfly', 'Emperor dragonfly', 'Research', 180, 'Research for three hours'],
  ['wren', 'Eurasian wren', 'Planning', 300, 'Plan for five hours'],
  ['mouse', 'Wood mouse', 'sessions', 25, 'Record 25 sessions'],
  ['admiral', 'Red admiral', 'Writing', 25000, 'Write 25,000 words'],
  ['bluetit', 'Blue tit', 'Planning', 900, 'Plan for 15 hours'],
  ['hedgehog', 'Hedgehog', 'Editing', 4500, 'Edit for 75 hours'],
  ['owl', 'Tawny owl', 'Research', 1200, 'Research for 20 hours', 'evening']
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

// Each position has a second species with the same growing habit. Old
// records lack the alternate flag and keep the plant they actually earned.
const alternates = [
  ['anemone', 'Wood anemone'], ['lupin', 'Lupin'], ['gentian', 'Trumpet gentian'],
  ['cranberry', 'Cranberry'], ['cosmos', 'White cosmos'], ['cowslip', 'Cowslip'],
  ['salvia', 'Scarlet sage'], ['thrift', 'Sea thrift'], ['hollyhock', 'Hollyhock'],
  ['crocus', 'Crocus']
].map(([image, name]) => ({image, name}));

const flowerNames = new Map([...GOAL_FLOWERS, ...alternates].map(f => [f.image, f.name]));
export const goalFlowerName = image => flowerNames.get(image);

export function nextAlternate(records) {
  const previous = records.at(-GOAL_FLOWERS.length);
  return !!previous && !previous.alternate;
}

export function goalFlower(records, i = records.length) {
  const alternate = i === records.length ? nextAlternate(records) : records[i].alternate;
  return (alternate ? alternates : GOAL_FLOWERS)[i % GOAL_FLOWERS.length];
}

export const CATALOG = [
  ['seed', 'himalayan', 'Himalayan blue poppy', 80, 'Cool blue petals with golden centres.'],
  ['seed', 'lily', 'Lily of the valley', 120, 'White bells among sweeping green leaves.'],
  ['seed', 'hearts', 'Bleeding heart', 160, 'A branch of arching pink hearts.'],
  ['cover', 'indigo', 'Midnight blue', 75, 'A cornflower on indigo cloth.'],
  ['cover', 'claret', 'Cherry orchard', 125, 'Blossoms on burgundy cloth.'],
  ['seed', 'peony', 'Garden peony', 180, 'Ruffled pink petals and a tightly furled bud.'],
  ['seed', 'iris', 'Bearded iris', 200, 'Velvet purple petals with a flash of gold.'],
  ['seed', 'scarlet', 'Oriental poppy', 220, 'Scarlet petals around dark centres.'],
  ['seed', 'sunflower', 'Sunflower', 240, 'A golden flower above broad green leaves.'],
  ['seed', 'hellebore', 'Hellebore', 260, 'Ivory flowers and glossy, deeply divided leaves.'],
  ['seed', 'tiger', 'Tiger lily', 280, 'Speckled orange petals that curl back from the stamens.'],
  ['seed', 'columbine', 'Wild columbine', 600, 'Scarlet stars with pale centres.', 'swallowtail', 'Tiger swallowtail'],
  ['seed', 'echinacea', 'Purple coneflower', 1000, 'A skirt of pink petals beneath a copper dome.', 'monarch', 'Monarch'],
  ['seed', 'larkspur', 'Blue larkspur', 1500, 'A spire of deep blue blossoms.', 'orangetip', 'Orange-tip'],
  ['seed', 'moonflower', 'Moonflower', 2100, 'Ivory trumpets among heart-shaped leaves.', 'moonmoth', 'Chinese moon moth'],
  ['seed', 'dahlia', 'Apricot dahlia', 2700, 'Tightly folded petals in shades of apricot.', 'peacock', 'Peacock butterfly'],
  ['seed', 'orchid', 'Cattleya orchid', 3600, 'Ruffled magenta blooms with golden throats.', 'morpho', 'Blue morpho']
].map(([group, id, name, cost, description, image, visitor]) => ({
  group, id, name, cost, description, companion:image && {image, name:visitor}
}));

export const itemFor = id => CATALOG.find(item => item.id === id);
// Keep the original slot name so existing gardens and bound books need no migration.
export const SEED_SLOTS = ['seed', 'seed2', 'seed3'];
export const planted = choices => SEED_SLOTS.map(key => choices[key]).filter(Boolean);
export const ownedSeeds = kit => kit.owned.filter(id => itemFor(id)?.group === 'seed');
export const COMPANION_SESSIONS = 3;

export function companions(kit, sessions) {
  return Object.entries(kit?.sown ?? {}).map(([id, start]) => {
    const item = itemFor(id);
    const at = start + COMPANION_SESSIONS;
    return {...item.companion, id, kind:'heirloom', metric:'sessions', at,
      earned:sessions >= at, remaining:Math.max(0, at - sessions),
      need:`${COMPANION_SESSIONS} sessions after bringing home the ${item.name}.`};
  });
}

function validChoices(choices) {
  return choices && typeof choices === 'object' && !Array.isArray(choices)
    && new Set(Object.values(choices)).size === Object.keys(choices).length
    && Object.entries(choices).every(([key, id]) => groupOf(id) === (SEED_SLOTS.includes(key) ? 'seed' : key));
}

export function validKit(kit, sessions) {
  if (!kit || !Array.isArray(kit.owned) || new Set(kit.owned).size !== kit.owned.length
    || !kit.owned.every(groupOf) || !validChoices(kit.choices)
    || !Object.values(kit.choices).every(id => kit.owned.includes(id))) return false;
  const {sown = {}, rotate = false} = kit;
  const pairs = kit.owned.filter(id => itemFor(id)?.companion);
  return typeof rotate === 'boolean' && (!rotate || canRotate(kit))
    && sown && typeof sown === 'object' && !Array.isArray(sown)
    && Object.keys(sown).length === pairs.length
    && pairs.every(id => Number.isSafeInteger(sown[id]) && sown[id] >= 0 && sown[id] <= sessions);
}

export function canRotate(kit) {
  return planted(kit.choices).length === SEED_SLOTS.length && ownedSeeds(kit).length > SEED_SLOTS.length;
}

// Bring in one flower per recorded session, in purchase order. The other
// two stay together. There is no clock and the journal owns every seed.
export function rotateSeeds(kit) {
  if (!kit?.rotate) return;
  const current = planted(kit.choices);
  const seeds = ownedSeeds(kit);
  const start = seeds.indexOf(current.at(-1)) + 1;
  const next = [...seeds.slice(start), ...seeds.slice(0,start)].find(id => !current.includes(id));
  current.shift();
  current.push(next);
  SEED_SLOTS.forEach((key, i) => kit.choices[key] = current[i]);
}

// Preview and purchase use the same placement rules. A full border needs
// a specific replacement, never an implicit eviction in the save path.
export function proposedChoices(previous, item, replace) {
  const choices = {...previous};
  const active = Object.keys(choices).find(key => choices[key] === item.id);
  if (active) delete choices[active];
  else if (item.group === 'cover') choices.cover = item.id;
  else {
    const slot = SEED_SLOTS.find(key => !choices[key]) ?? SEED_SLOTS.find(key => choices[key] === replace);
    if (!slot) throw Error('Choose a flower to put away.');
    choices[slot] = item.id;
  }
  return choices;
}

export function adjustKit(state, id, balance, replace) {
  const item = itemFor(id);
  if (!item) throw Error('Unknown garden item');
  const kit = state.gardenKit ?? {owned:[], choices:{}};
  const choices = proposedChoices(kit.choices, item, replace);
  if (!kit.owned.includes(id)) {
    if (balance < item.cost) throw Error('You need more leaves for this item.');
    kit.owned.push(id);
    if (item.companion) (kit.sown ??= {})[id] = state.logs.length;
  }
  kit.choices = choices;
  if (!canRotate(kit)) delete kit.rotate;
  state.gardenKit = kit;
}

// One visitor per part of the garden. A fresh discovery gets the first
// turn, then the session count rotates the others without a clock or streak.
const ground = ['snail','wren','mouse','bluetit','hedgehog','owl','robin','goldfinch'];
const perches = [
  ['bee','honeybee','hummingbird'],
  ['blue','brimstone','admiral','dragonfly','moth'],
  ground,
  ['ladybird'], ['firefly']
];
const originalVisitors = new Set(['bee','ladybird','firefly','moth','blue','robin','goldfinch','honeybee','hummingbird']);

// Count entries in the order they were saved. Time away, switching projects,
// shopping and backdating never move the garden forwards or backwards.
const seasons = [
  ['Spring','appleblossom','Apple blossom'],
  ['Summer','coreopsis','Coreopsis'],
  ['Autumn','rowan','Rowan berries'],
  ['Winter','wintergreen','Snowdrops and pine']
];
const guests = [
  ['whitepeacock','White peacock','A white peacock paused among the flowers.'],
  ['silverfox','Silver fox','A silver fox settled on the moss.'],
  ['goldenstag','Golden stag','A golden stag rested at the edge of the garden.']
];
const visits = [0,1,0,2,0,1,0,1,0];
const seasonLength = 12;
const guestStep = turn => 6 + (turn * 3 % 5);

export function seasonOf(print) {
  if (print.version !== 3 || !print.sessions) return;
  const n = print.sessions - 1;
  const turn = Math.floor(n / seasonLength);
  const [name, image, plant] = seasons[turn % seasons.length];
  return {name, image, plant, turn, step:n % seasonLength};
}

// One quiet encounter per season, at a varying point. Stagger the guests
// against the four seasons so they keep returning in different settings.
export function encounter(print) {
  const season = seasonOf(print);
  if (!season || season.step !== guestStep(season.turn)) return;
  const [image, name, need] = guests[visits[season.turn % visits.length]];
  return {image, name, need, earned:true, kind:'encounter', metric:'sessions', at:print.sessions};
}

export function sightings(print) {
  const season = seasonOf(print);
  if (!season) return [];
  return guests.filter((_,i) => {
    const first = visits.indexOf(i);
    return season.turn > first || (season.turn === first && season.step >= guestStep(first));
  }).map(([,name]) => name);
}

function inSeason(print) {
  return discoveries(print).visitors.filter(v => v.earned && (v.kind !== 'evening' || print.night));
}

function chooseVisitors(print, last, binding) {
  const eligible = inSeason(print);
  function arrived(v) {
    if (v.metric === 'books') return binding && v.value === v.at;
    if (v.metric === 'sessions') return v.value === v.at;
    return v.metric === last?.type && v.value - last.n < v.at;
  }
  return perches.flatMap(place => {
    const pool = eligible.filter(v => place.includes(v.image));
    if (!pool.length) return [];
    // Binding first, then the highest activity threshold crossed in this
    // session, then a session-count reward. Keep catalogue order irrelevant.
    const newcomers = pool.filter(arrived);
    const newest = newcomers.find(v => v.metric === 'books')
      ?? newcomers.filter(v => v.metric === last?.type).sort((a,b) => b.at - a.at)[0]
      ?? newcomers[0];
    return [(newest ?? pool[print.sessions % pool.length]).image];
  });
}

export function visibleVisitors(print) {
  if (print.version === 1) return inSeason(print).filter(v => originalVisitors.has(v.image));
  const guest = encounter(print);
  return VISITORS.filter(v => print.visiting.includes(v.image) && (!guest || !ground.includes(v.image)));
}

// Build the original plate first. Reconstructed older books use this edition.
export function gardenPrint(all, books, choices = {}, night = false, records = [], last, binding = false) {
  const {Writing, Editing, Planning, Research, sessions} = all;
  const goals = records.length;
  const flowers = GOAL_FLOWERS.slice(0,goals).map(({image}) => image);
  for (let i = Math.max(0, goals - GOAL_FLOWERS.length); i < goals; i++) {
    flowers[i % GOAL_FLOWERS.length] = goalFlower(records, i).image;
  }
  const print = {version:2, Writing, Editing, Planning, Research, sessions, books, flowers,
    choices:Object.fromEntries(Object.entries(choices).filter(([,id]) => itemFor(id))),
    night:Boolean(night), goals};
  print.visiting = chooseVisitors(print, last, binding);
  return print;
}

export function validPrint(print) {
  if (!validChoices(print?.choices) || typeof print.night !== 'boolean') return false;
  if (print.companions !== undefined && (!Array.isArray(print.companions)
    || new Set(print.companions).size !== print.companions.length
    || !print.companions.every(id => itemFor(id)?.companion && planted(print.choices).includes(id)))) return false;
  const counts = ['Writing','Editing','Planning','Research','sessions','books'];
  if (print.goals !== undefined || print.version >= 2) counts.push('goals');
  if (!counts.every(key => Number.isSafeInteger(print[key]) && print[key] >= 0)) return false;
  if (print.version === 1) return true;
  if (![2,3].includes(print.version) || !Array.isArray(print.flowers)
    || print.flowers.length !== Math.min(print.goals, GOAL_FLOWERS.length)
    || !print.flowers.every((key,i) => key === GOAL_FLOWERS[i].image || key === alternates[i].image)
    || !Array.isArray(print.visiting) || print.visiting.length > perches.length) return false;
  const eligible = inSeason(print).map(v => v.image);
  return print.visiting.every(key => eligible.includes(key)) &&
    perches.every(place => print.visiting.filter(key => place.includes(key)).length ===
      Number(eligible.some(key => place.includes(key))));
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
