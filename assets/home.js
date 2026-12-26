"use strict";
// name built from glyphs
{
  const C = 92,
    R = 25,
    grid = new Grid($("#name"), C, R),
    mouse = track(grid.canvas, grid);
  const t = document.createElement("canvas");
  t.width = C * 6;
  t.height = R * 11;
  const g = t.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff";
  g.textBaseline = "alphabetic";
  for (const [word, y] of [
    ["RAJAN", 128],
    ["KUMAR", 268],
  ]) {
    g.save();
    g.font = "900 172px Arial Black, Arial, sans-serif";
    g.translate(2, y);
    g.scale((t.width - 4) / g.measureText(word).width, 1);
    g.fillText(word, 0, 0);
    g.restore();
  }
  const px = g.getImageData(0, 0, t.width, t.height).data,
    on = [];
  for (let y = 0; y < R; y++)
    for (let x = 0; x < C; x++) {
      let s = 0;
      for (let j = 0; j < 11; j += 2)
        for (let i = 0; i < 6; i += 2) s += px[((y * 11 + j) * t.width + x * 6 + i) * 4 + 3];
      on.push(s / 18 / 255);
    }
  let k = 0;
  every(calm ? 400 : 70, grid, () => {
    k++;
    grid.clear();
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        const v = on[y * C + x];
        if (v < 0.3) continue;
        const settled = calm || k * 2.4 > x + rnd(14),
          near = (x - mouse.x) ** 2 + ((y - mouse.y) * 1.84) ** 2 < 60;
        const word = y < 12.5 ? "RAJAN" : "KUMAR",
          wild = !settled || near || (!calm && Math.random() < 0.004);
        grid.put(
          x,
          y,
          wild ? NOISE[rnd(NOISE.length)] : v < 0.62 ? "+" : word[(x + y) % 5],
          v < 0.62 ? 3 : 7,
          wild ? 1 : y < 12.5 ? 2 : 0,
        );
      }
  });
}

// intro lines, typed like a shell session
{
  const rows = [...document.querySelectorAll(".intro dd")].map(el => ({ el, text: el.textContent }));
  const formulas = ["e^(iπ) + 1 = 0", "z = z² + c", "c = m^e mod n", "a² + b² = c²", "52 41 4a 41 4e"];
  const typed = $("#typed");
  const pause = ms => new Promise(done => setTimeout(done, ms));
  async function intro() {
    for (const r of rows) r.el.textContent = "";
    await pause(500);
    for (const r of rows) {
      for (let n = 1; n <= r.text.length; n++) {
        r.el.textContent = r.text.slice(0, n);
        await pause(38);
      }
      await pause(180);
    }
    for (let i = 0; ; i = (i + 1) % formulas.length) {
      const f = formulas[i];
      for (let n = 1; n <= f.length; n++) {
        typed.textContent = f.slice(0, n);
        await pause(60);
      }
      await pause(2400);
      for (let n = f.length; n >= 0; n--) {
        typed.textContent = f.slice(0, n);
        await pause(22);
      }
    }
  }
  if (calm) typed.textContent = formulas[0];
  else intro();
}

// boot, once per tab
{
  let seen = calm;
  try {
    seen = seen || sessionStorage.getItem("boot") || location.hash;
    sessionStorage.setItem("boot", 1);
  } catch {}
  if (!seen) {
    const boot = $("#boot"),
      log = $("#bootlog"),
      lines = [
        `${HANDLE} bios`,
        "memory check ....... ok",
        "mount /lab ......... ok",
        "mount /terminal .... ok",
        "decode face ........ 47 frames",
        "",
        "login: guest",
      ];
    boot.classList.add("on");
    let i = 0;
    const end = () => {
      clearInterval(iv);
      boot.classList.add("off");
      setTimeout(() => boot.classList.remove("on"), 380);
      removeEventListener("keydown", end);
    };
    const iv = setInterval(() => {
      if (i < lines.length) log.textContent += lines[i++] + "\n";
      else end();
    }, 210);
    boot.addEventListener("click", end);
    addEventListener("keydown", end);
  }
}
