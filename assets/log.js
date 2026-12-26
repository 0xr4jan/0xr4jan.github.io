"use strict";
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

// short id like a git commit, taken from the entry itself
async function shortHash(entry) {
  try {
    return (await sha(entry.date + entry.title)).slice(0, 7);
  } catch {
    return "0000000";
  }
}

async function showLog() {
  for (const entry of entries) {
    const id = await shortHash(entry);

    const link = el("a");
    link.href = "#" + id;
    link.append(el("b", "", id), el("span", "", entry.title));
    const item = el("li");
    item.append(link);
    $("#index").append(item);

    const post = el("article", "win");
    post.id = id;
    const cap = el("div", "cap");
    const date = el("time", "", entry.date);
    date.dateTime = entry.date;
    cap.append(el("span", "", id), date);
    const body = el("div", "in");
    body.append(el("h2", "", entry.title));
    for (const p of entry.text.split(/\n\s*\n/)) body.append(el("p", "", p.trim()));
    if (entry.code) body.append(el("pre", "", entry.code));
    if (entry.tags) body.append(el("div", "tags", entry.tags.map(t => "#" + t).join(" ")));
    post.append(cap, body);
    $("#posts").append(post);
  }
  $("#count").textContent = entries.length;
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
showLog();
