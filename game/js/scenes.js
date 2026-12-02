// scenes.js — the screenshot scenes behind ?shot=cover|growth|harvest.
// Each scene plays the real rules forward from a fresh garden for a fixed
// number of days, always under sunny skies, so the frame is what a real
// game looks like and the same scene always gives the same frame.

import { cropById } from './data.js';
import { isRipe } from './state.js';

function soakAll(play) {
  const { beds } = play.garden;
  for (let i = 0; i < beds.length; i += 1) {
    if (beds[i].crop) play.waterAt(i);
  }
}

/** Buy one seed of this crop when the gardener owns none and can afford it. */
function buyWhenShort(play, cropId, keep = 0) {
  const crop = cropById(cropId);
  if (play.garden.seeds[cropId] <= 0 && play.garden.coins - crop.seed >= keep) {
    play.buySeed(cropId);
  }
}

/** Plant this crop in the first empty bed, buying a seed first if needed. */
function sowSomewhere(play, cropId, keep = 0) {
  buyWhenShort(play, cropId, keep);
  if (play.garden.seeds[cropId] <= 0) return false;
  const empty = play.garden.beds.findIndex((bed) => !bed.crop);
  if (empty < 0) return false;
  return play.sowAt(empty, cropId);
}

/** Pick every ripe crop on the beds, leaving `keep` of them standing. */
function reapRipe(play, keep = 0) {
  const ripe = [];
  for (let i = 0; i < play.garden.beds.length; i += 1) {
    if (isRipe(play.garden.beds[i])) ripe.push(i);
  }
  let count = 0;
  for (const i of ripe.slice(0, Math.max(0, ripe.length - keep))) {
    if (play.reapAt(i)) count += 1;
  }
  return count;
}

/** Pick the ripe crops of one kind only, leaving the rest standing. */
function reapKind(play, cropId) {
  let count = 0;
  for (let i = 0; i < play.garden.beds.length; i += 1) {
    const bed = play.garden.beds[i];
    if (bed.crop === cropId && isRipe(bed) && play.reapAt(i)) count += 1;
  }
  return count;
}

/** Keep planting one kind until every bed is full or it cannot be afforded. */
function fillOneKind(play, cropId) {
  let sown = 0;
  while (sowSomewhere(play, cropId)) sown += 1;
  return sown;
}

/** Keep planting until every bed is full or no seed can be afforded. */
function fillBeds(play, keep = 0) {
  const order = ['radish', 'tomato', 'strawberry', 'sunflower', 'pumpkin'];
  let sown = 0;
  for (;;) {
    let moved = false;
    for (const cropId of order) {
      if (sowSomewhere(play, cropId, keep)) {
        sown += 1;
        moved = true;
      }
    }
    if (!moved) return sown;
  }
}

/**
 * Days 1 to 5: the opening the cover and harvest scenes share. Spring
 * planting, watering every night, a first harvest sold to fund a pumpkin,
 * and beds filling up.
 */
function playOpening(play) {
  // Day 1, spring: radish, radish, tomato, and a strawberry bought in.
  play.sowAt(0, 'radish');
  play.sowAt(1, 'radish');
  play.sowAt(2, 'tomato');
  buyWhenShort(play, 'strawberry');
  play.sowAt(3, 'strawberry');
  soakAll(play);
  play.endDay({ weather: 'sunny' });

  // Day 2: a sunflower joins, and another radish.
  sowSomewhere(play, 'sunflower');
  sowSomewhere(play, 'radish');
  soakAll(play);
  play.endDay({ weather: 'sunny' });

  // Day 3: pick what ripened, sell the basket, plant a pumpkin.
  reapRipe(play);
  play.sellAll();
  sowSomewhere(play, 'pumpkin');
  soakAll(play);
  play.endDay({ weather: 'sunny' });

  // Day 4: a tomato and two more radishes fill the beds.
  sowSomewhere(play, 'tomato');
  sowSomewhere(play, 'radish');
  sowSomewhere(play, 'radish');
  soakAll(play);
  play.endDay({ weather: 'sunny' });

  // Day 5: a sunflower and two more radishes; summer dawns tomorrow.
  sowSomewhere(play, 'sunflower');
  sowSomewhere(play, 'radish');
  sowSomewhere(play, 'radish');
  soakAll(play);
  play.endDay({ weather: 'sunny' });
}

/**
 * Set the game to the named scene and hold the watering can, so every
 * screenshot shows the can in hand. Any other name stages the cover.
 */
export function stageScene(name, play) {
  if (name === 'growth') {
    // Day 3, spring: every bed planted, young plants at several stages,
    // one ripe strawberry standing, and a seed left in hand. The
    // sunflower and pumpkin wait for other scenes: with 20 starting
    // coins and two radishes sold, every coin is needed to fill the
    // beds, so day 3 sows radish throughout (the day-1 tomato is the
    // second crop in the frame). The basket reads empty here — the
    // coins it held paid for the seeds — but the cover and harvest
    // shots show a full basket.
    play.sowAt(0, 'radish');
    play.sowAt(1, 'radish');
    play.sowAt(2, 'tomato');
    buyWhenShort(play, 'strawberry');
    play.sowAt(3, 'strawberry');
    soakAll(play);
    play.endDay({ weather: 'sunny' });
    buyWhenShort(play, 'radish');
    play.sowAt(8, 'radish');
    soakAll(play);
    play.endDay({ weather: 'sunny' });
    // Day 3 morning: sell the two ripe radishes, then spend the coins
    // filling every bed with radish and keep one seed in hand.
    reapKind(play, 'radish');
    play.sellAll();
    buyWhenShort(play, 'radish');
    play.sowAt(0, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(1, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(4, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(5, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(6, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(7, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(9, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(10, 'radish');
    buyWhenShort(play, 'radish');
    play.sowAt(11, 'radish');
    buyWhenShort(play, 'radish');
    soakAll(play);
    play.pickTool('water');
    return;
  }

  if (name === 'harvest') {
    // Day 9, summer: three more days of picking, replanting and selling,
    // then a final morning's pick left standing in a full basket.
    playOpening(play);
    for (let day = 6; day <= 8; day += 1) {
      reapRipe(play);
      play.sellAll();
      fillBeds(play);
      soakAll(play);
      play.endDay({ weather: 'sunny' });
    }
    reapRipe(play, 1);
    fillOneKind(play, 'radish');
    soakAll(play);
    play.pickTool('water');
    return;
  }

  // Cover: day 6, the first morning of summer. Pick most of what ripened,
  // sell the tomato to fund replanting, keep one ripe crop standing, and
  // leave a few coins and a seed in hand so the economy reads as alive.
  playOpening(play);
  reapRipe(play, 1);
  play.sellOne('tomato');
  fillBeds(play, 9);
  buyWhenShort(play, 'radish');
  play.pickTool('water');
}
