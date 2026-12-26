"use strict";
const LW = 84;
const LH = 40;

// tesseract: rotate 16 corners in 4D, project to 3D, then to the screen
{
  const grid = new Grid($("#tesseract"), LW, LH);
  const corners = Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].map(b => ((i >> b) & 1 ? 1 : -1)));
  const edges = [];
  for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) if (!((i >> b) & 1)) edges.push([i, i | (1 << b)]);
  const depth = new Float32Array(LW * LH);
  let a = 0.5;
  let turn = 0;
  let held = null;
  grid.canvas.addEventListener("pointerdown", e => {
    held = e.clientX;
    grid.canvas.setPointerCapture(e.pointerId);
  });
  grid.canvas.addEventListener("pointermove", e => {
    if (held === null) return;
    turn += (e.clientX - held) * 0.012;
    held = e.clientX;
    grid.dirty = true;
  });
  for (const n of ["pointerup", "pointercancel"]) grid.canvas.addEventListener(n, () => (held = null));

  const spin = (p, i, j, angle) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    [p[i], p[j]] = [p[i] * c - p[j] * s, p[i] * s + p[j] * c];
  };
  every(45, grid, () => {
    if (calm && !grid.dirty) return;
    grid.dirty = false;
    if (!calm) a += 0.018;
    const pts = corners.map(c => {
      const p = [...c];
      spin(p, 0, 3, a);
      spin(p, 1, 2, a * 0.6);
      spin(p, 0, 2, turn + 0.4);
      const w = 2.6 / (3.1 - p[3]);
      const z = 1 / (4.2 - p[2] * w);
      return [LW / 2 + p[0] * w * z * 78, LH / 2 + p[1] * w * z * 42, z];
    });
    depth.fill(0);
    for (const [i, j] of edges) {
      const [p, q] = [pts[i], pts[j]];
      const steps = Math.ceil(Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]))) || 1;
      for (let s = 0; s <= steps; s++) {
        const k = s / steps;
        const x = Math.round(p[0] + (q[0] - p[0]) * k);
        const y = Math.round(p[1] + (q[1] - p[1]) * k);
        if (x < 0 || x >= LW || y < 0 || y >= LH) continue;
        depth[y * LW + x] = Math.max(depth[y * LW + x], p[2] + (q[2] - p[2]) * k);
      }
    }
    grid.clear();
    for (let i = 0; i < depth.length; i++) {
      if (!depth[i]) continue;
      const k = Math.max(0, Math.min(1, (depth[i] - 0.17) / 0.22));
      grid.put(i % LW, (i / LW) | 0, ".:-=+*#%"[(k * 7.9) | 0], 2 + Math.round(k * 5));
    }
    for (const [x, y] of pts) {
      const cx = Math.round(x);
      const cy = Math.round(y);
      if (cx >= 0 && cx < LW && cy >= 0 && cy < LH) grid.put(cx, cy, "@", 7, 1);
    }
  });
}

