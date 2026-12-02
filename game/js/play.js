// play.js — the rules of Sunpatch Garden and the bridge to the page.
// It owns the garden, answers clicks, runs the nights, and keeps every
// panel on the page in step. Feedback is immediate: a toast for every
// action, a settlement banner for every night, sounds and particles to
// match. The diary keeps the last five lines.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_EARNED, RAIN_CHANCE,
  SEASONS, cropById, lovesText, nightlyGain, priceNow,
  seasonFor, dayInSeason, yearFor,
} from './data.js';
import {
  newGarden, bedStage, isRipe, basketWorth,
} from './state.js';
import { CANVAS_W, CANVAS_H, bedGeometry, drawScene } from './paint.js';
import { createFx } from './fx.js';
import { createSoundboard } from './audio.js';

const TOOL_LABELS = {
  water: '水壶',
  plant: '种籽',
  harvest: '收获',
  shovel: '铲子',
};

const TOOL_TIPS = {
  water: '点一块有作物的地，给它浇透水。',
  plant: '先在种子库存里选一种种子，再点一块空地种下。',
  harvest: '点金框标出的成熟作物，把它收进篮子。',
  shovel: '点一块地，把上面的作物铲掉（不退种子）。',
};

/** One line in the diary, keeping only the latest five. */
function diaryPush(garden, line) {
  garden.diary.push(line);
  if (garden.diary.length > 5) garden.diary.splice(0, garden.diary.length - 5);
}

/** The hint the guide bar shows for the garden as it stands right now. */
function guideFor(garden) {
  const season = seasonFor(garden.day);
  const sown = garden.beds.some((bed) => bed.crop);
  const thirsty = garden.beds.some((bed) => bed.crop && !bed.wet);
  const ripe = garden.beds.some((bed) => isRipe(bed));
  if (garden.day === 1 && !sown) return '第 1 天：先在种子库存里点一种种子，再点一块空地种下。';
  if (ripe) return '有作物成熟了（金框）！换收获工具点它，收进篮子。';
  if (thirsty && garden.weather !== 'rainy') return '有作物还没浇水——浇透了今晚才长。';
  if (season.id === 'winter') return '冬天作物不长了：卖掉收成、备好种子，等春天再种。';
  if (garden.beds.some((bed) => !bed.crop) && garden.seeds[garden.picked] > 0) {
    return `还有空地，${cropById(garden.picked).label}种子正好种下去。`;
  }
  return '都打理好了，点“结束今天”，让作物长一夜。';
}

