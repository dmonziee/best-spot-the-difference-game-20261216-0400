// Painting primitives (592x444 panel space, shared by both panels).
'use strict';

// Shared palette.
const WOOD = '#7a4a21', CREAM = '#f7ead0', AMBER = '#ffb84d', PINK = '#ff8fa3',
  RED = '#c94f4f', RUBY = '#c0392b', GOLD = '#ffd166', TAN = '#8a5a33',
  BARK = '#5d3a22', UMBER = '#4a2f22', TEAL = '#3fb8a6', OCHRE = '#d97e26';

function gradStops(g, stops) {
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
const vGrad = (ctx, y0, y1, stops) =>
  gradStops(ctx.createLinearGradient(0, y0, 0, y1), stops);
const rGrad = (ctx, x, y, r0, r1, stops) =>
  gradStops(ctx.createRadialGradient(x, y, r0, x, y, r1), stops);

// Point at u along a sagging string (quadratic curve).
function quadPoint(x0, y0, x1, y1, sag, u) {
  const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + sag * 2, v = 1 - u;
  return { x: v * v * x0 + 2 * v * u * mx + u * u * x1,
    y: v * v * y0 + 2 * v * u * my + u * u * y1 };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function fillPath(ctx, colour, path) {
  ctx.fillStyle = colour;
  ctx.beginPath(); path(); ctx.fill();
}
const fillRoundRect = (ctx, x, y, w, h, r, colour) =>
  fillPath(ctx, colour, () => roundRectPath(ctx, x, y, w, h, r));
const fillCircle = (ctx, x, y, r, colour) =>
  fillPath(ctx, colour, () => ctx.arc(x, y, r, 0, TAU));
const fillEllipse = (ctx, x, y, rx, ry, colour, rotation) =>
  fillPath(ctx, colour, () => ctx.ellipse(x, y, rx, ry, rotation || 0, 0, TAU));
const fillRect = (ctx, x, y, w, h, colour) => {
  ctx.fillStyle = colour; ctx.fillRect(x, y, w, h);
};
// Rect filled with a vertical gradient spanning its height.
const gradRect = (ctx, x, y, w, h, stops) =>
  fillRect(ctx, x, y, w, h, vGrad(ctx, y, y + h, stops));

// Filled polygon from flat [x, y, x, y, …] points.
function fillPoly(ctx, points, colour) {
  fillPath(ctx, colour, () => {
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
  });
}

function strokeLine(ctx, x0, y0, x1, y1, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

// Stroked path built by a callback (lineCap left as the caller set it).
function strokePath(ctx, colour, width, path) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath(); path(); ctx.stroke();
}
const quadStroke = (ctx, x0, y0, cx, cy, x1, y1, colour, width) =>
  strokePath(ctx, colour, width, () => {
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
  });
const arcStroke = (ctx, x, y, r, a0, a1, colour, width) =>
  strokePath(ctx, colour, width, () => ctx.arc(x, y, r, a0, a1));
// Open polyline from flat [x, y, x, y, …] points.
function strokeSegs(ctx, points, colour, width) {
  strokePath(ctx, colour, width, () => {
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  });
}
function withAlpha(ctx, alpha, draw) {
  ctx.save(); ctx.globalAlpha = alpha; draw(); ctx.restore();
}
function textAt(ctx, text, x, y, font, colour, align) {
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
// Difference rows [x, y, r, label] → objects the game reads.
const diffList = (rows) => rows.map(([x, y, r, label]) => ({ x, y, r, label }));

function glowWash(ctx, x, y, r, colour, alpha) {
  withAlpha(ctx, alpha, () => fillCircle(ctx, x, y, r,
    rGrad(ctx, x, y, 0, r, [[0, colour], [1, 'rgba(255,190,90,0)']])));
}

function drawSparkle(ctx, x, y, r, colour, alpha = 1) {
  withAlpha(ctx, alpha, () => fillPath(ctx, colour, () => {
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
  }));
}

function drawPaperLantern(ctx, x, y, r, body, rib, sway) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway || 0);
  glowWash(ctx, 0, r * 1.15, r * 3.1, '#ffbe5a', 0.34);
  strokeLine(ctx, 0, -r * 0.55, 0, 0, 2, '#5a4028');
  fillRoundRect(ctx, -r * 0.42, -2, r * 0.84, r * 0.34, 2, WOOD);
  const cy = r * 1.12;
  fillEllipse(ctx, 0, cy, r * 0.92, r * 1.02,
    rGrad(ctx, -r * 0.3, cy - r * 0.35, r * 0.15, r * 1.25,
      [[0, '#fff3d0'], [0.45, body], [1, rib]]));
  const ribWidth = Math.max(1, r * 0.07);
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    withAlpha(ctx, 0.55, () => strokePath(ctx, rib, ribWidth, () =>
      ctx.ellipse(0, cy, Math.abs(k) * r * 0.92 + 0.6, r * 1.02, 0, 0, TAU)));
  }
  for (const k of [-0.55, 0, 0.55]) {
    withAlpha(ctx, 0.4, () => strokePath(ctx, rib, ribWidth, () =>
      ctx.ellipse(0, cy + k * r * 0.95,
        r * 0.92 * Math.sqrt(1 - k * k * 0.8), r * 0.2, 0, 0, Math.PI)));
  }
  fillRoundRect(ctx, -r * 0.38, cy + r * 0.98, r * 0.76, r * 0.3, 2, WOOD);
  strokeLine(ctx, 0, cy + r * 1.28, 0, cy + r * 1.72, Math.max(2, r * 0.16), RUBY);
  ctx.restore();
}

