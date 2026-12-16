// Twin Lanterns — the three scenes and the differences hidden in them.
//
// Each scene is painted from scratch on canvas in a 592x444 panel space.
// paint(ctx, variant, t) draws variant 0 (the original) or variant 1 (the
// changed twin); the two calls differ only where a planted difference lives,
// and `t` (seconds) drives the gentle animation — swaying lanterns, twinkling
// stars, swimming koi — identically in both panels. The differences list gives
// each hiding place a centre, a generous radius and the words the game speaks
// when it is found.

'use strict';

const PANEL_W = 592;
const PANEL_H = 444;

/** A point along a sagging string between two anchors, u in [0, 1]. */
function stringPoint(x0, y0, x1, y1, sag, u) {
  const mx = (x0 + x1) / 2;
  const my = Math.max(y0, y1) + sag * 2;
  return {
    x: (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1,
    y: (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1,
  };
}

/** A row of paper lanterns hung along a sagging string. */
function lanternString(ctx, x0, y0, x1, y1, sag, lanterns, t) {
  ctx.strokeStyle = 'rgba(24,18,44,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  ctx.stroke();
  lanterns.forEach((lantern, i) => {
    if (!lantern) return;
    const p = stringPoint(x0, y0, x1, y1, sag, lantern.u);
    const sway = Math.sin(t * 1.1 + i * 1.37 + x0 * 0.01) * 0.045;
    drawPaperLantern(ctx, p.x, p.y + 4, lantern.r, lantern.body, lantern.rib, sway);
  });
}

/** Twinkling stars scattered by seed over a box of sky. */
function starField(ctx, seed, count, box, t) {
  const stars = scatterPoints(seed, count, box, 13);
  stars.forEach((star, i) => {
    const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.39));
    ctx.save();
    ctx.globalAlpha = twinkle * (1 - (star.y - box.y) / (box.h * 1.6));
    fillCircle(ctx, star.x, star.y, 0.8 + star.r * 1.5, '#fff6dd');
    ctx.restore();
    if (i % 17 === 0) drawSparkle(ctx, star.x, star.y, 5.5, '#ffeec2', twinkle * 0.8);
  });
}

/* ------------------------------------------------------------------ */
/* Scene 1 — Lantern Lane at Dusk                                      */
/* ------------------------------------------------------------------ */

