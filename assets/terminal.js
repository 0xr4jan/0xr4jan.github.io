"use strict";
// terminal
const FLAGS = [
  "1986f12242b476dcd93263e64781f74e0f3947d7b07c857cdadef097eb5a384f",
  "16fe172f50d145980c756a4ebc0dd0baaba058bcc36ece3a94e29da422a92bb1",
  "3040a14619f96b6eac6a2145375ed2298b0ee09665862cbb081b181c069f861d",
];
let found = new Set((store.get("flags") || "").split(",").filter(f => FLAGS.includes(f)));
const FILES = {
  "about.txt": "Rajan Kumar\nmath student\ninto: deep tech, web3\ngoal: offensive security",
  "secret.enc": "ENWNA{pnrfne_jnf_jrnx}",
  "vault.rsa": "n = 3233\ne = 17\nc = 1306\nfind m, submit RAJAN{m}\nhint: factor n",
  "rules.txt": "only test systems you own or have permission to test",
};
const out = $("#out"),
  input = $("#in"),
  hist = [];
let hp = 0;
function say(text, cls) {
  const d = document.createElement("div");
  if (cls) d.className = cls;
  d.textContent = text;
  out.append(d);
  while (out.childElementCount > 300) out.firstChild.remove();
  out.scrollTop = out.scrollHeight;
}
const CMDS = {
  help: () =>
    "whoami            who is this\nls, cat <file>    look around\nctf               the challenge\nflag <answer>     submit a flag\nhash <text>       SHA-256\nb64d <text>       decode base64\nrot <n> <text>    rotate letters\nfactor <n>        split a number into primes\nmode <set>        " +
    Object.keys(SETS).join(", ") +
    "\nopen <page>       home, lab, path, log, places\nmatrix, glitch, sudo su, exit, clear",
  whoami: () => FILES["about.txt"],
  ls: () => Object.keys(FILES).join("   "),
  cat: a => (a ? (Object.hasOwn(FILES, a) ? FILES[a] : `cat: ${a}: no such file`) : "usage: cat <file>"),
  ctf: () =>
    `Flags found: ${found.size} of 3\n1  home page source\n2  cat secret.enc\n3  cat vault.rsa\nformat: RAJAN{...}`,
  async flag(a) {
    if (!a) return "usage: flag RAJAN{...}";
    const h = await sha(a.trim());
    if (!FLAGS.includes(h)) return "Wrong flag.";
    if (found.has(h)) return "You already have that one.";
    found.add(h);
    store.set("flags", [...found].join(","));
    if (found.size < 3) return `Correct. ${found.size} of 3.`;
    setRoot(true);
    return "Correct. 3 of 3.\nroot unlocked.";
  },
  hash: a => (a ? sha(a) : "usage: hash <text>"),
  b64d(a) {
    try {
      return new TextDecoder().decode(Uint8Array.from(atob(a), c => c.charCodeAt(0))) || "usage: b64d <text>";
    } catch {
      return "invalid base64";
    }
  },
  rot(a) {
    const m = a.match(/^(-?\d+)\s+(.+)$/);
    return m ? rot(m[2], m[1] % 26) : "usage: rot <n> <text>";
  },
  factor(a) {
    let n = Number(a);
    if (!/^\d+$/.test(a) || n < 2 || n > 1e12) return "usage: factor <n>   (2 to 10^12)";
    const f = [];
    for (let p = 2; p * p <= n; p++)
      while (n % p === 0) {
        f.push(p);
        n /= p;
      }
    if (n > 1) f.push(n);
    return `${a} = ${f.join(" x ")}` + (f.length === 1 ? "  (prime)" : "");
  },
  mode(a) {
    if (!Object.hasOwn(SETS, a)) return "Pick one: " + Object.keys(SETS).join(", ");
    store.set("mode", a);
    return `portrait set to ${a}, see the home page`;
  },
  open(a) {
    const p = { home: "/", lab: "/lab/", path: "/path/", log: "/log/", places: "/places/" };
    if (!Object.hasOwn(p, a)) return "usage: open home | lab | path | log | places";
    location.href = p[a];
    return "opening " + a;
  },
  matrix: fullRain,
  glitch() {
    setRoot(root.classList.contains("root"));
    return "zzzt";
  },
  sudo(a) {
    if (a !== "su") return "Try: sudo su";
    setRoot(true);
    return "uid=0(root)";
  },
  exit() {
    setRoot(false);
    return "logout";
  },
  clear() {
    out.textContent = "";
  },
};
async function run(line) {
  line = line.trim();
  if (!line) return;
  say($("#ps1").textContent + " " + line, "c");
  hist.push(line);
  hp = hist.length;
  const [, name, arg] = line.match(/^(\S+)\s*([\s\S]*)$/),
    key = name.toLowerCase();
  if (!Object.hasOwn(CMDS, key)) return say(`${name}: command not found. Type help.`, "e");
  try {
    const r = await CMDS[key](arg.trim());
    if (r) say(r);
  } catch {
    say("That needs a secure (https) page.", "e");
  }
}
$("#form").addEventListener("submit", e => {
  e.preventDefault();
  const v = input.value;
  input.value = "";
  run(v);
});
input.addEventListener("keydown", e => {
  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault();
    hp = Math.max(0, Math.min(hist.length, hp + (e.key === "ArrowUp" ? -1 : 1)));
    input.value = hist[hp] || "";
  }
});
document.querySelectorAll("[data-run]").forEach(b => (b.onclick = () => run(b.dataset.run)));
setRoot(root.classList.contains("root"), true);
say(`connected to ${HANDLE}. type help.`, "d");
