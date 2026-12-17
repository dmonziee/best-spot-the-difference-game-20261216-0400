// Scenes (592x444). paint(ctx, variant, t): 0 = original, 1 = twin;
// panels differ only at planted differences; t animates both alike.
'use strict';

const PANEL_W = 592, PANEL_H = 444;

// Lanterns: [u along string, radius, body, rib]; null = missing lantern.
function lanternString(ctx, x0, y0, x1, y1, sag, lanterns, t) {
  stringCurve(ctx, x0, y0, x1, y1, sag, 'rgba(24,18,44,0.9)', 2);
  lanterns.forEach((lantern, i) => {
    if (!lantern) return;
    const p = quadPoint(x0, y0, x1, y1, sag, lantern[0]);
    const sway = Math.sin(t * 1.1 + i * 1.37 + x0 * 0.01) * 0.045;
    drawPaperLantern(ctx, p.x, p.y + 4, lantern[1], lantern[2], lantern[3], sway);
  });
}

function starField(ctx, seed, count, box, t) {
  scatterPoints(seed, count, box, 13).forEach((star, i) => {
    const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.39));
    withAlpha(ctx, twinkle * (1 - (star.y - box.y) / (box.h * 1.6)), () =>
      fillCircle(ctx, star.x, star.y, 0.8 + star.r * 1.5, '#fff6dd'));
    if (i % 17 === 0) drawSparkle(ctx, star.x, star.y, 5.5, '#ffeec2', twinkle * 0.8);
  });
}

/* 1 · Lantern Lane */

function paintLanternLane(ctx, variant, t) {
  const B = variant === 1;

  fillRect(ctx, 0, 0, PANEL_W, PANEL_H, vGrad(ctx, 0, 360, [
    [0, '#1c1f4e'], [0.42, '#3d2a63'], [0.72, '#8a4a6b'], [1, '#e08a4e'],
  ]));
  starField(ctx, seedFromWord('lane-stars'), 95, { x: 4, y: 4, w: 584, h: 205 }, t);
  drawMoon(ctx, 508, 64, B ? 17 : 25);

  quadStroke(ctx, -4, 78, 105, 92, 216, 62, 'rgba(20,16,40,0.85)', 1.8);
  drawBird(ctx, 68, 74, 0.82, '#3d3a63', '#8d86b8', '#2c2950');
  if (!B) drawBird(ctx, 104, 72, 0.78, '#54406b', '#b39ec4', '#3d2c52');
  drawBird(ctx, 140, 68, 0.85, '#3d3a63', '#8d86b8', '#2c2950');

  fillPoly(ctx, [0, 330, 0, 272, 46, 240, 96, 272, 150, 252, 196, 282,
    238, 258, 356, 258, 402, 284, 452, 254, 508, 280, 552, 256, 592, 278,
    592, 330], '#2e2450');
  for (const w of scatterPoints(seedFromWord('lane-far-windows'), 26,
    { x: 14, y: 268, w: 564, h: 44 }, 17)) {
    fillRect(ctx, w.x, w.y, 5, 7,
      w.r > 0.35 ? 'rgba(255,196,110,0.9)' : 'rgba(140,150,200,0.35)');
  }

  fillRect(ctx, 274, 168, 52, 172,
    vGrad(ctx, 150, 340, [[0, '#5d4470'], [1, '#453058']]));
  fillPoly(ctx, [266, 170, 300, 104, 334, 170], '#33254d');
  strokeLine(ctx, 300, 104, 300, 88, 2.4, '#241a3d');
  fillCircle(ctx, 300, 85, 3.4, AMBER);
  fillCircle(ctx, 300, 196, 23, CREAM);
  arcStroke(ctx, 300, 196, 23, 0, TAU, WOOD, 3.4);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    strokeLine(ctx, 300 + Math.sin(a) * 18.5, 196 - Math.cos(a) * 18.5,
      300 + Math.sin(a) * 21, 196 - Math.cos(a) * 21, 1.8, WOOD);
  }
  const hands = [[((B ? 7.58 : 7.08) % 12) / 12 * TAU, 11, 3.6],
    [(B ? 35 : 5) / 60 * TAU, 17, 2.6]];
  for (const [angle, len, width] of hands) {
    strokeLine(ctx, 300, 196, 300 + Math.sin(angle) * len,
      196 - Math.cos(angle) * len, width, '#3a2c22');
  }
  fillCircle(ctx, 300, 196, 2.8, RUBY);
  drawWindow(ctx, 288, 238, 24, 36, true, '#33254d');
  drawWindow(ctx, 288, 292, 24, 36, false, '#33254d');

  // Houses: x, wall top, width, wall gradient, roof, roof peak, chimney,
  // windows as [x, y, lit].
  paintLaneHouse(ctx, -6, 168, 140, ['#7a4a63', '#5d3850'], '#3a2b52', 118, true,
    [[22, 198, true], [76, 198, true], [22, 272, false]]);
  paintLaneHouse(ctx, 126, 198, 108, ['#8a5638', '#6e4230'], '#472c3d', 154, false,
    [[144, 224, !B], [188, 224, true]]);
  paintShopWindow(ctx, 138, 302, 84, 66, () => {
    for (const [jx, jy, jw, jh, fill] of [[152, 330, 17, 30, RED],
      [176, 326, 19, 34, '#e8a13c'], [199, 332, 15, 28, '#5d9e6e']]) {
      drawJar(ctx, jx, jy, jw, jh, fill, WOOD);
    }
  });

  paintLaneHouse(ctx, 366, 192, 108, ['#66508a', '#4f3d6e'], '#33254d', 148, false,
    [[384, 218, true], [428, 218, false]]);
  paintLaneHouse(ctx, 470, 160, 128, ['#96603e', '#7a4a30'], '#472c3d', 112, true,
    [[490, 188, true], [538, 188, true]]);
  drawAwning(ctx, 480, 276, 104, 30, RED, CREAM, 8);
  paintShopWindow(ctx, 484, 312, 96, 66, () => {
    for (const [lx, ly, lw, crust, slash] of [[512, 356, 40, '#d99a4e', '#b5762f'],
      [552, 356, 36, '#c9853e', '#a5662a'], [532, 336, 34, '#e3aa5c', '#bd8438']]) {
      drawLoaf(ctx, lx, ly, lw, crust, slash);
    }
  });
  drawHangingSign(ctx, 484, 234, 96, 30, B ? 'BAKFRY' : 'BAKERY', BARK, '#ffd9a0');

  paintLaneDoor(ctx, 402, 340, '#7a3b4d');
  drawPaperLantern(ctx, 452, 334, 11, PINK, '#d95d7e', Math.sin(t * 1.3 + 2) * 0.05);

  fillRect(ctx, 0, 338, PANEL_W, PANEL_H - 338,
    vGrad(ctx, 338, 444, [[0, '#55436e'], [1, '#372b4e']]));
  fillPoly(ctx, [238, 338, 356, 338, 452, 444, 150, 444],
    'rgba(255,190,110,0.10)');
  for (const c of scatterPoints(seedFromWord('lane-cobbles'), 130,
    { x: 6, y: 348, w: 580, h: 90 }, 21)) {
    const depth = (c.y - 348) / 90;
    fillEllipse(ctx, c.x, c.y, 9 + depth * 13, 3.4 + depth * 4.6,
      c.r > 0.5 ? 'rgba(255,225,190,0.10)' : 'rgba(16,12,36,0.20)');
  }
  fillEllipse(ctx, 330, 410, 48, 10.5, 'rgba(140,170,230,0.30)');
  fillEllipse(ctx, 318, 408, 26, 5.5, 'rgba(255,205,130,0.4)');
  drawSparkle(ctx, 344, 407, 6, '#ffeec2', 0.65 + 0.35 * Math.sin(t * 3));

  drawAwning(ctx, 14, 302, 198, 36, RED, CREAM, 8);
  strokeLine(ctx, 26, 338, 26, 404, 5, BARK);
  strokeLine(ctx, 200, 338, 200, 404, 5, BARK);
  fillRoundRect(ctx, 18, 382, 190, 14, 3, '#7a4a2a');
  fillRoundRect(ctx, 24, 396, 178, 34, 3, '#654026');
  for (let i = 0; i < 5; i++) strokeLine(ctx, 44 + i * 36, 398, 44 + i * 36, 428, 2.4, 'rgba(40,24,14,0.5)');
  paintFruitCrate(ctx, 58, 384, B ? '#7fb84e' : '#f08a2e', B ? '#5d943a' : '#d96f1e');
  paintFruitCrate(ctx, 118, 384, RED, '#a53a3a');
  fillRoundRect(ctx, 152, 360, 52, 24, 3, TAN);
  drawLoaf(ctx, 168, 364, 30, '#d99a4e', '#b5762f');
  drawLoaf(ctx, 192, 364, 28, '#c9853e', '#a5662a');
  drawJar(ctx, 30, 348, 18, 34, '#e8c84a', WOOD);
  drawBulbString(ctx, 22, 340, 206, 340, 9, 7,
    [GOLD, PINK, '#7fe8dc', AMBER], t, 0.7);
  drawPaperLantern(ctx, 206, 344, 10, '#e8574a', RUBY, Math.sin(t * 1.4 + 1) * 0.05);
  drawSparkle(ctx, 96, 330, 5, '#ffeec2', 0.5 + 0.4 * Math.sin(t * 2.6 + 1));

  fillRoundRect(ctx, 214, 414, 66, 30, 4, '#5d5470');
  fillRoundRect(ctx, 224, 396, 52, 22, 4, '#6b6282');
  fillRoundRect(ctx, 234, 380, 38, 18, 4, '#7a7094');
  drawSittingCat(ctx, 244, 382, 1.02, '#ece5d8', '#d3c8b4', false);
  if (B) {
    fillPath(ctx, RUBY, () => {
      ctx.moveTo(254, 338); ctx.lineTo(242, 330); ctx.lineTo(243, 346); ctx.closePath();
      ctx.moveTo(254, 338); ctx.lineTo(266, 330); ctx.lineTo(265, 346); ctx.closePath();
    });
    fillCircle(ctx, 254, 338, 3.6, '#96281b');
  }
  for (const [px, py, ps, leaf, bloom] of [[452, 428, 1.05, '#3f7d4e', B ? GOLD : PINK],
    [296, 432, 0.9, '#35704a', '#c9a0e8'], [566, 430, 0.95, '#3f7d4e', PINK]]) {
    drawPottedPlant(ctx, px, py, ps, leaf, bloom);
  }

  lanternString(ctx, 24, 126, 568, 110, 44, [
    [0.07, 15, '#e8574a', RUBY], [0.23, 16, AMBER, OCHRE],
    [0.40, 16, B ? '#9b6dd6' : TEAL, B ? '#7a4fb0' : '#2b8a7a'],
    [0.57, 16, PINK, '#d95d7e'], [0.73, 15, AMBER, OCHRE],
    [0.89, 15, '#e8574a', RUBY],
  ], t);
  lanternString(ctx, 92, 216, 518, 202, 32, [
    [0.09, 13, AMBER, OCHRE], [0.29, 14, PINK, '#d95d7e'],
    [0.50, 14, '#e8574a', RUBY],
    B ? null : [0.70, 14, TEAL, '#2b8a7a'],
    [0.90, 13, AMBER, OCHRE],
  ], t);
}

