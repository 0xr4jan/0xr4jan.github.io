"use strict";
// Full-page background: a picture drawn with the site's own source code.
// The code scrolls, the picture stays, and the pointer works like a torch.
class Backdrop extends Grid {
  fit() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const cw = Math.round((innerWidth < 700 ? 8 : 9) * dpr);
    const ch = Math.round(cw * this.ratio);
    const cols = Math.ceil((innerWidth * dpr) / cw);
    const rows = Math.ceil((innerHeight * dpr) / ch);
    if (cols === this.cols && rows === this.rows && cw === this.cw) return;
    Object.assign(this, { cw, ch, dpr, cols, rows });
    this.canvas.width = cols * cw;
    this.canvas.height = rows * ch;
    this.canvas.style.width = this.canvas.width / dpr + "px";
    this.drops = Array.from({ length: Math.ceil(cols / 5) }, () => ({
      x: rnd(cols),
      y: rnd(rows * 2) - rows,
    }));
    this.recolor();
  }
  recolor() {
    super.recolor();
    // what is on screen now, so only cells that changed get drawn again
    this.shown = new Int32Array(this.cols * this.rows).fill(-1);
    this.lit = new Float32Array(this.cols * this.rows);
    this.clear();
  }
}

// the building only: cells with a bluish or grey colour are sky
const still = id => {
  const d = DATA[id];
  const levels = decode(d.l);
  const colors = decode(d.k);
  const warm = d.p.map(c => parseInt(c.slice(1, 3), 16) - parseInt(c.slice(5, 7), 16) > 12);
  return { w: d.c, h: d.r, at: (x, y) => (warm[colors[y * d.c + x]] ? levels[y * d.c + x] : 0) };
};
const photo = i => ({ w: 120, h: 58, at: sampler(DATA.photos[i]) });
const wave = {
  w: 120,
  h: 58,
  at(x, y, t) {
    const dx = x - 78;
    const dy = (y - 26) * 1.84;
    const r = Math.sqrt(dx * dx + dy * dy);
    return Math.max(
      0,
      40 * Math.sin(r * 0.24 - t * 0.12) * Math.exp(-r / 58) + 14 * Math.sin(x * 0.11 + t * 0.03),
    );
  },
};

// focus is the column kept in view when the screen is too narrow for the whole picture
const pictures = {
  home: () => ({ ...still("lotus"), focus: 100, fill: true }),
  lab: () => ({ ...wave, focus: 78 }),
  path: () => ({ ...photo(1), focus: 42 }),
  log: () => ({ ...still("gate"), focus: 40 }),
  places: () => ({ ...photo(0), focus: 60 }),
  terminal: () => ({ w: 120, h: 58, at: sampler({ clip: DATA.face.f }), focus: 58 }),
};

{
  const picture = pictures[document.body.dataset.page]();
  const bg = new Backdrop($("#bg"), 0, 0);
  const code = [Grid, Backdrop, sampler, setRoot, rainStep, fullRain, sha, rot]
    .map(String)
    .join(" ")
    .replace(/\s+/g, " ");
  const torch = { x: -99, y: -99 };
  addEventListener("pointermove", e => {
    torch.x = (e.clientX * bg.dpr) / bg.cw;
    torch.y = (e.clientY * bg.dpr) / bg.ch;
  });
  addEventListener("resize", () => bg.fit());

  let t = 0;
  const draw = () => {
    t++;
    const { cols, rows } = bg;
    const scale = picture.fill ? Math.max(rows / picture.h, cols / picture.w) : rows / picture.h;
    const width = picture.w * scale;
    const left =
      width > cols ? Math.min(0, Math.max(cols - width, cols / 2 - picture.focus * scale)) : cols - width;
    const top = rows - picture.h * scale;
    const { shown, lit } = bg;
    lit.fill(0);
    if (!calm)
      for (const d of bg.drops) {
        if (++d.y > rows + 10) Object.assign(d, { x: rnd(cols), y: -rnd(rows) });
        for (let i = 0; i < 9; i++) {
          const y = d.y - i;
          if (y >= 0 && y < rows && d.x < cols) lit[y * cols + d.x] = 6 - i * 0.6;
        }
      }

    for (let y = 0; y < rows; y++) {
      // rows move on at different moments, which also spreads the work out
      const scroll = calm ? 0 : Math.floor((t + ((y * 7) % 24)) / 24);
      const py = Math.floor((y - top) / scale);
      for (let x = 0; x < cols; x++) {
        const n = y * cols + x;
        const c = code[((y + scroll) * cols + x) % code.length];
        const px = Math.floor((x - left) / scale);
        const inside = px >= 0 && px < picture.w && py >= 0 && py < picture.h;
        let v = inside ? picture.at(px, py, t >> 1) / 9 : 0;
        const far = (x - torch.x) ** 2 + ((y - torch.y) * 1.84) ** 2;
        if (far < 260) v += 4 * (1 - far / 260);
        if (lit[n] > v) v = lit[n];
        const shade = Math.max(0, Math.min(7, Math.round(v)));
        const tint = lit[n] > 5.5 ? 2 : 0;
        const key = c.charCodeAt(0) * 32 + shade * 4 + tint;
        if (shown[n] === key) continue;
        shown[n] = key;
        bg.g.clearRect(x * bg.cw, y * bg.ch, bg.cw, bg.ch);
        if (shade > 1) {
          bg.g.globalAlpha = (shade / 7) ** 1.5 * 0.42;
          bg.g.fillStyle = bg.colors[0];
          bg.g.fillRect(x * bg.cw, y * bg.ch, bg.cw, bg.ch);
          bg.g.globalAlpha = 1;
        }
        if (c !== " ") bg.put(x, y, c, shade, tint);
      }
    }
  };
  every(calm ? 1000 : 85, bg, draw);
}
