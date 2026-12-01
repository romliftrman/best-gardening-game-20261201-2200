// Sunglow Acres — entry point: game loop, screens, click actions, self-test.
// ?shot=<spring|summer|autumn|winter> stages a screenshot scene and renders one frame.
// ?selftest=1 runs the rule checks and writes PASS/FAIL into the page.
import { CANVAS, CROP_KEYS, DAY_SECONDS, STEP } from './config.js';
import { createInput, moveVector, pressed } from './input.js';
import { createAudio } from './audio.js';
import {
  EVENT_OVER, bedAt, buySeed, harvestBed, newState, plant, pondRect, pullWeed,
  refillTank, scareCrow, sellAll, shooSlug, stallRect, step, waterBed,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);

const state = newState(20261202);
state.best = Number(window.localStorage.getItem('sunglow-best') || 0);
let screen = SCREEN_TITLE;
let selected = 'sunberry';
let hover = -1;
let time = 0;
let last = performance.now();
let paused = false;

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function shopIndexAt(x, y) {
  if (y < 670 || y > 710) return -1;
  const i = Math.floor((x - 16) / 224);
  return i >= 0 && i < 3 ? i : -1;
}

function handleClick() {
  const { x, y } = input.mouse;
  audio.unlock();
  if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; return; }
  if (screen === SCREEN_OVER) return;
  // shop buttons
  const shop = shopIndexAt(x, y);
  if (shop >= 0) {
    const key = CROP_KEYS[shop];
    if (buySeed(state, key)) { selected = key; audio.coin(); }
    else audio.error();
    return;
  }
  // pond refills the can
  if (inRect(x, y, pondRect())) { if (refillTank(state)) audio.water(); return; }
  // market stall sells
  if (inRect(x, y, stallRect())) { if (sellAll(state) > 0) audio.coin(); else audio.error(); return; }
  // crow first (it flies above beds)
  if (state.crow && Math.hypot(x - state.crow.x, y - state.crow.y) < 30) {
    if (scareCrow(state)) audio.crow();
    return;
  }
  // slugs next
  for (let i = 0; i < state.slugs.length; i += 1) {
    if (Math.hypot(x - state.slugs[i].x, y - state.slugs[i].y) < 26) {
      if (shooSlug(state, i)) audio.slug();
      return;
    }
  }
  // beds
  const bed = bedAt(x, y);
  if (bed >= 0) {
    const b = state.beds[bed];
    if (b.weed && pullWeed(state, bed)) { audio.weed(); return; }
    if (!b.crop) {
      if (plant(state, bed, selected)) audio.plant();
      else audio.error();
      return;
    }
    if (b.stage >= 5) {
      if (harvestBed(state, bed)) audio.harvest();
      return;
    }
    if (!b.watered) {
      if (waterBed(state, bed)) { state.wateringFlash = 0.25; audio.water(); }
      else audio.error();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (state.wateringFlash > 0) state.wateringFlash -= dt;
  hover = bedAt(input.mouse.x, input.mouse.y);

  if (pressed(input, 'm')) { const m = audio.toggleMute(); document.getElementById('status').textContent = m ? 'Muted' : 'Sound on'; }
  if (pressed(input, 'p') && screen === SCREEN_PLAY) paused = !paused;
  if (pressed(input, 'r') && screen === SCREEN_OVER) {
    const best = state.best;
    const fresh = newState((Math.random() * 1e9) | 0);
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    state.best = Math.max(best, state.score);
    screen = SCREEN_TITLE;
  }
  if (pressed(input, '1')) selected = 'sunberry';
  if (pressed(input, '2')) selected = 'mooncarrot';
  if (pressed(input, '3')) selected = 'starmelon';
  if (pressed(input, 's') && screen === SCREEN_PLAY) { if (sellAll(state) > 0) audio.coin(); }

  if (input.consumeClick()) handleClick();

  if (screen === SCREEN_PLAY && !paused && !state.over) {
    const before = state.day;
    const ev = step(state, dt, moveVector(input));
    if (state.day !== before) audio.day();
    if (ev & EVENT_OVER) {
      screen = SCREEN_OVER;
      if (state.score > state.best) {
        state.best = state.score;
        window.localStorage.setItem('sunglow-best', String(state.best));
      }
      if (state.won) audio.quest();
    }
  }
  if (paused && screen === SCREEN_PLAY) {
    draw(ctx, state, screen, hover, selected, time);
    ctx.fillStyle = 'rgba(15,30,12,0.6)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to continue', CANVAS.width / 2, CANVAS.height / 2);
  } else {
    draw(ctx, state, screen, hover, selected, time);
  }
  document.getElementById('status').textContent =
    screen === SCREEN_TITLE ? 'Sunglow Acres: click to start'
    : screen === SCREEN_OVER ? `Year over. Score ${state.score}. Press R to play again.`
    : `Day ${state.day} of 40 — ${state.coins} coins, ${state.score} points, ${state.quests.filter((q) => q.done).length} of 6 quests done`;
  requestAnimationFrame(frame);
}

