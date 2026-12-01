// Sunglow Acres — the garden simulation: beds, crops, water, pests, shop, quests.
// Pure rules: no canvas, no audio here, so the self-test and the shot stager drive
// exactly the same code the player does.
import {
  CROPS, CROP_KEYS, DAYS_PER_SEASON, DAY_SECONDS, ECONOMY, FIELD, PLAYER,
  QUESTS, QUEST_REWARD, SEASONS, SLUG_SPEED, STAGE_COUNT, TOTAL_DAYS,
} from './config.js';
import { chance, makeRng, pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_QUEST = 2;

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function bedRect(index) {
  const col = index % FIELD.cols;
  const row = Math.floor(index / FIELD.cols);
  return {
    x: FIELD.x + col * (FIELD.cell + FIELD.gap),
    y: FIELD.y + row * (FIELD.cell + FIELD.gap),
    w: FIELD.cell, h: FIELD.cell,
  };
}

export function bedAt(x, y) {
  for (let i = 0; i < FIELD.cols * FIELD.rows; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function pondRect() {
  return { x: 1080, y: 470, w: 150, h: 110 };
}

export function stallRect() {
  return { x: 1080, y: 120, w: 150, h: 90 };
}

function emptyBed() {
  return { crop: null, stage: 0, watered: false, weed: false };
}

export function newState(seed) {
  const state = {
    seed,
    rng: makeRng(seed),
    day: 1,
    dayTime: 0,
    weather: 'sun',
    beds: Array.from({ length: FIELD.cols * FIELD.rows }, emptyBed),
    player: { x: 640, y: 600, dir: 1 },
    tank: ECONOMY.tankMax,
    coins: ECONOMY.startCoins,
    earned: 0,
    seeds: { ...ECONOMY.startSeeds },
    harvest: { sunberry: 0, mooncarrot: 0, starmelon: 0 },
    score: 0,
    slugs: [],
    crow: null,
    toasts: [],
    stats: { watered: 0, harvested: 0, weedsPulled: 0, slugsShooed: 0, crowsScared: 0, planted: 0 },
    quests: QUESTS.map((q) => ({ ...q, progress: 0, done: false })),
    over: false,
    won: false,
    best: 0,
    log: [],
  };
  rollWeather(state);
  return state;
}

function toast(state, text) {
  state.toasts.push({ text, t: 4 });
  if (state.toasts.length > 3) state.toasts.shift();
}

function rollWeather(state) {
  state.weather = chance(state.rng, ECONOMY.rainChance) ? 'rain' : (chance(state.rng, 0.4) ? 'cloud' : 'sun');
  if (state.weather === 'rain') {
    for (const bed of state.beds) if (bed.crop) bed.watered = true;
  }
}

function questProgress(state, kind, amount) {
  let fired = false;
  for (const q of state.quests) {
    if (q.done || q.kind !== kind) continue;
    q.progress = Math.min(q.target, q.progress + amount);
    if (q.progress >= q.target) {
      q.done = true;
      state.coins += QUEST_REWARD;
      state.earned += QUEST_REWARD;
      state.score += 50;
      toast(state, `Quest complete: ${q.text} (+${QUEST_REWARD} coins)`);
      fired = true;
    }
  }
  return fired;
}

export function plant(state, index, cropKey) {
  const bed = state.beds[index];
  if (!bed || bed.crop || !CROPS[cropKey]) return false;
  if ((state.seeds[cropKey] ?? 0) <= 0) return false;
  state.seeds[cropKey] -= 1;
  bed.crop = cropKey;
  bed.stage = 1;
  bed.watered = false;
  state.stats.planted += 1;
  return true;
}

export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.crop || bed.watered || state.tank <= 0) return false;
  state.tank -= 1;
  bed.watered = true;
  state.stats.watered += 1;
  questProgress(state, 'water', 1);
  return true;
}

export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.crop || bed.stage < STAGE_COUNT) return false;
  state.harvest[bed.crop] += 1;
  state.stats.harvested += 1;
  state.score += 10;
  questProgress(state, 'harvest', 1);
  if (bed.crop === 'starmelon') questProgress(state, 'starmelon', 1);
  state.beds[index] = emptyBed();
  return true;
}

export function pullWeed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.weed) return false;
  bed.weed = false;
  state.stats.weedsPulled += 1;
  questProgress(state, 'weeds', 1);
  return true;
}

export function buySeed(state, cropKey) {
  const crop = CROPS[cropKey];
  if (!crop || state.coins < crop.seedCost) return false;
  state.coins -= crop.seedCost;
  state.seeds[cropKey] = (state.seeds[cropKey] ?? 0) + 1;
  return true;
}

export function sellAll(state) {
  let total = 0;
  for (const key of CROP_KEYS) {
    total += state.harvest[key] * CROPS[key].sell;
    state.harvest[key] = 0;
  }
  if (total <= 0) return 0;
  state.coins += total;
  state.earned += total;
  state.score += total;
  questProgress(state, 'coins', total);
  toast(state, `Sold the harvest for ${total} coins`);
  return total;
}

export function refillTank(state) {
  if (state.tank >= ECONOMY.tankMax) return false;
  state.tank = ECONOMY.tankMax;
  toast(state, 'Watering can refilled at the pond');
  return true;
}