function paintLaneHouse(ctx, x, wallY, w, wall, roof, roofPeak, chimney, windows) {
  fillRect(ctx, x, wallY, w, PANEL_H - wallY,
    vGrad(ctx, wallY, PANEL_H, [[0, wall[0]], [1, wall[1]]]));
  for (let y = wallY + 16; y < PANEL_H; y += 17) {
    strokeLine(ctx, x, y, x + w, y, 1.4, 'rgba(30,18,30,0.13)');
  }
  fillPoly(ctx, [x - 8, wallY + 4, x + w / 2, roofPeak, x + w + 8, wallY + 4], roof);
  strokeLine(ctx, x - 8, wallY + 4, x + w / 2, roofPeak, 2, 'rgba(255,220,180,0.16)');
  if (chimney) {
    const cx = x + w * 0.72;
    const cy = roofPeak + (wallY - roofPeak) * 0.34;
    fillRect(ctx, cx - 9, cy - 26, 18, 30, '#5d4453');
    fillRoundRect(ctx, cx - 11, cy - 30, 22, 6, 2, '#4a3644');
  }
  for (const [wx, wy, lit] of windows) drawWindow(ctx, wx, wy, 30, 42, lit, '#3a2a3d');
}

// Framed glowing shop window; contents drawn between glass and frame lines.
function paintShopWindow(ctx, x, y, w, h, drawContents) {
  fillRoundRect(ctx, x, y, w, h, 4, UMBER);
  fillRect(ctx, x + 5, y + 5, w - 10, h - 10,
    vGrad(ctx, y + 4, y + h - 4, [[0, '#ffdf9e'], [1, '#e89a4a']]));
  drawContents();
  ctx.strokeStyle = UMBER;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  strokeLine(ctx, x + w / 2, y + 5, x + w / 2, y + h - 5, 3, UMBER);
}

function paintLaneDoor(ctx, x, y, colour) {
  const arch = (dx, sideY, ctrlY, fill) => fillPath(ctx, fill, () => {
    ctx.moveTo(x - 4 + dx, y + 86);
    ctx.lineTo(x - 4 + dx, y + sideY);
    ctx.quadraticCurveTo(x + 17, y + ctrlY, x + 38 - dx, y + sideY);
    ctx.lineTo(x + 38 - dx, y + 86);
    ctx.closePath();
  });
  arch(0, 16, -8, '#3a2a3d');
  arch(4, 17, -3, colour);
  fillCircle(ctx, x + 17, y + 26, 8, '#ffdf9e');
  arcStroke(ctx, x + 17, y + 26, 8, 0, TAU, '#3a2a3d', 2.2);
  strokeLine(ctx, x + 17, y + 40, x + 17, y + 84, 2, 'rgba(20,14,26,0.4)');
  fillCircle(ctx, x + 28, y + 58, 3, GOLD);
  fillRoundRect(ctx, x - 6, y + 84, 46, 7, 2.5, '#5d5470');
}

