"use strict";
// torus
{
  const C = 84,
    R = 40,
    grid = new Grid($("#torus"), C, R),
    el = grid.canvas,
    Z = new Float32Array(C * R),
    L = new Float32Array(C * R);
  let a = 1,
    b = 0.4,
    va = 0.035,
    vb = 0.018,
    held = null;
  el.addEventListener("pointerdown", e => {
    held = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", e => {
    if (!held) return;
    vb = (e.clientX - held[0]) * 0.012;
    va = (e.clientY - held[1]) * 0.012;
    a += va;
    b += vb;
    held = [e.clientX, e.clientY];
    grid.dirty = true;
  });
  for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => (held = null));
  every(40, grid, () => {
    if (calm && !grid.dirty) return;
    grid.dirty = false;
    if (!held && !calm) {
      a += va;
      b += vb;
      va += (0.035 - va) * 0.02;
      vb += (0.018 - vb) * 0.02;
    }
    Z.fill(0);
    L.fill(-1);
    const ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b);
    for (let j = 0; j < 6.283; j += 0.05) {
      const ct = Math.cos(j),
        st = Math.sin(j);
      for (let i = 0; i < 6.283; i += 0.016) {
        const cp = Math.cos(i),
          sp = Math.sin(i),
          cx = 2 + ct;
        const x = cx * (cb * cp + sa * sb * sp) - st * ca * sb,
          y = cx * (sb * cp - sa * cb * sp) + st * ca * cb,
          z = 1 / (5.6 + ca * cx * sp + st * sa);
        const X = (C / 2 + 66 * z * x) | 0,
          Y = (R / 2 - 36 * z * y) | 0,
          o = Y * C + X;
        if (X < 0 || X >= C || Y < 0 || Y >= R || z <= Z[o]) continue;
        Z[o] = z;
        L[o] = cp * ct * sb - ca * ct * sp - sa * st + cb * (ca * st - ct * sa * sp);
      }
    }
    grid.clear();
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        const l = L[y * C + x];
        if (Z[y * C + x]) {
          const n = Math.max(0, Math.min(11, (l * 8) | 0));
          grid.put(x, y, ".,-~:;=!*#$@"[n], Math.min(7, 2 + (n >> 1)), n > 9 ? 2 : 0);
        }
      }
  });
}

// Mandelbrot
{
  const C = 84,
    R = 40,
    grid = new Grid($("#fractal"), C, R);
  let k = 0;
  every(66, grid, () => {
    if (calm && !grid.dirty) return;
    grid.dirty = false;
    const zoom = calm ? 60 : Math.pow(1.022, k++ % 520),
      s = 3.2 / zoom / C,
      max = (70 + Math.log2(zoom) * 14) | 0;
    grid.clear();
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        const cr = -0.743643887 + (x - C / 2) * s,
          ci = 0.131825904 + (y - R / 2) * s * 1.84;
        let a = 0,
          b = 0,
          n = 0;
        while (n < max && a * a + b * b < 4) {
          const t = a * a - b * b + cr;
          b = 2 * a * b + ci;
          a = t;
          n++;
        }
        if (n < max)
          grid.put(
            x,
            y,
            "·-+=×÷√∂∑π∞∆Ω"[n % 13],
            Math.min(7, 1 + ((((n * 7) / max) * 2.2) | 0)),
            n > max * 0.55 ? 1 : 0,
          );
      }
  });
}

// block miner, cipher cracker
$("#mine").onclick = async e => {
  const b = e.currentTarget,
    out = $("#mineout"),
    data = $("#blk").value,
    t0 = performance.now();
  b.disabled = true;
  try {
    for (let n = 0; ; n++) {
      const h = await sha(data + n),
        hit = h.startsWith("000");
      if (hit || n % 97 === 0)
        out.textContent =
          `nonce  ${n}\nhash   ${h}` +
          (hit
            ? `\nmined in ${((performance.now() - t0) / 1000).toFixed(2)}s after ${(n + 1).toLocaleString("en-US")} hashes`
            : "");
      if (hit) break;
    }
  } catch {
    out.textContent = "Hashing needs a secure (https) page.";
  }
  b.disabled = false;
};
const FREQ = [
  8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2, 6.1, 7, 0.15, 0.77, 4, 2.4, 6.7, 7.5, 1.9, 0.1, 6, 6.3, 9.1, 2.8, 0.98,
  2.4, 0.15, 2, 0.07,
];
function crack(s) {
  let best = [1 / 0, 0];
  const n = (s.match(/[a-z]/gi) || []).length;
  if (!n) return null;
  for (let k = 0; k < 26; k++) {
    const c = Array(26).fill(0);
    for (const ch of rot(s, -k).toLowerCase()) if (ch >= "a" && ch <= "z") c[ch.charCodeAt(0) - 97]++;
    const x = c.reduce((t, o, i) => t + (o - (n * FREQ[i]) / 100) ** 2 / ((n * FREQ[i]) / 100), 0);
    if (x < best[0]) best = [x, k];
  }
  return { key: best[1], text: rot(s, -best[1]) };
}
$("#crack").onclick = e => {
  const s = $("#cph").value,
    r = crack(s),
    out = $("#crackout"),
    b = e.currentTarget;
  if (!r) {
    out.textContent = "No letters in input.";
    return;
  }
  let k = calm ? 26 : 0;
  b.disabled = true;
  (function step() {
    if (k < 26) {
      out.textContent = `key    trying ${k}\nplain  ${rot(s, -k)}`;
      k++;
      return setTimeout(step, 45);
    }
    out.textContent = `key    ${r.key}\nplain  ${r.text}`;
    b.disabled = false;
  })();
};
