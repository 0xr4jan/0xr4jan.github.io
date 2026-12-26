"use strict";
// each step on the path has a small file that gets typed into the editor
const files = [
  {
    name: "gcd.py",
    code: `def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

print(gcd(1071, 462))`,
    out: "21",
  },
  {
    name: "block.py",
    code: `from hashlib import sha256

nonce = 0
while True:
    data = f"block{nonce}".encode()
    h = sha256(data).hexdigest()
    if h.startswith("000"):
        break
    nonce += 1

print(nonce, h[:16])`,
    out: "31 0005e531415c92c3",
  },
  {
    name: "net.sh",
    code: `# what is this machine talking to
ip addr show
ss -tuln
ping -c 1 127.0.0.1
python3 -m http.server 8000`,
  },
  {
    name: "solve.sh",
    code: `file chall
strings chall | grep -i flag
xxd chall | head -20
chmod +x chall && ./chall`,
  },
  {
    name: "lab.sh",
    code: `# local practice box only
nmap -sV 10.0.2.15
curl -sI http://10.0.2.15 | grep -i server
find / -perm -4000 2>/dev/null`,
  },
  {
    name: "scope.yml",
    code: `permission: written
in_scope: listed hosts only
data: look, never keep
report: every finding, with a fix`,
  },
];

const RULES =
  /(#.*)|("[^"]*")|\b(def|while|return|if|break|from|import|print|True|in|and|find|grep|file|strings|curl|nmap|ping|chmod|head|ss|ip|xxd|python3)\b|(^\w+(?=:))|\b(\d[\d.]*)\b/gm;
const KIND = ["", "note", "str", "key", "key", "num"];

function tokens(code) {
  const list = [];
  let last = 0;
  for (const m of code.matchAll(RULES)) {
    if (m.index > last) list.push(["", code.slice(last, m.index)]);
    list.push([KIND[m.findIndex((g, i) => i && g !== undefined)], m[0]]);
    last = m.index + m[0].length;
  }
  list.push(["", code.slice(last)]);
  return list;
}

const editor = $("#code");
const gutter = $("#gutter");
const result = $("#result");
const steps = [...document.querySelectorAll(".steps button")];
let active = -1;
let run = 0;

function paint(list, count) {
  editor.textContent = "";
  for (const [kind, text] of list) {
    if (count <= 0) break;
    const span = document.createElement("span");
    span.className = kind;
    span.textContent = text.slice(0, count);
    count -= text.length;
    editor.append(span);
  }
}

const sleep = ms => new Promise(done => setTimeout(done, ms));
async function open(i, stay) {
  const me = ++run;
  const file = files[i];
  const list = tokens(file.code);
  active = i;
  steps.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
  $("#file").textContent = file.name;
  gutter.textContent = file.code
    .split("\n")
    .map((_, n) => n + 1)
    .join("\n");
  result.textContent = "";
  if (calm) paint(list, Infinity);
  else
    for (let n = 1; n <= file.code.length; n += 2) {
      paint(list, n + 1);
      await sleep(24);
      if (me !== run) return;
    }
  if (file.out) result.textContent = `$ python ${file.name}\n${file.out}`;
  if (calm) return;
  await sleep(stay);
  if (me === run) open((i + 1) % files.length, 3200);
}
steps.forEach((b, i) => (b.onclick = () => open(i, 15000)));

// activity bars on the steps that are in progress
const bars = [...document.querySelectorAll(".busy")];
const SPIN = "|/-\\";
let beat = 0;
if (!calm)
  setInterval(() => {
    beat++;
    bars.forEach((el, n) => {
      const at = Math.abs(((beat + n * 7) % 26) - 13);
      el.textContent = SPIN[beat % 4] + " [" + ".".repeat(at) + "###" + ".".repeat(13 - at) + "]";
    });
  }, 110);
open(0, 3200);