function paintLanternLane(ctx, variant, t) {
  const B = variant === 1;

  // Dusk sky, stars and the moon.
  ctx.fillStyle = vGrad(ctx, 0, 360, [
    [0, '#1c1f4e'], [0.42, '#3d2a63'], [0.72, '#8a4a6b'], [1, '#e08a4e'],
  ]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  starField(ctx, seedFromWord('lane-stars'), 95, { x: 4, y: 4, w: 584, h: 205 }, t);
  drawMoon(ctx, 508, 64, B ? 17 : 25);

  // Birds settling on a wire, top left. One of them is gone in the twin.
  ctx.strokeStyle = 'rgba(20,16,40,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, 78);
  ctx.quadraticCurveTo(105, 92, 216, 62);
  ctx.stroke();
  drawBird(ctx, 68, 74, 0.82, '#3d3a63', '#8d86b8', '#2c2950');
  if (!B) drawBird(ctx, 104, 72, 0.78, '#54406b', '#b39ec4', '#3d2c52');
  drawBird(ctx, 140, 68, 0.85, '#3d3a63', '#8d86b8', '#2c2950');

  // Distant rooftops across the middle distance.
  ctx.fillStyle = '#2e2450';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.lineTo(0, 272); ctx.lineTo(46, 240); ctx.lineTo(96, 272);
  ctx.lineTo(150, 252); ctx.lineTo(196, 282); ctx.lineTo(238, 258);
  ctx.lineTo(356, 258); ctx.lineTo(402, 284); ctx.lineTo(452, 254);
  ctx.lineTo(508, 280); ctx.lineTo(552, 256); ctx.lineTo(592, 278);
  ctx.lineTo(592, 330);
  ctx.closePath();
  ctx.fill();
  const farWindows = scatterPoints(seedFromWord('lane-far-windows'), 26,
    { x: 14, y: 268, w: 564, h: 44 }, 17);
  for (const w of farWindows) {
    ctx.fillStyle = w.r > 0.35 ? 'rgba(255,196,110,0.9)' : 'rgba(140,150,200,0.35)';
    ctx.fillRect(w.x, w.y, 5, 7);
  }

  // The clock tower at the end of the lane. Its hands tell a different time.
  ctx.fillStyle = vGrad(ctx, 150, 340, [[0, '#5d4470'], [1, '#453058']]);
  ctx.fillRect(274, 168, 52, 172);
  ctx.fillStyle = '#33254d';
  ctx.beginPath();
  ctx.moveTo(266, 170); ctx.lineTo(300, 104); ctx.lineTo(334, 170);
  ctx.closePath();
  ctx.fill();
  strokeLine(ctx, 300, 104, 300, 88, 2.4, '#241a3d');
  fillCircle(ctx, 300, 85, 3.4, '#ffb84d');
  fillCircle(ctx, 300, 196, 23, '#f7ead0');
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(300, 196, 23, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    strokeLine(ctx, 300 + Math.sin(a) * 18.5, 196 - Math.cos(a) * 18.5,
      300 + Math.sin(a) * 21, 196 - Math.cos(a) * 21, 1.8, '#7a4a21');
  }
  const minuteAngle = ((B ? 35 : 5) / 60) * Math.PI * 2;
  const hourAngle = (((B ? 7.58 : 7.08) % 12) / 12) * Math.PI * 2;
  strokeLine(ctx, 300, 196, 300 + Math.sin(hourAngle) * 11, 196 - Math.cos(hourAngle) * 11, 3.6, '#3a2c22');
  strokeLine(ctx, 300, 196, 300 + Math.sin(minuteAngle) * 17, 196 - Math.cos(minuteAngle) * 17, 2.6, '#3a2c22');
  fillCircle(ctx, 300, 196, 2.8, '#c0392b');
  drawWindow(ctx, 288, 238, 24, 36, true, '#33254d');
  drawWindow(ctx, 288, 292, 24, 36, false, '#33254d');

  // Houses framing the lane, left side.
  paintLaneHouse(ctx, {
    x: -6, wallY: 168, w: 140, wall: ['#7a4a63', '#5d3850'], roof: '#3a2b52',
    roofPeak: 118, chimney: true,
    windows: [
      { x: 22, y: 198, lit: true }, { x: 76, y: 198, lit: true },
      { x: 22, y: 272, lit: false },
    ],
  });
  paintLaneHouse(ctx, {
    x: 126, wallY: 198, w: 108, wall: ['#8a5638', '#6e4230'], roof: '#472c3d',
    roofPeak: 154, chimney: false,
    windows: [
      { x: 144, y: 224, lit: !B }, { x: 188, y: 224, lit: true },
    ],
  });
  // A warm shopfront behind the market stall.
  fillRoundRect(ctx, 138, 302, 84, 66, 4, '#4a2f22');
  ctx.fillStyle = vGrad(ctx, 306, 364, [[0, '#ffdf9e'], [1, '#e89a4a']]);
  ctx.fillRect(143, 307, 74, 56);
  drawJar(ctx, 152, 330, 17, 30, '#c94f4f', '#7a4a21');
  drawJar(ctx, 176, 326, 19, 34, '#e8a13c', '#7a4a21');
  drawJar(ctx, 199, 332, 15, 28, '#5d9e6e', '#7a4a21');
  ctx.strokeStyle = '#4a2f22';
  ctx.lineWidth = 3;
  ctx.strokeRect(143, 307, 74, 56);
  strokeLine(ctx, 180, 307, 180, 363, 3, '#4a2f22');

  // Houses framing the lane, right side.
  paintLaneHouse(ctx, {
    x: 366, wallY: 192, w: 108, wall: ['#66508a', '#4f3d6e'], roof: '#33254d',
    roofPeak: 148, chimney: false,
    windows: [
      { x: 384, y: 218, lit: true }, { x: 428, y: 218, lit: false },
    ],
  });
  paintLaneHouse(ctx, {
    x: 470, wallY: 160, w: 128, wall: ['#96603e', '#7a4a30'], roof: '#472c3d',
    roofPeak: 112, chimney: true,
    windows: [
      { x: 490, y: 188, lit: true }, { x: 538, y: 188, lit: true },
    ],
  });
  // The bakery shopfront, its awning and its hanging sign.
  drawAwning(ctx, 480, 276, 104, 30, '#c94f4f', '#f7ead0', 8);
  fillRoundRect(ctx, 484, 312, 96, 66, 4, '#4a2f22');
  ctx.fillStyle = vGrad(ctx, 316, 374, [[0, '#ffdf9e'], [1, '#e89a4a']]);
  ctx.fillRect(489, 317, 86, 56);
  drawLoaf(ctx, 512, 356, 40, '#d99a4e', '#b5762f');
  drawLoaf(ctx, 552, 356, 36, '#c9853e', '#a5662a');
  drawLoaf(ctx, 532, 336, 34, '#e3aa5c', '#bd8438');
  ctx.strokeStyle = '#4a2f22';
  ctx.lineWidth = 3;
  ctx.strokeRect(489, 317, 86, 56);
  strokeLine(ctx, 532, 317, 532, 373, 3, '#4a2f22');
  drawHangingSign(ctx, 484, 234, 96, 30, B ? 'BAKFRY' : 'BAKERY', '#5d3a22', '#ffd9a0');

  // A front door with a lantern beside it, on the right of the lane.
  paintLaneDoor(ctx, 402, 340, '#7a3b4d');
  drawPaperLantern(ctx, 452, 334, 11, '#ff8fa3', '#d95d7e', Math.sin(t * 1.3 + 2) * 0.05);

  // The cobbled street, a puddle catching the light.
  ctx.fillStyle = vGrad(ctx, 338, 444, [[0, '#55436e'], [1, '#372b4e']]);
  ctx.fillRect(0, 338, PANEL_W, PANEL_H - 338);
  ctx.fillStyle = 'rgba(255,190,110,0.10)';
  ctx.beginPath();
  ctx.moveTo(238, 338); ctx.lineTo(356, 338); ctx.lineTo(452, 444); ctx.lineTo(150, 444);
  ctx.closePath();
  ctx.fill();
  const cobbles = scatterPoints(seedFromWord('lane-cobbles'), 130,
    { x: 6, y: 348, w: 580, h: 90 }, 21);
  for (const c of cobbles) {
    const depth = (c.y - 348) / 90;
    fillEllipse(ctx, c.x, c.y, 9 + depth * 13, 3.4 + depth * 4.6,
      c.r > 0.5 ? 'rgba(255,225,190,0.10)' : 'rgba(16,12,36,0.20)');
  }
  fillEllipse(ctx, 330, 410, 48, 10.5, 'rgba(140,170,230,0.30)');
  fillEllipse(ctx, 318, 408, 26, 5.5, 'rgba(255,205,130,0.4)');
  drawSparkle(ctx, 344, 407, 6, '#ffeec2', 0.65 + 0.35 * Math.sin(t * 3));

  // The market stall, bottom left: awning, crates of fruit and bread.
  drawAwning(ctx, 14, 302, 198, 36, '#c94f4f', '#f7ead0', 8);
  strokeLine(ctx, 26, 338, 26, 404, 5, '#5d3a22');
  strokeLine(ctx, 200, 338, 200, 404, 5, '#5d3a22');
  fillRoundRect(ctx, 18, 382, 190, 14, 3, '#7a4a2a');
  fillRoundRect(ctx, 24, 396, 178, 34, 3, '#654026');
  for (let i = 0; i < 5; i++) strokeLine(ctx, 44 + i * 36, 398, 44 + i * 36, 428, 2.4, 'rgba(40,24,14,0.5)');
  paintFruitCrate(ctx, 58, 384, B ? '#7fb84e' : '#f08a2e', B ? '#5d943a' : '#d96f1e');
  paintFruitCrate(ctx, 118, 384, '#c94f4f', '#a53a3a');
  fillRoundRect(ctx, 152, 360, 52, 24, 3, '#8a5a33');
  drawLoaf(ctx, 168, 364, 30, '#d99a4e', '#b5762f');
  drawLoaf(ctx, 192, 364, 28, '#c9853e', '#a5662a');
  drawJar(ctx, 30, 348, 18, 34, '#e8c84a', '#7a4a21');
  drawBulbString(ctx, 22, 340, 206, 340, 9, 7,
    ['#ffd166', '#ff8fa3', '#7fe8dc', '#ffb84d'], t, 0.7);
  drawPaperLantern(ctx, 206, 344, 10, '#e8574a', '#c0392b', Math.sin(t * 1.4 + 1) * 0.05);
  drawSparkle(ctx, 96, 330, 5, '#ffeec2', 0.5 + 0.4 * Math.sin(t * 2.6 + 1));

  // Stone steps and the lane cat, wearing a bow in one twin only.
  fillRoundRect(ctx, 214, 414, 66, 30, 4, '#5d5470');
  fillRoundRect(ctx, 224, 396, 52, 22, 4, '#6b6282');
  fillRoundRect(ctx, 234, 380, 38, 18, 4, '#7a7094');
  drawSittingCat(ctx, 244, 382, 1.02, '#ece5d8', '#d3c8b4', false);
  if (B) {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(254, 338); ctx.lineTo(242, 330); ctx.lineTo(243, 346); ctx.closePath();
    ctx.moveTo(254, 338); ctx.lineTo(266, 330); ctx.lineTo(265, 346); ctx.closePath();
    ctx.fill();
    fillCircle(ctx, 254, 338, 3.6, '#96281b');
  }
  drawPottedPlant(ctx, 452, 428, 1.05, '#3f7d4e', B ? '#ffd166' : '#ff8fa3');
  drawPottedPlant(ctx, 296, 432, 0.9, '#35704a', '#c9a0e8');
  drawPottedPlant(ctx, 566, 430, 0.95, '#3f7d4e', '#ff8fa3');

  // Two strings of paper lanterns over the lane. One changes colour,
  // and one lantern on the lower string is missing altogether.
  lanternString(ctx, 24, 126, 568, 110, 44, [
    { u: 0.07, r: 15, body: '#e8574a', rib: '#c0392b' },
    { u: 0.23, r: 16, body: '#ffb84d', rib: '#d97e26' },
    { u: 0.40, r: 16, body: B ? '#9b6dd6' : '#3fb8a6', rib: B ? '#7a4fb0' : '#2b8a7a' },
    { u: 0.57, r: 16, body: '#ff8fa3', rib: '#d95d7e' },
    { u: 0.73, r: 15, body: '#ffb84d', rib: '#d97e26' },
    { u: 0.89, r: 15, body: '#e8574a', rib: '#c0392b' },
  ], t);
  lanternString(ctx, 92, 216, 518, 202, 32, [
    { u: 0.09, r: 13, body: '#ffb84d', rib: '#d97e26' },
    { u: 0.29, r: 14, body: '#ff8fa3', rib: '#d95d7e' },
    { u: 0.50, r: 14, body: '#e8574a', rib: '#c0392b' },
    B ? null : { u: 0.70, r: 14, body: '#3fb8a6', rib: '#2b8a7a' },
    { u: 0.90, r: 13, body: '#ffb84d', rib: '#d97e26' },
  ], t);
}

/** One house of Lantern Lane: walls, pitched roof, chimney, windows. */
function paintLaneHouse(ctx, house) {
  const { x, wallY, w, wall, roof, roofPeak, chimney, windows } = house;
  ctx.fillStyle = vGrad(ctx, wallY, PANEL_H, [[0, wall[0]], [1, wall[1]]]);
  ctx.fillRect(x, wallY, w, PANEL_H - wallY);
  // faint brick courses
  ctx.strokeStyle = 'rgba(30,18,30,0.13)';
  ctx.lineWidth = 1.4;
  for (let y = wallY + 16; y < PANEL_H; y += 17) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 8, wallY + 4);
  ctx.lineTo(x + w / 2, roofPeak);
  ctx.lineTo(x + w + 8, wallY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,180,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 8, wallY + 4);
  ctx.lineTo(x + w / 2, roofPeak);
  ctx.stroke();
  if (chimney) {
    const cx = x + w * 0.72;
    const cy = roofPeak + (wallY - roofPeak) * 0.34;
    ctx.fillStyle = '#5d4453';
    ctx.fillRect(cx - 9, cy - 26, 18, 30);
    fillRoundRect(ctx, cx - 11, cy - 30, 22, 6, 2, '#4a3644');
  }
  for (const win of windows) drawWindow(ctx, win.x, win.y, 30, 42, win.lit, '#3a2a3d');
}

