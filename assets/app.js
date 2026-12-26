"use strict";
const HANDLE = "0xr4jan";
const GITHUB = "https://github.com/0xr4jan";

const $ = s => document.querySelector(s);
const root = document.documentElement;
const setText = (id, text) => ($(id).textContent = text);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DATA = (window.ASCII_DATA ||= {});
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const LUT = new Uint8Array(128);
[...B64].forEach((c, i) => (LUT[c.charCodeAt(0)] = i));
const decode = s => Uint8Array.from(s, c => LUT[c.charCodeAt(0)]);
const rnd = n => (Math.random() * n) | 0;
const css = v => getComputedStyle(root).getPropertyValue(v).trim();
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
const NOISE = "01<>/\\{}[]#$%&*+=?;:√∑∫πλ∂≠";
document.querySelectorAll("[data-handle]").forEach(e => (e.textContent = HANDLE));
document.querySelectorAll("[data-gh]").forEach(e => (e.href = GITHUB));

// glyph grid: every picture on the site goes through this
const grids = [];
class Grid {
  constructor(canvas, cols, rows, ratio = 1.84) {
    Object.assign(this, { canvas, cols, rows, ratio, g: canvas.getContext("2d"), visible: false });
    this.atlas = document.createElement("canvas");
    this.ag = this.atlas.getContext("2d");
    this.fit();
    grids.push(this);
    new ResizeObserver(() => this.fit()).observe(canvas.parentElement);
    new IntersectionObserver(e => (this.visible = e[e.length - 1].isIntersecting)).observe(canvas);
  }
  fit() {
    const dpr = Math.min(devicePixelRatio || 1, 2),
      p = this.canvas.parentElement,
      cs = getComputedStyle(p);
    const w = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const cw = Math.max(2, Math.floor((w * dpr) / this.cols)),
      ch = Math.round(cw * this.ratio);
    if (cw === this.cw && dpr === this.dpr) return;
    Object.assign(this, { cw, ch, dpr });
    this.canvas.width = cw * this.cols;
    this.canvas.height = ch * this.rows;
    this.canvas.style.width = this.canvas.width / dpr + "px";
    this.recolor();
    this.dirty = true;
  }
  recolor() {
    this.slots = new Map();
    this.colors = [css("--hot"), css("--alt"), css("--ink")];
    this.atlas.width = this.cw * 64;
    this.atlas.height = this.ch * 40;
    this.ag.font = `700 ${Math.round(this.ch * 0.92)}px ${css("--mono")}`;
    this.ag.textAlign = "center";
    this.ag.textBaseline = "middle";
    this.dirty = true;
  }
  clear() {
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
  /* shade 0..7, tint 0 main, 1 accent, 2 ink */
  put(x, y, c, shade, tint = 0) {
    const key = c.charCodeAt(0) * 32 + shade * 4 + tint;
    let s = this.slots.get(key);
    if (s === undefined) {
      s = this.slots.size;
      if (s >= 2560) {
        this.recolor();
        s = 0;
      }
      this.slots.set(key, s);
      this.ag.globalAlpha = 0.16 + (0.84 * shade) / 7;
      this.ag.fillStyle = this.colors[tint];
      this.ag.save();
      this.ag.beginPath();
      this.ag.rect((s % 64) * this.cw, (s >> 6) * this.ch, this.cw, this.ch);
      this.ag.clip();
      this.ag.fillText(c, ((s % 64) + 0.5) * this.cw, ((s >> 6) + 0.54) * this.ch);
      this.ag.restore();
    }
    this.g.drawImage(
      this.atlas,
      (s % 64) * this.cw,
      (s >> 6) * this.ch,
      this.cw,
      this.ch,
      x * this.cw,
      y * this.ch,
      this.cw,
      this.ch,
    );
  }
}
const loops = [];
const every = (ms, grid, fn) => loops.push({ ms, grid, fn, t: -1e9 });
const track = (el, grid) => {
  const p = { x: -99, y: -99 };
  el.addEventListener("pointermove", e => {
    const r = el.getBoundingClientRect();
    p.x = ((e.clientX - r.left) / r.width) * grid.cols;
    p.y = ((e.clientY - r.top) / r.height) * grid.rows;
  });
  el.addEventListener("pointerleave", () => (p.x = p.y = -99));
  return p;
};

// brightness of one cell in a clip or a photo at a given moment
function sampler(src) {
  if (src.clip) {
    const frames = src.clip.map(decode);
    const n = frames.length;
    return (x, y, t) => {
      // forwards then backwards, so it loops without a jump
      const i = calm ? 0 : t % (2 * n - 2);
      return frames[i < n ? i : 2 * n - 2 - i][y * 120 + x];
    };
  }
  const fg = decode(src.fg);
  const bg = src.bg && decode(src.bg);
  return (x, y, t) => {
    const v = fg[y * 120 + x];
    if (v > 3) return calm ? v : Math.max(4, Math.min(63, v + 7 * Math.sin(x * 0.09 + y * 0.16 - t * 0.13)));
    if (!bg) return 0;
    // scenery drifts slowly behind the person
    const bx = x + (calm ? 0 : Math.round(3 * Math.sin(t * 0.035)));
    return bx < 0 || bx >= 120 ? 0 : bg[y * 120 + bx];
  };
}

// shared state
const SETS = {
  ascii: " .:-=+*#%@",
  binary: "01",
  math: " ·-+=×÷√∂∑π∞∆Ω",
  blocks: " ░░▒▒▓▓█",
  name: "RAJANKUMAR",
};
let glitch = 0;

// background rain
const rain = $("#rain"),
  rg = rain.getContext("2d");
let cols = [];
function sizeRain() {
  rain.width = innerWidth;
  rain.height = innerHeight;
  cols = Array.from({ length: Math.ceil(innerWidth / 16) }, () => rnd(innerHeight / 16));
}
function rainStep() {
  rg.globalCompositeOperation = "destination-out";
  rg.fillStyle = "rgba(0,0,0,.1)";
  rg.fillRect(0, 0, rain.width, rain.height);
  rg.globalCompositeOperation = "source-over";
  rg.fillStyle = css("--hot");
  rg.font = "15px " + css("--mono");
  cols.forEach((y, i) => {
    rg.fillText(NOISE[rnd(NOISE.length)], i * 16, y * 16);
    cols[i] = y * 16 > rain.height && Math.random() > 0.96 ? 0 : y + 1;
  });
}
addEventListener("resize", sizeRain);
sizeRain();
every(75, null, () => rain.classList.contains("full") && rainStep());
function fullRain() {
  if (calm) return "Animation is off because your system asks for reduced motion.";
  rain.classList.add("full");
  const end = () => {
    rain.classList.remove("full");
    removeEventListener("keydown", end);
    removeEventListener("pointerdown", end);
  };
  setTimeout(() => {
    addEventListener("keydown", end);
    addEventListener("pointerdown", end);
  }, 250);
  setTimeout(end, 9000);
  return "press any key to stop";
}
requestAnimationFrame(function frame(t) {
  for (const l of loops)
    if (t - l.t >= l.ms && (!l.grid || l.grid.visible)) {
      l.t = t;
      l.fn();
    }
  requestAnimationFrame(frame);
});

// root mode
function setRoot(on, quiet) {
  try {
    sessionStorage.setItem("root", on ? 1 : "");
  } catch {}
  root.classList.toggle("root", on);
  $("#root").setAttribute("aria-pressed", on);
  $("#root").textContent = on ? "drop root" : "go root";
  $("#uid").textContent = on ? "#" : "$";
  if ($("#ps1")) $("#ps1").textContent = (on ? "root" : "guest") + "@" + HANDLE + (on ? ":~#" : ":~$");
  grids.forEach(g => g.recolor());
  glitch = calm ? 0 : 8;
  if (quiet) return;
  const m = $("#top");
  m.classList.remove("shake");
  void m.offsetWidth;
  m.classList.add("shake");
}
$("#root").onclick = () => setRoot(!root.classList.contains("root"));
try {
  if (sessionStorage.getItem("root")) setRoot(true, true);
} catch {}

// hash and rotate
const sha = async s =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
const rot = (s, k) =>
  s.replace(/[a-z]/gi, c => {
    const b = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + k + 26) % 26) + b);
  });

// clock in the status bar
const clock = $("#clock");
const tickClock = () => (clock.textContent = new Date().toTimeString().slice(0, 8));
if (clock) {
  tickClock();
  setInterval(tickClock, 1000);
}