function paintFruitCrate(ctx, cx, baseY, fruit, shade) {
  const rng = makeRng(seedFromWord('crate' + cx));
  for (let i = 0; i < 9; i++) {
    const fx = cx - 19 + (i % 3) * 19 + randRange(rng, -2.5, 2.5);
    const fy = baseY - 26 - Math.floor(i / 3) * 13 + randRange(rng, -1.5, 1.5);
    fillCircle(ctx, fx, fy, 10.5, i % 3 === 1 ? shade : fruit);
    fillCircle(ctx, fx - 3.4, fy - 3.6, 3, 'rgba(255,255,240,0.55)');
    strokeLine(ctx, fx, fy - 10, fx + 2, fy - 14, 1.8, '#4a6e35');
  }
  fillRoundRect(ctx, cx - 27, baseY - 24, 54, 24, 3, TAN);
  strokeLine(ctx, cx - 27, baseY - 12, cx + 27, baseY - 12, 2, 'rgba(50,30,16,0.55)');
  fillRoundRect(ctx, cx - 27, baseY - 24, 54, 5, 2, '#a06a3c');
}

const SCENE_LANTERN_LANE = {
  id: 'lantern-lane', name: 'Lantern Lane',
  tagline: 'A lamplit village street at dusk', paint: paintLanternLane,
  differences: diffList([
    [508, 64, 48, 'The moon shrank a little.'],
    [104, 62, 30, 'One bird left the wire.'],
    [242, 188, 34, 'A lantern changed its colour.'],
    [391, 240, 32, 'A lantern is missing from the lower string.'],
    [300, 196, 34, 'The clock tower tells a later time.'],
    [159, 245, 34, 'A window went dark.'],
    [532, 249, 40, 'The bakery sign lost a letter.'],
    [58, 356, 34, 'The oranges turned into green apples.'],
    [254, 340, 30, 'The lane cat is wearing a bow.'],
    [452, 398, 32, 'The doorstep flowers changed colour.'],
  ]),
};

/* 2 · Cozy Bakery */

function paintCozyBakery(ctx, variant, t) {
  const B = variant === 1;

  gradRect(ctx, 0, 0, PANEL_W, PANEL_H,
    [[0, '#f6e7c8'], [0.62, '#eed9ae'], [1, '#e2c48e']]);
  for (const dot of scatterPoints(seedFromWord('bakery-wallpaper'), 60,
    { x: 8, y: 8, w: 576, h: 320 }, 34)) {
    drawSparkle(ctx, dot.x, dot.y, 4.5, '#c98a4a', 0.5);
  }
  gradRect(ctx, 0, 336, PANEL_W, 108, [[0, '#a5713f'], [1, '#7d5228']]);
  for (let x = 24; x < PANEL_W; x += 42) {
    strokeSegs(ctx, [x, 340, x - 8, 444], 'rgba(70,44,20,0.45)', 2);
  }
  fillRoundRect(ctx, 0, 330, PANEL_W, 9, 3, TAN);

  drawBunting(ctx, 18, 22, 574, 22, 26,
    [RED, AMBER, TEAL, PINK, '#7a9e43', RED,
     AMBER, TEAL, B ? '#3f7dc9' : PINK, '#7a9e43', RED, AMBER], 12);

  paintBakeryWindow(ctx, t);
  drawPottedPlant(ctx, 126, 306, 1.08, '#3f7d4e', B ? GOLD : PINK);

  fillRoundRect(ctx, 216, 108, 72, 70, 4, WOOD);
  fillRoundRect(ctx, 221, 113, 62, 60, 3, CREAM);
  ctx.save();
  ctx.beginPath();
  ctx.rect(224, 116, 56, 54);
  ctx.clip();
  gradRect(ctx, 224, 116, 56, 54, B
    ? [[0, '#2c3560'], [1, '#5d6ea8']]
    : [[0, '#ffd98a'], [1, '#ff9e64']]);
  if (B) {
    drawMoon(ctx, 262, 132, 9);
    starField(ctx, seedFromWord('painting-stars'), 12, { x: 226, y: 118, w: 52, h: 26 }, t);
  } else {
    glowWash(ctx, 252, 138, 30, AMBER, 0.8);
    fillCircle(ctx, 252, 138, 11, '#ffcf5e');
  }
  fillPath(ctx, B ? '#33406e' : '#7a9e43', () => {
    ctx.moveTo(224, 170);
    ctx.quadraticCurveTo(240, 146, 256, 158);
    ctx.quadraticCurveTo(268, 166, 280, 156);
    ctx.lineTo(280, 170);
    ctx.closePath();
  });
  ctx.restore();

  paintPendantLamp(ctx, 262, !B, t);
  paintPendantLamp(ctx, 500, true, t);

  fillRoundRect(ctx, 302, 92, 154, 128, 6, WOOD);
  fillRoundRect(ctx, 308, 98, 142, 116, 4, '#2f4038');
  textAt(ctx, '~ TODAY ~', 379, 116, '700 17px Georgia, serif', CREAM);
  const menu = [
    ['Sourdough', '4'], ['Croissant', '3'],
    ['Berry Tart', B ? '8' : '5'], ['Hot Cocoa', '3'],
  ];
  menu.forEach(([item, price], i) => {
    const y = 142 + i * 19;
    textAt(ctx, item, 320, y, '15px Georgia, serif', CREAM, 'left');
    textAt(ctx, price, 438, y, '15px Georgia, serif', CREAM, 'right');
    for (let x = 398; x < 424; x += 7) fillCircle(ctx, x, y + 4, 1.1, 'rgba(247,234,208,0.5)');
  });
  drawSparkle(ctx, 330, 204, 5, CREAM, 0.7);

  fillCircle(ctx, 532, 132, 32, WOOD);
  fillCircle(ctx, 532, 132, 27, '#fbf3dd');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    fillCircle(ctx, 532 + Math.sin(a) * 22, 132 - Math.cos(a) * 22, i % 3 === 0 ? 2.4 : 1.4, WOOD);
  }
  const hands = [[((B ? 4.83 : 4.33) % 12) / 12 * TAU, 13, 4],
    [(B ? 50 : 20) / 60 * TAU, 20, 2.8]];
  for (const [angle, len, width] of hands) {
    strokeLine(ctx, 532, 132, 532 + Math.sin(angle) * len,
      132 - Math.cos(angle) * len, width, '#3a2c22');
  }
  fillCircle(ctx, 532, 132, 3.2, RUBY);

  paintBakeryShelf(ctx, 368, 240);
  drawLoaf(ctx, 400, 238, 46, '#d99a4e', '#b5762f');
  if (!B) drawLoaf(ctx, 450, 238, 46, '#c9853e', '#a5662a');
  drawLoaf(ctx, 498, 238, 42, '#e3aa5c', '#bd8438');
  drawJar(ctx, 528, 204, 24, 36, RED, WOOD);
  drawJar(ctx, 556, 208, 21, 32, '#e8a13c', WOOD);
  paintBakeryShelf(ctx, 368, 308);
  for (const [jx, fill] of [[384, RED], [414, '#e8a13c'],
    [444, B ? '#4a5fc9' : '#7fb84e']]) {
    drawJar(ctx, jx, 272, 24, 36, fill, BARK);
  }
  drawLoaf(ctx, 500, 306, 44, '#d99a4e', '#b5762f');
  drawLoaf(ctx, 546, 306, 40, '#c9853e', '#a5662a');

  gradRect(ctx, 232, 360, 360, 84, [[0, '#96603a'], [1, '#71451f']]);
  fillRoundRect(ctx, 226, 350, 372, 14, 5, '#b57a45');
  for (let i = 0; i < 4; i++) {
    strokePath(ctx, 'rgba(60,36,16,0.5)', 2.4, () =>
      roundRectPath(ctx, 248 + i * 88, 378, 72, 52, 6));
  }
  fillRoundRect(ctx, 240, 306, 128, 46, 6, 'rgba(200,228,240,0.30)');
  strokePath(ctx, TAN, 3, () => roundRectPath(ctx, 240, 306, 128, 46, 6));
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) {
      const px = 262 + i * 30;
      const py = 326 + row * 17;
      fillEllipse(ctx, px, py, 11, 6.5, row === 0 ? '#e3aa5c' : '#c9853e');
      fillCircle(ctx, px, py - 4.5, 3.2, i % 2 === 0 ? RED : WOOD);
    }
  }
  fillPoly(ctx, [258, 352, 292, 306, 308, 306, 274, 352],
    'rgba(255,255,255,0.35)');

  paintTeapot(ctx, 404, 350, TEAL, '#2b8a7a', t);
  paintTeacup(ctx, 442, 350, PINK);
  paintTeacup(ctx, 468, 350, '#7a9e43');

  paintLayerCake(ctx, 538, 350, B);

  for (const [rx, ry, colour] of [[108, 27, '#a53a4d'], [88, 20.5, '#c94f63'],
    [64, 14.5, '#e07a8a'], [40, 9, '#f2b8c1']]) {
    fillEllipse(ctx, 128, 410, rx, ry, colour);
  }
  drawSleepingCat(ctx, 126, 402, 1.18, '#e8a13c', '#c97e24', t);
  if (B) paintChefHat(ctx, 168, 372, 1.05);
  const zFloat = Math.sin(t * 1.4) * 2.5;
  textAt(ctx, 'z', 196, 366 + zFloat, '700 17px Georgia, serif',
    'rgba(90,70,140,0.85)', 'left');
  textAt(ctx, 'Z', 208, 348 + zFloat * 1.3, '700 22px Georgia, serif',
    'rgba(90,70,140,0.85)', 'left');
}