// Conway's Game of Life on a wrapped board, drag to draw
{
  const grid = new Grid($("#life"), LW, LH);
  let board = new Uint8Array(LW * LH);
  let next = new Uint8Array(LW * LH);
  let age = new Uint8Array(LW * LH);
  let gen = 0;
  let still = 0;
  let last = 0;
  const seed = () => {
    for (let i = 0; i < board.length; i++) board[i] = Math.random() < 0.24 ? 1 : 0;
    age.fill(0);
    gen = still = 0;
    grid.dirty = true;
  };
  const at = e => {
    const r = grid.canvas.getBoundingClientRect();
    return [
      Math.floor(((e.clientX - r.left) / r.width) * LW),
      Math.floor(((e.clientY - r.top) / r.height) * LH),
    ];
  };
  const draw = e => {
    const [x, y] = at(e);
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [-1, 0],
      [1, -1],
    ])
      board[((y + dy + LH) % LH) * LW + ((x + dx + LW) % LW)] = 1;
    grid.dirty = true;
  };
  let drawing = false;
  grid.canvas.addEventListener("pointerdown", e => {
    drawing = true;
    draw(e);
  });
  grid.canvas.addEventListener("pointermove", e => drawing && draw(e));
  addEventListener("pointerup", () => (drawing = false));
  addEventListener("pointercancel", () => (drawing = false));

  function step() {
    let alive = 0;
    for (let y = 0; y < LH; y++) {
      const up = ((y + LH - 1) % LH) * LW;
      const mid = y * LW;
      const down = ((y + 1) % LH) * LW;
      for (let x = 0; x < LW; x++) {
        const l = (x + LW - 1) % LW;
        const r = (x + 1) % LW;
        const n =
          board[up + l] +
          board[up + x] +
          board[up + r] +
          board[mid + l] +
          board[mid + r] +
          board[down + l] +
          board[down + x] +
          board[down + r];
        const on = n === 3 || (n === 2 && board[mid + x]) ? 1 : 0;
        next[mid + x] = on;
        age[mid + x] = on ? Math.min(200, age[mid + x] + 1) : 0;
        alive += on;
      }
    }
    [board, next] = [next, board];
    gen++;
    // settled into still life and blinkers: start again
    still = Math.abs(alive - last) < 3 ? still + 1 : 0;
    last = alive;
    if (still > 90 || alive < 12) seed();
    return alive;
  }
  seed();
  $("#lifenew").onclick = seed;
  every(95, grid, () => {
    if (calm && !grid.dirty) return;
    grid.dirty = false;
    const alive = calm || drawing ? board.reduce((s, v) => s + v, 0) : step();
    grid.clear();
    for (let i = 0; i < board.length; i++) {
      if (!board[i]) continue;
      const old = age[i];
      grid.put(
        i % LW,
        (i / LW) | 0,
        old < 2 ? "@" : old < 6 ? "#" : old < 20 ? "*" : "+",
        old < 2 ? 7 : old < 6 ? 6 : 4,
        old < 2 ? 2 : 0,
      );
    }
    setText("#lifeinfo", `gen ${gen}  alive ${alive}`);
  });
}

// maze: carved by a random walk with backtracking, solved by breadth-first search
{
  const W2 = 83;
  const H2 = 39;
  const grid = new Grid($("#maze"), LW, LH);
  const start = W2 + 1;
  const goal = (H2 - 2) * W2 + W2 - 2;
  let cell, stack, queue, from, trail, stage, hold;
  const reset = () => {
    cell = new Uint8Array(W2 * H2); // 0 wall, 1 open, 2 visited, 3 path
    cell[start] = 1;
    stack = [start];
    queue = [start];
    from = new Int32Array(W2 * H2).fill(-1);
    from[start] = start;
    trail = [];
    stage = "carve";
    hold = 0;
  };
  function carve() {
    while (stack.length) {
      const at = stack[stack.length - 1];
      const x = at % W2;
      const y = (at / W2) | 0;
      const ways = [];
      if (x > 2 && !cell[at - 2]) ways.push(-1);
      if (x < W2 - 3 && !cell[at + 2]) ways.push(1);
      if (y > 2 && !cell[at - 2 * W2]) ways.push(-W2);
      if (y < H2 - 3 && !cell[at + 2 * W2]) ways.push(W2);
      if (!ways.length) {
        stack.pop();
        continue;
      }
      const d = ways[rnd(ways.length)];
      cell[at + d] = cell[at + 2 * d] = 1;
      stack.push(at + 2 * d);
      return;
    }
    stage = "search";
  }
  function search() {
    const at = queue.shift();
    cell[at] = 2;
    if (at === goal) {
      for (let p = goal; p !== start; p = from[p]) trail.push(p);
      trail.push(start);
      stage = "walk";
      return;
    }
    for (const d of [1, -1, W2, -W2])
      if (cell[at + d] === 1 && from[at + d] < 0) {
        from[at + d] = at;
        queue.push(at + d);
      }
  }
  let length = 0;
  const work = () => {
    if (stage === "carve") carve();
    else if (stage === "search") search();
    else if (stage === "walk") {
      if (!length) length = trail.length;
      if (trail.length) cell[trail.pop()] = 3;
      else stage = "done";
    }
  };
  reset();
  if (calm) while (stage !== "done") work();
  $("#mazenew").onclick = () => {
    reset();
    length = 0;
    if (calm) while (stage !== "done") work();
    grid.dirty = true;
  };
  every(45, grid, () => {
    if (calm && !grid.dirty) return;
    grid.dirty = false;
    if (!calm) {
      const speed = { carve: 9, search: 14, walk: 5, done: 0 }[stage];
      for (let i = 0; i < speed; i++) work();
      if (stage === "done" && ++hold > 70) {
        reset();
        length = 0;
      }
    }
    grid.clear();
    for (let i = 0; i < cell.length; i++) {
      const x = i % W2;
      const y = (i / W2) | 0;
      if (cell[i] === 0) grid.put(x, y, "#", 2);
      else if (cell[i] === 2) grid.put(x, y, ".", 5);
      else if (cell[i] === 3) grid.put(x, y, "@", 7, 1);
    }
    grid.put(1, 1, "S", 7, 2);
    grid.put(W2 - 2, H2 - 2, "E", 7, 2);
    setText("#mazeinfo", stage === "done" || stage === "walk" ? `path ${length} steps` : stage);
  });
}

