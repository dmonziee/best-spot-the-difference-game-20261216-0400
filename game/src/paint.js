// Twin Lanterns — painting primitives.
//
// Small canvas helpers the three scenes are composed from: shapes, gradients,
// paper lanterns, cats, koi, jars and loaves. Every scene painter in scenes.js
// draws with these, in a 592x444 panel space, so both panels share one hand.

'use strict';

/** Build a vertical linear gradient from [offset, colour] stops. */
function vGrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

/** Build a radial gradient centred on (x, y). */
function rGrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

/** Trace a rounded-rectangle path (not filled or stroked yet). */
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

/** Fill a rounded rectangle. */
function fillRoundRect(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fill();
}

/** Fill a circle. */
function fillCircle(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Fill an ellipse, optionally rotated. */
function fillEllipse(ctx, x, y, rx, ry, colour, rotation) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation || 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Stroke a line with round caps. */
function strokeLine(ctx, x0, y0, x1, y1, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** A soft pool of lamplight: a radial wash that fades to nothing. */
function glowWash(ctx, x, y, r, colour, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = rGrad(ctx, x, y, 0, r, [[0, colour], [1, 'rgba(255,190,90,0)']]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A four-point sparkle star, the kind that twinkles over lantern light. */
function drawSparkle(ctx, x, y, r, colour, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

/**
 * A round paper lantern hanging from (x, y): cap, ribbed glowing body, tassel.
 * `body` is the main colour; the ribs and core are shaded from it by overlay.
 */
function drawPaperLantern(ctx, x, y, r, body, rib, sway) {
  const tilt = sway || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  glowWash(ctx, 0, r * 1.15, r * 3.1, '#ffbe5a', 0.34);
  strokeLine(ctx, 0, -r * 0.55, 0, 0, 2, '#5a4028');
  fillRoundRect(ctx, -r * 0.42, -2, r * 0.84, r * 0.34, 2, '#7a4a21');
  const cy = r * 1.12;
  ctx.fillStyle = rGrad(ctx, -r * 0.3, cy - r * 0.35, r * 0.15, r * 1.25,
    [[0, '#fff3d0'], [0.45, body], [1, rib]]);
  ctx.beginPath();
  ctx.ellipse(0, cy, r * 0.92, r * 1.02, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rib;
  ctx.lineWidth = Math.max(1, r * 0.07);
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(0, cy, Math.abs(k) * r * 0.92 + 0.6, r * 1.02, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(0, cy + k * r * 0.95, r * 0.92 * Math.sqrt(1 - k * k * 0.8), r * 0.2, 0, 0, Math.PI);
    ctx.globalAlpha = 0.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  fillRoundRect(ctx, -r * 0.38, cy + r * 0.98, r * 0.76, r * 0.3, 2, '#7a4a21');
  strokeLine(ctx, 0, cy + r * 1.28, 0, cy + r * 1.72, Math.max(2, r * 0.16), '#c0392b');
  ctx.restore();
}

/** A string of small round bulbs sagging between two points. */
function drawBulbString(ctx, x0, y0, x1, y1, sag, count, colours, t, phase) {
  ctx.strokeStyle = 'rgba(30,22,48,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const bx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u * u * x1;
    const by = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + sag * 2) + u * u * y1;
    const twinkle = 0.82 + 0.18 * Math.sin(t * 2.4 + phase + i * 1.7);
    glowWash(ctx, bx, by + 7, 17, '#ffc46e', 0.4 * twinkle);
    strokeLine(ctx, bx, by, bx, by + 4, 1.6, '#3a2c1c');
    fillCircle(ctx, bx, by + 8, 4.6, colours[i % colours.length]);
    fillCircle(ctx, bx - 1.4, by + 6.4, 1.5, 'rgba(255,255,240,0.9)');
  }
}

/** A lit or dark window with frame, muntins and a sill. */
function drawWindow(ctx, x, y, w, h, lit, frameColour) {
  fillRoundRect(ctx, x - 3, y - 3, w + 6, h + 6, 3, frameColour);
  if (lit) {
    ctx.fillStyle = vGrad(ctx, y, y + h, [[0, '#ffe9b0'], [0.6, '#ffc46e'], [1, '#f09a3e']]);
    ctx.fillRect(x, y, w, h);
    glowWash(ctx, x + w / 2, y + h / 2, w * 1.15, '#ffbe5a', 0.3);
  } else {
    ctx.fillStyle = vGrad(ctx, y, y + h, [[0, '#2c3560'], [1, '#1d2347']]);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(190,205,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + h);
    ctx.lineTo(x + w * 0.55, y);
    ctx.lineTo(x + w * 0.8, y);
    ctx.lineTo(x + w * 0.3, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = frameColour;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  fillRoundRect(ctx, x - 5, y + h + 3, w + 10, 5, 2, frameColour);
}

/** A sitting cat in profile-ish three-quarter view, tail curled round its paws. */
function drawSittingCat(ctx, x, y, s, fur, shade, tailUp) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // tail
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
  // haunch and chest
  fillEllipse(ctx, -4, -13, 15, 14, fur);
  fillEllipse(ctx, 6, -20, 11, 17, fur);
  fillEllipse(ctx, 9, -16, 6.5, 12, shade);
  // front legs
  fillRoundRect(ctx, 8, -14, 5.5, 15, 2.6, fur);
  fillRoundRect(ctx, 15, -14, 5.5, 15, 2.6, fur);
  fillEllipse(ctx, 11, 1.5, 5, 2.6, shade);
  fillEllipse(ctx, 18, 1.5, 5, 2.6, shade);
  // head with ears
  fillCircle(ctx, 8, -42, 11.5, fur);
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-1, -49); ctx.lineTo(1, -60); ctx.lineTo(7, -51); ctx.closePath();
  ctx.moveTo(11, -52); ctx.lineTo(17, -61); ctx.lineTo(19, -49); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8a0a8';
  ctx.beginPath();
  ctx.moveTo(1.6, -51); ctx.lineTo(2.6, -57); ctx.lineTo(5.6, -51.6); ctx.closePath();
  ctx.moveTo(13.4, -52.4); ctx.lineTo(16.6, -58); ctx.lineTo(17.6, -51); ctx.closePath();
  ctx.fill();
  // face: closed content eyes, nose, whiskers
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(3.5, -42, 2.6, Math.PI * 0.15, Math.PI * 0.85);
  ctx.arc(13.5, -42, 2.6, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  fillEllipse(ctx, 8.5, -37.5, 1.7, 1.2, '#d97b8c');
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(58,44,34,0.65)';
  for (const dy of [-1.6, 0.6]) {
    strokeLine(ctx, 13, -37 + dy, 23, -38.4 + dy * 1.6, 0.9, 'rgba(58,44,34,0.65)');
    strokeLine(ctx, 4, -37 + dy, -6, -38.4 + dy * 1.6, 0.9, 'rgba(58,44,34,0.65)');
  }
  ctx.restore();
}

/** A small songbird perched, facing right. */
function drawBird(ctx, x, y, s, body, belly, wing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-20, 2);
  ctx.lineTo(-17, 6);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  fillEllipse(ctx, 0, -7, 11, 8.5, body, -0.35);
  fillEllipse(ctx, 3.5, -4.5, 7, 5.5, belly, -0.35);
  fillEllipse(ctx, -1, -8, 7.5, 4.6, wing, -0.5);
  fillCircle(ctx, 9, -13, 6, body);
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(14, -14.5); ctx.lineTo(20, -12.4); ctx.lineTo(14, -10.6); ctx.closePath();
  ctx.fill();
  fillCircle(ctx, 10.6, -14.4, 1.5, '#26203a');
  fillCircle(ctx, 11.1, -14.9, 0.55, '#ffffff');
  strokeLine(ctx, 0, 0.5, 0, 5, 1.5, '#8a6a3b');
  strokeLine(ctx, 5, 0.5, 5, 5, 1.5, '#8a6a3b');
  ctx.restore();
}

/** A cluster of overlapping leaf blobs — tree canopy, bush or hedge. */
function drawFoliage(ctx, cx, cy, radius, colours, seed, blobs) {
  const rng = makeRng(seed);
  for (let i = 0; i < blobs; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * radius * 0.78;
    const bx = cx + Math.cos(angle) * dist * 1.18;
    const by = cy + Math.sin(angle) * dist * 0.82;
    const br = radius * randRange(rng, 0.3, 0.52);
    fillCircle(ctx, bx, by, br, colours[i % colours.length]);
  }
  // dappled highlights
  for (let i = 0; i < Math.floor(blobs / 2); i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * radius * 0.7;
    fillCircle(ctx, cx + Math.cos(angle) * dist * 1.18 - radius * 0.08,
      cy + Math.sin(angle) * dist * 0.82 - radius * 0.12,
      radius * randRange(rng, 0.1, 0.2), 'rgba(255,240,200,0.16)');
  }
}

/** A glass storage jar with a lid and something colourful inside. */
function drawJar(ctx, x, y, w, h, fill, lidColour) {
  fillRoundRect(ctx, x, y + h * 0.16, w, h * 0.84, w * 0.24, 'rgba(210,230,240,0.35)');
  fillRoundRect(ctx, x + 2.5, y + h * 0.34, w - 5, h * 0.62, w * 0.2, fill);
  fillRoundRect(ctx, x + w * 0.14, y, w * 0.72, h * 0.2, 2.5, lidColour);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  fillRoundRect(ctx, x + w * 0.16, y + h * 0.3, w * 0.16, h * 0.55, w * 0.08, 'rgba(255,255,255,0.45)');
}

/** A crusty bread loaf with scored slashes. */
function drawLoaf(ctx, x, y, w, crust, slash) {
  const h = w * 0.52;
  ctx.fillStyle = vGrad(ctx, y - h, y, [[0, crust], [1, slash]]);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w / 2, y - h, x, y - h);
  ctx.quadraticCurveTo(x + w / 2, y - h, x + w / 2, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.85)';
  ctx.lineWidth = Math.max(1.6, w * 0.045);
  ctx.lineCap = 'round';
  for (const k of [-0.26, 0, 0.26]) {
    ctx.beginPath();
    ctx.moveTo(x + k * w - w * 0.07, y - h * 0.82);
    ctx.quadraticCurveTo(x + k * w, y - h * 0.68, x + k * w + w * 0.07, y - h * 0.8);
    ctx.stroke();
  }
}

/** A koi carp seen from above, swimming toward +x, tail sweeping with `swim`. */
function drawKoi(ctx, x, y, s, angle, body, patch, swim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  const sweep = Math.sin(swim) * 7;
  // tail fin
  ctx.fillStyle = patch;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(-40, -11 + sweep, -46, -15 + sweep);
  ctx.quadraticCurveTo(-40, sweep * 0.6, -46, 15 + sweep);
  ctx.quadraticCurveTo(-40, 11 + sweep, -24, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
  // body
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(14, -11, -8, -9.5);
  ctx.quadraticCurveTo(-26, -7, -28, 0);
  ctx.quadraticCurveTo(-26, 7, -8, 9.5);
  ctx.quadraticCurveTo(14, 11, 30, 0);
  ctx.fill();
  // colour patches
  fillEllipse(ctx, 12, -2.5, 10, 6, patch, 0.25);
  fillEllipse(ctx, -9, 3, 8.5, 5.2, patch, -0.3);
  fillEllipse(ctx, -21, -2, 5, 3.6, patch, 0.2);
  // side fins
  ctx.fillStyle = patch;
  ctx.globalAlpha = 0.8;
  fillEllipse(ctx, 13, -11.5, 8, 3.6, patch, -0.65);
  fillEllipse(ctx, 13, 11.5, 8, 3.6, patch, 0.65);
  ctx.globalAlpha = 1;
  // eyes and whiskers
  fillCircle(ctx, 23, -4.6, 1.9, '#26203a');
  fillCircle(ctx, 23, 4.6, 1.9, '#26203a');
  strokeLine(ctx, 29, -2.5, 36, -5.5, 1.1, 'rgba(60,50,60,0.7)');
  strokeLine(ctx, 29, 2.5, 36, 5.5, 1.1, 'rgba(60,50,60,0.7)');
  ctx.restore();
}

/** A lily pad with its wedge notch; `flower` adds a pink lotus bloom. */
function drawLilyPad(ctx, x, y, r, notchAngle, flower) {
  ctx.fillStyle = vGrad(ctx, y - r, y + r, [[0, '#3f9e63'], [1, '#2b7a4b']]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, notchAngle + 0.32, notchAngle + Math.PI * 2 - 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,70,40,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const a = notchAngle + 0.7 + i * ((Math.PI * 2 - 1.4) / 4);
    strokeLine(ctx, x, y, x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88, 1.2, 'rgba(20,70,40,0.45)');
  }
  fillCircle(ctx, x, y, r * 0.12, '#57b877');
  if (flower) {
    for (const k of [-0.85, -0.42, 0, 0.42, 0.85]) {
      ctx.save();
      ctx.translate(x + r * 0.34, y - r * 0.3);
      ctx.rotate(k);
      ctx.fillStyle = k === 0 ? '#ffb7d5' : '#ff93c4';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.42, 0, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.42, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    fillCircle(ctx, x + r * 0.34, y - r * 0.42, r * 0.13, '#ffd166');
  }
}

/** A carved stone garden lantern with a warm window. */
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
  ctx.fillStyle = '#7c8798';
  ctx.beginPath();
  ctx.moveTo(-24, -72);
  ctx.quadraticCurveTo(0, -92, 24, -72);
  ctx.quadraticCurveTo(0, -80, -24, -72);
  ctx.fill();
  fillCircle(ctx, 0, -88, 5.5, '#8d97a5');
  ctx.restore();
}

/** Triangular bunting flags sagging between two points. */
function drawBunting(ctx, x0, y0, x1, y1, sag, colours, count) {
  ctx.strokeStyle = 'rgba(60,44,34,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const u0 = i / count;
    const u1 = (i + 0.82) / count;
    const point = (u) => [
      (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u * u * x1,
      (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + sag * 2) + u * u * y1,
    ];
    const [ax, ay] = point(u0);
    const [bx, by] = point(u1);
    ctx.fillStyle = colours[i % colours.length];
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo((ax + bx) / 2, Math.max(ay, by) + 21);
    ctx.closePath();
    ctx.fill();
  }
}

/** A hanging wooden shop sign with painted text. */
function drawHangingSign(ctx, x, y, w, h, text, board, ink) {
  strokeLine(ctx, x + 8, y - 16, x + 8, y, 2.2, '#4a3626');
  strokeLine(ctx, x + w - 8, y - 16, x + w - 8, y, 2.2, '#4a3626');
  fillRoundRect(ctx, x, y, w, h, 7, board);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  roundRectPath(ctx, x + 4.5, y + 4.5, w - 9, h - 9, 5);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = '700 ' + Math.round(h * 0.44) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

/** A striped market awning with a scalloped front edge. */
function drawAwning(ctx, x, y, w, h, stripeA, stripeB, stripes) {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.beginPath();
    ctx.moveTo(x + i * sw, y + h);
    ctx.lineTo(x + i * sw + sw * 0.16, y);
    ctx.lineTo(x + (i + 1) * sw - sw * 0.16, y);
    ctx.lineTo(x + (i + 1) * sw, y + h);
    ctx.arc(x + (i + 0.5) * sw, y + h, sw / 2, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(60,30,20,0.18)';
  ctx.fillRect(x, y + h - 3, w, 3);
}

/** A potted plant: terracotta pot, soil, leaves and optional blooms. */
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
        const a = (p / 5) * Math.PI * 2;
        fillCircle(ctx, bx + Math.cos(a) * 3.4, by + Math.sin(a) * 3.4, 3.1, bloom);
      }
      fillCircle(ctx, bx, by, 2.2, '#ffd166');
    }
  }
  ctx.fillStyle = '#b45a32';
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.lineTo(14, -14);
  ctx.lineTo(10.5, 4);
  ctx.lineTo(-10.5, 4);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, -15.5, -19, 31, 7, 2.5, '#c96a3e');
  fillEllipse(ctx, 0, -15.5, 12.5, 2.6, '#4a3120');
  ctx.restore();
}

/** A crescent moon with a soft halo. */
function drawMoon(ctx, x, y, r) {
  glowWash(ctx, x, y, r * 3.2, '#cfd8ff', 0.35);
  fillCircle(ctx, x, y, r, '#f4ecd2');
  fillCircle(ctx, x - r * 0.34, y - r * 0.1, r * 0.16, 'rgba(205,192,160,0.7)');
  fillCircle(ctx, x + r * 0.22, y + r * 0.36, r * 0.12, 'rgba(205,192,160,0.6)');
  fillCircle(ctx, x + r * 0.4, y - r * 0.3, r * 0.09, 'rgba(205,192,160,0.55)');
}

/** Rising chimney smoke: a chain of soft puffs drifting with time. */
function drawSmoke(ctx, x, y, t, seed) {
  const rng = makeRng(seed);
  for (let i = 0; i < 7; i++) {
    const life = (t * 0.09 + i / 7 + rng() * 0.04) % 1;
    const px = x + Math.sin(life * 5 + i) * 6 + life * 26;
    const py = y - life * 64;
    const pr = 4 + life * 13;
    ctx.save();
    ctx.globalAlpha = 0.34 * (1 - life);
    fillCircle(ctx, px, py, pr, '#d9d4e8');
    ctx.restore();
  }
}

/** A tuft of grass blades. */
function drawGrassTuft(ctx, x, y, s, colour, seed) {
  const rng = makeRng(seed);
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const lean = randRange(rng, -7, 7) * s;
    const height = randRange(rng, 11, 20) * s;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x + randRange(rng, -4, 4) * s, y);
    ctx.quadraticCurveTo(x + lean * 0.4, y - height * 0.6, x + lean, y - height);
    ctx.stroke();
  }
}
