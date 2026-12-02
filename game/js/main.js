// main.js — the front door. It builds the game, wires the page's panels
// to it, and, when the page opens with ?shot=cover|growth|harvest, stages
// that screenshot scene from the real rules before the first paint. A
// requestAnimationFrame loop keeps the canvas alive for particles, the
// ripe-plant pulse, and the drifting petals, leaves and snow.

import { createPlay } from './play.js';
import { stageScene } from './scenes.js';

const canvas = document.getElementById('gardenCanvas');

const ui = {
  coins: document.getElementById('coins'),
  walletBox: document.getElementById('walletBox'),
  dayLine: document.getElementById('dayLine'),
  weatherLine: document.getElementById('weatherLine'),
  goalLine: document.getElementById('goalLine'),
  seasonStrip: document.getElementById('seasonStrip'),
  nextSeasonLine: document.getElementById('nextSeasonLine'),
  handName: document.getElementById('handName'),
  handDetail: document.getElementById('handDetail'),
  hintLine: document.getElementById('hintLine'),
  toolButtons: [...document.querySelectorAll('.tool-btn')],
  shopList: document.getElementById('shopList'),
  seedStock: document.getElementById('seedStock'),
  harvestStock: document.getElementById('harvestStock'),
  basketValue: document.getElementById('basketValue'),
  sellAllBtn: document.getElementById('sellAllBtn'),
  endDayBtn: document.getElementById('endDayBtn'),
  logList: document.getElementById('logList'),
  toast: document.getElementById('toast'),
  settleBar: document.getElementById('settleBar'),
  settleText: document.getElementById('settleText'),
  goalBanner: document.getElementById('goalBanner'),
  muteBtn: document.getElementById('muteBtn'),
};

const play = createPlay(canvas, ui);

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageScene(shot, play);
  // Staging plays the rules, which rings toasts, the settlement banner and
  // (when the staged sales pass 100 coins) the goal banner: put them away
  // so the screenshot shows the garden, not the notices.
  ui.settleBar.classList.remove('show');
  ui.goalBanner.classList.remove('show');
  ui.toast.className = 'toast';
}

play.syncHud();

let lastNow = performance.now();
function loop(nowMs) {
  const dt = nowMs - lastNow;
  lastNow = nowMs;
  play.frame(nowMs, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
