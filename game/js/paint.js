// paint.js — everything the garden canvas shows, drawn by hand in canvas.
// No images, no webfonts, nothing fetched: sky, soil, leaves and fruit are
// all paths, so the game looks the same on any machine. The seasons each
// get their own sky, lawn and drifting motes, and every crop is drawn so
// you can tell it apart from across the room.

import { cropById, seasonFor } from './data.js';
import { BED_COLS, BED_ROWS, bedStage } from './state.js';

export const CANVAS_W = 720;
export const CANVAS_H = 560;

const BED = 148;
const GAP = 16;
const OX = 24;
const OY = 58;

/** Bed geometry: where the beds sit, and which bed a point falls in. */
export function bedGeometry() {
  return {
    bed: BED,
    gap: GAP,
    x0: OX,
    y0: OY,
    centre(index) {
      const row = Math.floor(index / BED_COLS);
      const col = index % BED_COLS;
      return {
        x: OX + col * (BED + GAP) + BED / 2,
        y: OY + row * (BED + GAP) + BED / 2,
      };
    },
    bedAt(x, y) {
      for (let row = 0; row < BED_ROWS; row += 1) {
        for (let col = 0; col < BED_COLS; col += 1) {
          const px = OX + col * (BED + GAP);
          const py = OY + row * (BED + GAP);
          if (x >= px && x <= px + BED && y >= py && y <= py + BED) {
            return row * BED_COLS + col;
          }
        }
      }
      return -1;
    },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function disc(ctx, x, y, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function leafShape(ctx, x, y, size, colour, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-size * 0.8, 0);
  ctx.lineTo(size * 0.8, 0);
  ctx.stroke();
  ctx.restore();
}

// A speck of soil, placed by a fixed hash so the beds look the same every
// frame instead of shimmering.
function speckle(ctx, px, py, i, colour) {
  const hx = (i * 37 + 11) % 120;
  const hy = (i * 53 + 29) % 120;
  disc(ctx, px + 14 + hx, py + 14 + hy, 1.6, colour);
}

// ---- plants: one silhouette per crop, four stages each ----

function drawSeedRow(ctx, x, y, s) {
  disc(ctx, x - 12 * s, y + 8 * s, 3.6 * s, '#5b4632');
  disc(ctx, x, y + 10 * s, 3.6 * s, '#6b5138');
  disc(ctx, x + 12 * s, y + 8 * s, 3.6 * s, '#5b4632');
  ctx.fillStyle = 'rgba(255, 248, 230, 0.65)';
  ctx.beginPath();
  ctx.arc(x - 12 * s, y + 6.5 * s, 1.2 * s, 0, Math.PI * 2);
  ctx.arc(x, y + 8.5 * s, 1.2 * s, 0, Math.PI * 2);
  ctx.arc(x + 12 * s, y + 6.5 * s, 1.2 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawSprout(ctx, x, y, s, leafColour) {
  ctx.strokeStyle = leafColour;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y + 14 * s);
  ctx.quadraticCurveTo(x + 2 * s, y + 2 * s, x, y - 6 * s);
  ctx.stroke();
  leafShape(ctx, x - 10 * s, y - 6 * s, 11 * s, leafColour, -0.55);
  leafShape(ctx, x + 10 * s, y - 6 * s, 11 * s, leafColour, 0.55);
}

function drawRadish(ctx, crop, stage, x, y, s, ripe) {
  leafShape(ctx, x - 14 * s, y - 6 * s, 15 * s, crop.leaf, -0.5);
  leafShape(ctx, x + 14 * s, y - 6 * s, 15 * s, crop.leaf, 0.5);
  leafShape(ctx, x, y - 14 * s, 13 * s, '#57b25e', -0.1);
  if (stage === 3) {
    disc(ctx, x, y + 12 * s, 8 * s, crop.fruit);
    return;
  }
  // Ripe: a radish root half-buried in the soil — a broad red shoulder
  // above the ground line, a white tip nosing down, leaves on top.
  // Wide, not round, so it never reads as a berry.
  const soilY = y + 8 * s;
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, soilY);
  ctx.quadraticCurveTo(x - 22 * s, y - 6 * s, x, y - 6 * s);
  ctx.quadraticCurveTo(x + 22 * s, y - 6 * s, x + 22 * s, soilY);
  ctx.closePath();
  ctx.fill();
  // White root tip below the ground line.
  ctx.fillStyle = '#fff2f0';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, soilY);
  ctx.lineTo(x + 6 * s, soilY);
  ctx.quadraticCurveTo(x + 3 * s, y + 20 * s, x, y + 22 * s);
  ctx.quadraticCurveTo(x - 3 * s, y + 20 * s, x - 6 * s, soilY);
  ctx.closePath();
  ctx.fill();
  // Ground line, so the shoulder reads as half-buried, not floating.
  ctx.strokeStyle = 'rgba(90, 60, 30, 0.5)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 25 * s, soilY + 1 * s);
  ctx.lineTo(x + 25 * s, soilY + 1 * s);
  ctx.stroke();
  disc(ctx, x - 9 * s, y - 2 * s, 2.4 * s, '#ff8a80');
  disc(ctx, x + 8 * s, y + 1 * s, 2 * s, '#ff8a80');
}

function drawBerry(ctx, crop, stage, x, y, s, ripe) {
  leafShape(ctx, x - 20 * s, y + 6 * s, 16 * s, crop.leaf, -0.45);
  leafShape(ctx, x + 20 * s, y + 6 * s, 16 * s, crop.leaf, 0.45);
  leafShape(ctx, x - 9 * s, y - 12 * s, 14 * s, crop.leaf, -0.25);
  leafShape(ctx, x + 9 * s, y - 12 * s, 14 * s, crop.leaf, 0.25);
  const berries = ripe
    ? [[-13, 10, 8], [11, 12, 8], [0, 18, 8], [-4, 2, 6.5], [9, 2, 6]]
    : [[0, 8, 5]];
  for (const [dx, dy, r] of berries) {
    disc(ctx, x + dx * s, y + dy * s, r * s, crop.fruit);
    disc(ctx, x + dx * s - 2 * s, y + dy * s - 2 * s, r * 0.28 * s, '#ff7a8a');
  }
  // Tiny seed dots on the ripe berries.
  if (ripe) {
    ctx.fillStyle = '#ffd9de';
    for (const [dx, dy] of [[-13, 10], [11, 12], [0, 18]]) {
      disc(ctx, x + dx * s + 2 * s, y + dy * s, 1.1 * s, '#ffd9de');
    }
  }
}

function drawTomato(ctx, crop, stage, x, y, s, ripe) {
  ctx.strokeStyle = '#4c8a3a';
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(x, y + 24 * s);
  ctx.quadraticCurveTo(x - 8 * s, y, x - 4 * s, y - 16 * s);
  ctx.moveTo(x, y + 24 * s);
  ctx.quadraticCurveTo(x + 10 * s, y + 2 * s, x + 6 * s, y - 14 * s);
  ctx.stroke();
  leafShape(ctx, x - 18 * s, y - 2 * s, 14 * s, crop.leaf, -0.6);
  leafShape(ctx, x + 18 * s, y + 4 * s, 14 * s, crop.leaf, 0.6);
  leafShape(ctx, x, y - 16 * s, 13 * s, crop.leaf, 0);
  const fruits = ripe
    ? [[-13, 8, 9.5], [12, 10, 9.5], [0, 18, 9.5]]
    : [[-6, 6, 5], [8, 10, 5]];
  for (const [dx, dy, r] of fruits) {
    disc(ctx, x + dx * s, y + dy * s, r * s, crop.fruit);
    disc(ctx, x + dx * s - 3 * s, y + dy * s - 3 * s, r * 0.3 * s, '#ff7a6a');
    leafShape(ctx, x + dx * s, y + (dy - r - 2) * s, 4.5 * s, '#2f7a33', 0);
  }
}

function drawSunflower(ctx, crop, stage, x, y, s, ripe) {
  const tall = ripe ? 1 : 0.72;
  ctx.strokeStyle = '#4c8a3a';
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(x, y + 26 * s);
  ctx.quadraticCurveTo(x + 3 * s, y, x, y - 30 * s * tall);
  ctx.stroke();
  leafShape(ctx, x - 14 * s, y + 8 * s, 13 * s, crop.leaf, -0.6);
  leafShape(ctx, x + 14 * s, y + 14 * s, 13 * s, crop.leaf, 0.6);
  const headR = ripe ? 21 * s : 12 * s;
  const hy = y - 34 * s * tall;
  // Petals ring the face.
  ctx.fillStyle = crop.fruit;
  for (let p = 0; p < 12; p += 1) {
    const a = (p / 12) * Math.PI * 2;
    const px = x + Math.cos(a) * headR * 0.95;
    const py = hy + Math.sin(a) * headR * 0.95;
    ctx.beginPath();
    ctx.ellipse(px, py, headR * 0.42, headR * 0.24, a, 0, Math.PI * 2);
    ctx.fill();
  }
  disc(ctx, x, hy, headR * 0.72, '#7a4a21');
  disc(ctx, x - headR * 0.25, hy - headR * 0.2, headR * 0.12, '#9c6b30');
  disc(ctx, x + headR * 0.28, hy + headR * 0.18, headR * 0.1, '#9c6b30');
  disc(ctx, x + headR * 0.05, hy - headR * 0.35, headR * 0.09, '#9c6b30');
}

function drawPumpkin(ctx, crop, stage, x, y, s, ripe) {
  leafShape(ctx, x - 24 * s, y + 8 * s, 19 * s, crop.leaf, -0.4);
  leafShape(ctx, x + 22 * s, y + 2 * s, 19 * s, crop.leaf, 0.4);
  leafShape(ctx, x, y - 14 * s, 17 * s, crop.leaf, 0);
  // A curling vine.
  ctx.strokeStyle = '#3f7a33';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.arc(x + 24 * s, y - 16 * s, 7 * s, 0.4, Math.PI * 1.7);
  ctx.stroke();
  const rx = ripe ? 26 * s : 13 * s;
  const ry = ripe ? 20 * s : 10 * s;
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.ellipse(x, y + 12 * s, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  if (ripe) {
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 2 * s;
    for (const off of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x, y + 12 * s, rx * (1 - Math.abs(off) * 0.7), ry, 0, -0.6 + off, 0.6 + off * 0.2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4c8a3a';
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y + 12 * s - ry);
    ctx.quadraticCurveTo(x + 4 * s, y + 12 * s - ry - 10 * s, x + 8 * s, y + 12 * s - ry - 8 * s);
    ctx.stroke();
    disc(ctx, x - rx * 0.4, y + 12 * s - ry * 0.35, 3 * s, '#ffb066');
  }
}

/** One plant, drawn for its crop and growth stage, centred at (x, y). */
export function drawCrop(ctx, crop, stage, x, y, size, nowMs) {
  const s = size / 100;
  if (stage === 1) {
    drawSeedRow(ctx, x, y, s * 1.4);
    return;
  }
  if (stage === 2) {
    // Seedlings read at thumbnail size: bigger, and a vivid green
    // against the brown soil instead of the crop's own darker leaf.
    drawSprout(ctx, x, y, s * 1.4, '#4cbb5d');
    return;
  }
  const ripe = stage === 4;
  // Ripe plants breathe: a slow, small pulse so the eye finds them.
  const pulse = ripe ? 1 + Math.sin(nowMs / 320) * 0.045 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.translate(-x, -y);
  if (crop.kind === 'radish') drawRadish(ctx, crop, stage, x, y, s, ripe);
  else if (crop.kind === 'berry') drawBerry(ctx, crop, stage, x, y, s, ripe);
  else if (crop.kind === 'tomato') drawTomato(ctx, crop, stage, x, y, s, ripe);
  else if (crop.kind === 'sunflower') drawSunflower(ctx, crop, stage, x, y, s, ripe);
  else drawPumpkin(ctx, crop, stage, x, y, s, ripe);
  ctx.restore();
  if (ripe) {
    // A glint that sweeps the fruit, so ripe beds catch the light.
    const sweep = (nowMs / 900) % 1;
    ctx.globalAlpha = 0.35 * (1 - Math.abs(sweep - 0.5) * 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x - 30 * s + sweep * 60 * s, y - 6 * s, 7 * s, 12 * s, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** A watering can, tilted over the bed the player is about to water. */
function drawCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  ctx.fillStyle = '#4a90c4';
  rr(ctx, -16 * s, -8 * s, 32 * s, 20 * s, 6 * s);
  ctx.fill();
  ctx.fillStyle = '#3a78a8';
  rr(ctx, -16 * s, 6 * s, 32 * s, 6 * s, 3 * s);
  ctx.fill();
  ctx.strokeStyle = '#4a90c4';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(14 * s, -2 * s);
  ctx.lineTo(27 * s, -13 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-16 * s, 2 * s, 9 * s, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7cc4ec';
  disc(ctx, 29 * s, 3 * s, 3.2 * s, '#7cc4ec');
  disc(ctx, 32 * s, 10 * s, 3.2 * s, '#7cc4ec');
  disc(ctx, 26 * s, 11 * s, 3.2 * s, '#7cc4ec');
  disc(ctx, 35 * s, 19 * s, 3 * s, '#7cc4ec');
  disc(ctx, 30 * s, 26 * s, 2.6 * s, '#a5d8f5');
  ctx.restore();
}

// ---- the sky's drifting motes, one kind per season ----

function drawDrift(ctx, season, nowMs) {
  const kinds = {
    petal: { colour: 'rgba(255, 183, 197, 0.85)', size: 5, speed: 12, sway: 14 },
    pollen: { colour: 'rgba(255, 220, 90, 0.9)', size: 2.2, speed: 8, sway: 8 },
    leaf: { colour: 'rgba(224, 122, 42, 0.8)', size: 5.5, speed: 22, sway: 18 },
    snow: { colour: 'rgba(255, 255, 255, 0.95)', size: 2.8, speed: 16, sway: 10 },
  };
  const kind = kinds[season.drift] || kinds.pollen;
  for (let i = 0; i < 16; i += 1) {
    const seed = (i * 97 + 13) % 100;
    const x = (seed * 7.3 + Math.sin(nowMs / 1600 + i) * kind.sway + CANVAS_W) % CANVAS_W;
    const y = ((seed * 4.1 + (nowMs / 1000) * kind.speed) % (CANVAS_H + 20)) - 10;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(nowMs / 900 + i * 1.7) * 0.8);
    ctx.fillStyle = kind.colour;
    ctx.beginPath();
    ctx.ellipse(0, 0, kind.size, kind.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The whole garden: sky, lawn, beds, plants, rain, and the can in hand. */
export function drawScene(ctx, garden, hoverBed, nowMs) {
  const season = seasonFor(garden.day);
  const geo = bedGeometry();

  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(0.55, season.skyBottom);
  sky.addColorStop(1, season.lawn);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // The sun, high in the corner with a soft halo.
  disc(ctx, CANVAS_W - 48, 28, 15, season.sun);
  disc(ctx, CANVAS_W - 48, 28, 22, 'rgba(255, 220, 90, 0.28)');
  ctx.strokeStyle = 'rgba(255, 220, 90, 0.5)';
  ctx.lineWidth = 2;
  for (let ray = 0; ray < 8; ray += 1) {
    const a = (ray / 8) * Math.PI * 2 + nowMs / 9000;
    ctx.beginPath();
    ctx.moveTo(CANVAS_W - 48 + Math.cos(a) * 26, 28 + Math.sin(a) * 26);
    ctx.lineTo(CANVAS_W - 48 + Math.cos(a) * 32, 28 + Math.sin(a) * 32);
    ctx.stroke();
  }

  drawDrift(ctx, season, nowMs);

  // The lawn the beds sit on, its green changing with the season.
  ctx.fillStyle = season.lawn;
  rr(ctx, 8, OY - 16, CANVAS_W - 16, BED_ROWS * (BED + GAP) - GAP + 30, 22);
  ctx.fill();
  // A few grass tufts along the lawn's edge.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.lineWidth = 2;
  for (let tuft = 0; tuft < 22; tuft += 1) {
    const tx = 20 + ((tuft * 61) % (CANVAS_W - 40));
    const ty = OY - 16 + (tuft % 2 === 0 ? 6 : CANVAS_H - 96);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 3, ty - 7);
    ctx.moveTo(tx + 3, ty);
    ctx.lineTo(tx + 5, ty - 8);
    ctx.stroke();
  }

  for (let index = 0; index < garden.beds.length; index += 1) {
    const bed = garden.beds[index];
    const row = Math.floor(index / BED_COLS);
    const col = index % BED_COLS;
    const px = geo.x0 + col * (BED + GAP);
    const py = geo.y0 + row * (BED + GAP);
    const cx = px + BED / 2;
    const cy = py + BED / 2 + 8;

    // Soil: damp and dark when wet, dry and light otherwise, with furrows.
    ctx.fillStyle = bed.wet ? '#5f4630' : '#8a6b4f';
    rr(ctx, px, py, BED, BED, 16);
    ctx.fill();
    ctx.fillStyle = bed.wet ? '#52401f' : '#7d5f45';
    rr(ctx, px + 9, py + 9, BED - 18, BED - 18, 12);
    ctx.fill();
    ctx.strokeStyle = bed.wet ? 'rgba(0, 0, 0, 0.18)' : 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 2;
    for (let furrow = 1; furrow <= 3; furrow += 1) {
      const fy = py + 26 + furrow * 30;
      ctx.beginPath();
      ctx.moveTo(px + 16, fy);
      ctx.lineTo(px + BED - 16, fy);
      ctx.stroke();
    }
    for (let dot = 0; dot < 5; dot += 1) speckle(ctx, px, py, index * 5 + dot, bed.wet ? '#6b5636' : '#9c7c5c');
    if (bed.wet) {
      disc(ctx, px + 26, py + BED - 24, 3, '#7cc4ec');
      disc(ctx, px + BED - 28, py + 22, 3, '#7cc4ec');
      disc(ctx, px + BED / 2, py + BED - 18, 3, '#7cc4ec');
      ctx.fillStyle = 'rgba(124, 196, 236, 0.35)';
      rr(ctx, px + 12, py + BED - 14, BED - 24, 5, 2);
      ctx.fill();
    }

    if (bed.crop) {
      const crop = cropById(bed.crop);
      const stage = bedStage(bed);
      drawCrop(ctx, crop, stage, cx, cy, 125, nowMs);
      // Growth dots: gold for points earned, hollow for points to go.
      const dotY = py + BED - 12;
      const startX = cx - ((crop.need - 1) * 10) / 2;
      for (let dot = 0; dot < crop.need; dot += 1) {
        disc(ctx, startX + dot * 10, dotY, 4, dot < bed.points ? '#ffd94d' : 'rgba(255, 255, 255, 0.45)');
      }
      ctx.fillStyle = '#fff8e6';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(crop.label, cx, py + 22);
      if (stage === 4) {
        // Ripe beds get a golden rim and a label, so they are easy to spot.
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 3;
        rr(ctx, px + 2, py + 2, BED - 4, BED - 4, 14);
        ctx.stroke();
        ctx.fillStyle = '#7a4a21';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('可收获', cx, py + BED - 30);
      }
    } else {
      ctx.fillStyle = 'rgba(255, 248, 230, 0.55)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('空地', cx, cy + 4);
    }

    // Hovered bed: a white rim, and the can when it is in hand.
    if (hoverBed === index) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      rr(ctx, px + 2, py + 2, BED - 4, BED - 4, 14);
      ctx.stroke();
      if (garden.tool === 'water') drawCan(ctx, cx, py - 8, 1.7);
    }
  }

  // Rain: diagonal streaks over the whole field.
  if (garden.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(90, 140, 190, 0.55)';
    ctx.lineWidth = 2;
    for (let streak = 0; streak < 26; streak += 1) {
      const x = (streak * 53 + (nowMs / 40) % 60) % CANVAS_W;
      const y = (streak * 97) % CANVAS_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 8, y + 18);
      ctx.stroke();
    }
  }
}