/** An arched front door with a round window and a brass knob. */
function paintLaneDoor(ctx, x, y, colour) {
  ctx.fillStyle = '#3a2a3d';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 86);
  ctx.lineTo(x - 4, y + 16);
  ctx.quadraticCurveTo(x + 17, y - 8, x + 38, y + 16);
  ctx.lineTo(x + 38, y + 86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + 86);
  ctx.lineTo(x, y + 17);
  ctx.quadraticCurveTo(x + 17, y - 3, x + 34, y + 17);
  ctx.lineTo(x + 34, y + 86);
  ctx.closePath();
  ctx.fill();
  fillCircle(ctx, x + 17, y + 26, 8, '#ffdf9e');
  ctx.strokeStyle = '#3a2a3d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x + 17, y + 26, 8, 0, Math.PI * 2);
  ctx.stroke();
  strokeLine(ctx, x + 17, y + 40, x + 17, y + 84, 2, 'rgba(20,14,26,0.4)');
  fillCircle(ctx, x + 28, y + 58, 3, '#ffd166');
  fillRoundRect(ctx, x - 6, y + 84, 46, 7, 2.5, '#5d5470');
}

/** A wooden crate heaped with round fruit. */
function paintFruitCrate(ctx, cx, baseY, fruit, shade) {
  const rng = makeRng(seedFromWord('crate' + cx));
  for (let i = 0; i < 9; i++) {
    const fx = cx - 19 + (i % 3) * 19 + randRange(rng, -2.5, 2.5);
    const fy = baseY - 26 - Math.floor(i / 3) * 13 + randRange(rng, -1.5, 1.5);
    fillCircle(ctx, fx, fy, 10.5, i % 3 === 1 ? shade : fruit);
    fillCircle(ctx, fx - 3.4, fy - 3.6, 3, 'rgba(255,255,240,0.55)');
    strokeLine(ctx, fx, fy - 10, fx + 2, fy - 14, 1.8, '#4a6e35');
  }
  fillRoundRect(ctx, cx - 27, baseY - 24, 54, 24, 3, '#8a5a33');
  ctx.strokeStyle = 'rgba(50,30,16,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 27, baseY - 12);
  ctx.lineTo(cx + 27, baseY - 12);
  ctx.stroke();
  fillRoundRect(ctx, cx - 27, baseY - 24, 54, 5, 2, '#a06a3c');
}

const SCENE_LANTERN_LANE = {
  id: 'lantern-lane',
  name: 'Lantern Lane',
  tagline: 'A lamplit village street at dusk',
  paint: paintLanternLane,
  differences: [
    { x: 508, y: 64, r: 48, label: 'The moon shrank a little.' },
    { x: 104, y: 62, r: 30, label: 'One bird left the wire.' },
    { x: 242, y: 188, r: 34, label: 'A lantern changed its colour.' },
    { x: 391, y: 240, r: 32, label: 'A lantern is missing from the lower string.' },
    { x: 300, y: 196, r: 34, label: 'The clock tower tells a later time.' },
    { x: 159, y: 245, r: 34, label: 'A window went dark.' },
    { x: 532, y: 249, r: 40, label: 'The bakery sign lost a letter.' },
    { x: 58, y: 356, r: 34, label: 'The oranges turned into green apples.' },
    { x: 254, y: 340, r: 30, label: 'The lane cat is wearing a bow.' },
    { x: 452, y: 398, r: 32, label: 'The doorstep flowers changed colour.' },
  ],
};

/* ------------------------------------------------------------------ */
/* Scene 2 — The Cozy Bakery                                           */
/* ------------------------------------------------------------------ */

