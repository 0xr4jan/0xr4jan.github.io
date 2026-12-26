"use strict";
// Home page portrait: one short clip and three photos stored as brightness grids.
// The scene and the character set change together every few seconds.
const W = 120;
const H = 58;
const STEP = 5000;
const HOLD = 20000;

// the clip is the biggest file, so the photos start and it joins once it has loaded
const scenes = DATA.photos.map(sampler);
const modes = Object.keys(SETS);
const saved = store.get("mode");
const portrait = new Grid($("#face"), W, H);
const pointer = track(portrait.canvas, portrait);

let prev = null;
let current = { scene: 0, mode: modes.includes(saved) ? saved : "ascii" };
let nextChange = performance.now() + (saved ? HOLD : STEP * 1.6);
let tick = 0;

// each column has its own wipe line moving down, new scene above it, old one below
const wipe = new Float32Array(W);
const wipeSpeed = new Float32Array(W);
const drops = Array.from({ length: 12 }, () => ({ x: rnd(W), y: -rnd(H) }));

function show(scene, mode) {
  prev = current;
  current = { scene, mode };
  startWipe();
  markMode();
}

function startWipe() {
  for (let x = 0; x < W; x++) {
    wipe[x] = calm ? H + 9 : -rnd(14);
    wipeSpeed[x] = 1.5 + Math.random() * 1.6;
  }
}

function glyph(mode, v, x, y) {
  const set = SETS[mode];
  if (mode === "binary") return set[(x * 7 + y * 13 + ((x * y) >> 3)) & 1];
  if (mode === "name") return set[(x + y * 3) % set.length];
  return set[Math.min(set.length - 1, (v * set.length) >> 6)];
}

const noise = () => NOISE[rnd(NOISE.length)];

function drawPortrait() {
  const now = performance.now();
  if (!calm && now > nextChange) {
    nextChange = now + STEP;
    show((current.scene + 1) % scenes.length, modes[(modes.indexOf(current.mode) + 1) % modes.length]);
  }
  tick++;

  const tearing = glitch > 0;
  const tearY = tearing ? rnd(H) : -99;
  const tearX = tearing ? rnd(17) - 8 : 0;
  if (tearing) glitch--;

  portrait.clear();
  portrait.g.fillStyle = portrait.colors[0];
  for (let x = 0; x < W; x++) {
    if (wipe[x] < H + 9) wipe[x] += wipeSpeed[x];
    for (let y = 0; y < H; y++) {
      const behind = wipe[x] - y;
      if (behind >= 0 && behind < 5 && wipe[x] < H + 5) {
        portrait.put(x, y, noise(), 7 - Math.floor(behind), behind < 1.6 ? 2 : 0);
        continue;
      }
      const layer = behind >= 0 ? current : prev;
      if (!layer) continue;
      const torn = y >= tearY && y < tearY + 7;
      const sx = torn ? x + tearX : x;
      const v = sx < 0 || sx >= W ? 0 : scenes[layer.scene](sx, y, tick);
      if (v < 4) continue;

      portrait.g.globalAlpha = (v / 63) ** 1.6 * 0.5;
      portrait.g.fillRect(x * portrait.cw, y * portrait.ch, portrait.cw, portrait.ch);
      portrait.g.globalAlpha = 1;

      const near = (x - pointer.x) ** 2 + ((y - pointer.y) * 1.84) ** 2 < 90;
      const c = near ? noise() : glyph(layer.mode, v, x, y);
      if (c !== " ") portrait.put(x, y, c, v >> 3, near || torn ? 1 : v > 47 ? 2 : 0);
    }
  }

  if (calm) return;
  for (const d of drops) {
    d.y += 1;
    if (d.y > H + 6) Object.assign(d, { x: rnd(W), y: -rnd(30) });
    for (let i = 0; i < 5; i++) {
      const y = d.y - i;
      if (y >= 0 && y < H) portrait.put(d.x, y, noise(), 6 - i, i ? 0 : 2);
    }
  }
}

const modeButtons = modes.map(m => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = m;
  // picking one by hand pauses the rotation for a while
  b.onclick = () => {
    store.set("mode", m);
    nextChange = performance.now() + HOLD;
    show(current.scene, m);
  };
  return b;
});
function markMode() {
  for (const b of modeButtons) b.setAttribute("aria-pressed", b.textContent === current.mode);
}

$(".modes").append(...modeButtons);
$("#cells").textContent = (W * H).toLocaleString("en-US");
portrait.canvas.addEventListener("click", () => {
  nextChange = performance.now() + STEP;
  show((current.scene + 1) % scenes.length, current.mode);
});
startWipe();
markMode();
every(calm ? 400 : 67, portrait, drawPortrait);

addEventListener("DOMContentLoaded", () => {
  if (!DATA.face) return;
  scenes.unshift(sampler({ clip: DATA.face.f }));
  // still in the first moment: open with the clip, otherwise carry on with the photo
  if (tick < 12 && !prev) return;
  current.scene++;
  if (prev) prev.scene++;
});
