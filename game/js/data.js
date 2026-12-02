// data.js — the garden's catalogue: every crop, every season, every price.
// Pure data and small lookups. Nothing in here draws anything or touches
// the page; the rules that use these numbers live in play.js.

export const DAYS_PER_SEASON = 5;
export const GOAL_EARNED = 100;
export const START_COINS = 20;
export const RAIN_CHANCE = 0.25;

// Seasons in order. Each carries its own look: the sky the canvas paints,
// the colour of the lawn, and what drifts through the air.
export const SEASONS = [
  {
    id: 'spring', label: '春天', mark: '春',
    tint: '#69b455', skyTop: '#a8dba8', skyBottom: '#e6f4d2',
    lawn: '#79bd58', sun: '#ffd94d', drift: 'petal',
  },
  {
    id: 'summer', label: '夏天', mark: '夏',
    tint: '#e8a13a', skyTop: '#8ec9ee', skyBottom: '#fff3c4',
    lawn: '#5da843', sun: '#ffcf2e', drift: 'pollen',
  },
  {
    id: 'autumn', label: '秋天', mark: '秋',
    tint: '#cf7430', skyTop: '#f2b879', skyBottom: '#fbe8c8',
    lawn: '#a8a04b', sun: '#ff9d45', drift: 'leaf',
  },
  {
    id: 'winter', label: '冬天', mark: '冬',
    tint: '#6f9fc4', skyTop: '#b9d2e8', skyBottom: '#eef4f8',
    lawn: '#9db98a', sun: '#e8eef2', drift: 'snow',
  },
];

export function seasonFor(day) {
  const slot = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[slot];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function yearFor(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

// Crops, cheapest first. need is the growth points a crop takes to ripen.
// A watered night gives 2 points in a favourite season, 1 point in any
// other season except winter, and 0 in winter — winter is for selling the
// harvest and stocking seeds for spring.
export const CROPS = [
  {
    id: 'radish', label: '小萝卜', seed: 3, price: 8, need: 3,
    loves: ['spring', 'autumn'], kind: 'radish',
    leaf: '#3f9e4d', fruit: '#e4574e',
    note: '长得最快，便宜又稳当',
  },
  {
    id: 'tomato', label: '番茄', seed: 6, price: 15, need: 5,
    loves: ['summer'], kind: 'tomato',
    leaf: '#3a8f3f', fruit: '#e23b2e',
    note: '夏天的主力，红彤彤一片',
  },
  {
    id: 'sunflower', label: '向日葵', seed: 8, price: 22, need: 6,
    loves: ['summer'], kind: 'sunflower',
    leaf: '#4c9a3f', fruit: '#f7c948',
    note: '追着太阳长，卖得不便宜',
  },
  {
    id: 'strawberry', label: '草莓', seed: 9, price: 20, need: 4,
    loves: ['spring'], kind: 'berry',
    leaf: '#2f8f46', fruit: '#e8384f',
    note: '春天的奖励，又甜又值钱',
  },
  {
    id: 'pumpkin', label: '南瓜', seed: 10, price: 30, need: 8,
    loves: ['autumn'], kind: 'pumpkin',
    leaf: '#2e7d32', fruit: '#ef8f2e',
    note: '最慢也最贵，秋天的压箱宝',
  },
];

export const CROP_ORDER = CROPS.map((crop) => crop.id);

const BY_ID = new Map(CROPS.map((crop) => [crop.id, crop]));

export function cropById(id) {
  return BY_ID.get(id);
}

/** Growth points one watered night gives this crop in this season. */
export function nightlyGain(crop, seasonId) {
  if (seasonId === 'winter') return 0;
  return crop.loves.includes(seasonId) ? 2 : 1;
}

/** Coins one harvested crop sells for in this season (in season +50%). */
export function priceNow(crop, seasonId) {
  if (crop.loves.includes(seasonId)) return Math.ceil(crop.price * 1.5);
  return crop.price;
}

/** The season names a crop loves, as short marks joined with 、. */
export function lovesText(crop) {
  return crop.loves
    .map((id) => SEASONS.find((season) => season.id === id).mark)
    .join('、');
}