function paintCozyBakery(ctx, variant, t) {
  const B = variant === 1;

  // Warm plaster wall, wainscot and floorboards.
  ctx.fillStyle = vGrad(ctx, 0, 444, [[0, '#f6e7c8'], [0.62, '#eed9ae'], [1, '#e2c48e']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  const wallpaper = scatterPoints(seedFromWord('bakery-wallpaper'), 60,
    { x: 8, y: 8, w: 576, h: 320 }, 34);
  for (const dot of wallpaper) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    drawSparkle(ctx, dot.x, dot.y, 4.5, '#c98a4a', 0.5);
    ctx.restore();
  }
  ctx.fillStyle = vGrad(ctx, 336, 444, [[0, '#a5713f'], [1, '#7d5228']]);
  ctx.fillRect(0, 336, PANEL_W, 108);
  ctx.strokeStyle = 'rgba(70,44,20,0.45)';
  ctx.lineWidth = 2;
  for (let x = 24; x < PANEL_W; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 340);
    ctx.lineTo(x - 8, 444);
    ctx.stroke();
  }
  fillRoundRect(ctx, 0, 330, PANEL_W, 9, 3, '#8a5a33');

  // Bunting across the top of the room; one flag changes colour.
  drawBunting(ctx, 18, 22, 574, 22, 26,
    ['#c94f4f', '#ffb84d', '#3fb8a6', '#ff8fa3', '#7a9e43', '#c94f4f',
     '#ffb84d', '#3fb8a6', B ? '#3f7dc9' : '#ff8fa3', '#7a9e43', '#c94f4f', '#ffb84d'], 12);

  // The arched window: night outside, curtains, a plant on the sill.
  paintBakeryWindow(ctx, t);
  drawPottedPlant(ctx, 126, 306, 1.08, '#3f7d4e', B ? '#ffd166' : '#ff8fa3');

  // A framed painting of sunrise over hills — or is it moonrise?
  fillRoundRect(ctx, 216, 108, 72, 70, 4, '#7a4a21');
  fillRoundRect(ctx, 221, 113, 62, 60, 3, '#f7ead0');
  ctx.save();
  ctx.beginPath();
  ctx.rect(224, 116, 56, 54);
  ctx.clip();
  ctx.fillStyle = vGrad(ctx, 116, 170, B
    ? [[0, '#2c3560'], [1, '#5d6ea8']]
    : [[0, '#ffd98a'], [1, '#ff9e64']]);
  ctx.fillRect(224, 116, 56, 54);
  if (B) {
    drawMoon(ctx, 262, 132, 9);
    starField(ctx, seedFromWord('painting-stars'), 12, { x: 226, y: 118, w: 52, h: 26 }, t);
  } else {
    glowWash(ctx, 252, 138, 30, '#ffb84d', 0.8);
    fillCircle(ctx, 252, 138, 11, '#ffcf5e');
  }
  ctx.fillStyle = B ? '#33406e' : '#7a9e43';
  ctx.beginPath();
  ctx.moveTo(224, 170);
  ctx.quadraticCurveTo(240, 146, 256, 158);
  ctx.quadraticCurveTo(268, 166, 280, 156);
  ctx.lineTo(280, 170);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Pendant lamps. The left one has gone out in the twin.
  paintPendantLamp(ctx, 262, !B, t);
  paintPendantLamp(ctx, 500, true, t);

  // The chalkboard menu. One price has been rubbed out and rewritten.
  fillRoundRect(ctx, 302, 92, 154, 128, 6, '#7a4a21');
  fillRoundRect(ctx, 308, 98, 142, 116, 4, '#2f4038');
  ctx.fillStyle = '#f7ead0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('~ TODAY ~', 379, 116);
  ctx.font = '15px Georgia, serif';
  const menu = [
    ['Sourdough', '4'], ['Croissant', '3'],
    ['Berry Tart', B ? '8' : '5'], ['Hot Cocoa', '3'],
  ];
  menu.forEach(([item, price], i) => {
    const y = 142 + i * 19;
    ctx.textAlign = 'left';
    ctx.fillText(item, 320, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 438, y);
    ctx.fillStyle = 'rgba(247,234,208,0.5)';
    for (let x = 398; x < 424; x += 7) fillCircle(ctx, x, y + 4, 1.1, 'rgba(247,234,208,0.5)');
    ctx.fillStyle = '#f7ead0';
  });
  drawSparkle(ctx, 330, 204, 5, '#f7ead0', 0.7);

  // The wall clock, keeping bakery time in one twin and later in the other.
  fillCircle(ctx, 532, 132, 32, '#7a4a21');
  fillCircle(ctx, 532, 132, 27, '#fbf3dd');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    fillCircle(ctx, 532 + Math.sin(a) * 22, 132 - Math.cos(a) * 22, i % 3 === 0 ? 2.4 : 1.4, '#7a4a21');
  }
  const minuteAngle = ((B ? 50 : 20) / 60) * Math.PI * 2;
  const hourAngle = (((B ? 4.83 : 4.33) % 12) / 12) * Math.PI * 2;
  strokeLine(ctx, 532, 132, 532 + Math.sin(hourAngle) * 13, 132 - Math.cos(hourAngle) * 13, 4, '#3a2c22');
  strokeLine(ctx, 532, 132, 532 + Math.sin(minuteAngle) * 20, 132 - Math.cos(minuteAngle) * 20, 2.8, '#3a2c22');
  fillCircle(ctx, 532, 132, 3.2, '#c0392b');

  // Shelves of loaves and jam jars. A loaf is missing; a jam changed flavour.
  paintBakeryShelf(ctx, 368, 240);
  drawLoaf(ctx, 400, 238, 46, '#d99a4e', '#b5762f');
  if (!B) drawLoaf(ctx, 450, 238, 46, '#c9853e', '#a5662a');
  drawLoaf(ctx, 498, 238, 42, '#e3aa5c', '#bd8438');
  drawJar(ctx, 528, 204, 24, 36, '#c94f4f', '#7a4a21');
  drawJar(ctx, 556, 208, 21, 32, '#e8a13c', '#7a4a21');
  paintBakeryShelf(ctx, 368, 308);
  drawJar(ctx, 384, 272, 24, 36, '#c94f4f', '#5d3a22');
  drawJar(ctx, 414, 272, 24, 36, '#e8a13c', '#5d3a22');
  drawJar(ctx, 444, 272, 24, 36, B ? '#4a5fc9' : '#7fb84e', '#5d3a22');
  drawLoaf(ctx, 500, 306, 44, '#d99a4e', '#b5762f');
  drawLoaf(ctx, 546, 306, 40, '#c9853e', '#a5662a');

  // The counter with its glass case of pastries.
  ctx.fillStyle = vGrad(ctx, 360, 444, [[0, '#96603a'], [1, '#71451f']]);
  ctx.fillRect(232, 360, 360, 84);
  fillRoundRect(ctx, 226, 350, 372, 14, 5, '#b57a45');
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = 'rgba(60,36,16,0.5)';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, 248 + i * 88, 378, 72, 52, 6);
    ctx.stroke();
  }
  // pastries behind glass, left of the counter top
  fillRoundRect(ctx, 240, 306, 128, 46, 6, 'rgba(200,228,240,0.30)');
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 240, 306, 128, 46, 6);
  ctx.stroke();
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) {
      const px = 262 + i * 30;
      const py = 326 + row * 17;
      fillEllipse(ctx, px, py, 11, 6.5, row === 0 ? '#e3aa5c' : '#c9853e');
      fillCircle(ctx, px, py - 4.5, 3.2, i % 2 === 0 ? '#c94f4f' : '#7a4a21');
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(258, 352); ctx.lineTo(292, 306); ctx.lineTo(308, 306); ctx.lineTo(274, 352);
  ctx.closePath();
  ctx.fill();

  // Teapot and cups, steam curling up.
  paintTeapot(ctx, 404, 350, '#3fb8a6', '#2b8a7a', t);
  paintTeacup(ctx, 442, 350, '#ff8fa3');
  paintTeacup(ctx, 468, 350, '#7a9e43');

  // The celebration cake on its stand — a layer short in the twin.
  paintLayerCake(ctx, 538, 350, B);

  // A round rug and the bakery cat asleep on it, chef hat and all.
  fillEllipse(ctx, 128, 410, 108, 27, '#a53a4d');
  fillEllipse(ctx, 128, 410, 88, 20.5, '#c94f63');
  fillEllipse(ctx, 128, 410, 64, 14.5, '#e07a8a');
  fillEllipse(ctx, 128, 410, 40, 9, '#f2b8c1');
  drawSleepingCat(ctx, 126, 402, 1.18, '#e8a13c', '#c97e24', t);
  if (B) paintChefHat(ctx, 168, 372, 1.05);
  ctx.fillStyle = 'rgba(90,70,140,0.85)';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'left';
  const zFloat = Math.sin(t * 1.4) * 2.5;
  ctx.fillText('z', 196, 366 + zFloat);
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('Z', 208, 348 + zFloat * 1.3);
}