// Sagging string between two points (matches quadPoint's curve).
const stringCurve = (ctx, x0, y0, x1, y1, sag, colour, width) =>
  quadStroke(ctx, x0, y0, (x0 + x1) / 2, Math.max(y0, y1) + sag * 2,
    x1, y1, colour, width);

function drawBulbString(ctx, x0, y0, x1, y1, sag, count, colours, t, phase) {
  stringCurve(ctx, x0, y0, x1, y1, sag, 'rgba(30,22,48,0.85)', 1.8);
  for (let i = 0; i < count; i++) {
    const { x: bx, y: by } = quadPoint(x0, y0, x1, y1, sag, (i + 0.5) / count);
    const twinkle = 0.82 + 0.18 * Math.sin(t * 2.4 + phase + i * 1.7);
    glowWash(ctx, bx, by + 7, 17, '#ffc46e', 0.4 * twinkle);
    strokeLine(ctx, bx, by, bx, by + 4, 1.6, '#3a2c1c');
    fillCircle(ctx, bx, by + 8, 4.6, colours[i % colours.length]);
    fillCircle(ctx, bx - 1.4, by + 6.4, 1.5, 'rgba(255,255,240,0.9)');
  }
}

function drawWindow(ctx, x, y, w, h, lit, frameColour) {
  fillRoundRect(ctx, x - 3, y - 3, w + 6, h + 6, 3, frameColour);
  gradRect(ctx, x, y, w, h, lit
    ? [[0, '#ffe9b0'], [0.6, '#ffc46e'], [1, '#f09a3e']]
    : [[0, '#2c3560'], [1, '#1d2347']]);
  if (lit) {
    glowWash(ctx, x + w / 2, y + h / 2, w * 1.15, '#ffbe5a', 0.3);
  } else {
    fillPoly(ctx, [x + 3, y + h, x + w * 0.55, y, x + w * 0.8, y,
      x + w * 0.3, y + h], 'rgba(190,205,255,0.16)');
  }
  strokePath(ctx, frameColour, 2.4, () => {
    ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  });
  fillRoundRect(ctx, x - 5, y + h + 3, w + 10, 5, 2, frameColour);
}

function drawSittingCat(ctx, x, y, s, fur, shade, tailUp) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = fur;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (tailUp) {
    ctx.moveTo(-13, -4);
    ctx.quadraticCurveTo(-26, -16, -20, -38);
  } else {
    ctx.moveTo(-12, -3);
    ctx.quadraticCurveTo(-27, 1, -8, 3);
    ctx.quadraticCurveTo(8, 4, 16, 0);
  }
  ctx.stroke();
  fillEllipse(ctx, -4, -13, 15, 14, fur);
  fillEllipse(ctx, 6, -20, 11, 17, fur);
  fillEllipse(ctx, 9, -16, 6.5, 12, shade);
  fillRoundRect(ctx, 8, -14, 5.5, 15, 2.6, fur);
  fillRoundRect(ctx, 15, -14, 5.5, 15, 2.6, fur);
  fillEllipse(ctx, 11, 1.5, 5, 2.6, shade);
  fillEllipse(ctx, 18, 1.5, 5, 2.6, shade);
  fillCircle(ctx, 8, -42, 11.5, fur);
  fillPath(ctx, fur, () => {
    ctx.moveTo(-1, -49); ctx.lineTo(1, -60); ctx.lineTo(7, -51); ctx.closePath();
    ctx.moveTo(11, -52); ctx.lineTo(17, -61); ctx.lineTo(19, -49); ctx.closePath();
  });
  fillPath(ctx, '#e8a0a8', () => {
    ctx.moveTo(1.6, -51); ctx.lineTo(2.6, -57); ctx.lineTo(5.6, -51.6); ctx.closePath();
    ctx.moveTo(13.4, -52.4); ctx.lineTo(16.6, -58); ctx.lineTo(17.6, -51); ctx.closePath();
  });
  strokePath(ctx, '#3a2c22', 1.7, () => {
    ctx.arc(3.5, -42, 2.6, Math.PI * 0.15, Math.PI * 0.85);
    ctx.arc(13.5, -42, 2.6, Math.PI * 0.15, Math.PI * 0.85);
  });
  fillEllipse(ctx, 8.5, -37.5, 1.7, 1.2, '#d97b8c');
  for (const dy of [-1.6, 0.6]) {
    strokeLine(ctx, 13, -37 + dy, 23, -38.4 + dy * 1.6, 0.9, 'rgba(58,44,34,0.65)');
    strokeLine(ctx, 4, -37 + dy, -6, -38.4 + dy * 1.6, 0.9, 'rgba(58,44,34,0.65)');
  }
  ctx.restore();
}