function paintBakeryWindow(ctx, t) {
  const x = 52, y = 82, w = 148, h = 222;
  const archPath = (inset, peak) => () => {
    ctx.moveTo(x - 7 + inset, y + h);
    ctx.lineTo(x - 7 + inset, y + 58);
    ctx.quadraticCurveTo(x + w / 2, y + peak, x + w + 7 - inset, y + 58);
    ctx.lineTo(x + w + 7 - inset, y + h);
    ctx.closePath();
  };
  fillPath(ctx, WOOD, archPath(0, -34));
  ctx.save();
  ctx.beginPath();
  archPath(7, -26)();
  ctx.clip();
  fillRect(ctx, x, y - 30, w, h + 30,
    vGrad(ctx, y, y + h, [[0, '#232a5e'], [0.6, '#3d2a63'], [1, '#6e4470']]));
  starField(ctx, seedFromWord('bakery-window-stars'), 34, { x: x + 4, y: y + 2, w: w - 8, h: 120 }, t);
  drawMoon(ctx, 158, 126, 15);
  fillPoly(ctx, [x, y + h, x, y + h - 34, x + 34, y + h - 58,
    x + 70, y + h - 34, x + 104, y + h - 52, x + w, y + h - 30,
    x + w, y + h], '#2e2450');
  for (const d of scatterPoints(seedFromWord('bakery-window-houses'), 9,
    { x: x + 10, y: y + h - 44, w: w - 20, h: 30 }, 15)) {
    fillRect(ctx, d.x, d.y, 4.5, 6, 'rgba(255,196,110,0.95)');
  }
  ctx.restore();
  strokeLine(ctx, x + w / 2, y + 16, x + w / 2, y + h, 4, WOOD);
  strokeLine(ctx, x, y + 118, x + w, y + 118, 4, WOOD);
  strokeLine(ctx, x, y + 186, x + w, y + 186, 4, WOOD);
  for (const side of [0, 1]) {
    const cx = side === 0 ? x + 4 : x + w - 4;
    const dir = side === 0 ? 1 : -1;
    fillPath(ctx, vGrad(ctx, y, y + h, [[0, '#d96a7e'], [1, '#b04a5e']]), () => {
      ctx.moveTo(cx, y + 26);
      ctx.quadraticCurveTo(cx + dir * 34, y + 70, cx + dir * 20, y + 128);
      ctx.quadraticCurveTo(cx + dir * 30, y + 178, cx + dir * 24, y + h - 4);
      ctx.lineTo(cx, y + h - 4);
      ctx.closePath();
    });
    for (let i = 1; i <= 3; i++) {
      quadStroke(ctx, cx + dir * i * 7, y + 34,
        cx + dir * (12 + i * 5), y + 128,
        cx + dir * (6 + i * 6), y + h - 8, 'rgba(120,40,60,0.45)', 2);
    }
    fillEllipse(ctx, cx + dir * 17, y + 140, 9, 5.5, GOLD, dir * 0.5);
  }
  fillRoundRect(ctx, x - 12, y + h, w + 24, 9, 3, TAN);
}

function paintPendantLamp(ctx, x, lit, t) {
  strokeLine(ctx, x, 0, x, 58, 2.6, '#5d4030');
  if (lit) glowWash(ctx, x, 92, 62, '#ffbe5a', 0.42 + 0.05 * Math.sin(t * 2.2 + x));
  fillPath(ctx, vGrad(ctx, 56, 92, [[0, '#3f7d6e'], [1, '#2b5a4f']]), () => {
    ctx.moveTo(x - 9, 58);
    ctx.lineTo(x + 9, 58);
    ctx.lineTo(x + 27, 90);
    ctx.quadraticCurveTo(x, 97, x - 27, 90);
    ctx.closePath();
  });
  fillEllipse(ctx, x, 90, 27, 6, lit ? '#ffe2ae' : '#4a5468');
  fillCircle(ctx, x, 93, 7, lit ? '#fff3d0' : '#6b7688');
}