/** The bakery's arched window with curtains and the night beyond. */
function paintBakeryWindow(ctx, t) {
  const x = 52, y = 82, w = 148, h = 222;
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(x - 7, y + h);
  ctx.lineTo(x - 7, y + 58);
  ctx.quadraticCurveTo(x + w / 2, y - 34, x + w + 7, y + 58);
  ctx.lineTo(x + w + 7, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 58);
  ctx.quadraticCurveTo(x + w / 2, y - 26, x + w, y + 58);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = vGrad(ctx, y, y + h, [[0, '#232a5e'], [0.6, '#3d2a63'], [1, '#6e4470']]);
  ctx.fillRect(x, y - 30, w, h + 30);
  starField(ctx, seedFromWord('bakery-window-stars'), 34, { x: x + 4, y: y + 2, w: w - 8, h: 120 }, t);
  drawMoon(ctx, 158, 126, 15);
  ctx.fillStyle = '#2e2450';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h - 34);
  ctx.lineTo(x + 34, y + h - 58);
  ctx.lineTo(x + 70, y + h - 34);
  ctx.lineTo(x + 104, y + h - 52);
  ctx.lineTo(x + w, y + h - 30);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  const litDots = scatterPoints(seedFromWord('bakery-window-houses'), 9,
    { x: x + 10, y: y + h - 44, w: w - 20, h: 30 }, 15);
  for (const d of litDots) {
    ctx.fillStyle = 'rgba(255,196,110,0.95)';
    ctx.fillRect(d.x, d.y, 4.5, 6);
  }
  ctx.restore();
  // muntins
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  strokeLine(ctx, x + w / 2, y + 16, x + w / 2, y + h, 4, '#7a4a21');
  strokeLine(ctx, x, y + 118, x + w, y + 118, 4, '#7a4a21');
  strokeLine(ctx, x, y + 186, x + w, y + 186, 4, '#7a4a21');
  // curtains, gathered at the sides with tiebacks
  for (const side of [0, 1]) {
    const cx = side === 0 ? x + 4 : x + w - 4;
    const dir = side === 0 ? 1 : -1;
    ctx.fillStyle = vGrad(ctx, y, y + h, [[0, '#d96a7e'], [1, '#b04a5e']]);
    ctx.beginPath();
    ctx.moveTo(cx, y + 26);
    ctx.quadraticCurveTo(cx + dir * 34, y + 70, cx + dir * 20, y + 128);
    ctx.quadraticCurveTo(cx + dir * 30, y + 178, cx + dir * 24, y + h - 4);
    ctx.lineTo(cx, y + h - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,60,0.45)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * i * 7, y + 34);
      ctx.quadraticCurveTo(cx + dir * (12 + i * 5), y + 128, cx + dir * (6 + i * 6), y + h - 8);
      ctx.stroke();
    }
    fillEllipse(ctx, cx + dir * 17, y + 140, 9, 5.5, '#ffd166', dir * 0.5);
  }
  fillRoundRect(ctx, x - 12, y + h, w + 24, 9, 3, '#8a5a33');
}

/** A hanging pendant lamp; dark when `lit` is false. */
function paintPendantLamp(ctx, x, lit, t) {
  strokeLine(ctx, x, 0, x, 58, 2.6, '#5d4030');
  if (lit) glowWash(ctx, x, 92, 62, '#ffbe5a', 0.42 + 0.05 * Math.sin(t * 2.2 + x));
  ctx.fillStyle = vGrad(ctx, 56, 92, [[0, '#3f7d6e'], [1, '#2b5a4f']]);
  ctx.beginPath();
  ctx.moveTo(x - 9, 58);
  ctx.lineTo(x + 9, 58);
  ctx.lineTo(x + 27, 90);
  ctx.quadraticCurveTo(x, 97, x - 27, 90);
  ctx.closePath();
  ctx.fill();
  fillEllipse(ctx, x, 90, 27, 6, lit ? '#ffe2ae' : '#4a5468');
  fillCircle(ctx, x, 93, 7, lit ? '#fff3d0' : '#6b7688');
}

/** A wooden wall shelf with brackets. */
function paintBakeryShelf(ctx, x, y) {
  fillRoundRect(ctx, x, y, 212, 9, 3, '#8a5a33');
  fillRoundRect(ctx, x, y, 212, 3.5, 2, '#a5713f');
  for (const bx of [x + 16, x + 182]) {
    ctx.fillStyle = '#6e4525';
    ctx.beginPath();
    ctx.moveTo(bx, y + 9);
    ctx.lineTo(bx + 14, y + 9);
    ctx.lineTo(bx, y + 24);
    ctx.closePath();
    ctx.fill();
  }
}

/** A round teapot with curling steam. */
function paintTeapot(ctx, x, baseY, body, shade, t) {
  fillEllipse(ctx, x, baseY - 15, 21, 16.5, body);
  fillEllipse(ctx, x - 6, baseY - 20, 10, 8, shade);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x + 17, baseY - 22);
  ctx.quadraticCurveTo(x + 30, baseY - 28, x + 31, baseY - 36);
  ctx.quadraticCurveTo(x + 24, baseY - 30, x + 19, baseY - 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.arc(x - 21, baseY - 17, 9.5, Math.PI * 0.55, Math.PI * 1.5);
  ctx.stroke();
  fillEllipse(ctx, x, baseY - 30, 10, 4.4, shade);
  fillCircle(ctx, x, baseY - 34.5, 3.6, '#ffd166');
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const sx = x + 27 + i * 7;
    const wave = Math.sin(t * 2.4 + i * 1.8) * 3;
    ctx.beginPath();
    ctx.moveTo(sx, baseY - 40);
    ctx.quadraticCurveTo(sx + wave, baseY - 50, sx - wave, baseY - 60);
    ctx.stroke();
  }
}

/** A teacup on a saucer. */
function paintTeacup(ctx, x, baseY, colour) {
  fillEllipse(ctx, x, baseY - 1.5, 13, 3.4, '#f7ead0');
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x - 10, baseY - 13);
  ctx.lineTo(x + 10, baseY - 13);
  ctx.quadraticCurveTo(x + 9, baseY - 2, x, baseY - 2);
  ctx.quadraticCurveTo(x - 9, baseY - 2, x - 10, baseY - 13);
  ctx.closePath();
  ctx.fill();
  fillEllipse(ctx, x, baseY - 13, 10, 2.8, '#8a5a33');
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x + 12, baseY - 8, 4.6, -Math.PI * 0.45, Math.PI * 0.5);
  ctx.stroke();
}

/** A layered celebration cake on a stand; `short` drops the top layer. */
function paintLayerCake(ctx, x, baseY, short) {
  strokeLine(ctx, x, baseY - 16, x, baseY - 2, 5, '#c9ced8');
  fillEllipse(ctx, x, baseY - 2, 17, 4, '#aab2c2');
  fillEllipse(ctx, x, baseY - 17, 40, 6.5, '#dde3ee');
  const layers = short
    ? [{ w: 66, h: 24, c: '#8a5a3b', top: '#a5713f' }, { w: 52, h: 22, c: '#f2b8c1', top: '#ffd9e0' }]
    : [{ w: 66, h: 24, c: '#8a5a3b', top: '#a5713f' },
       { w: 52, h: 22, c: '#f2b8c1', top: '#ffd9e0' },
       { w: 38, h: 20, c: '#fff3d0', top: '#fffaf0' }];
  let y = baseY - 20;
  for (const layer of layers) {
    fillRoundRect(ctx, x - layer.w / 2, y - layer.h, layer.w, layer.h, 5, layer.c);
    fillEllipse(ctx, x, y - layer.h + 2, layer.w / 2, 6, layer.top);
    // icing drips
    ctx.fillStyle = layer.top;
    for (let i = 0; i < 5; i++) {
      const dx = x - layer.w / 2 + 8 + i * (layer.w - 16) / 4;
      fillEllipse(ctx, dx, y - layer.h + 7 + (i % 2) * 3, 4.4, 6.5, layer.top);
    }
    y -= layer.h;
  }
  for (const dx of [-13, 0, 13]) {
    fillCircle(ctx, x + dx, y - 2, 5.4, '#c0392b');
    fillCircle(ctx, x + dx - 1.8, y - 4, 1.8, 'rgba(255,255,255,0.75)');
    strokeLine(ctx, x + dx, y - 6, x + dx + 3, y - 11, 1.6, '#4a6e35');
  }
}