// Ulam spiral: count outwards from the middle and mark the primes
{
  const grid = new Grid($("#primes"), LW, LH);
  const MAX = 7400;
  const smallest = new Uint16Array(MAX);
  for (let i = 2; i < MAX; i++) if (!smallest[i]) for (let j = i; j < MAX; j += i) smallest[j] ||= i;
  const number = new Int32Array(LW * LH);
  {
    let x = LW / 2;
    let y = LH / 2;
    let n = 1;
    let dx = 1;
    let dy = 0;
    for (let run = 1; n < MAX; run++)
      for (let turn = 0; turn < 2; turn++) {
        for (let i = 0; i < run && n < MAX; i++) {
          if (x >= 0 && x < LW && y >= 0 && y < LH) number[y * LW + x] = n;
          x += dx;
          y += dy;
          n++;
        }
        [dx, dy] = [dy, -dx];
      }
  }
  const factors = n => {
    const list = [];
    for (; n > 1; n /= smallest[n]) list.push(smallest[n]);
    return list;
  };
  const mouse = track(grid.canvas, grid);
  let shown = calm ? MAX : 1;
  every(60, grid, () => {
    if (!calm && shown < MAX) shown += 12 + shown * 0.02;
    grid.clear();
    const hx = Math.floor(mouse.x);
    const hy = Math.floor(mouse.y);
    for (let i = 0; i < number.length; i++) {
      const n = number[i];
      if (!n || n > shown) continue;
      const x = i % LW;
      const y = (i / LW) | 0;
      const prime = smallest[n] === n;
      if (x === hx && y === hy) grid.put(x, y, "@", 7, 1);
      else if (prime) {
        const fresh = shown < MAX && n > shown * 0.94;
        grid.put(x, y, "#", fresh || (!calm && Math.random() < 0.01) ? 7 : 5, fresh ? 2 : 0);
      } else grid.put(x, y, "·", 0);
    }
    const n = hx >= 0 && hx < LW && hy >= 0 && hy < LH ? number[hy * LW + hx] : 0;
    if (n > 1) setText("#primeinfo", smallest[n] === n ? `${n} is prime` : `${n} = ${factors(n).join(" x ")}`);
    else setText("#primeinfo", "point at a number");
  });
}