function paintBakeryShelf(ctx, x, y) {
  fillRoundRect(ctx, x, y, 212, 9, 3, TAN);
  fillRoundRect(ctx, x, y, 212, 3.5, 2, '#a5713f');
  for (const bx of [x + 16, x + 182]) {
    fillPoly(ctx, [bx, y + 9, bx + 14, y + 9, bx, y + 24], '#6e4525');
  }
}

function paintTeapot(ctx, x, baseY, body, shade, t) {
  fillEllipse(ctx, x, baseY - 15, 21, 16.5, body);
  fillEllipse(ctx, x - 6, baseY - 20, 10, 8, shade);
  fillPath(ctx, body, () => {
    ctx.moveTo(x + 17, baseY - 22);
    ctx.quadraticCurveTo(x + 30, baseY - 28, x + 31, baseY - 36);
    ctx.quadraticCurveTo(x + 24, baseY - 30, x + 19, baseY - 14);
    ctx.closePath();
  });
  arcStroke(ctx, x - 21, baseY - 17, 9.5, Math.PI * 0.55, Math.PI * 1.5, shade, 4.4);
  fillEllipse(ctx, x, baseY - 30, 10, 4.4, shade);
  fillCircle(ctx, x, baseY - 34.5, 3.6, GOLD);
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const sx = x + 27 + i * 7;
    const wave = Math.sin(t * 2.4 + i * 1.8) * 3;
    quadStroke(ctx, sx, baseY - 40, sx + wave, baseY - 50,
      sx - wave, baseY - 60, 'rgba(255,255,255,0.75)', 2.2);
  }
}

function paintTeacup(ctx, x, baseY, colour) {
  fillEllipse(ctx, x, baseY - 1.5, 13, 3.4, CREAM);
  fillPath(ctx, colour, () => {
    ctx.moveTo(x - 10, baseY - 13);
    ctx.lineTo(x + 10, baseY - 13);
    ctx.quadraticCurveTo(x + 9, baseY - 2, x, baseY - 2);
    ctx.quadraticCurveTo(x - 9, baseY - 2, x - 10, baseY - 13);
    ctx.closePath();
  });
  fillEllipse(ctx, x, baseY - 13, 10, 2.8, TAN);
  arcStroke(ctx, x + 12, baseY - 8, 4.6, -Math.PI * 0.45, Math.PI * 0.5, colour, 2.6);
}

function paintLayerCake(ctx, x, baseY, short) {
  strokeLine(ctx, x, baseY - 16, x, baseY - 2, 5, '#c9ced8');
  fillEllipse(ctx, x, baseY - 2, 17, 4, '#aab2c2');
  fillEllipse(ctx, x, baseY - 17, 40, 6.5, '#dde3ee');
  const layers = [[66, 24, '#8a5a3b', '#a5713f'], [52, 22, '#f2b8c1', '#ffd9e0'],
    [38, 20, '#fff3d0', '#fffaf0']].slice(0, short ? 2 : 3);
  let y = baseY - 20;
  for (const [w, h, colour, top] of layers) {
    fillRoundRect(ctx, x - w / 2, y - h, w, h, 5, colour);
    fillEllipse(ctx, x, y - h + 2, w / 2, 6, top);
    for (let i = 0; i < 5; i++) {
      const dx = x - w / 2 + 8 + i * (w - 16) / 4;
      fillEllipse(ctx, dx, y - h + 7 + (i % 2) * 3, 4.4, 6.5, top);
    }
    y -= h;
  }
  for (const dx of [-13, 0, 13]) {
    fillCircle(ctx, x + dx, y - 2, 5.4, RUBY);
    fillCircle(ctx, x + dx - 1.8, y - 4, 1.8, 'rgba(255,255,255,0.75)');
    strokeLine(ctx, x + dx, y - 6, x + dx + 3, y - 11, 1.6, '#4a6e35');
  }
}

function drawSleepingCat(ctx, x, y, s, fur, shade, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const breath = 1 + Math.sin(t * 1.6) * 0.018;
  ctx.scale(1, breath);
  fillEllipse(ctx, 0, -10, 37, 19, fur);
  fillEllipse(ctx, -8, -15, 26, 14, shade);
  ctx.lineCap = 'round';
  for (const dx of [-22, -10, 3]) {
    quadStroke(ctx, dx, -27, dx + 3, -18, dx + 1, -9,
      'rgba(140,84,20,0.55)', 3.4);
  }
  strokePath(ctx, fur, 8, () => {
    ctx.moveTo(-34, -6);
    ctx.quadraticCurveTo(-20, 6, 12, 5);
    ctx.quadraticCurveTo(30, 4, 36, -4);
  });
  for (const dx of [-14, 2, 18]) {
    strokeLine(ctx, dx, 1, dx + 2, 7, 3, 'rgba(140,84,20,0.6)');
  }
  fillCircle(ctx, 33, -13, 14.5, fur);
  fillPath(ctx, fur, () => {
    ctx.moveTo(23, -22); ctx.lineTo(24, -33); ctx.lineTo(31, -25); ctx.closePath();
    ctx.moveTo(37, -25); ctx.lineTo(43, -34); ctx.lineTo(45, -22); ctx.closePath();
  });
  fillPath(ctx, '#e8a0a8', () => {
    ctx.moveTo(25.6, -24); ctx.lineTo(26.2, -30); ctx.lineTo(29.6, -25.4); ctx.closePath();
    ctx.moveTo(39.4, -26); ctx.lineTo(42.6, -31.4); ctx.lineTo(43.4, -24); ctx.closePath();
  });
  strokePath(ctx, '#5d4030', 1.9, () => {
    ctx.arc(29, -13, 3.2, Math.PI * 0.15, Math.PI * 0.85);
    ctx.arc(41, -13, 3.2, Math.PI * 0.15, Math.PI * 0.85);
  });
  fillEllipse(ctx, 35, -7.5, 2, 1.4, '#d97b8c');
  fillEllipse(ctx, 24, 2.5, 9, 4, shade);
  ctx.restore();
}

function paintChefHat(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.14);
  fillCircle(ctx, -11, -12, 10.5, '#fff');
  fillCircle(ctx, 0, -17, 12.5, '#fff');
  fillCircle(ctx, 11, -12, 10.5, '#fff');
  fillRoundRect(ctx, -14, -13, 28, 15, 4, '#f4f6fa');
  for (const dx of [-7, 0, 7]) strokeLine(ctx, dx, -11, dx, 0, 1.8, 'rgba(150,160,190,0.55)');
  fillRoundRect(ctx, -15, 0, 30, 6.5, 3, '#e4e9f2');
  ctx.restore();
}

