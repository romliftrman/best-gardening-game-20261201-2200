// Sunglow Acres — all canvas drawing: garden, gardener, HUD, calendar, shop, screens.
// One draw function per thing, so the shot stager and the live game share every pixel.
import {
  CANVAS, CROPS, CROP_KEYS, DAYS_PER_SEASON, DAY_SECONDS, ECONOMY, FIELD,
  QUEST_REWARD, SEASONS, SEASON_COLORS, STAGE_NAMES,
} from './config.js';
import { bedRect, pondRect, seasonOf, stallRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const GRASS = ['#69b455', '#8fbf4d', '#c98a4b', '#cfe3f2'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function outlineText(ctx, s, x, y, size, color, align) {
  ctx.font = `bold ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20,30,15,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawCrop(ctx, cropKey, stage, cx, cy, size) {
  const crop = CROPS[cropKey];
  const s = size / 2;
  if (stage === 1) {
    ctx.fillStyle = crop.seedColor;
    for (const [dx, dy] of [[-8, 4], [6, -2], [0, 8]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s / 14, cy + dy * s / 14, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const stemH = (stage - 1) * 9;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy + 12 - stemH); ctx.stroke();
  ctx.fillStyle = crop.sproutColor;
  const leaves = stage >= 4 ? 4 : stage;
  for (let i = 0; i < leaves; i += 1) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.7;
    const lx = cx + Math.cos(a) * 16;
    const ly = cy + 12 - stemH * 0.6 + Math.sin(a) * 10;
    ctx.beginPath(); ctx.ellipse(lx, ly, 11, 6, a, 0, Math.PI * 2); ctx.fill();
  }
  if (stage >= 5) {
    ctx.fillStyle = crop.ripeColor;
    const fruits = cropKey === 'starmelon' ? [[0, -6, 13]] : [[-9, 2, 6], [8, -2, 6], [0, 8, 6]];
    for (const [dx, dy, r] of fruits) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx + dx - 2, cy + dy - 2, r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.ripeColor;
    }
  }
}

function drawBed(ctx, state, index, hover) {
  const r = bedRect(index);
  const bed = state.beds[index];
  ctx.fillStyle = bed.watered ? '#5a3d24' : '#7a5230';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = bed.watered ? '#4a3018' : '#6b4426';
  for (let row = 0; row < 3; row += 1) {
    ctx.fillRect(r.x + 10, r.y + 16 + row * 40, r.w - 20, 5);
  }
  if (bed.crop) drawCrop(ctx, bed.crop, bed.stage, r.x + r.w / 2, r.y + r.h / 2 + 6, r.w);
  if (bed.weed) {
    ctx.strokeStyle = '#2c7a1e';
    ctx.lineWidth = 3;
    for (const [dx, h] of [[-14, 26], [-4, 34], [8, 28], [16, 22]]) {
      ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 10); ctx.lineTo(r.x + r.w / 2 + dx + 4, r.y + r.h - 10 - h); ctx.stroke();
    }
  }
  if (bed.crop && bed.stage >= 5) {
    ctx.fillStyle = '#ffd21c';
    ctx.beginPath(); ctx.arc(r.x + r.w - 16, r.y + 16, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, '!', r.x + r.w - 16, r.y + 17, 15, '#5a3d00', 'center');
  }
  if (hover === index) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
}

function drawGardener(ctx, state, time) {
  const p = state.player;
  const bob = Math.sin(time * 10) * 2;
  const x = p.x;
  const y = p.y + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, p.y + 26, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x - 7, y + 8); ctx.lineTo(x - 9, y + 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 7, y + 8); ctx.lineTo(x + 9, y + 26); ctx.stroke();
  // body (apron)
  ctx.fillStyle = '#4d8f3f';
  roundRect(ctx, x - 16, y - 12, 32, 26, 10);
  ctx.fill();
  ctx.fillStyle = '#f2e3c6';
  ctx.fillRect(x - 16, y - 2, 32, 8);
  // head + straw hat
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 22, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath(); ctx.ellipse(x, y - 30, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 11, y - 40, 22, 11);
  // watering can in hand, always visible
  const cx = x + p.dir * 24;
  ctx.fillStyle = '#7fa8c9';
  roundRect(ctx, cx - 9, y - 6, 18, 14, 4);
  ctx.fill();
  ctx.strokeStyle = '#5d87a8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx + p.dir * 9, y - 2); ctx.lineTo(cx + p.dir * 20, y - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - p.dir * 9, y - 4); ctx.arc(cx - p.dir * 13, y - 4, 5, 0, Math.PI * 2); ctx.stroke();
  // water drops when watering
  if (state.wateringFlash > 0) {
    ctx.fillStyle = '#7ec8f2';
    for (let i = 0; i < 6; i += 1) {
      const dx = p.dir * (26 + i * 6);
      ctx.beginPath(); ctx.arc(x + dx, y + 6 + (i % 3) * 5, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawSlug(ctx, slug, time) {
  const wob = Math.sin(time * 6 + slug.x) * 2;
  ctx.fillStyle = '#8a6d8f';
  ctx.beginPath(); ctx.ellipse(slug.x, slug.y + wob, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a887ab';
  ctx.beginPath(); ctx.arc(slug.x + 12, slug.y - 6 + wob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(slug.x + 14, slug.y - 8 + wob, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(slug.x + 10, slug.y - 9 + wob, 1.8, 0, Math.PI * 2); ctx.fill();
}

function drawCrow(ctx, crow, time) {
  const flap = Math.sin(time * 14) * 8;
  ctx.fillStyle = '#1d1d26';
  ctx.beginPath(); ctx.ellipse(crow.x, crow.y, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(crow.x - 12, crow.y - flap, 14, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(crow.x + 12, crow.y - flap, 14, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b705';
  ctx.beginPath(); ctx.moveTo(crow.x + 15, crow.y - 2); ctx.lineTo(crow.x + 24, crow.y + 1); ctx.lineTo(crow.x + 15, crow.y + 3); ctx.fill();
}

function drawPond(ctx, state) {
  const r = pondRect();
  ctx.fillStyle = '#4d9ec9';
  roundRect(ctx, r.x, r.y, r.w, r.h, 30);
  ctx.fill();
  ctx.fillStyle = '#6db8dd';
  ctx.beginPath(); ctx.ellipse(r.x + 50, r.y + 40, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r.x + 100, r.y + 70, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'POND — click to refill', r.x + r.w / 2, r.y + r.h - 14, 12, '#eaf6ff', 'center');
}

function drawStall(ctx, state) {
  const r = stallRect();
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = '#e05a4e';
  ctx.beginPath(); ctx.moveTo(r.x - 6, r.y + 18); ctx.lineTo(r.x + r.w + 6, r.y + 18); ctx.lineTo(r.x + r.w, r.y - 8); ctx.lineTo(r.x, r.y - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(r.x + 8 + i * 36, r.y - 8, 18, 26);
  text(ctx, 'MARKET — S sells', r.x + r.w / 2, r.y + 46, 13, '#ffe9b0', 'center');
  text(ctx, 'all harvest', r.x + r.w / 2, r.y + 66, 13, '#ffe9b0', 'center');
}

function drawCalendar(ctx, state) {
  const x0 = 330;
  const y0 = 14;
  const cell = 15;
  const season = seasonOf(state.day);
  text(ctx, 'SEASON CALENDAR', x0, y0 + 8, 12, '#fff', 'left');
  for (let s = 0; s < 4; s += 1) {
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const x = x0 + s * (DAYS_PER_SEASON * cell + 10) + d * cell;
      const y = y0 + 22;
      ctx.fillStyle = day === state.day ? '#ffd21c' : (day < state.day ? SEASON_COLORS[s] : 'rgba(255,255,255,0.35)');
      ctx.fillRect(x, y, cell - 2, cell - 2);
      if (day === state.day) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, cell, cell); }
    }
    text(ctx, SEASONS[s].slice(0, 3).toUpperCase(), x0 + s * (DAYS_PER_SEASON * cell + 10) + 62, y0 + 46, 10, '#fff', 'center');
  }
  const weatherIcon = state.weather === 'rain' ? '☂ RAIN' : state.weather === 'cloud' ? '☁ CLOUDY' : '☀ SUNNY';
  text(ctx, `${SEASONS[season]} — Day ${state.day} of ${DAYS_PER_SEASON * 4}  •  ${weatherIcon}`, x0, y0 + 62, 13, '#fff', 'left');
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(24,44,20,0.92)';
  ctx.fillRect(0, 0, CANVAS.width, 84);
  text(ctx, '🌻 SUNGLOW ACRES', 16, 26, 24, '#ffd21c', 'left');
  text(ctx, `Day ${state.day} / 40`, 16, 56, 14, '#fff', 'left');
  drawCalendar(ctx, state);
  const coins = `🪙 ${state.coins}`;
  text(ctx, coins, 1264, 26, 22, '#ffd21c', 'right');
  text(ctx, `Score ${state.score}`, 1264, 54, 14, '#fff', 'right');
  // water tank
  const tx = 1000;
  text(ctx, 'WATER', tx, 20, 11, '#bfe3ff', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, tx, 28, 100, 12, 6); ctx.fill();
  ctx.fillStyle = '#4db2f2';
  roundRect(ctx, tx, 28, 100 * (state.tank / ECONOMY.tankMax), 12, 6); ctx.fill();
  text(ctx, `${state.tank}/${ECONOMY.tankMax}`, tx + 106, 34, 12, '#fff', 'left');
  text(ctx, state.weather === 'rain' ? 'Rain waters all beds!' : 'Dry beds need water', tx, 58, 11, '#cfe8ff', 'left');
}

function drawShop(ctx, state, selected) {
  const y = 636;
  ctx.fillStyle = 'rgba(24,44,20,0.92)';
  ctx.fillRect(0, y, CANVAS.width, 84);
  let x = 16;
  text(ctx, 'SEEDS — click to buy, 1/2/3 to pick:', x, y + 20, 13, '#fff', 'left');
  x = 16;
  CROP_KEYS.forEach((key, i) => {
    const crop = CROPS[key];
    const bx = x;
    const by = y + 34;
    ctx.fillStyle = selected === key ? '#ffd21c' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, bx, by, 210, 40, 8); ctx.fill();
    ctx.fillStyle = crop.ripeColor;
    ctx.beginPath(); ctx.arc(bx + 20, by + 20, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1} ${crop.name} ${crop.seedCost}c`, bx + 36, by + 14, 13, selected === key ? '#3a2a00' : '#fff', 'left');
    text(ctx, `owned ${state.seeds[key]} · sells ${crop.sell}c · ${crop.growDays}d`, bx + 36, by + 29, 11, selected === key ? '#3a2a00' : '#cfe8c0', 'left');
    x += 224;
  });
  const hx = 700;
  text(ctx, 'HARVEST — press S or click the market to sell:', hx, y + 20, 13, '#fff', 'left');
  let total = 0;
  CROP_KEYS.forEach((key, i) => {
    const crop = CROPS[key];
    const v = state.harvest[key] * crop.sell;
    total += v;
    text(ctx, `${crop.name} ×${state.harvest[key]}`, hx + i * 150, y + 52, 14, '#fff', 'left');
  });
  text(ctx, total > 0 ? `worth ${total} coins` : 'nothing to sell yet', CANVAS.width - 16, y + 52, 14, '#ffd21c', 'right');
}

