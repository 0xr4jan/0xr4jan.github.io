"use strict";
// Log entries, newest first. To add one, copy a block, paste it at the top and edit it.
// A blank line in text starts a new paragraph. code and tags can be left out.
const entries = [
  {
    date: "2026-12-26",
    title: "Site online",
    tags: ["site"],
    text: `First version is up. HTML, CSS and JavaScript, no framework.

The portrait on the home page is a 47 frame clip and three photos, each stored as 120 x 58 brightness values and drawn as text.`,
  },
  {
    date: "2026-12-26",
    title: "How the Caesar cracker works",
    tags: ["crypto", "math"],
    text: `There are only 26 shifts, so try all of them. For each one, count the letters and compare with normal English, where e is about 12.7% and z almost never shows up.

The shift with the smallest chi-squared score is the key. Very short messages can fool it.`,
    code: `score = sum((seen - expected)**2 / expected)`,
  },
  {
    date: "2026-12-26",
    title: "Why mining takes many tries",
    tags: ["web3", "math"],
    text: `A SHA-256 hash looks random, so each hex digit is 0 with chance 1/16. Three zeros in a row is 1/16 x 1/16 x 1/16 = 1 in 4096.

That is only the average. "block 1: rajan was here" needed 9751 tries.`,
    code: `sha256("block 1: rajan was here9750") = 000cb953468753a0...`,
  },
];