const SCENE_COZY_BAKERY = {
  id: 'cozy-bakery', name: 'The Cozy Bakery',
  tagline: 'Warm bread, jam jars and a sleeping cat', paint: paintCozyBakery,
  differences: diffList([
    [407, 54, 30, 'One bunting flag changed colour.'],
    [262, 84, 44, 'A pendant lamp went out.'],
    [252, 143, 36, 'The painting shows moonrise now.'],
    [126, 264, 32, 'The windowsill flowers changed colour.'],
    [430, 180, 32, 'The berry tart costs more today.'],
    [532, 132, 40, 'The bakery clock jumped ahead.'],
    [450, 222, 34, 'A loaf is missing from the shelf.'],
    [456, 290, 30, 'That jam changed flavour.'],
    [538, 300, 40, 'The cake lost its top layer.'],
    [168, 366, 34, 'The cat is wearing a chef hat.'],
  ]),
};

/* 3 · Koi Pond */

function paintKoiPond(ctx, variant, t) {
  const B = variant === 1;

  gradRect(ctx, 0, 0, PANEL_W, PANEL_H, [
    [0, '#2a7d8c'], [0.45, '#1d6478'], [1, '#123f52'],
  ]);
  glowWash(ctx, 296, 250, 300, '#7fd4c9', 0.16);
  scatterPoints(seedFromWord('pond-ripples'), 22,
    { x: 24, y: 120, w: 544, h: 300 }, 52).forEach((ripple, i) => {
    const phase = (t * 0.14 + ripple.r) % 1;
    const rx = 8 + phase * 30;
    withAlpha(ctx, 0.34 * (1 - phase), () => strokePath(ctx, '#bfeef2', 1.8, () =>
      ctx.ellipse(ripple.x, ripple.y, rx, rx * 0.34, 0, 0, TAU)));
    if (i % 4 === 0) {
      drawSparkle(ctx, ripple.x + 14, ripple.y - 6, 5, '#dff7f2',
        0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.9)));
    }
  });

  fillPath(ctx, vGrad(ctx, 0, 86, [[0, '#4a8a52'], [1, '#356b40']]), () => {
    ctx.moveTo(0, 0);
    ctx.lineTo(PANEL_W, 0);
    ctx.lineTo(PANEL_W, 58);
    ctx.quadraticCurveTo(420, 88, 296, 76);
    ctx.quadraticCurveTo(150, 64, 0, 84);
    ctx.closePath();
  });
  for (let x = 386; x < 592; x += 17) {
    const h = 58 + ((x * 7) % 13);
    fillRoundRect(ctx, x, 66 - h, 11, h, 5, x % 34 === 4 ? '#8aa860' : '#74924e');
    for (let y = 66 - h + 15; y < 62; y += 16) strokeLine(ctx, x + 1, y, x + 10, y, 1.6, 'rgba(50,80,36,0.6)');
  }
  strokeLine(ctx, 382, 34, 592, 30, 4, '#5d7a3e');
  strokeLine(ctx, 382, 56, 592, 52, 4, '#5d7a3e');
  paintPondRocks(ctx, [[36, 92, 30], [86, 84, 24], [140, 90, 20], [470, 84, 22], [528, 88, 28], [574, 96, 24]]);

  paintPondRocks(ctx, [[52, 118, 34], [104, 112, 27], [78, 140, 30]]);
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const fx = 62 + i * 9;
    const wobble = Math.sin(t * 6 + i * 1.4) * 1.6;
    quadStroke(ctx, fx, 108, fx + wobble, 132, fx + wobble * 1.6, 154,
      'rgba(220,245,250,0.85)', 3.4 - Math.abs(i - 2) * 0.5);
  }
  fillEllipse(ctx, 80, 160, 40, 10, 'rgba(230,250,252,0.55)');
  fillEllipse(ctx, 66, 156, 16, 6, 'rgba(255,255,255,0.7)');
  fillEllipse(ctx, 96, 163, 13, 5, 'rgba(255,255,255,0.6)');

  ctx.lineCap = 'round';
  for (const [x0, y0, cx, cy, x1, y1, width] of [[30, 168, 44, 104, 92, 72, 15],
    [66, 94, 120, 76, 172, 96, 8], [52, 116, 20, 92, 6, 62, 6]]) {
    quadStroke(ctx, x0, y0, cx, cy, x1, y1, '#5d4030', width);
  }
  drawFoliage(ctx, 104, 58, 88, ['#c94f3d', '#e07a3d', '#a53a3a', '#e89a4a'], seedFromWord('maple'), 26);
  drawFoliage(ctx, 176, 84, 44, ['#e07a3d', '#c94f3d', '#e89a4a'], seedFromWord('maple-tip'), 13);
  drawFoliage(ctx, 22, 44, 46, ['#a53a3a', '#c94f3d', '#e07a3d'], seedFromWord('maple-left'), 13);
  for (const leaf of scatterPoints(seedFromWord('pond-leaves'), 16,
    { x: 30, y: 150, w: 240, h: 260 }, 30)) {
    fillEllipse(ctx, leaf.x, leaf.y, 5.5, 3.4,
      leaf.r > 0.5 ? 'rgba(224,122,61,0.75)' : 'rgba(201,79,61,0.75)', leaf.r * 3);
  }
  if (!B) paintWindChime(ctx, 172, 100, t);

  // Wobbling light reflection: rows of shrinking ellipses.
  const reflection = (x, y0, rows, step, w0, dw, ry, colour, freq, phaseStep, amp) => {
    for (let i = 0; i < rows; i++) {
      const wobble = Math.sin(t * freq + i * phaseStep) * amp;
      fillEllipse(ctx, x + wobble, y0 + i * step, w0 - i * dw, ry, colour);
    }
  };
  paintBridge(ctx);
  if (!B) {
    strokeLine(ctx, 300, 164, 300, 184, 2.2, '#4a3626');
    drawPaperLantern(ctx, 300, 184, 13, AMBER, OCHRE, Math.sin(t * 1.2) * 0.05);
    glowWash(ctx, 300, 232, 44, '#ffbe5a', 0.28);
    reflection(300, 226, 4, 11, 17, 2.6, 2.6, 'rgba(255,196,110,0.4)', 2.2, 1.3, 4);
  }

  paintPondRocks(ctx, [[486, 252, 26], [552, 256, 30], [520, 264, 24]]);
  drawStoneLantern(ctx, 518, 252, 1.06, !B);
  reflection(518, 282, 5, 13, 19, 2.4, 2.8, 'rgba(255,196,110,0.32)', 1.9, 1.1, 5);
  for (const [gx, gy, gs, colour, seed] of [[470, 262, 1.1, '#3f8a52', 'grass-a'],
    [566, 272, 1.2, '#35704a', 'grass-b'], [36, 262, 1.15, '#3f8a52', 'grass-c']]) {
    drawGrassTuft(ctx, gx, gy, gs, colour, seedFromWord(seed));
  }
  paintPondRocks(ctx, [[22, 300, 26], [14, 352, 30], [580, 372, 28], [566, 420, 34], [30, 424, 32]]);

  paintIrises(ctx, 556, 356, B ? '#f4f0fa' : '#8a6dd6');
  paintIrises(ctx, 44, 386, '#8a6dd6');

  // Koi: x, y, scale, angle, body, patch, phase; null row = swam away.
  for (const koi of [[182, 332, 1.02, -0.42,
      B ? '#f4f1e8' : '#f08a2e', B ? '#4a7dc9' : CREAM, 0],
    B ? null : [432, 254, 0.86, 2.65, CREAM, '#c94f3d', 2.1],
    [302, 306, 0.92, 0.55, '#f2c84a', '#e07a3d', 4.2],
    [118, 240, 0.8, 0.18, '#c94f3d', CREAM, 1.3],
    [500, 344, 0.72, -2.25, '#f08a2e', '#c94f3d', 5.4],
    [238, 196, 0.66, 2.9, CREAM, '#3d3a63', 3.3]]) {
    if (koi) paintSwimmingKoi(ctx, ...koi.slice(0, 6), t, koi[6]);
  }

  for (const [lx, ly, lr, notch, flower] of [[452, 302, 30, 2.4, false],
    [96, 200, 24, 0.6, false], [502, 398, 27, 4.1, false],
    [120, 302, 35, 5.3, false], [332, 370, 39, 1.2, !B],
    [212, 394, 28, 3.4, false]]) {
    drawLilyPad(ctx, lx, ly, lr, notch, flower);
    if (lx === 120 && !B) paintFrog(ctx, 120, 296, t);
  }

  for (const [sx, sy, sr] of [[168, 424, 34],
    ...(B ? [] : [[252, 432, 37]]), [338, 424, 34], [420, 432, 30]]) {
    paintSteppingStone(ctx, sx, sy, sr);
  }

  paintDragonfly(ctx, 454, 128 + Math.sin(t * 2.6) * 3.5, B ? '#4a7dc9' : '#d94f4f', t);
}

