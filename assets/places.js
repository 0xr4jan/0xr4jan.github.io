"use strict";
// landmark pictures: printed row by row, then refreshed by a moving scan line
for (const id of ["lotus", "gate"]) {
  const { c: cols, r: rows, l, k, p: palette } = DATA[id];
  const levels = decode(l);
  const colors = decode(k);
  const grid = new Grid($("#" + id), cols, rows);
  const g = grid.g;
  let row = 0;

  const printRow = (y, scan) => {
    g.font = `700 ${Math.round(grid.ch * 0.95)}px ${css("--mono")}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.clearRect(0, y * grid.ch, grid.canvas.width, grid.ch);
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      g.fillStyle = scan ? css("--hot") : palette[colors[i]];
      g.globalAlpha = 0.28;
      g.fillRect(x * grid.cw, y * grid.ch, grid.cw, grid.ch);
      g.globalAlpha = 1;
      const c = scan ? NOISE[rnd(NOISE.length)] : SETS.ascii[(levels[i] * 10) >> 6];
      g.fillText(c, (x + 0.5) * grid.cw, (y + 0.54) * grid.ch);
    }
  };

  every(45, grid, () => {
    if (grid.dirty) {
      grid.dirty = false;
      grid.clear();
      row = 0;
      if (calm) for (let y = 0; y < rows; y++) printRow(y);
    }
    if (calm) return;
    printRow(row);
    row = (row + 1) % rows;
    printRow(row, true);
  });
}