// ---- self-test: ?selftest=1 runs the rules headlessly and reports into the DOM ----
function selftest() {
  const results = [];
  const check = (name, ok) => results.push([name, !!ok]);
  const s = newState(7);
  check('12 beds start empty', s.beds.length === 12 && s.beds.every((b) => !b.crop));
  check('starts with 12 coins', s.coins === 12);
  check('starts with seeds', s.seeds.sunberry === 3 && s.seeds.mooncarrot === 4 && s.seeds.starmelon === 1);
  check('plant consumes a seed', plant(s, 0, 'sunberry') && s.seeds.sunberry === 2 && s.beds[0].stage === 1);
  check('cannot plant on a planted bed', !plant(s, 0, 'mooncarrot'));
  check('water needs a crop and tank', waterBed(s, 0) && s.tank === 9 && s.beds[0].watered);
  check('no double water same day', !waterBed(s, 0));
  check('cannot harvest unripe', !harvestBed(s, 0));
  check('crop ripens after watered days', (() => {
    for (let d = 0; d < 4; d += 1) {
      s.slugs.length = 0;
      for (const b of s.beds) b.weed = false;
      for (let i = 0; i < 12; i += 1) waterBed(s, i);
      for (let t = 0; t < DAY_SECONDS / STEP; t += 1) step(s, STEP, { x: 0, y: 0 });
    }
    return s.beds[0].stage >= 5;
  })());
  check('harvest banks produce', harvestBed(s, 0) && s.harvest.sunberry === 1 && s.stats.harvested === 1);
  check('sell pays 8 coins a Sunberry', sellAll(s) === 8 && s.coins === 20);
  check('buy seed costs coins', buySeed(s, 'mooncarrot') && s.coins === 19 && s.seeds.mooncarrot === 5);
  check('weed pulls and counts', (() => { s.beds[3].weed = true; return pullWeed(s, 3) && !s.beds[3].weed; })());
  check('slug shoo scores', (() => { s.slugs.length = 0; s.slugs.push({ x: 100, y: 100, bed: 0, nibbles: 0, nibbleTimer: 0 }); return shooSlug(s, 0) && s.slugs.length === 0; })());
  check('refill restores tank', (() => { s.tank = 2; return refillTank(s) && s.tank === 10; })());
  check('year ends after day 40', (() => {
    const t = newState(9);
    for (let d = 0; d < 40; d += 1) for (let t2 = 0; t2 < DAY_SECONDS / STEP; t2 += 1) step(t, STEP, { x: 0, y: 0 });
    return t.over && t.day === 41;
  })());
  check('quest completes and pays', (() => {
    const t = newState(11);
    t.seeds.mooncarrot = 6;
    for (let i = 0; i < 6; i += 1) { plant(t, i, 'mooncarrot'); waterBed(t, i); }
    for (let d = 0; d < 2; d += 1) {
      t.slugs.length = 0;
      for (const b of t.beds) b.weed = false;
      refillTank(t);
      for (let i = 0; i < 6; i += 1) waterBed(t, i);
      for (let t2 = 0; t2 < DAY_SECONDS / STEP; t2 += 1) step(t, STEP, { x: 0, y: 0 });
    }
    for (let i = 0; i < 6; i += 1) harvestBed(t, i);
    return t.quests.find((q) => q.id === 'harvest6').done;
  })());
  const passed = results.filter(([, ok]) => ok).length;
  const el = document.getElementById('selftest-result');
  el.textContent = `SELFTEST ${passed}/${results.length} ` + results.map(([n, ok]) => `${ok ? 'PASS' : 'FAIL'}:${n}`).join(' | ');
  document.title = passed === results.length ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  return passed === results.length;
}

if (params.get('selftest') === '1') {
  const ok = selftest();
  draw(ctx, state, SCREEN_PLAY, -1, selected, 0);
  if (!ok) throw new Error('selftest failed');
} else if (params.has('shot')) {
  const staged = stageShot(params.get('shot'), state);
  screen = staged.screen;
  state.best = staged.best;
  draw(ctx, state, screen, -1, selected, 0.6);
  document.title = `SHOT ${params.get('shot')}`;
} else {
  requestAnimationFrame(frame);
}