function drawQuests(ctx, state) {
  const x = 16;
  const y = 96;
  ctx.fillStyle = 'rgba(24,44,20,0.82)';
  roundRect(ctx, x, y, 104, 30, 8); ctx.fill();
  text(ctx, `QUESTS ${state.quests.filter((q) => q.done).length}/6`, x + 52, y + 15, 12, '#ffd21c', 'center');
  state.quests.forEach((q, i) => {
    const qy = y + 40 + i * 22;
    ctx.fillStyle = q.done ? '#9fe08a' : '#fff';
    ctx.font = '12px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${q.done ? '✓' : '○'} ${q.text} (${Math.min(q.progress, q.target)}/${q.target})`, x, qy);
  });
}

function drawToasts(ctx, state) {
  state.toasts.forEach((t, i) => {
    const y = 120 + i * 30;
    ctx.fillStyle = 'rgba(20,30,15,0.85)';
    const w = ctx.measureText(t.text).width + 24;
    roundRect(ctx, CANVAS.width / 2 - w / 2, y, w, 26, 13); ctx.fill();
    text(ctx, t.text, CANVAS.width / 2, y + 13, 13, '#ffd21c', 'center');
  });
}

function hintFor(state, hover, selected) {
  if (hover < 0) return 'Walk with WASD / arrows — click a bed to tend it';
  const bed = state.beds[hover];
  if (bed.weed) return 'Click: pull the weed';
  if (!bed.crop) return (state.seeds[selected] ?? 0) > 0 ? `Click: plant ${CROPS[selected].name} seed` : `No ${CROPS[selected].name} seeds — buy more below`;
  if (bed.stage >= 5) return 'Click: harvest it!';
  if (!bed.watered) return state.tank > 0 ? 'Click: water it (can in hand)' : 'Can is empty — refill at the pond';
  return `${CROPS[bed.crop].name}: ${STAGE_NAMES[bed.stage]} — watered, growing`;
}