/** A cat curled asleep, breathing slowly. */
function drawSleepingCat(ctx, x, y, s, fur, shade, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const breath = 1 + Math.sin(t * 1.6) * 0.018;
  ctx.scale(1, breath);
  // curled body
  fillEllipse(ctx, 0, -10, 37, 19, fur);
  fillEllipse(ctx, -8, -15, 26, 14, shade);
  // stripes
  ctx.strokeStyle = 'rgba(140,84,20,0.55)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (const dx of [-22, -10, 3]) {
    ctx.beginPath();
    ctx.moveTo(dx, -27);
    ctx.quadraticCurveTo(dx + 3, -18, dx + 1, -9);
    ctx.stroke();
  }
  // tail wrapped around the front
  ctx.strokeStyle = fur;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-34, -6);
  ctx.quadraticCurveTo(-20, 6, 12, 5);
  ctx.quadraticCurveTo(30, 4, 36, -4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,84,20,0.6)';
  ctx.lineWidth = 3;
  for (const dx of [-14, 2, 18]) {
    ctx.beginPath();
    ctx.moveTo(dx, 1);
    ctx.lineTo(dx + 2, 7);
    ctx.stroke();
  }
  // head resting on paws
  fillCircle(ctx, 33, -13, 14.5, fur);
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(23, -22); ctx.lineTo(24, -33); ctx.lineTo(31, -25); ctx.closePath();
  ctx.moveTo(37, -25); ctx.lineTo(43, -34); ctx.lineTo(45, -22); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8a0a8';
  ctx.beginPath();
  ctx.moveTo(25.6, -24); ctx.lineTo(26.2, -30); ctx.lineTo(29.6, -25.4); ctx.closePath();
  ctx.moveTo(39.4, -26); ctx.lineTo(42.6, -31.4); ctx.lineTo(43.4, -24); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(29, -13, 3.2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.arc(41, -13, 3.2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  fillEllipse(ctx, 35, -7.5, 2, 1.4, '#d97b8c');
  fillEllipse(ctx, 24, 2.5, 9, 4, shade);
  ctx.restore();
}

/** A puffy white chef hat. */
function paintChefHat(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.14);
  fillCircle(ctx, -11, -12, 10.5, '#ffffff');
  fillCircle(ctx, 0, -17, 12.5, '#ffffff');
  fillCircle(ctx, 11, -12, 10.5, '#ffffff');
  fillRoundRect(ctx, -14, -13, 28, 15, 4, '#f4f6fa');
  ctx.strokeStyle = 'rgba(150,160,190,0.55)';
  ctx.lineWidth = 1.8;
  for (const dx of [-7, 0, 7]) strokeLine(ctx, dx, -11, dx, 0, 1.8, 'rgba(150,160,190,0.55)');
  fillRoundRect(ctx, -15, 0, 30, 6.5, 3, '#e4e9f2');
  ctx.restore();
}

const SCENE_COZY_BAKERY = {
  id: 'cozy-bakery',
  name: 'The Cozy Bakery',
  tagline: 'Warm bread, jam jars and a sleeping cat',
  paint: paintCozyBakery,
  differences: [
    { x: 407, y: 54, r: 30, label: 'One bunting flag changed colour.' },
    { x: 262, y: 84, r: 44, label: 'A pendant lamp went out.' },
    { x: 252, y: 143, r: 36, label: 'The painting shows moonrise now.' },
    { x: 126, y: 264, r: 32, label: 'The windowsill flowers changed colour.' },
    { x: 430, y: 180, r: 32, label: 'The berry tart costs more today.' },
    { x: 532, y: 132, r: 40, label: 'The bakery clock jumped ahead.' },
    { x: 450, y: 222, r: 34, label: 'A loaf is missing from the shelf.' },
    { x: 456, y: 290, r: 30, label: 'That jam changed flavour.' },
    { x: 538, y: 300, r: 40, label: 'The cake lost its top layer.' },
    { x: 168, y: 366, r: 34, label: 'The cat is wearing a chef hat.' },
  ],
};

/* ------------------------------------------------------------------ */
/* Scene 3 — Koi Pond Garden                                           */
/* ------------------------------------------------------------------ */