function paintPondRocks(ctx, rocks) {
  for (const [x, y, r] of rocks) {
    fillEllipse(ctx, x, y + r * 0.32, r * 1.08, r * 0.34, 'rgba(10,40,52,0.35)');
    fillPath(ctx, vGrad(ctx, y - r * 0.7, y + r * 0.5,
      [[0, '#9aa5b4'], [1, '#6b7688']]), () => {
      ctx.moveTo(x - r, y + r * 0.42);
      ctx.quadraticCurveTo(x - r * 0.92, y - r * 0.52, x - r * 0.3, y - r * 0.66);
      ctx.quadraticCurveTo(x + r * 0.44, y - r * 0.8, x + r * 0.86, y - r * 0.3);
      ctx.quadraticCurveTo(x + r * 1.04, y + r * 0.1, x + r, y + r * 0.42);
      ctx.closePath();
    });
    fillEllipse(ctx, x - r * 0.24, y - r * 0.5, r * 0.42, r * 0.17, 'rgba(90,150,90,0.65)', -0.16);
    fillEllipse(ctx, x + r * 0.3, y - r * 0.34, r * 0.3, r * 0.12, 'rgba(255,255,255,0.28)', -0.2);
  }
}

function paintBridge(ctx) {
  const deckY = (u) => ({
    x: 148 + u * 304,
    y: (1 - u) * (1 - u) * 202 + 2 * (1 - u) * u * 118 + u * u * 202,
  });
  // Stroke the deck curve, lifted by dy.
  const deckStroke = (dy, colour, width, alpha, steps = 24) => {
    ctx.lineCap = 'round';
    const draw = () => strokePath(ctx, colour, width, () => {
      for (let i = 0; i <= steps; i++) {
        const p = deckY(i / steps);
        if (i === 0) ctx.moveTo(p.x, p.y + dy); else ctx.lineTo(p.x, p.y + dy);
      }
    });
    if (alpha) withAlpha(ctx, alpha, draw); else draw();
  };
  deckStroke(34, '#0a2e3d', 26, 0.3, 20);
  for (const u of [0.16, 0.5, 0.84]) {
    const p = deckY(u);
    fillRoundRect(ctx, p.x - 6, p.y + 8, 12, 52, 4, '#6e3a2c');
    fillEllipse(ctx, p.x, p.y + 62, 20, 5, 'rgba(190,238,242,0.4)');
  }
  deckStroke(0, '#8a4433', 17);
  deckStroke(-2, '#a8553d', 12);
  for (let i = 1; i < 16; i++) {
    const p = deckY(i / 16);
    const q = deckY(i / 16 + 0.01);
    const angle = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    strokeLine(ctx, p.x - Math.cos(angle) * 8, p.y - 2 - Math.sin(angle) * 8,
      p.x + Math.cos(angle) * 8, p.y - 2 + Math.sin(angle) * 8, 2.2, 'rgba(80,36,24,0.55)');
  }
  deckStroke(-30, '#b85c40', 6.5);
  deckStroke(-17, '#9c4c34', 4.5);
  for (let i = 0; i <= 8; i++) {
    const p = deckY(i / 8);
    fillRoundRect(ctx, p.x - 3.4, p.y - 34, 6.8, 34, 3, '#8a4433');
    fillCircle(ctx, p.x, p.y - 36, 5.2, '#c96a4a');
  }
}

function paintWindChime(ctx, x, y, t) {
  const sway = Math.sin(t * 1.5) * 3.2;
  strokeLine(ctx, x, y, x + sway * 0.4, y + 14, 1.8, '#4a3626');
  ctx.save();
  ctx.translate(x + sway * 0.4, y + 14);
  ctx.rotate(sway * 0.012);
  glowWash(ctx, 0, 10, 26, '#bfeef2', 0.4);
  fillPath(ctx, 'rgba(170,225,235,0.75)', () => {
    ctx.moveTo(-11, 12);
    ctx.quadraticCurveTo(-11, -4, 0, -5);
    ctx.quadraticCurveTo(11, -4, 11, 12);
    ctx.quadraticCurveTo(0, 16, -11, 12);
  });
  strokePath(ctx, 'rgba(90,160,180,0.8)', 1.8, () => {
    ctx.moveTo(-11, 12);
    ctx.quadraticCurveTo(-11, -4, 0, -5);
    ctx.quadraticCurveTo(11, -4, 11, 12);
    ctx.quadraticCurveTo(0, 16, -11, 12);
  });
  drawSparkle(ctx, -4, 3, 4.5, '#fff', 0.85);
  strokeLine(ctx, 0, 13, sway * 0.5, 30, 1.6, '#7a5a3a');
  fillPoly(ctx, [-6 + sway * 0.5, 30, 6 + sway * 0.5, 30,
    8 + sway, 58, -4 + sway, 58], CREAM);
  textAt(ctx, '風', 1 + sway * 0.75, 44, '700 13px Georgia, serif', '#c94f3d');
  ctx.restore();
}