export function shooSlug(state, index) {
  if (index < 0 || index >= state.slugs.length) return false;
  state.slugs.splice(index, 1);
  state.stats.slugsShooed += 1;
  state.score += 2;
  return true;
}

export function scareCrow(state) {
  if (!state.crow) return false;
  state.crow = null;
  state.stats.crowsScared += 1;
  state.score += 5;
  toast(state, 'Crow scared off!');
  return true;
}

function spawnPests(state) {
  if (state.day >= ECONOMY.slugFirstDay && chance(state.rng, ECONOMY.slugChancePerDay)) {
    const planted = state.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const target = pick(state.rng, planted);
      const r = bedRect(target);
      state.slugs.push({
        x: state.rng() < 0.5 ? 40 : 1240, y: r.y + r.h / 2,
        bed: target, nibbles: 0, nibbleTimer: 0,
      });
    }
  }
  if (!state.crow && chance(state.rng, ECONOMY.crowChancePerDay)) {
    const ripe = state.beds.map((b, i) => (b.crop && b.stage >= STAGE_COUNT ? i : -1)).filter((i) => i >= 0);
    if (ripe.length > 0) {
      const target = pick(state.rng, ripe);
      const r = bedRect(target);
      state.crow = { x: 1240, y: 60, bed: target, hover: 0, pecked: false };
    }
  }
  if (chance(state.rng, ECONOMY.weedChancePerDay)) {
    const free = state.beds.map((b, i) => (!b.weed ? i : -1)).filter((i) => i >= 0);
    if (free.length > 0) state.beds[pick(state.rng, free)].weed = true;
  }
}

function growCrops(state) {
  const season = seasonOf(state.day);
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    if (bed.weed) { bed.watered = false; continue; }
    if (!bed.watered) continue;
    let gain = 1;
    if (CROPS[bed.crop].favSeason === season) gain = 2;
    bed.stage = Math.min(STAGE_COUNT, bed.stage + gain);
    bed.watered = false;
  }
}

function endDay(state) {
  growCrops(state);
  state.day += 1;
  state.dayTime = 0;
  questProgress(state, 'day', 1);
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.quests.every((q) => q.done);
    state.score += state.coins;
    return EVENT_OVER;
  }
  rollWeather(state);
  spawnPests(state);
  return EVENT_NONE;
}

function stepSlugs(state, dt) {
  for (let i = state.slugs.length - 1; i >= 0; i -= 1) {
    const slug = state.slugs[i];
    const r = bedRect(slug.bed);
    const tx = r.x + r.w / 2;
    const ty = r.y + r.h / 2;
    const dx = tx - slug.x;
    const dy = ty - slug.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      slug.nibbleTimer += dt;
      if (slug.nibbleTimer >= 4) {
        slug.nibbleTimer = 0;
        slug.nibbles += 1;
        const bed = state.beds[slug.bed];
        if (bed.crop && bed.stage > 1) bed.stage -= 1;
        toast(state, 'A slug nibbled a crop!');
        if (slug.nibbles >= 3) state.slugs.splice(i, 1);
      }
    } else {
      slug.x += (dx / dist) * SLUG_SPEED * dt;
      slug.y += (dy / dist) * SLUG_SPEED * dt;
    }
  }
}

function stepCrow(state, dt) {
  if (!state.crow) return;
  const crow = state.crow;
  const r = bedRect(crow.bed);
  const tx = r.x + r.w / 2;
  const ty = r.y + 20;
  const dx = tx - crow.x;
  const dy = ty - crow.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 12) {
    crow.x += (dx / dist) * 160 * dt;
    crow.y += (dy / dist) * 160 * dt;
  } else {
    crow.hover += dt;
    if (crow.hover >= 3 && !crow.pecked) {
      crow.pecked = true;
      const bed = state.beds[crow.bed];
      if (bed.crop && bed.stage >= STAGE_COUNT) bed.stage = STAGE_COUNT - 1;
      toast(state, 'A crow pecked a ripe crop!');
      state.crow = null;
    }
  }
}

// Advance the world by dt seconds. `move` is {x, y} in -1..1, `act` requests an
// interaction this step (handled by the caller through the action functions).
export function step(state, dt, move) {
  if (state.over) return EVENT_NONE;
  const px = state.player.x + (move?.x ?? 0) * PLAYER.speed * dt;
  const py = state.player.y + (move?.y ?? 0) * PLAYER.speed * dt;
  state.player.x = Math.max(30, Math.min(1250, px));
  state.player.y = Math.max(100, Math.min(690, py));
  if (move?.x) state.player.dir = move.x > 0 ? 1 : -1;

  state.dayTime += dt;
  for (const t of state.toasts) t.t -= dt;
  state.toasts = state.toasts.filter((t) => t.t > 0);

  stepSlugs(state, dt);
  stepCrow(state, dt);

  if (state.dayTime >= DAY_SECONDS) return endDay(state);
  return EVENT_NONE;
}

export function questsDone(state) {
  return state.quests.filter((q) => q.done).length;
}

export function reset(state, seed) {
  const fresh = newState(seed ?? state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}