function drawBird(ctx, x, y, s, body, belly, wing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  fillPoly(ctx, [-8, -6, -20, 2, -17, 6, -6, 0], wing);
  fillEllipse(ctx, 0, -7, 11, 8.5, body, -0.35);
  fillEllipse(ctx, 3.5, -4.5, 7, 5.5, belly, -0.35);
  fillEllipse(ctx, -1, -8, 7.5, 4.6, wing, -0.5);
  fillCircle(ctx, 9, -13, 6, body);
  fillPoly(ctx, [14, -14.5, 20, -12.4, 14, -10.6], '#e8a13c');
  fillCircle(ctx, 10.6, -14.4, 1.5, '#26203a');
  fillCircle(ctx, 11.1, -14.9, 0.55, '#fff');
  strokeLine(ctx, 0, 0.5, 0, 5, 1.5, '#8a6a3b');
  strokeLine(ctx, 5, 0.5, 5, 5, 1.5, '#8a6a3b');
  ctx.restore();
}

function drawFoliage(ctx, cx, cy, radius, colours, seed, blobs) {
  const rng = makeRng(seed);
  for (let i = 0; i < blobs; i++) {
    const angle = rng() * TAU;
    const dist = Math.sqrt(rng()) * radius * 0.78;
    const bx = cx + Math.cos(angle) * dist * 1.18;
    const by = cy + Math.sin(angle) * dist * 0.82;
    const br = radius * randRange(rng, 0.3, 0.52);
    fillCircle(ctx, bx, by, br, colours[i % colours.length]);
  }
  for (let i = 0; i < Math.floor(blobs / 2); i++) {
    const angle = rng() * TAU;
    const dist = Math.sqrt(rng()) * radius * 0.7;
    fillCircle(ctx, cx + Math.cos(angle) * dist * 1.18 - radius * 0.08,
      cy + Math.sin(angle) * dist * 0.82 - radius * 0.12,
      radius * randRange(rng, 0.1, 0.2), 'rgba(255,240,200,0.16)');
  }
}

function drawJar(ctx, x, y, w, h, fill, lidColour) {
  fillRoundRect(ctx, x, y + h * 0.16, w, h * 0.84, w * 0.24, 'rgba(210,230,240,0.35)');
  fillRoundRect(ctx, x + 2.5, y + h * 0.34, w - 5, h * 0.62, w * 0.2, fill);
  fillRoundRect(ctx, x + w * 0.14, y, w * 0.72, h * 0.2, 2.5, lidColour);
  fillRoundRect(ctx, x + w * 0.16, y + h * 0.3, w * 0.16, h * 0.55, w * 0.08, 'rgba(255,255,255,0.45)');
}

function drawLoaf(ctx, x, y, w, crust, slash) {
  const h = w * 0.52;
  fillPath(ctx, vGrad(ctx, y - h, y, [[0, crust], [1, slash]]), () => {
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x - w / 2, y - h, x, y - h);
    ctx.quadraticCurveTo(x + w / 2, y - h, x + w / 2, y);
    ctx.closePath();
  });
  ctx.lineCap = 'round';
  for (const k of [-0.26, 0, 0.26]) {
    quadStroke(ctx, x + k * w - w * 0.07, y - h * 0.82,
      x + k * w, y - h * 0.68, x + k * w + w * 0.07, y - h * 0.8,
      'rgba(255,240,210,0.85)', Math.max(1.6, w * 0.045));
  }
}