export function draw(ctx, state, screen, hover, selected, time) {
  const season = seasonOf(state.day);
  ctx.fillStyle = GRASS[season];
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  // soft sun / season tint
  if (state.weather === 'rain') {
    ctx.fillStyle = 'rgba(40,70,110,0.18)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }
  // fence around the beds
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 6;
  ctx.strokeRect(FIELD.x - 24, FIELD.y - 24, FIELD.cols * (FIELD.cell + FIELD.gap) + 24, FIELD.rows * (FIELD.cell + FIELD.gap) + 24);
  ctx.fillStyle = '#a9743f';
  for (let i = 0; i <= 4; i += 1) {
    ctx.fillRect(FIELD.x - 24 + i * 146, FIELD.y - 30, 8, 12);
    ctx.fillRect(FIELD.x - 24 + i * 146, FIELD.y + FIELD.rows * (FIELD.cell + FIELD.gap) + 18, 8, 12);
  }
  for (let i = 0; i < FIELD.cols * FIELD.rows; i += 1) drawBed(ctx, state, i, hover);
  drawPond(ctx, state);
  drawStall(ctx, state);
  for (const slug of state.slugs) drawSlug(ctx, slug, time);
  if (state.crow) drawCrow(ctx, state.crow, time);
  drawGardener(ctx, state, time);
  drawHud(ctx, state);
  drawShop(ctx, state, selected);
  drawQuests(ctx, state);
  drawToasts(ctx, state);
  outlineText(ctx, hintFor(state, hover, selected), CANVAS.width / 2, 612, 15, '#fff', 'center');

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(15,30,12,0.78)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    outlineText(ctx, '🌻 SUNGLOW ACRES', CANVAS.width / 2, 200, 54, '#ffd21c', 'center');
    outlineText(ctx, 'Grow a garden through four seasons — plant, water, harvest, sell.', CANVAS.width / 2, 260, 20, '#fff', 'center');
    text(ctx, 'WASD / arrows to walk · mouse to tend beds · 1/2/3 pick seeds · S sells the harvest', CANVAS.width / 2, 310, 16, '#cfe8c0', 'center');
    text(ctx, 'Watch for slugs, crows and weeds — rain waters every bed for free.', CANVAS.width / 2, 340, 16, '#cfe8c0', 'center');
    text(ctx, 'Finish all 6 quests before Winter ends to become Master Gardener.', CANVAS.width / 2, 370, 16, '#ffd21c', 'center');
    ctx.fillStyle = '#ffd21c';
    roundRect(ctx, CANVAS.width / 2 - 130, 420, 260, 56, 12); ctx.fill();
    text(ctx, 'CLICK TO START', CANVAS.width / 2, 448, 20, '#3a2a00', 'center');
  }
  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(15,30,12,0.82)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    outlineText(ctx, state.won ? '🏆 MASTER GARDENER!' : '🌾 THE YEAR IS OVER', CANVAS.width / 2, 220, 44, '#ffd21c', 'center');
    outlineText(ctx, `Quests ${state.quests.filter((q) => q.done).length}/6 · Harvested ${state.stats.harvested} crops · Earned ${state.earned} coins`, CANVAS.width / 2, 290, 19, '#fff', 'center');
    outlineText(ctx, `Final score: ${state.score}`, CANVAS.width / 2, 340, 26, '#fff', 'center');
    if (state.score > state.best) outlineText(ctx, 'New best score!', CANVAS.width / 2, 385, 18, '#9fe08a', 'center');
    text(ctx, 'Press R to play again', CANVAS.width / 2, 440, 16, '#cfe8c0', 'center');
  }
}