export function createPlay(canvas, ui) {
  const garden = newGarden();
  const ctx = canvas.getContext('2d');
  const geo = bedGeometry();
  const fx = createFx();
  const sound = createSoundboard();
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  let hoverBed = -1;
  let toastTimer = null;
  let goalCheered = false;

  const play = {
    garden,
    sound,
    sowAt,
    waterAt,
    reapAt,
    digAt,
    endDay,
    pickTool,
    pickSeed,
    buySeed,
    sellOne,
    sellAll,
    frame,
    syncHud,
  };

  function toast(message, kind = 'info') {
    ui.toast.textContent = message;
    ui.toast.className = `toast show ${kind}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      ui.toast.className = 'toast';
    }, 1800);
  }

  function settle(lines) {
    ui.settleText.innerHTML = '';
    for (const line of lines) {
      const span = document.createElement('span');
      span.textContent = line;
      ui.settleText.appendChild(span);
    }
    ui.settleBar.classList.add('show');
    setTimeout(() => ui.settleBar.classList.remove('show'), 3000);
  }

  function floatCoins(text) {
    const bubble = document.createElement('span');
    bubble.className = 'coin-float';
    bubble.textContent = text;
    ui.walletBox.appendChild(bubble);
    setTimeout(() => bubble.remove(), 1200);
  }

  function draw(nowMs) {
    drawScene(ctx, garden, hoverBed, nowMs);
    fx.draw(ctx);
  }

  function frame(nowMs, dtMs) {
    fx.update(dtMs / 1000);
    draw(nowMs);
  }

  // ---- the four things a click on a bed can do ----

  function sowAt(index, cropId = garden.picked) {
    const bed = garden.beds[index];
    if (!bed) return false;
    if (bed.crop) {
      toast('这块地已经种着东西了。', 'warn');
      sound.nope();
      syncHud();
      return false;
    }
    const crop = cropById(cropId);
    if (garden.seeds[crop.id] <= 0) {
      toast(`没有${crop.label}种子了，去商店买一包吧。`, 'warn');
      sound.nope();
      syncHud();
      return false;
    }
    garden.seeds[crop.id] -= 1;
    bed.crop = crop.id;
    bed.points = 0;
    bed.wet = false;
    garden.sownCount += 1;
    const at = geo.centre(index);
    fx.sowBurst(at.x, at.y + 10);
    sound.sow();
    diaryPush(garden, `种下了一株${crop.label}，记得浇水它才长。`);
    toast(`种下了${crop.label} 🌱`, 'good');
    syncHud();
    return true;
  }

  function waterAt(index) {
    const bed = garden.beds[index];
    if (!bed || !bed.crop) {
      toast('空地不用浇水，先种点东西吧。', 'warn');
      sound.nope();
      syncHud();
      return false;
    }
    if (bed.wet) {
      toast('这块地已经湿透了，今晚够喝了。', 'warn');
      syncHud();
      return false;
    }
    bed.wet = true;
    const at = geo.centre(index);
    fx.waterBurst(at.x, at.y);
    sound.water();
    diaryPush(garden, `给${cropById(bed.crop).label}浇了水。`);
    toast('浇透了 💧', 'good');
    syncHud();
    return true;
  }

  function reapAt(index) {
    const bed = garden.beds[index];
    if (!bed || !bed.crop) return false;
    if (!isRipe(bed)) {
      toast(`${cropById(bed.crop).label}还没长好，再等一等。`, 'warn');
      sound.nope();
      syncHud();
      return false;
    }
    const crop = cropById(bed.crop);
    garden.basket[crop.id] += 1;
    garden.pickedCount += 1;
    const at = geo.centre(index);
    fx.reapBurst(at.x, at.y, crop.fruit);
    sound.reap();
    bed.crop = null;
    bed.points = 0;
    bed.wet = false;
    diaryPush(garden, `收获了一份${crop.label}，放进篮子了。`);
    toast(`收获了${crop.label}！`, 'good');
    syncHud();
    return true;
  }

  function digAt(index) {
    const bed = garden.beds[index];
    if (!bed || !bed.crop) return false;
    const name = cropById(bed.crop).label;
    const at = geo.centre(index);
    fx.sowBurst(at.x, at.y + 10);
    bed.crop = null;
    bed.points = 0;
    bed.wet = false;
    diaryPush(garden, `铲掉了${name}，地空出来了。`);
    toast(`铲掉了${name}。`, 'info');
    syncHud();
    return true;
  }

  // ---- buying, selling, and the night ----

  function buySeed(id) {
    const crop = cropById(id);
    if (garden.coins < crop.seed) {
      toast(`金币不够买${crop.label}种子（要 ${crop.seed} 金币）。`, 'warn');
      sound.nope();
      syncHud();
      return false;
    }
    garden.coins -= crop.seed;
    garden.seeds[id] += 1;
    sound.coin();
    diaryPush(garden, `买了一包${crop.label}种子。`);
    toast(`买了${crop.label}种子`, 'good');
    syncHud();
    return true;
  }

  function sellOne(id) {
    const crop = cropById(id);
    if (garden.basket[id] <= 0) return false;
    const season = seasonFor(garden.day);
    const price = priceNow(crop, season.id);
    garden.basket[id] -= 1;
    garden.coins += price;
    garden.earned += price;
    sound.coin();
    floatCoins(`+${price}`);
    const bonus = crop.loves.includes(season.id) ? '（当季 +50%）' : '';
    diaryPush(garden, `卖掉一份${crop.label}，赚了 ${price} 金币${bonus}。`);
    toast(`卖出${crop.label}，+${price} 金币`, 'good');
    checkGoal();
    syncHud();
    return true;
  }

  function sellAll() {
    const season = seasonFor(garden.day);
    const value = basketWorth(garden, season.id);
    if (value <= 0) {
      toast('篮子是空的，先去收获一些作物吧。', 'warn');
      sound.nope();
      syncHud();
      return false;
    }
    for (const id of CROP_ORDER) garden.basket[id] = 0;
    garden.coins += value;
    garden.earned += value;
    sound.coin();
    floatCoins(`+${value}`);
    diaryPush(garden, `篮子清空了，一共卖了 ${value} 金币。`);
    toast(`篮子卖了 ${value} 金币！`, 'good');
    checkGoal();
    syncHud();
    return true;
  }

  function checkGoal() {
    if (!goalCheered && garden.earned >= GOAL_EARNED) {
      goalCheered = true;
      sound.fanfare();
      ui.goalBanner.classList.add('show');
      setTimeout(() => ui.goalBanner.classList.remove('show'), 5000);
    }
  }

  /**
   * End the day: watered crops grow, the soil dries, a new day dawns.
   * `options.weather` forces the new day's weather (the screenshot scenes
   * use it so the same staging always gives the same frame); otherwise the
   * weather is a fresh roll, rain about one day in four.
   */
  function endDay(options = {}) {
    const season = seasonFor(garden.day);
    let grown = 0;
    let ripened = 0;
    for (const bed of garden.beds) {
      if (!bed.crop) continue;
      const crop = cropById(bed.crop);
      const before = bedStage(bed);
      if (bed.wet) {
        bed.points = Math.min(crop.need, bed.points + nightlyGain(crop, season.id));
      }
      bed.wet = false;
      const after = bedStage(bed);
      if (after > before) grown += 1;
      if (after === 4 && before < 4) ripened += 1;
    }
    garden.day += 1;
    const nextSeason = seasonFor(garden.day);
    const weather = options.weather ?? (Math.random() < RAIN_CHANCE ? 'rainy' : 'sunny');
    garden.weather = weather;
    if (weather === 'rainy') {
      for (const bed of garden.beds) bed.wet = true;
    }
    const lines = [];
    if (grown > 0) lines.push(`🌱 ${grown} 株长大了`);
    if (ripened > 0) lines.push(`🌟 ${ripened} 株成熟了`);
    if (weather === 'rainy') lines.push('🌧 夜里下了一场雨，田都浇透了');
    if (lines.length === 0) lines.push('田里静悄悄的，记得浇水作物才长');
    diaryPush(garden, `第 ${garden.day - 1} 天结束：${lines.join('，')}。`);
    if (nextSeason.id !== season.id) {
      if (nextSeason.id === 'winter') {
        diaryPush(garden, '冬天到了，作物停止生长——卖收成、备种子，等春天再种。');
        lines.push('❄ 冬天到了，作物停长，卖收成备种子');
      } else {
        diaryPush(garden, `${nextSeason.label}来了，看看哪些作物正当季。`);
        lines.push(`🍂 ${nextSeason.label}来了`);
      }
    }
    settle(lines);
    sound.dawn();
    syncHud();
    return { grown, ripened, weather };
  }

  // ---- tools and the page ----

  function pickTool(tool) {
    garden.tool = tool;
    sound.unlock();
    syncHud();
  }

  function pickSeed(id) {
    garden.picked = id;
    garden.tool = 'plant';
    syncHud();
  }

  function syncHud() {
    const season = seasonFor(garden.day);
    ui.coins.textContent = String(garden.coins);
    ui.dayLine.textContent = `第 ${garden.day} 天 · ${season.label}第 ${dayInSeason(garden.day)} 天 · 第 ${yearFor(garden.day)} 年`;
    ui.weatherLine.textContent = garden.weather === 'rainy'
      ? '今天有雨，田都浇透了，不用再浇水。'
      : '今天晴朗，记得给作物浇水。';
    ui.goalLine.textContent = `目标：累计赚够 ${GOAL_EARNED} 金币（已赚 ${garden.earned}）`;
    ui.hintLine.textContent = guideFor(garden);

    // Season calendar: four chips, the current one lit, dots for days passed.
    ui.seasonStrip.innerHTML = '';
    for (const item of SEASONS) {
      const chip = document.createElement('div');
      chip.className = 'season-chip' + (item.id === season.id ? ' current' : '');
      chip.style.setProperty('--season-color', item.tint);
      const label = document.createElement('span');
      label.textContent = item.mark;
      chip.appendChild(label);
      const dots = document.createElement('span');
      dots.className = 'season-dots';
      const passed = item.id === season.id ? dayInSeason(garden.day) : 0;
      for (let dot = 0; dot < DAYS_PER_SEASON; dot += 1) {
        const mark = document.createElement('i');
        if (dot < passed) mark.className = 'done';
        dots.appendChild(mark);
      }
      chip.appendChild(dots);
      ui.seasonStrip.appendChild(chip);
    }
    const nextSeason = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
    ui.nextSeasonLine.textContent = `下一季：${nextSeason.label}（${DAYS_PER_SEASON - dayInSeason(garden.day)} 天后）`;

    // The hand: what the gardener is holding right now.
    const hand = garden.tool === 'plant'
      ? `${cropById(garden.picked).label}种子`
      : TOOL_LABELS[garden.tool];
    ui.handName.textContent = `手中：${hand}`;
    ui.handDetail.textContent = TOOL_TIPS[garden.tool];

    for (const button of ui.toolButtons) {
      button.classList.toggle('active', button.dataset.tool === garden.tool);
    }

    // Seed shop: price, favourite season, and a buy button each.
    ui.shopList.innerHTML = '';
    for (const crop of CROPS) {
      const row = document.createElement('div');
      row.className = 'shop-row';
      const name = document.createElement('span');
      name.className = 'shop-name';
      name.textContent = crop.label;
      const blurb = document.createElement('span');
      blurb.className = 'shop-blurb';
      blurb.textContent = `${crop.note} · ${crop.need} 点长成 · 喜${lovesText(crop)}季`;
      const buy = document.createElement('button');
      buy.className = 'buy-btn';
      buy.textContent = `${crop.seed} 金币买`;
      buy.disabled = garden.coins < crop.seed;
      buy.addEventListener('click', () => buySeed(crop.id));
      row.append(name, blurb, buy);
      ui.shopList.appendChild(row);
    }

    // Seed stock: click a seed to hold it.
    ui.seedStock.innerHTML = '';
    for (const crop of CROPS) {
      const chip = document.createElement('button');
      chip.className = 'stock-chip' + (garden.picked === crop.id && garden.tool === 'plant' ? ' selected' : '');
      chip.textContent = `${crop.label} × ${garden.seeds[crop.id]}`;
      chip.addEventListener('click', () => pickSeed(crop.id));
      ui.seedStock.appendChild(chip);
    }

    // Harvest basket: count and a sell button each.
    ui.harvestStock.innerHTML = '';
    for (const crop of CROPS) {
      const row = document.createElement('div');
      row.className = 'harvest-row';
      const name = document.createElement('span');
      const price = priceNow(crop, season.id);
      const bonus = crop.loves.includes(season.id) ? ' · 当季 +50%' : '';
      name.textContent = `${crop.label} × ${garden.basket[crop.id]}（${price} 金币${bonus}）`;
      const sell = document.createElement('button');
      sell.className = 'sell-btn';
      sell.textContent = '卖出';
      sell.disabled = garden.basket[crop.id] <= 0;
      sell.addEventListener('click', () => sellOne(crop.id));
      row.append(name, sell);
      ui.harvestStock.appendChild(row);
    }
    const value = basketWorth(garden, season.id);
    ui.basketValue.textContent = `篮子共值 ${value} 金币`;
    ui.sellAllBtn.disabled = value <= 0;

    ui.logList.innerHTML = '';
    for (const line of garden.diary) {
      const item = document.createElement('li');
      item.textContent = line;
      ui.logList.appendChild(item);
    }
  }

  // ---- input: mouse on the beds, keys for tools ----

  canvas.addEventListener('click', (event) => {
    sound.unlock();
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((event.clientY - rect.top) / rect.height) * CANVAS_H;
    const index = geo.bedAt(x, y);
    if (index < 0) return;
    if (garden.tool === 'water') waterAt(index);
    else if (garden.tool === 'plant') sowAt(index);
    else if (garden.tool === 'harvest') reapAt(index);
    else digAt(index);
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((event.clientY - rect.top) / rect.height) * CANVAS_H;
    const index = geo.bedAt(x, y);
    if (index !== hoverBed) {
      hoverBed = index;
      draw(performance.now());
    }
  });

  canvas.addEventListener('mouseleave', () => {
    hoverBed = -1;
    draw(performance.now());
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === '1') pickTool('water');
    else if (event.key === '2') pickTool('plant');
    else if (event.key === '3') pickTool('harvest');
    else if (event.key === '4') pickTool('shovel');
    else if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) endDay();
  });

  for (const button of ui.toolButtons) {
    button.addEventListener('click', () => pickTool(button.dataset.tool));
  }
  ui.endDayBtn.addEventListener('click', () => endDay());
  ui.sellAllBtn.addEventListener('click', () => sellAll());
  ui.muteBtn.addEventListener('click', () => {
    const muted = sound.toggleMuted();
    ui.muteBtn.textContent = muted ? '🔇 静音' : '🔊 音效';
    ui.muteBtn.classList.toggle('muted', muted);
  });

  return play;
}
