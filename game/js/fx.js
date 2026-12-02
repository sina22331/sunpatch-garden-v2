// fx.js — the garden's particles and floating words: soil kicked up by a
// seed, droplets from the can, petals on a harvest, sparks from a sale.
// The board owns one particle list; the painter draws it every frame, and
// the rules burst new ones when something happens. Nothing here is random
// in a way the game depends on — particles are decoration only.

function randomBetween(low, high) {
  return low + Math.random() * (high - low);
}

export function createFx() {
  const sparks = [];
  const floats = [];

  function puff(x, y, colour, count, speed, size, life, gravity) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const push = randomBetween(speed * 0.3, speed);
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * push,
        vy: Math.sin(angle) * push - speed * 0.4,
        size: randomBetween(size * 0.6, size * 1.3),
        colour,
        life: randomBetween(life * 0.6, life),
        age: 0,
        gravity,
        round: true,
      });
    }
  }

  return {
    get busy() {
      return sparks.length > 0 || floats.length > 0;
    },
    // Soil crumbs when a seed goes in.
    sowBurst(x, y) {
      puff(x, y, '#7a5a3a', 10, 70, 3.5, 0.55, 260);
      puff(x, y, '#5f4630', 6, 50, 2.5, 0.45, 260);
    },
    // Droplets arcing down onto a bed.
    waterBurst(x, y) {
      for (let i = 0; i < 12; i += 1) {
        sparks.push({
          x: x + randomBetween(-26, 26),
          y: y - randomBetween(30, 70),
          vx: randomBetween(-14, 14),
          vy: randomBetween(60, 130),
          size: randomBetween(2, 3.6),
          colour: '#7cc4ec',
          life: randomBetween(0.35, 0.6),
          age: 0,
          gravity: 320,
          round: true,
        });
      }
    },
    // Petals and stars when a crop is picked.
    reapBurst(x, y, petalColour) {
      puff(x, y, petalColour, 8, 60, 4, 0.8, 60);
      puff(x, y, '#ffd94d', 6, 90, 3, 0.6, 120);
    },
    // Golden sparks when coins change hands.
    coinBurst(x, y) {
      puff(x, y, '#f2b705', 10, 110, 3, 0.7, 180);
      puff(x, y, '#ffe98a', 6, 80, 2.4, 0.6, 140);
    },
    // A word that rises and fades, like "+12" over the wallet.
    floatText(x, y, text, colour) {
      floats.push({ x, y, text, colour, age: 0, life: 1.1 });
    },
    update(dt) {
      const step = Math.min(dt, 0.05);
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const p = sparks[i];
        p.age += step;
        if (p.age >= p.life) {
          sparks.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
      }
      for (let i = floats.length - 1; i >= 0; i -= 1) {
        const f = floats[i];
        f.age += step;
        f.y -= 26 * step;
        if (f.age >= f.life) floats.splice(i, 1);
      }
    },
    draw(ctx) {
      for (const p of sparks) {
        const left = 1 - p.age / p.life;
        ctx.globalAlpha = Math.max(0, left);
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + left * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px sans-serif';
      for (const f of floats) {
        const left = 1 - f.age / f.life;
        ctx.globalAlpha = Math.max(0, Math.min(1, left * 1.6));
        ctx.fillStyle = f.colour;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
    },
  };
}