function drawKoi(ctx, x, y, s, angle, body, patch, swim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  const sweep = Math.sin(swim) * 7;
  withAlpha(ctx, 0.75, () => fillPath(ctx, patch, () => {
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(-40, -11 + sweep, -46, -15 + sweep);
    ctx.quadraticCurveTo(-40, sweep * 0.6, -46, 15 + sweep);
    ctx.quadraticCurveTo(-40, 11 + sweep, -24, 0);
  }));
  fillPath(ctx, body, () => {
    ctx.moveTo(30, 0);
    ctx.quadraticCurveTo(14, -11, -8, -9.5);
    ctx.quadraticCurveTo(-26, -7, -28, 0);
    ctx.quadraticCurveTo(-26, 7, -8, 9.5);
    ctx.quadraticCurveTo(14, 11, 30, 0);
  });
  fillEllipse(ctx, 12, -2.5, 10, 6, patch, 0.25);
  fillEllipse(ctx, -9, 3, 8.5, 5.2, patch, -0.3);
  fillEllipse(ctx, -21, -2, 5, 3.6, patch, 0.2);
  withAlpha(ctx, 0.8, () => {
    fillEllipse(ctx, 13, -11.5, 8, 3.6, patch, -0.65);
    fillEllipse(ctx, 13, 11.5, 8, 3.6, patch, 0.65);
  });
  fillCircle(ctx, 23, -4.6, 1.9, '#26203a');
  fillCircle(ctx, 23, 4.6, 1.9, '#26203a');
  strokeLine(ctx, 29, -2.5, 36, -5.5, 1.1, 'rgba(60,50,60,0.7)');
  strokeLine(ctx, 29, 2.5, 36, 5.5, 1.1, 'rgba(60,50,60,0.7)');
  ctx.restore();
}

function drawLilyPad(ctx, x, y, r, notchAngle, flower) {
  fillPath(ctx, vGrad(ctx, y - r, y + r, [[0, '#3f9e63'], [1, '#2b7a4b']]), () => {
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, notchAngle + 0.32, notchAngle + TAU - 0.32);
    ctx.closePath();
  });
  for (let i = 0; i < 5; i++) {
    const a = notchAngle + 0.7 + i * ((TAU - 1.4) / 4);
    strokeLine(ctx, x, y, x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88, 1.2, 'rgba(20,70,40,0.45)');
  }
  fillCircle(ctx, x, y, r * 0.12, '#57b877');
  if (flower) {
    for (const k of [-0.85, -0.42, 0, 0.42, 0.85]) {
      ctx.save();
      ctx.translate(x + r * 0.34, y - r * 0.3);
      ctx.rotate(k);
      fillPath(ctx, k === 0 ? '#ffb7d5' : '#ff93c4', () => {
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.2, -r * 0.42, 0, -r * 0.72);
        ctx.quadraticCurveTo(r * 0.2, -r * 0.42, 0, 0);
      });
      ctx.restore();
    }
    fillCircle(ctx, x + r * 0.34, y - r * 0.42, r * 0.13, GOLD);
  }
}

function drawStoneLantern(ctx, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  fillEllipse(ctx, 0, 2, 26, 6, 'rgba(20,30,40,0.35)');
  fillRoundRect(ctx, -17, -8, 34, 9, 3, '#8d97a5');
  fillRoundRect(ctx, -6, -38, 12, 31, 3, '#9aa5b4');
  fillRoundRect(ctx, -15, -46, 30, 9, 3, '#8d97a5');
  fillRoundRect(ctx, -13, -72, 26, 27, 4, '#a7b1c0');
  if (lit) {
    glowWash(ctx, 0, -58, 34, '#ffbe5a', 0.5);
    fillRoundRect(ctx, -7.5, -67, 15, 17, 3, '#ffd98a');
    fillCircle(ctx, 0, -58.5, 4.2, '#fff3d0');
  } else {
    fillRoundRect(ctx, -7.5, -67, 15, 17, 3, '#4a5468');
  }
  fillPath(ctx, '#7c8798', () => {
    ctx.moveTo(-24, -72);
    ctx.quadraticCurveTo(0, -92, 24, -72);
    ctx.quadraticCurveTo(0, -80, -24, -72);
  });
  fillCircle(ctx, 0, -88, 5.5, '#8d97a5');
  ctx.restore();
}

function drawBunting(ctx, x0, y0, x1, y1, sag, colours, count) {
  stringCurve(ctx, x0, y0, x1, y1, sag, 'rgba(60,44,34,0.8)', 1.8);
  for (let i = 0; i < count; i++) {
    const a = quadPoint(x0, y0, x1, y1, sag, i / count);
    const b = quadPoint(x0, y0, x1, y1, sag, (i + 0.82) / count);
    fillPoly(ctx, [a.x, a.y, b.x, b.y,
      (a.x + b.x) / 2, Math.max(a.y, b.y) + 21], colours[i % colours.length]);
  }
}

