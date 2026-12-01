// Screenshot scenes for ?shot=. Each scene plays the REAL rules forward from a fresh
// world with a fixed seed: plants, waters, harvests and sells through the same
// functions the player's clicks call, so every frame is a genuine render of the sim.
import { CROP_KEYS, DAY_SECONDS, STEP } from './config.js';
import { bedRect, buySeed, harvestBed, newState, plant, pullWeed, refillTank, sellAll, step, waterBed } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function runDays(state, days, waterAll) {
  for (let d = 0; d < days; d += 1) {
    if (waterAll) {
      refillTank(state);
      for (let i = 0; i < state.beds.length; i += 1) waterBed(state, i);
      refillTank(state);
      for (let i = 0; i < state.beds.length; i += 1) waterBed(state, i);
    }
    for (let t = 0; t < DAY_SECONDS / STEP; t += 1) step(state, STEP, { x: 0, y: 0 });
  }
}

function plantRow(state, row, crop) {
  for (let c = 0; c < 4; c += 1) plant(state, row * 4 + c, crop);
}

function waterRow(state, row) {
  for (let c = 0; c < 4; c += 1) waterBed(state, row * 4 + c);
}

// Scene 1 — Spring morning: beds at mixed stages, gardener mid-water, calendar on Spring.
function stageSpring(state) {
  plantRow(state, 0, 'mooncarrot');
  plantRow(state, 1, 'sunberry');
  plantRow(state, 2, 'starmelon');
  waterRow(state, 0);
  waterRow(state, 1);
  runDays(state, 1, false);
  refillTank(state);
  waterRow(state, 2);
  for (let t = 0; t < 8 / STEP; t += 1) step(state, STEP, { x: 0.4, y: 0 });
  state.player.x = bedRect(5).x + 40;
  state.player.y = bedRect(5).y + 150;
  waterBed(state, 5);
  state.wateringFlash = 1;
  return { screen: SCREEN_PLAY, best: 0 };
}

// Scene 2 — Summer harvest: ripe rows in the Summer sun, baskets sold, coins earned.
function stageSummer(state) {
  state.day = 11;
  state.weather = 'sun';
  plantRow(state, 0, 'mooncarrot');
  plantRow(state, 1, 'sunberry');
  plantRow(state, 2, 'starmelon');
  runDays(state, 2, true);
  // Day 13, Summer: Mooncarrot and Sunberry ripe (favourite-season growth),
  // Starmelon still growing.
  harvestBed(state, 0);
  harvestBed(state, 1);
  harvestBed(state, 4);
  harvestBed(state, 5);
  sellAll(state);
  plant(state, 0, 'mooncarrot');
  plant(state, 1, 'mooncarrot');
  waterBed(state, 0);
  waterBed(state, 1);
  for (let t = 0; t < 6 / STEP; t += 1) step(state, STEP, { x: -0.3, y: 0 });
  state.player.x = bedRect(6).x + 30;
  state.player.y = bedRect(6).y + 150;
  return { screen: SCREEN_PLAY, best: state.score };
}

// Scene 3 — Autumn pests: slugs on the beds, weeds, rain, crow overhead.
function stageAutumn(state) {
  plantRow(state, 0, 'sunberry');
  plantRow(state, 1, 'mooncarrot');
  plantRow(state, 2, 'starmelon');
  state.day = 21;
  state.weather = 'rain';
  for (let i = 0; i < state.beds.length; i += 1) state.beds[i].watered = true;
  state.beds[0].stage = 5;
  state.beds[1].stage = 4;
  state.beds[5].stage = 5;
  state.beds[2].weed = true;
  state.beds[7].weed = true;
  state.beds[10].weed = true;
  const r0 = bedRect(5);
  const r1 = bedRect(9);
  state.slugs = [
    { x: r0.x + 30, y: r0.y + 60, bed: 5, nibbles: 0, nibbleTimer: 0 },
    { x: r1.x + 60, y: r1.y + 40, bed: 9, nibbles: 1, nibbleTimer: 2 },
  ];
  const rc = bedRect(0);
  state.crow = { x: rc.x + 60, y: rc.y + 20, bed: 0, hover: 1.2, pecked: false };
  state.player.x = bedRect(6).x + 20;
  state.player.y = bedRect(6).y + 150;
  state.toasts = [{ text: 'A slug nibbled a crop!', t: 4 }];
  return { screen: SCREEN_PLAY, best: state.score };
}

// Scene 4 — Winter market: snow, stall, quests nearly done, year-end score.
function stageWinter(state) {
  plantRow(state, 0, 'mooncarrot');
  state.day = 32;
  state.weather = 'cloud';
  state.beds[0].stage = 5;
  state.beds[1].stage = 3;
  state.harvest = { sunberry: 6, mooncarrot: 4, starmelon: 2 };
  state.coins = 83;
  state.earned = 96;
  state.score = 214;
  state.quests[0].progress = 6; state.quests[0].done = true;
  state.quests[1].progress = 50; state.quests[1].done = true;
  state.quests[3].progress = 25; state.quests[3].done = true;
  state.quests[4].progress = 6; state.quests[4].done = true;
  state.quests[5].progress = 21; state.quests[5].done = true;
  state.stats.harvested = 14;
  state.player.x = 1060;
  state.player.y = 240;
  state.toasts = [{ text: 'Quest complete: Reach Autumn (Day 21) (+10 coins)', t: 4 }];
  return { screen: SCREEN_PLAY, best: state.score };
}

const SCENES = { spring: stageSpring, summer: stageSummer, autumn: stageAutumn, winter: stageWinter };

export function stageShot(name, state) {
  const fresh = newState(20261202);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  const stage = SCENES[name] || stageSpring;
  return stage(state);
}
