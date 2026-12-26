"use strict";
// each input event starts async hashing, so only the latest result may draw
const latest = fn => {
  let id = 0;
  return async () => {
    const me = ++id;
    await fn(() => me === id);
  };
};
const mark = (text, cls) => {
  const s = document.createElement("span");
  s.textContent = text;
  if (cls) s.className = cls;
  return s;
};
const NEED_HTTPS = "Hashing needs a secure (https) page.";

// avalanche: how many of the 256 hash bits differ between two texts
{
  const a = $("#ava");
  const b = $("#avb");
  const bits = hex => [...hex].map(h => parseInt(h, 16).toString(2).padStart(4, "0")).join("");
  const update = latest(async fresh => {
    let x, y;
    try {
      [x, y] = (await Promise.all([sha(a.value), sha(b.value)])).map(bits);
    } catch {
      return setText("#avinfo", NEED_HTTPS);
    }
    if (!fresh()) return;
    let changed = 0;
    $("#avbits").replaceChildren(
      ...[...y].map((bit, i) => {
        const flip = bit !== x[i];
        changed += flip;
        return mark(bit, flip ? "flip" : "");
      }),
    );
    setText("#avinfo", `${changed} of 256 bits changed (${Math.round((changed / 256) * 100)}%)`);
  });
  a.oninput = b.oninput = update;
  update();
}

// Merkle tree over four transactions
{
  const inputs = [...document.querySelectorAll("#txs input")];
  let before = {};
  const update = latest(async fresh => {
    let leaf, left, right, top;
    try {
      leaf = await Promise.all(inputs.map(i => sha(i.value)));
      [left, right] = await Promise.all([sha(leaf[0] + leaf[1]), sha(leaf[2] + leaf[3])]);
      top = await sha(left + right);
    } catch {
      return setText("#tree", NEED_HTTPS);
    }
    if (!fresh()) return;
    const now = { root: top, l: left, r: right, 0: leaf[0], 1: leaf[1], 2: leaf[2], 3: leaf[3] };
    const node = k => mark(now[k].slice(0, 12), before[k] && before[k] !== now[k] ? "flip" : "same");
    $("#tree").replaceChildren(
      "root ",
      node("root"),
      "\n├── ",
      node("l"),
      "\n│   ├── ",
      node(0),
      "  tx 1\n│   └── ",
      node(1),
      "  tx 2",
      "\n└── ",
      node("r"),
      "\n    ├── ",
      node(2),
      "  tx 3\n    └── ",
      node(3),
      "  tx 4",
    );
    before = now;
  });
  inputs.forEach(i => (i.oninput = update));
  update();
}

// textbook RSA with small primes, one letter at a time
{
  const isPrime = n => {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const power = (base, exp, mod) => {
    let r = 1n;
    for (base %= mod; exp > 0n; exp >>= 1n) {
      if (exp & 1n) r = (r * base) % mod;
      base = (base * base) % mod;
    }
    return r;
  };
  const inverse = (e, m) => {
    let [a, b, x, y] = [e, m, 1, 0];
    while (b) {
      const q = Math.floor(a / b);
      [a, b, x, y] = [b, a - q * b, y, x - q * y];
    }
    return ((x % m) + m) % m;
  };
  const solve = () => {
    const p = Number($("#rsap").value);
    const q = Number($("#rsaq").value);
    const text = $("#rsam").value;
    if (!isPrime(p) || !isPrime(q)) return `${isPrime(p) ? q || "q" : p || "p"} is not prime`;
    if (p === q) return "p and q must be different";
    if (p > 9999 || q > 9999) return "keep p and q under 10000";
    const n = p * q;
    const phi = (p - 1) * (q - 1);
    const codes = [...text].map(c => c.codePointAt(0));
    if (codes.some(c => c >= n)) return `n = ${n} is too small for this text`;
    let e = 3;
    while (gcd(e, phi) !== 1) e += 2;
    const d = inverse(e, phi);
    const locked = codes.map(c => power(BigInt(c), BigInt(e), BigInt(n)));
    const opened = locked.map(c => String.fromCodePoint(Number(power(c, BigInt(d), BigInt(n))))).join("");
    return `n = ${n}   phi = ${phi}\npublic  e = ${e}\nprivate d = ${d}\nlocked  ${locked.join(" ")}\nopened  ${opened}`;
  };
  const update = () => setText("#rsaout", solve());
  for (const id of ["#rsap", "#rsaq", "#rsam"]) $(id).oninput = update;
  update();
}

// filter buttons above the windows
{
  const buttons = [...document.querySelectorAll(".filter button")];
  const windows = [...document.querySelectorAll(".lab > article")];
  for (const b of buttons)
    b.onclick = () => {
      buttons.forEach(o => o.setAttribute("aria-pressed", o === b));
      for (const w of windows) w.hidden = b.value !== "all" && !w.dataset.kind.split(" ").includes(b.value);
    };
}