function drawHangingSign(ctx, x, y, w, h, text, board, ink) {
  strokeLine(ctx, x + 8, y - 16, x + 8, y, 2.2, '#4a3626');
  strokeLine(ctx, x + w - 8, y - 16, x + w - 8, y, 2.2, '#4a3626');
  fillRoundRect(ctx, x, y, w, h, 7, board);
  strokePath(ctx, ink, 2, () => roundRectPath(ctx, x + 4.5, y + 4.5, w - 9, h - 9, 5));
  textAt(ctx, text, x + w / 2, y + h / 2 + 1,
    '700 ' + Math.round(h * 0.44) + 'px Georgia, serif', ink);
}

function drawAwning(ctx, x, y, w, h, stripeA, stripeB, stripes) {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    fillPath(ctx, i % 2 === 0 ? stripeA : stripeB, () => {
      ctx.moveTo(x + i * sw, y + h);
      ctx.lineTo(x + i * sw + sw * 0.16, y);
      ctx.lineTo(x + (i + 1) * sw - sw * 0.16, y);
      ctx.lineTo(x + (i + 1) * sw, y + h);
      ctx.arc(x + (i + 0.5) * sw, y + h, sw / 2, 0, Math.PI, false);
      ctx.closePath();
    });
  }
  fillRect(ctx, x, y + h - 3, w, 3, 'rgba(60,30,20,0.18)');
}

function drawPottedPlant(ctx, x, y, s, leaf, bloom) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const rng = makeRng(seedFromWord('plant' + Math.round(x) + 'x' + Math.round(y)));
  for (let i = 0; i < 9; i++) {
    const angle = -Math.PI / 2 + randRange(rng, -0.85, 0.85);
    const len = randRange(rng, 17, 30);
    const lx = Math.cos(angle) * len;
    const ly = -12 + Math.sin(angle) * len;
    strokeLine(ctx, 0, -12, lx, ly, 2, leaf);
    fillEllipse(ctx, lx, ly, 6.5, 3.4, leaf, angle);
  }
  if (bloom) {
    for (let i = 0; i < 5; i++) {
      const bx = randRange(rng, -17, 17);
      const by = randRange(rng, -38, -22);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * TAU;
        fillCircle(ctx, bx + Math.cos(a) * 3.4, by + Math.sin(a) * 3.4, 3.1, bloom);
      }
      fillCircle(ctx, bx, by, 2.2, GOLD);
    }
  }
  fillPoly(ctx, [-14, -14, 14, -14, 10.5, 4, -10.5, 4], '#b45a32');
  fillRoundRect(ctx, -15.5, -19, 31, 7, 2.5, '#c96a3e');
  fillEllipse(ctx, 0, -15.5, 12.5, 2.6, '#4a3120');
  ctx.restore();
}

function drawMoon(ctx, x, y, r) {
  glowWash(ctx, x, y, r * 3.2, '#cfd8ff', 0.35);
  fillCircle(ctx, x, y, r, '#f4ecd2');
  fillCircle(ctx, x - r * 0.34, y - r * 0.1, r * 0.16, 'rgba(205,192,160,0.7)');
  fillCircle(ctx, x + r * 0.22, y + r * 0.36, r * 0.12, 'rgba(205,192,160,0.6)');
  fillCircle(ctx, x + r * 0.4, y - r * 0.3, r * 0.09, 'rgba(205,192,160,0.55)');
}

function drawSmoke(ctx, x, y, t, seed) {
  const rng = makeRng(seed);
  for (let i = 0; i < 7; i++) {
    const life = (t * 0.09 + i / 7 + rng() * 0.04) % 1;
    const px = x + Math.sin(life * 5 + i) * 6 + life * 26;
    const py = y - life * 64;
    const pr = 4 + life * 13;
    withAlpha(ctx, 0.34 * (1 - life), () => fillCircle(ctx, px, py, pr, '#d9d4e8'));
  }
}

function drawGrassTuft(ctx, x, y, s, colour, seed) {
  const rng = makeRng(seed);
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const lean = randRange(rng, -7, 7) * s;
    const height = randRange(rng, 11, 20) * s;
    quadStroke(ctx, x + randRange(rng, -4, 4) * s, y,
      x + lean * 0.4, y - height * 0.6, x + lean, y - height, colour, 2 * s);
  }
}
