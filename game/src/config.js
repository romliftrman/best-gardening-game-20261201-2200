// Sunglow Acres — configuration: crops, seasons, economy, quests, field geometry.
// Everything the world, renderer and shot stager share lives here, so a balance tweak
// is one number in one place.
export const CANVAS = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 20;
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2c14e', '#e07b39', '#9fc4e8'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

export const FIELD = { x: 96, y: 118, cols: 4, rows: 3, cell: 132, gap: 14 };

export const CROPS = {
  sunberry: {
    name: 'Sunberry', seedCost: 2, sell: 8, growDays: 3, favSeason: 1,
    seedColor: '#e33f5f', sproutColor: '#4da34d', ripeColor: '#ff2e4d',
    leaf: '#2f7d32', blurb: 'Sweet red berries, loves the Summer sun.',
  },
  mooncarrot: {
    name: 'Mooncarrot', seedCost: 1, sell: 5, growDays: 2, favSeason: 0,
    seedColor: '#ff8c2e', sproutColor: '#5aa843', ripeColor: '#ff7b1c',
    leaf: '#3f8f3a', blurb: 'Crunchy orange roots, happiest in Spring.',
  },
  starmelon: {
    name: 'Starmelon', seedCost: 4, sell: 15, growDays: 5, favSeason: 2,
    seedColor: '#2e9e5b', sproutColor: '#4d9e4d', ripeColor: '#ffd21c',
    leaf: '#2c6e31', blurb: 'A golden giant, ripens best in Autumn.',
  },
};
export const CROP_KEYS = ['sunberry', 'mooncarrot', 'starmelon'];
// Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 bushy, 5 ripe.
export const STAGE_NAMES = ['Empty', 'Seed', 'Sprout', 'Growing', 'Bushy', 'Ripe'];
export const STAGE_COUNT = 5;

export const ECONOMY = {
  startCoins: 12,
  startSeeds: { sunberry: 3, mooncarrot: 4, starmelon: 1 },
  tankMax: 10,
  weedChancePerDay: 0.55,
  slugFirstDay: 3,
  slugChancePerDay: 0.5,
  crowChancePerDay: 0.35,
  rainChance: 0.25,
};

export const QUESTS = [
  { id: 'harvest6', text: 'Harvest 6 crops', target: 6, kind: 'harvest' },
  { id: 'coins50', text: 'Earn 50 coins in all', target: 50, kind: 'coins' },
  { id: 'starmelon', text: 'Grow a Starmelon to ripe', target: 1, kind: 'starmelon' },
  { id: 'water25', text: 'Water 25 beds', target: 25, kind: 'water' },
  { id: 'weeds6', text: 'Pull 6 weeds', target: 6, kind: 'weeds' },
  { id: 'autumn', text: 'Reach Autumn (Day 21)', target: 21, kind: 'day' },
];
export const QUEST_REWARD = 10;

export const PLAYER = { speed: 250, radius: 20 };
export const SLUG_SPEED = 14;