function paintKoiPond(ctx, variant, t) {
  const B = variant === 1;

  // Pond water, deepening toward the bottom, with drifting light.
  ctx.fillStyle = vGrad(ctx, 0, PANEL_H, [
    [0, '#2a7d8c'], [0.45, '#1d6478'], [1, '#123f52'],
  ]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  glowWash(ctx, 296, 250, 300, '#7fd4c9', 0.16);
  const ripples = scatterPoints(seedFromWord('pond-ripples'), 22,
    { x: 24, y: 120, w: 544, h: 300 }, 52);
  ripples.forEach((ripple, i) => {
    const phase = (t * 0.14 + ripple.r) % 1;
    ctx.save();
    ctx.globalAlpha = 0.34 * (1 - phase);
    ctx.strokeStyle = '#bfeef2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, 8 + phase * 30, (8 + phase * 30) * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (i % 4 === 0) {
      drawSparkle(ctx, ripple.x + 14, ripple.y - 6, 5, '#dff7f2',
        0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.9)));
    }
  });

  // The far bank: grass, a bamboo fence and shoreline rocks.
  ctx.fillStyle = vGrad(ctx, 0, 86, [[0, '#4a8a52'], [1, '#356b40']]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(PANEL_W, 0);
  ctx.lineTo(PANEL_W, 58);
  ctx.quadraticCurveTo(420, 88, 296, 76);
  ctx.quadraticCurveTo(150, 64, 0, 84);
  ctx.closePath();
  ctx.fill();
  for (let x = 386; x < 592; x += 17) {
    const h = 58 + ((x * 7) % 13);
    fillRoundRect(ctx, x, 66 - h, 11, h, 5, x % 34 === 4 ? '#8aa860' : '#74924e');
    ctx.strokeStyle = 'rgba(50,80,36,0.6)';
    ctx.lineWidth = 1.6;
    for (let y = 66 - h + 15; y < 62; y += 16) strokeLine(ctx, x + 1, y, x + 10, y, 1.6, 'rgba(50,80,36,0.6)');
  }
  strokeLine(ctx, 382, 34, 592, 30, 4, '#5d7a3e');
  strokeLine(ctx, 382, 56, 592, 52, 4, '#5d7a3e');
  paintPondRocks(ctx, [[36, 92, 30], [86, 84, 24], [140, 90, 20], [470, 84, 22], [528, 88, 28], [574, 96, 24]]);

  // A little waterfall tumbling in at the back left.
  paintPondRocks(ctx, [[52, 118, 34], [104, 112, 27], [78, 140, 30]]);
  ctx.strokeStyle = 'rgba(220,245,250,0.85)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const fx = 62 + i * 9;
    const wobble = Math.sin(t * 6 + i * 1.4) * 1.6;
    ctx.lineWidth = 3.4 - Math.abs(i - 2) * 0.5;
    ctx.beginPath();
    ctx.moveTo(fx, 108);
    ctx.quadraticCurveTo(fx + wobble, 132, fx + wobble * 1.6, 154);
    ctx.stroke();
  }
  fillEllipse(ctx, 80, 160, 40, 10, 'rgba(230,250,252,0.55)');
  fillEllipse(ctx, 66, 156, 16, 6, 'rgba(255,255,255,0.7)');
  fillEllipse(ctx, 96, 163, 13, 5, 'rgba(255,255,255,0.6)');

  // The maple tree leaning over the water, wind chime on a low branch.
  ctx.strokeStyle = '#5d4030';
  ctx.lineCap = 'round';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(30, 168);
  ctx.quadraticCurveTo(44, 104, 92, 72);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(66, 94);
  ctx.quadraticCurveTo(120, 76, 172, 96);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(52, 116);
  ctx.quadraticCurveTo(20, 92, 6, 62);
  ctx.stroke();
  drawFoliage(ctx, 104, 58, 88, ['#c94f3d', '#e07a3d', '#a53a3a', '#e89a4a'], seedFromWord('maple'), 26);
  drawFoliage(ctx, 176, 84, 44, ['#e07a3d', '#c94f3d', '#e89a4a'], seedFromWord('maple-tip'), 13);
  drawFoliage(ctx, 22, 44, 46, ['#a53a3a', '#c94f3d', '#e07a3d'], seedFromWord('maple-left'), 13);
  const fallenLeaves = scatterPoints(seedFromWord('pond-leaves'), 16,
    { x: 30, y: 150, w: 240, h: 260 }, 30);
  for (const leaf of fallenLeaves) {
    fillEllipse(ctx, leaf.x, leaf.y, 5.5, 3.4,
      leaf.r > 0.5 ? 'rgba(224,122,61,0.75)' : 'rgba(201,79,61,0.75)', leaf.r * 3);
  }
  if (!B) paintWindChime(ctx, 172, 100, t);

  // The arched bridge, with a lantern hanging beneath it in one twin.
  paintBridge(ctx);
  if (!B) {
    strokeLine(ctx, 300, 164, 300, 184, 2.2, '#4a3626');
    drawPaperLantern(ctx, 300, 184, 13, '#ffb84d', '#d97e26', Math.sin(t * 1.2) * 0.05);
    glowWash(ctx, 300, 232, 44, '#ffbe5a', 0.28);
    for (let i = 0; i < 4; i++) {
      const wobble = Math.sin(t * 2.2 + i * 1.3) * 4;
      fillEllipse(ctx, 300 + wobble, 226 + i * 11, 17 - i * 2.6, 2.6, 'rgba(255,196,110,0.4)');
    }
  }

  // Stone lantern on the right bank, lit or dark, and its reflection.
  paintPondRocks(ctx, [[486, 252, 26], [552, 256, 30], [520, 264, 24]]);
  drawStoneLantern(ctx, 518, 252, 1.06, !B);
  for (let i = 0; i < 5; i++) {
    const wobble = Math.sin(t * 1.9 + i * 1.1) * 5;
    fillEllipse(ctx, 518 + wobble, 282 + i * 13, 19 - i * 2.4, 2.8, 'rgba(255,196,110,0.32)');
  }
  drawGrassTuft(ctx, 470, 262, 1.1, '#3f8a52', seedFromWord('grass-a'));
  drawGrassTuft(ctx, 566, 272, 1.2, '#35704a', seedFromWord('grass-b'));
  drawGrassTuft(ctx, 36, 262, 1.15, '#3f8a52', seedFromWord('grass-c'));
  paintPondRocks(ctx, [[22, 300, 26], [14, 352, 30], [580, 372, 28], [566, 420, 34], [30, 424, 32]]);

  // Irises at the water's edge; their blooms change colour.
  paintIrises(ctx, 556, 356, B ? '#f4f0fa' : '#8a6dd6');
  paintIrises(ctx, 44, 386, '#8a6dd6');

  // Koi gliding under the surface. One changed colour, one swam away.
  paintSwimmingKoi(ctx, 182, 332, 1.02, -0.42,
    B ? '#f4f1e8' : '#f08a2e', B ? '#4a7dc9' : '#f7ead0', t, 0);
  if (!B) paintSwimmingKoi(ctx, 432, 254, 0.86, 2.65, '#f7ead0', '#c94f3d', t, 2.1);
  paintSwimmingKoi(ctx, 302, 306, 0.92, 0.55, '#f2c84a', '#e07a3d', t, 4.2);
  paintSwimmingKoi(ctx, 118, 240, 0.8, 0.18, '#c94f3d', '#f7ead0', t, 1.3);
  paintSwimmingKoi(ctx, 500, 344, 0.72, -2.25, '#f08a2e', '#c94f3d', t, 5.4);
  paintSwimmingKoi(ctx, 238, 196, 0.66, 2.9, '#f7ead0', '#3d3a63', t, 3.3);

  // Lily pads, a lotus bloom and a frog keeping watch.
  drawLilyPad(ctx, 452, 302, 30, 2.4, false);
  drawLilyPad(ctx, 96, 200, 24, 0.6, false);
  drawLilyPad(ctx, 502, 398, 27, 4.1, false);
  drawLilyPad(ctx, 120, 302, 35, 5.3, false);
  if (!B) paintFrog(ctx, 120, 296, t);
  drawLilyPad(ctx, 332, 370, 39, 1.2, !B);
  drawLilyPad(ctx, 212, 394, 28, 3.4, false);

  // Stepping stones across the shallows; the middle one is gone in the twin.
  paintSteppingStone(ctx, 168, 424, 34);
  if (!B) paintSteppingStone(ctx, 252, 432, 37);
  paintSteppingStone(ctx, 338, 424, 34);
  paintSteppingStone(ctx, 420, 432, 30);

  // A dragonfly hovering by the bridge, red in one twin, blue in the other.
  paintDragonfly(ctx, 454, 128 + Math.sin(t * 2.6) * 3.5, B ? '#4a7dc9' : '#d94f4f', t);
}

/** A cluster of shoreline rocks with mossy tops. */
function paintPondRocks(ctx, rocks) {
  for (const [x, y, r] of rocks) {
    fillEllipse(ctx, x, y + r * 0.32, r * 1.08, r * 0.34, 'rgba(10,40,52,0.35)');
    ctx.fillStyle = vGrad(ctx, y - r * 0.7, y + r * 0.5, [[0, '#9aa5b4'], [1, '#6b7688']]);
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.42);
    ctx.quadraticCurveTo(x - r * 0.92, y - r * 0.52, x - r * 0.3, y - r * 0.66);
    ctx.quadraticCurveTo(x + r * 0.44, y - r * 0.8, x + r * 0.86, y - r * 0.3);
    ctx.quadraticCurveTo(x + r * 1.04, y + r * 0.1, x + r, y + r * 0.42);
    ctx.closePath();
    ctx.fill();
    fillEllipse(ctx, x - r * 0.24, y - r * 0.5, r * 0.42, r * 0.17, 'rgba(90,150,90,0.65)', -0.16);
    fillEllipse(ctx, x + r * 0.3, y - r * 0.34, r * 0.3, r * 0.12, 'rgba(255,255,255,0.28)', -0.2);
  }
}

/** The red arched bridge with plank deck and railed sides. */
function paintBridge(ctx) {
  const deckY = (u) => {
    const x = 148 + u * 304;
    const y = (1 - u) * (1 - u) * 202 + 2 * (1 - u) * u * 118 + u * u * 202;
    return { x, y };
  };
  // shadow on the water
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = '#0a2e3d';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const p = deckY(i / 20);
    if (i === 0) ctx.moveTo(p.x, p.y + 34); else ctx.lineTo(p.x, p.y + 34);
  }
  ctx.stroke();
  ctx.restore();
  // support posts into the water
  for (const u of [0.16, 0.5, 0.84]) {
    const p = deckY(u);
    fillRoundRect(ctx, p.x - 6, p.y + 8, 12, 52, 4, '#6e3a2c');
    fillEllipse(ctx, p.x, p.y + 62, 20, 5, 'rgba(190,238,242,0.4)');
  }
  // deck band
  ctx.strokeStyle = '#8a4433';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const p = deckY(i / 24);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#a8553d';
  ctx.lineWidth = 12;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const p = deckY(i / 24);
    if (i === 0) ctx.moveTo(p.x, p.y - 2); else ctx.lineTo(p.x, p.y - 2);
  }
  ctx.stroke();
  // deck planks
  ctx.strokeStyle = 'rgba(80,36,24,0.55)';
  ctx.lineWidth = 2.2;
  for (let i = 1; i < 16; i++) {
    const p = deckY(i / 16);
    const q = deckY(i / 16 + 0.01);
    const angle = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    strokeLine(ctx, p.x - Math.cos(angle) * 8, p.y - 2 - Math.sin(angle) * 8,
      p.x + Math.cos(angle) * 8, p.y - 2 + Math.sin(angle) * 8, 2.2, 'rgba(80,36,24,0.55)');
  }
  // rails: posts and two handrails following the arc
  for (const lift of [30, 17]) {
    ctx.strokeStyle = lift === 30 ? '#b85c40' : '#9c4c34';
    ctx.lineWidth = lift === 30 ? 6.5 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const p = deckY(i / 24);
      if (i === 0) ctx.moveTo(p.x, p.y - lift); else ctx.lineTo(p.x, p.y - lift);
    }
    ctx.stroke();
  }
  for (let i = 0; i <= 8; i++) {
    const p = deckY(i / 8);
    fillRoundRect(ctx, p.x - 3.4, p.y - 34, 6.8, 34, 3, '#8a4433');
    fillCircle(ctx, p.x, p.y - 36, 5.2, '#c96a4a');
  }
}