function paintSwimmingKoi(ctx, x, y, s, angle, body, patch, t, phase) {
  const drift = Math.sin(t * 0.55 + phase) * 7;
  const kx = x + Math.cos(angle) * drift;
  const ky = y + Math.sin(angle) * drift + Math.sin(t * 0.9 + phase) * 2.4;
  withAlpha(ctx, 0.32, () =>
    fillEllipse(ctx, kx + 5, ky + 9, 34 * s, 10 * s, '#0a2e3d', angle));
  drawKoi(ctx, kx, ky, s, angle + Math.sin(t * 0.55 + phase) * 0.07, body, patch, t * 5.2 + phase);
}

function paintFrog(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 2.6) * 0.08;
  fillEllipse(ctx, x, y + 8, 19, 5.5, 'rgba(10,40,52,0.3)');
  fillEllipse(ctx, x - 13, y + 2, 10, 7, '#3f9e52', 0.5);
  fillEllipse(ctx, x + 13, y + 2, 10, 7, '#3f9e52', -0.5);
  fillEllipse(ctx, x, y - 4, 15.5, 12.5, '#57b866');
  fillEllipse(ctx, x, y + 1, 10, 8, '#cdeac0');
  fillEllipse(ctx, x, y - 9, 7.5 * pulse, 5.5 * pulse, '#e6f4d2');
  for (const side of [-1, 1]) {
    fillCircle(ctx, x + side * 8.5, y - 15, 5.6, '#57b866');
    fillCircle(ctx, x + side * 8.5, y - 15.5, 3.9, '#fff');
    fillCircle(ctx, x + side * 8.5, y - 15.5, 2.1, '#26203a');
    fillCircle(ctx, x + side * 9.3, y - 16.4, 0.8, '#fff');
    fillEllipse(ctx, x + side * 12.5, y - 5, 4.2, 2.8, 'rgba(255,150,150,0.55)');
    strokeLine(ctx, x + side * 6, y + 4, x + side * 11, y + 10, 3.4, '#3f9e52');
  }
  arcStroke(ctx, x, y - 8, 6.5, Math.PI * 0.2, Math.PI * 0.8, '#2b6e3a', 1.9);
}

function paintIrises(ctx, x, baseY, bloom) {
  const rng = makeRng(seedFromWord('iris' + x));
  for (let i = 0; i < 7; i++) {
    const sx = x + randRange(rng, -20, 20);
    const lean = randRange(rng, -9, 9);
    const height = randRange(rng, 44, 66);
    ctx.lineCap = 'round';
    quadStroke(ctx, sx, baseY, sx + lean * 0.3, baseY - height * 0.6,
      sx + lean, baseY - height, '#35704a', 3.4);
    const bx = sx + lean;
    const by = baseY - height;
    for (const k of [-0.8, -0.3, 0.3, 0.8]) {
      fillEllipse(ctx, bx + k * 8, by + 3.5, 6.5, 4, bloom, k * 0.9);
    }
    for (const k of [-0.42, 0, 0.42]) {
      ctx.save();
      ctx.translate(bx, by + 1);
      ctx.rotate(k);
      fillPath(ctx, bloom, () => {
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-4.6, -11, 0, -17);
        ctx.quadraticCurveTo(4.6, -11, 0, 0);
      });
      ctx.restore();
    }
    fillCircle(ctx, bx, by, 3, GOLD);
  }
  drawGrassTuft(ctx, x - 14, baseY + 4, 1.25, '#3f8a52', seedFromWord('iris-grass' + x));
  drawGrassTuft(ctx, x + 16, baseY + 6, 1.1, '#35704a', seedFromWord('iris-grass-b' + x));
}

function paintSteppingStone(ctx, x, y, r) {
  withAlpha(ctx, 0.4, () => strokePath(ctx, '#bfeef2', 2, () =>
    ctx.ellipse(x, y + 3, r + 9, (r + 9) * 0.36, 0, 0, TAU)));
  fillEllipse(ctx, x, y, r, r * 0.4,
    vGrad(ctx, y - r * 0.4, y + r * 0.4, [[0, '#a7b1c0'], [1, '#77828f']]));
  fillEllipse(ctx, x - r * 0.3, y - r * 0.14, r * 0.34, r * 0.13, 'rgba(90,150,90,0.6)', -0.14);
  fillEllipse(ctx, x + r * 0.36, y + r * 0.08, r * 0.24, r * 0.1, 'rgba(255,255,255,0.3)', -0.1);
}

function paintDragonfly(ctx, x, y, body, t) {
  const flutter = Math.sin(t * 26) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  for (const side of [-1, 1]) {
    for (const back of [0, 1]) {
      ctx.save();
      ctx.translate(2 - back * 5, side * 2);
      ctx.rotate(side * (0.62 + back * 0.3) + flutter * side);
      fillEllipse(ctx, 0, side * 17, 5.2, 18, 'rgba(210,240,250,0.5)');
      strokePath(ctx, 'rgba(140,200,225,0.75)', 1.1, () =>
        ctx.ellipse(0, side * 17, 5.2, 18, 0, 0, TAU));
      ctx.restore();
    }
  }
  ctx.lineCap = 'round';
  quadStroke(ctx, 9, 0, -8, 1.5, -27, 5, body, 5);
  for (const dx of [-4, -11, -18]) strokeLine(ctx, dx, -2.4, dx - 1, 3.4, 2, 'rgba(40,30,50,0.45)');
  fillCircle(ctx, 11, 0, 5.6, body);
  fillCircle(ctx, 13.5, -3.4, 3.3, '#26203a');
  fillCircle(ctx, 13.5, 3.4, 3.3, '#26203a');
  fillCircle(ctx, 14.4, -4.2, 1.1, '#fff');
  fillCircle(ctx, 14.4, 2.6, 1.1, '#fff');
  ctx.restore();
}

const SCENE_KOI_POND = {
  id: 'koi-pond', name: 'Koi Pond Garden',
  tagline: 'Maple shade, a red bridge and patient koi', paint: paintKoiPond,
  differences: diffList([
    [172, 138, 32, 'The wind chime is gone from the maple.'],
    [454, 128, 30, 'The dragonfly changed colour.'],
    [300, 202, 46, 'The lantern under the bridge vanished.'],
    [518, 190, 40, 'The stone lantern went dark.'],
    [432, 254, 38, 'A koi swam away.'],
    [120, 292, 34, 'The frog hopped off its pad.'],
    [182, 332, 42, 'The orange koi turned white and blue.'],
    [345, 352, 34, 'The lotus bloom closed up.'],
    [556, 318, 36, 'The irises turned white.'],
    [252, 430, 38, 'A stepping stone sank.'],
  ]),
};

const SCENES = [SCENE_LANTERN_LANE, SCENE_COZY_BAKERY, SCENE_KOI_POND];
