// state.js — the garden's state and the plain questions you ask of it.
// No drawing here, no DOM: just the beds, the coins, the seeds, and the
// small helpers that read them. The rules that change state live in play.js.

import { CROPS, CROP_ORDER, cropById, priceNow } from './data.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

/** A fresh garden: some coins, a couple of starter seeds, twelve empty beds. */
export function newGarden() {
  const seeds = {};
  const basket = {};
  for (const id of CROP_ORDER) {
    seeds[id] = 0;
    basket[id] = 0;
  }
  seeds.radish = 2;
  seeds.tomato = 1;
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    beds.push({ crop: null, points: 0, wet: false });
  }
  return {
    day: 1,
    coins: 20,
    seeds,
    basket,
    beds,
    tool: 'water',
    picked: 'radish',
    weather: 'sunny',
    diary: ['春天第 1 天，阳光正好。先选种子种下去，再用水壶浇透。'],
    earned: 0,
    pickedCount: 0,
    sownCount: 0,
  };
}

/** What a bed looks like: 0 empty, 1 sown, 2 sprouting, 3 growing, 4 ripe. */
export function bedStage(bed) {
  if (!bed.crop) return 0;
  const crop = cropById(bed.crop);
  if (bed.points >= crop.need) return 4;
  const share = bed.points / crop.need;
  if (share <= 0) return 1;
  if (share < 0.4) return 2;
  return 3;
}

/** True when the bed holds a crop ready to pick. */
export function isRipe(bed) {
  return bed.crop !== null && bedStage(bed) === 4;
}

/** True when the bed holds a crop still growing. */
export function isGrowing(bed) {
  return bed.crop !== null && bedStage(bed) < 4;
}

/** How many seeds of every kind the gardener owns. */
export function seedsOwned(garden) {
  return CROP_ORDER.reduce((sum, id) => sum + garden.seeds[id], 0);
}

/** How many harvested crops wait in the basket. */
export function basketCount(garden) {
  return CROP_ORDER.reduce((sum, id) => sum + garden.basket[id], 0);
}

/** Coins the whole basket would sell for right now, in this season. */
export function basketWorth(garden, seasonId) {
  let total = 0;
  for (const id of CROP_ORDER) {
    if (garden.basket[id] > 0) {
      total += priceNow(cropById(id), seasonId) * garden.basket[id];
    }
  }
  return total;
}

/** The crop objects in shop order, for panels that list them. */
export function shopCrops() {
  return CROPS;
}