/** A glass wind chime with a paper streamer, swaying gently. */
function paintWindChime(ctx, x, y, t) {
  const sway = Math.sin(t * 1.5) * 3.2;
  strokeLine(ctx, x, y, x + sway * 0.4, y + 14, 1.8, '#4a3626');
  ctx.save();
  ctx.translate(x + sway * 0.4, y + 14);
  ctx.rotate(sway * 0.012);
  glowWash(ctx, 0, 10, 26, '#bfeef2', 0.4);
  ctx.fillStyle = 'rgba(170,225,235,0.75)';
  ctx.beginPath();
  ctx.moveTo(-11, 12);
  ctx.quadraticCurveTo(-11, -4, 0, -5);
  ctx.quadraticCurveTo(11, -4, 11, 12);
  ctx.quadraticCurveTo(0, 16, -11, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,160,180,0.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  drawSparkle(ctx, -4, 3, 4.5, '#ffffff', 0.85);
  strokeLine(ctx, 0, 13, sway * 0.5, 30, 1.6, '#7a5a3a');
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.moveTo(-6 + sway * 0.5, 30);
  ctx.lineTo(6 + sway * 0.5, 30);
  ctx.lineTo(8 + sway, 58);
  ctx.lineTo(-4 + sway, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('風', 1 + sway * 0.75, 44);
  ctx.restore();
}

/** A koi with its swimming offset and tail sweep applied. */
function paintSwimmingKoi(ctx, x, y, s, angle, body, patch, t, phase) {
  const drift = Math.sin(t * 0.55 + phase) * 7;
  const kx = x + Math.cos(angle) * drift;
  const ky = y + Math.sin(angle) * drift + Math.sin(t * 0.9 + phase) * 2.4;
  ctx.save();
  ctx.globalAlpha = 0.32;
  fillEllipse(ctx, kx + 5, ky + 9, 34 * s, 10 * s, '#0a2e3d', angle);
  ctx.restore();
  drawKoi(ctx, kx, ky, s, angle + Math.sin(t * 0.55 + phase) * 0.07, body, patch, t * 5.2 + phase);
}

/** A green frog sitting on its lily pad, throat pulsing. */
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
    fillCircle(ctx, x + side * 8.5, y - 15.5, 3.9, '#ffffff');
    fillCircle(ctx, x + side * 8.5, y - 15.5, 2.1, '#26203a');
    fillCircle(ctx, x + side * 9.3, y - 16.4, 0.8, '#ffffff');
    fillEllipse(ctx, x + side * 12.5, y - 5, 4.2, 2.8, 'rgba(255,150,150,0.55)');
    strokeLine(ctx, x + side * 6, y + 4, x + side * 11, y + 10, 3.4, '#3f9e52');
  }
  ctx.strokeStyle = '#2b6e3a';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(x, y - 8, 6.5, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

/** A clump of iris blooms on tall stems at the water's edge. */
function paintIrises(ctx, x, baseY, bloom) {
  const rng = makeRng(seedFromWord('iris' + x));
  for (let i = 0; i < 7; i++) {
    const sx = x + randRange(rng, -20, 20);
    const lean = randRange(rng, -9, 9);
    const height = randRange(rng, 44, 66);
    ctx.strokeStyle = '#35704a';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.quadraticCurveTo(sx + lean * 0.3, baseY - height * 0.6, sx + lean, baseY - height);
    ctx.stroke();
    const bx = sx + lean;
    const by = baseY - height;
    for (const k of [-0.8, -0.3, 0.3, 0.8]) {
      fillEllipse(ctx, bx + k * 8, by + 3.5, 6.5, 4, bloom, k * 0.9);
    }
    for (const k of [-0.42, 0, 0.42]) {
      ctx.save();
      ctx.translate(bx, by + 1);
      ctx.rotate(k);
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-4.6, -11, 0, -17);
      ctx.quadraticCurveTo(4.6, -11, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    fillCircle(ctx, bx, by, 3, '#ffd166');
  }
  drawGrassTuft(ctx, x - 14, baseY + 4, 1.25, '#3f8a52', seedFromWord('iris-grass' + x));
  drawGrassTuft(ctx, x + 16, baseY + 6, 1.1, '#35704a', seedFromWord('iris-grass-b' + x));
}

/** A flat stepping stone with moss and a ripple at its rim. */
function paintSteppingStone(ctx, x, y, r) {
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = '#bfeef2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, r + 9, (r + 9) * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = vGrad(ctx, y - r * 0.4, y + r * 0.4, [[0, '#a7b1c0'], [1, '#77828f']]);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  fillEllipse(ctx, x - r * 0.3, y - r * 0.14, r * 0.34, r * 0.13, 'rgba(90,150,90,0.6)', -0.14);
  fillEllipse(ctx, x + r * 0.36, y + r * 0.08, r * 0.24, r * 0.1, 'rgba(255,255,255,0.3)', -0.1);
}

/** A dragonfly with glassy double wings, hovering. */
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
      ctx.fillStyle = 'rgba(210,240,250,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, side * 17, 5.2, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,200,225,0.75)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.strokeStyle = body;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.quadraticCurveTo(-8, 1.5, -27, 5);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(40,30,50,0.45)';
  for (const dx of [-4, -11, -18]) strokeLine(ctx, dx, -2.4, dx - 1, 3.4, 2, 'rgba(40,30,50,0.45)');
  fillCircle(ctx, 11, 0, 5.6, body);
  fillCircle(ctx, 13.5, -3.4, 3.3, '#26203a');
  fillCircle(ctx, 13.5, 3.4, 3.3, '#26203a');
  fillCircle(ctx, 14.4, -4.2, 1.1, '#ffffff');
  fillCircle(ctx, 14.4, 2.6, 1.1, '#ffffff');
  ctx.restore();
}

const SCENE_KOI_POND = {
  id: 'koi-pond',
  name: 'Koi Pond Garden',
  tagline: 'Maple shade, a red bridge and patient koi',
  paint: paintKoiPond,
  differences: [
    { x: 172, y: 138, r: 32, label: 'The wind chime is gone from the maple.' },
    { x: 454, y: 128, r: 30, label: 'The dragonfly changed colour.' },
    { x: 300, y: 202, r: 46, label: 'The lantern under the bridge vanished.' },
    { x: 518, y: 190, r: 40, label: 'The stone lantern went dark.' },
    { x: 432, y: 254, r: 38, label: 'A koi swam away.' },
    { x: 120, y: 292, r: 34, label: 'The frog hopped off its pad.' },
    { x: 182, y: 332, r: 42, label: 'The orange koi turned white and blue.' },
    { x: 345, y: 352, r: 34, label: 'The lotus bloom closed up.' },
    { x: 556, y: 318, r: 36, label: 'The irises turned white.' },
    { x: 252, y: 430, r: 38, label: 'A stepping stone sank.' },
  ],
};

/** All three scenes, in play order. */
const SCENES = [SCENE_LANTERN_LANE, SCENE_COZY_BAKERY, SCENE_KOI_POND];