// a 2-10-10-1 neural network learning to split two groups of points
class Net {
  constructor(sizes) {
    this.layers = sizes.slice(1).map((n, i) => {
      const m = sizes[i];
      const w = Float64Array.from({ length: n * (m + 1) }, () => (Math.random() * 2 - 1) * Math.sqrt(3 / m));
      return {
        n,
        m,
        w,
        g: new Float64Array(w.length),
        a: new Float64Array(w.length),
        b: new Float64Array(w.length),
        out: new Float64Array(n),
        err: new Float64Array(n),
      };
    });
    this.t = 0;
  }
  run(input) {
    let x = input;
    for (const l of this.layers) {
      for (let j = 0; j < l.n; j++) {
        const o = j * (l.m + 1);
        let s = l.w[o + l.m];
        for (let i = 0; i < l.m; i++) s += l.w[o + i] * x[i];
        l.out[j] = Math.tanh(s);
      }
      x = l.out;
    }
    return x[0];
  }
  learn(points, rate) {
    for (const l of this.layers) l.g.fill(0);
    for (const p of points) {
      const y = this.run(p);
      for (let k = this.layers.length - 1; k >= 0; k--) {
        const l = this.layers[k];
        const after = this.layers[k + 1];
        const x = k ? this.layers[k - 1].out : p;
        for (let j = 0; j < l.n; j++) {
          let e = 0;
          if (!after) e = y - p[2];
          else for (let q = 0; q < after.n; q++) e += after.err[q] * after.w[q * (after.m + 1) + j];
          l.err[j] = e * (1 - l.out[j] ** 2);
          const o = j * (l.m + 1);
          for (let i = 0; i < l.m; i++) l.g[o + i] += l.err[j] * x[i];
          l.g[o + l.m] += l.err[j];
        }
      }
    }
    // Adam update
    this.t++;
    for (const l of this.layers)
      for (let i = 0; i < l.w.length; i++) {
        const g = l.g[i] / points.length;
        l.a[i] = 0.9 * l.a[i] + 0.1 * g;
        l.b[i] = 0.99 * l.b[i] + 0.01 * g * g;
        l.w[i] -= (rate * (l.a[i] / (1 - 0.9 ** this.t))) / (Math.sqrt(l.b[i] / (1 - 0.99 ** this.t)) + 1e-8);
      }
  }
}
{
  const grid = new Grid($("#neural"), LW, LH);
  const spread = () => (Math.random() * 2 - 1) * 0.95;
  const shapes = {
    circle: () => {
      const [x, y] = [spread(), spread()];
      return [x, y, x * x + y * y < 0.36 ? 1 : -1];
    },
    xor: () => {
      const [x, y] = [spread(), spread()];
      return [x, y, x * y > 0 ? 1 : -1];
    },
    waves: () => {
      const [x, y] = [spread(), spread()];
      return [x, y, y > 0.45 * Math.sin(x * 4.5) ? 1 : -1];
    },
  };
  const names = Object.keys(shapes);
  let turn = -1;
  let net, points, epoch, good;
  const begin = () => {
    turn = (turn + 1) % names.length;
    net = new Net([2, 10, 10, 1]);
    points = Array.from({ length: 130 }, shapes[names[turn]]);
    epoch = good = 0;
    if (calm) for (; epoch < 500; epoch++) net.learn(points, 0.02);
    grid.dirty = true;
  };
  begin();
  $("#neuralnew").onclick = begin;
  every(90, grid, () => {
    if (calm && !grid.dirty) return;
    grid.dirty = false;
    if (!calm) for (let i = 0; i < 2; i++, epoch++) net.learn(points, 0.02);
    grid.clear();
    const p = [0, 0];
    for (let y = 0; y < LH; y++)
      for (let x = 0; x < LW; x++) {
        p[0] = (x / (LW - 1)) * 2 - 1;
        p[1] = 1 - (y / (LH - 1)) * 2;
        const v = net.run(p);
        const k = Math.min(4, Math.abs(v) * 5) | 0;
        grid.put(x, y, " .:-="[k], k, v > 0 ? 0 : 1);
      }
    let right = 0;
    for (const q of points) {
      if (net.run(q) > 0 === q[2] > 0) right++;
      grid.put(
        Math.round(((q[0] + 1) / 2) * (LW - 1)),
        Math.round(((1 - q[1]) / 2) * (LH - 1)),
        q[2] > 0 ? "O" : "X",
        7,
        q[2] > 0 ? 2 : 1,
      );
    }
    const score = right / points.length;
    setText("#neuralinfo", `${names[turn]}  epoch ${epoch}  ${Math.round(score * 100)}%`);
    if (!calm && ((score > 0.98 && ++good > 45) || epoch > 1400)) begin();
  });
}
