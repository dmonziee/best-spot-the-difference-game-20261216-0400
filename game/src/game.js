// Twin Lanterns — the game itself.
//
// Two panels hang side by side on one canvas: the original scene and its
// changed twin. Click a difference in either panel and a ring marks it in
// both. Three scenes, ten differences each, a clock, a score, three hints a
// scene and a star rating at the end of each. Keyboard players steer a
// crosshair with the arrows or WASD and mark with Enter.
//
// Screenshot modes (?shot=cover, ?shot=title, ?shot=scene2, ?shot=win) set
// up fixed, deterministic states so the entry's screenshots are real renders
// of this code at a frozen moment.

'use strict';

const STAGE_W = 1240;
const STAGE_H = 520;
const PANEL_LEFT = { x: 16, y: 40 };
const PANEL_RIGHT = { x: 632, y: 40 };
const HINTS_PER_SCENE = 3;
const FIND_POINTS = 100;
const MISTAKE_PENALTY = 25;
const HINT_COST = 50;
const PAR_SECONDS = [210, 210, 240];

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const game = {
  mode: 'title',            // title | playing | paused | levelDone | win
  sceneIndex: 0,
  playAll: true,
  found: new Set(),
  foundAt: new Map(),       // diff index -> scene-time of the find, for pop-in
  score: 0,
  scoreAtSceneStart: 0,
  elapsed: 0,               // seconds in the current scene
  totalElapsed: 0,
  mistakes: 0,
  totalMistakes: 0,
  hintsLeft: HINTS_PER_SCENE,
  hintsUsed: 0,
  streak: 0,
  sceneTime: 0,             // animation clock for the paintings
  lastFrameAt: 0,
  shake: 0,                 // mistake shake, decays
  mistakeMarks: [],         // {panel, x, y, at}
  hintRing: null,           // {index, until}
  floaters: [],             // {panel, x, y, text, at, colour}
  sparkles: [],             // {panel, x, y, vx, vy, at, colour}
  confetti: [],             // {x, y, vx, vy, rot, vr, colour, born}
  hover: null,              // {panel, x, y} mouse position in panel coords
  crosshair: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  stars: [0, 0, 0],
  shotMode: null,
  frozenTime: null,
};

const els = {};
for (const id of [
  'hud-scene-name', 'hud-found', 'hud-score', 'hud-time', 'hud-hints',
  'btn-hint', 'btn-pause', 'btn-sound', 'btn-restart', 'btn-menu',
  'overlay-title', 'overlay-pause', 'overlay-level', 'overlay-win',
  'level-select', 'btn-play-all', 'btn-resume', 'btn-pause-restart',
  'btn-pause-menu', 'level-done-title', 'level-stars', 'level-stat-time',
  'level-stat-mistakes', 'level-stat-bonus', 'level-stat-score',
  'btn-next-level', 'btn-level-menu', 'win-stars', 'win-stat-score',
  'win-stat-time', 'win-stat-mistakes', 'win-stat-hints',
  'btn-win-again', 'btn-win-menu', 'progress-dots', 'status-line',
]) {
  els[id] = document.getElementById(id);
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

/** Format seconds as m:ss. */
function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

/** The scene currently on the panels. */
function currentScene() {
  return SCENES[game.sceneIndex];
}

/** How many differences remain unfound in this scene. */
function remainingCount() {
  return currentScene().differences.length - game.found.size;
}

/** Say something in the status line under the stage. */
function setStatus(html) {
  els['status-line'].innerHTML = html;
}

/** Best star ratings, kept between visits when storage allows. */
function loadStars() {
  try {
    const saved = JSON.parse(window.localStorage.getItem('twin-lanterns-stars') || '[]');
    if (Array.isArray(saved)) {
      game.stars = [0, 1, 2].map((i) => clamp(saved[i] | 0, 0, 3));
    }
  } catch (err) { /* storage unavailable: stars live for this visit only */ }
}

function saveStars() {
  try {
    window.localStorage.setItem('twin-lanterns-stars', JSON.stringify(game.stars));
  } catch (err) { /* see loadStars */ }
}

/** Star row markup: filled stars, then dim ones. */
function starsMarkup(count, total) {
  let html = '';
  for (let i = 0; i < total; i++) {
    html += i < count ? '★' : '<span class="dim">★</span>';
  }
  return html;
}

/* ------------------------------------------------------------------ */
/* Scene flow                                                          */
/* ------------------------------------------------------------------ */

/** Start (or restart) a scene with a clean slate. */
function startScene(index) {
  game.sceneIndex = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.elapsed = 0;
  game.mistakes = 0;
  game.hintsLeft = HINTS_PER_SCENE;
  game.streak = 0;
  game.shake = 0;
  game.mistakeMarks = [];
  game.hintRing = null;
  game.floaters = [];
  game.sparkles = [];
  game.confetti = [];
  game.hover = null;
  game.crosshair.visible = false;
  game.scoreAtSceneStart = game.score;
  game.mode = 'playing';
  hideOverlays();
  buildProgressDots();
  updateHud();
  setStatus('Scene ' + (index + 1) + ' of 3 — <strong>' + currentScene().name +
    '</strong>. ' + currentScene().differences.length + ' differences are hiding.');
  canvas.focus({ preventScroll: true });
}

/** Begin a fresh run from the first scene. */
function startRun(playAll, fromScene) {
  game.playAll = playAll;
  game.score = 0;
  game.totalElapsed = 0;
  game.totalMistakes = 0;
  game.hintsUsed = 0;
  startScene(fromScene || 0);
}

/** Back to the title screen, scene one glowing behind it. */
function showTitle() {
  game.mode = 'title';
  game.sceneIndex = 0;
  game.found = new Set();
  game.foundAt = new Map();
  game.hintRing = null;
  game.mistakeMarks = [];
  buildLevelSelect();
  hideOverlays();
  els['overlay-title'].classList.remove('hidden');
  updateHud();
  setStatus('Find every difference hiding between the two pictures.');
}

/** Hide every overlay card. */
function hideOverlays() {
  for (const id of ['overlay-title', 'overlay-pause', 'overlay-level', 'overlay-win']) {
    els[id].classList.add('hidden');
  }
}

/** The three scene cards on the title screen. */
function buildLevelSelect() {
  els['level-select'].innerHTML = '';
  SCENES.forEach((scene, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level-card';
    button.innerHTML =
      '<span class="level-num">Scene ' + (i + 1) + '</span>' +
      '<span class="level-name">' + scene.name + '</span>' +
      '<span class="level-meta">' + scene.differences.length + ' differences</span>' +
      '<span class="level-stars">' + starsMarkup(game.stars[i], 3) + '</span>';
    button.addEventListener('click', () => {
      audioEnsure();
      audioStartAmbient();
      playClickSound();
      startRun(false, i);
    });
    els['level-select'].appendChild(button);
  });
}

/** Progress dots under the stage, one per difference. */
function buildProgressDots() {
  els['progress-dots'].innerHTML = '';
  currentScene().differences.forEach((diff, i) => {
    const dot = document.createElement('span');
    dot.className = 'dot' + (game.found.has(i) ? ' found' : '');
    els['progress-dots'].appendChild(dot);
  });
}

/** Refresh every HUD chip from the game state. */
function updateHud() {
  const scene = currentScene();
  const total = scene.differences.length;
  els['hud-scene-name'].textContent = scene.name;
  els['hud-found'].textContent =
    game.found.size + ' of ' + total + ' found · ' + remainingCount() + ' remain';
  els['hud-score'].textContent = String(game.score);
  els['hud-time'].textContent = formatTime(game.elapsed);
  els['hud-hints'].textContent =
    '●'.repeat(game.hintsLeft) + '○'.repeat(HINTS_PER_SCENE - game.hintsLeft);
  els['btn-hint'].disabled = game.mode !== 'playing' || game.hintsLeft <= 0;
  els['btn-pause'].textContent = game.mode === 'paused' ? 'Resume' : 'Pause';
}

/* ------------------------------------------------------------------ */
/* Marking differences                                                 */
/* ------------------------------------------------------------------ */

/**
 * A click (or crosshair mark) at panel coordinates. Finds the nearest
 * unfound difference within its generous radius; anything else is a mistake.
 */
function markAt(panel, x, y) {
  if (game.mode !== 'playing') return;
  const diffs = currentScene().differences;
  let best = -1;
  let bestDist = Infinity;
  diffs.forEach((diff, i) => {
    if (game.found.has(i)) return;
    const dist = Math.hypot(diff.x - x, diff.y - y);
    if (dist <= Math.max(diff.r, 32) && dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  });

  if (best >= 0) {
    game.found.add(best);
    game.foundAt.set(best, game.sceneTime);
    game.streak += 1;
    const points = FIND_POINTS + Math.min(game.streak - 1, 5) * 10;
    game.score += points;
    playFindSound(game.streak);
    spawnSparkles(panel, diffs[best].x, diffs[best].y);
    game.floaters.push({
      panel, x: diffs[best].x, y: diffs[best].y - diffs[best].r - 6,
      text: '+' + points, at: game.sceneTime, colour: '#ffd166',
    });
    buildProgressDots();
    if (remainingCount() === 0) {
      completeScene();
    } else {
      setStatus('<strong>Found!</strong> ' + diffs[best].label +
        ' <strong>' + remainingCount() + ' remain.</strong>');
    }
  } else {
    const already = diffs.some((diff, i) =>
      game.found.has(i) && Math.hypot(diff.x - x, diff.y - y) <= Math.max(diff.r, 32));
    if (already) {
      setStatus('That one is already ringed — <strong>' + remainingCount() + ' remain.</strong>');
      return;
    }
    game.mistakes += 1;
    game.totalMistakes += 1;
    game.streak = 0;
    game.score = Math.max(0, game.score - MISTAKE_PENALTY);
    game.shake = 1;
    game.mistakeMarks.push({ panel, x, y, at: game.sceneTime });
    game.floaters.push({
      panel, x, y: y - 18, text: '−' + MISTAKE_PENALTY,
      at: game.sceneTime, colour: '#ff9d9d',
    });
    playMistakeSound();
    setStatus('Not there — the twins agree at that spot. <strong>−' + MISTAKE_PENALTY + ' points.</strong>');
  }
  updateHud();
}

/** Spend a hint: a pulsing ring around one unfound difference. */
function useHint() {
  if (game.mode !== 'playing' || game.hintsLeft <= 0) return;
  const unfound = currentScene().differences
    .map((diff, i) => i)
    .filter((i) => !game.found.has(i));
  if (unfound.length === 0) return;
  const rng = makeRng((Date.now() % 100000) + game.found.size * 131);
  const pick = unfound[Math.floor(rng() * unfound.length)];
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - HINT_COST);
  game.hintRing = { index: pick, until: game.sceneTime + 2.4 };
  playHintSound();
  setStatus('A lantern glows near a hiding place… <strong>−' + HINT_COST + ' points.</strong>');
  updateHud();
}

/** All differences found: bonus, stars, confetti, and the next card. */
function completeScene() {
  const par = PAR_SECONDS[game.sceneIndex];
  const bonus = Math.max(0, Math.round((par - game.elapsed) * 3));
  game.score += bonus;
  const stars = game.mistakes <= 2 && game.elapsed <= par ? 3
    : game.mistakes <= 5 && game.elapsed <= par * 1.8 ? 2 : 1;
  game.stars[game.sceneIndex] = Math.max(game.stars[game.sceneIndex], stars);
  saveStars();
  spawnConfetti(150);
  const isLast = game.sceneIndex === SCENES.length - 1;

  if (isLast && game.playAll) {
    game.mode = 'win';
    playWinSound();
    spawnConfetti(220);
    const totalStars = game.stars.reduce((sum, s) => sum + s, 0);
    els['win-stars'].innerHTML = starsMarkup(totalStars, 9);
    els['win-stat-score'].textContent = String(game.score);
    els['win-stat-time'].textContent = formatTime(game.totalElapsed);
    els['win-stat-mistakes'].textContent = String(game.totalMistakes);
    els['win-stat-hints'].textContent = String(game.hintsUsed);
    hideOverlays();
    els['overlay-win'].classList.remove('hidden');
    setStatus('Every difference found. <strong>The lanterns all agree.</strong>');
  } else {
    game.mode = 'levelDone';
    playLevelCompleteSound();
    els['level-done-title'].textContent = currentScene().name + ' — complete!';
    els['level-stars'].innerHTML = starsMarkup(stars, 3);
    els['level-stat-time'].textContent = formatTime(game.elapsed);
    els['level-stat-mistakes'].textContent = String(game.mistakes);
    els['level-stat-bonus'].textContent = '+' + bonus;
    els['level-stat-score'].textContent = String(game.score);
    els['btn-next-level'].textContent = isLast ? 'Play scene 1 again' : 'Next scene';
    hideOverlays();
    els['overlay-level'].classList.remove('hidden');
    setStatus('<strong>Scene complete!</strong> Every difference ringed.');
  }
  updateHud();
}

/** Pause or resume; the clock and the paintings hold still. */
function togglePause(force) {
  if (game.mode === 'playing' || force === true) {
    if (game.mode !== 'playing') return;
    game.mode = 'paused';
    hideOverlays();
    els['overlay-pause'].classList.remove('hidden');
  } else if (game.mode === 'paused') {
    game.mode = 'playing';
    hideOverlays();
    canvas.focus({ preventScroll: true });
  }
  updateHud();
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

/** A burst of golden sparkles where a difference was found. */
function spawnSparkles(panel, x, y) {
  const rng = makeRng(seedFromWord('sparkle' + game.found.size + 'x' + Math.round(x)));
  for (let i = 0; i < 16; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = randRange(rng, 26, 96);
    game.sparkles.push({
      panel, x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 34,
      at: game.sceneTime,
      colour: randPick(rng, ['#ffd166', '#ffb84d', '#fff3d0', '#ff8fa3']),
    });
  }
}

/** Confetti over the whole stage for a finished scene. */
function spawnConfetti(count, seedWord) {
  const rng = makeRng(seedWord ? seedFromWord(seedWord) : (Date.now() % 1000000));
  const colours = ['#ffb84d', '#ff8fa3', '#3fb8a6', '#ffd166', '#9b6dd6', '#f7ead0'];
  for (let i = 0; i < count; i++) {
    game.confetti.push({
      x: rng() * STAGE_W,
      y: -24 - rng() * 190,
      vx: randRange(rng, -26, 26),
      vy: randRange(rng, 62, 148),
      rot: rng() * Math.PI * 2,
      vr: randRange(rng, -5, 5),
      w: randRange(rng, 6, 11),
      colour: colours[i % colours.length],
      born: game.sceneTime,
    });
  }
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

/** Panel origin for panel 0 (original) or 1 (twin). */
function panelOrigin(panel) {
  return panel === 0 ? PANEL_LEFT : PANEL_RIGHT;
}

/** Draw the whole stage: backdrop, both panels, markers and effects. */
function render() {
  const t = game.frozenTime !== null ? game.frozenTime : game.sceneTime;
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);

  // Stage backdrop: deep indigo with a warm pool of light behind the panels.
  ctx.fillStyle = vGrad(ctx, 0, STAGE_H, [[0, '#221d52'], [0.55, '#1a1642'], [1, '#130f33']]);
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  glowWash(ctx, STAGE_W / 2, 250, 560, '#ffb84d', 0.13);
  const backdropStars = scatterPoints(seedFromWord('stage-stars'), 70,
    { x: 6, y: 4, w: STAGE_W - 12, h: STAGE_H - 8 }, 46);
  backdropStars.forEach((star, i) => {
    ctx.save();
    ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1));
    fillCircle(ctx, star.x, star.y, 1.3, '#ffeec2');
    ctx.restore();
  });

  const shakeX = game.shake > 0.01
    ? Math.sin(game.sceneTime * 66) * 5 * game.shake : 0;

  drawPanelLabel(PANEL_LEFT, 'ORIGINAL');
  drawPanelLabel(PANEL_RIGHT, 'THE TWIN — SPOT THE CHANGES');
  drawPanel(0, shakeX, t);
  drawPanel(1, shakeX, t);

  // A small lantern medallion between the panels.
  drawPaperLantern(ctx, STAGE_W / 2, 238, 15, '#ffb84d', '#d97e26', Math.sin(t * 1.2) * 0.05);

  drawEffects(t);
  drawConfetti(t);

  if (game.mode === 'paused') {
    ctx.fillStyle = 'rgba(12,10,36,0.45)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}

/** The little pill label above a panel. */
function drawPanelLabel(origin, text) {
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(text).width + 30;
  const x = origin.x + PANEL_W / 2 - w / 2;
  fillRoundRect(ctx, x, 6, w, 26, 13, 'rgba(255,214,150,0.14)');
  ctx.strokeStyle = 'rgba(255,214,150,0.45)';
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, x, 6, w, 26, 13);
  ctx.stroke();
  ctx.fillStyle = '#ffe2ae';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, origin.x + PANEL_W / 2, 20);
}

/** One framed picture: painting, markers, hint ring, hover and crosshair. */
function drawPanel(panel, shakeX, t) {
  const origin = panelOrigin(panel);
  const x = origin.x + shakeX;
  const y = origin.y;

  // Frame and drop shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  fillRoundRect(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16, '#4a3626');
  ctx.restore();
  const frameGrad = ctx.createLinearGradient(x, y - 7, x, y + PANEL_H + 7);
  frameGrad.addColorStop(0, '#8a5f36');
  frameGrad.addColorStop(0.5, '#6e4525');
  frameGrad.addColorStop(1, '#54341c');
  fillRoundRect(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16, frameGrad);
  ctx.strokeStyle = 'rgba(255,214,150,0.5)';
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16);
  ctx.stroke();

  // The painting itself, clipped to the panel.
  ctx.save();
  roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10);
  ctx.clip();
  ctx.translate(x, y);
  currentScene().paint(ctx, panel, t);

  // Hint ring: a pulsing glow around one hiding place, in both panels.
  if (game.hintRing && game.sceneTime <= game.hintRing.until) {
    const diff = currentScene().differences[game.hintRing.index];
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);
    const fade = clamp((game.hintRing.until - game.sceneTime) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade * (0.55 + 0.45 * pulse);
    ctx.strokeStyle = '#7fe8dc';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#3fb8a6';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, diff.r + 12 + pulse * 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Found markers: a golden double ring in both panels, popping in.
  for (const index of game.found) {
    const diff = currentScene().differences[index];
    drawFoundMarker(diff, t);
  }

  // Mistake crosses, fading.
  for (const mark of game.mistakeMarks) {
    if (mark.panel !== panel) continue;
    const age = game.sceneTime - mark.at;
    if (age > 0.75) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 0.75;
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255,80,80,0.8)';
    ctx.shadowBlur = 10;
    const r = 13;
    ctx.beginPath();
    ctx.moveTo(mark.x - r, mark.y - r);
    ctx.lineTo(mark.x + r, mark.y + r);
    ctx.moveTo(mark.x + r, mark.y - r);
    ctx.lineTo(mark.x - r, mark.y + r);
    ctx.stroke();
    ctx.restore();
  }

  // Sparkle bursts and score floaters.
  for (const spark of game.sparkles) {
    if (spark.panel !== panel) continue;
    const age = game.sceneTime - spark.at;
    if (age > 0.8) continue;
    const sx = spark.x + spark.vx * age;
    const sy = spark.y + spark.vy * age + 130 * age * age;
    drawSparkle(ctx, sx, sy, 6.5 * (1 - age / 0.8) + 1.5, spark.colour, 1 - age / 0.8);
  }
  for (const floater of game.floaters) {
    if (floater.panel !== panel) continue;
    const age = game.sceneTime - floater.at;
    if (age > 1.15) continue;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, age - 0.55) / 0.6;
    ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(30,20,50,0.75)';
    const fy = floater.y - age * 34;
    ctx.strokeText(floater.text, floater.x, fy);
    ctx.fillStyle = floater.colour;
    ctx.fillText(floater.text, floater.x, fy);
    ctx.restore();
  }

  // Hover ring under the mouse.
  if (game.mode === 'playing' && game.hover && game.hover.panel === panel) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,243,208,0.85)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(255,184,77,0.9)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(game.hover.x, game.hover.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,243,208,0.55)';
    for (const [dx, dy] of [[0, -24], [0, 24], [-24, 0], [24, 0]]) {
      strokeLine(ctx, game.hover.x + dx * 0.72, game.hover.y + dy * 0.72,
        game.hover.x + dx, game.hover.y + dy, 2, 'rgba(255,243,208,0.55)');
    }
    ctx.restore();
  }

  // Keyboard crosshair.
  if (game.mode === 'playing' && game.crosshair.visible && game.crosshair.panel === panel) {
    const { x: cx, y: cy } = game.crosshair;
    ctx.save();
    ctx.strokeStyle = '#7fe8dc';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(63,184,166,0.95)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (const [dx, dy] of [[0, -28], [0, 28], [-28, 0], [28, 0]]) {
      strokeLine(ctx, cx + dx * 0.68, cy + dy * 0.68, cx + dx, cy + dy, 2.6, '#7fe8dc');
    }
    fillCircle(ctx, cx, cy, 2.6, '#7fe8dc');
    ctx.restore();
  }

  ctx.restore();

  // Inner frame line over the painting edge.
  ctx.strokeStyle = 'rgba(255,226,174,0.35)';
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10);
  ctx.stroke();
}

/** The golden double ring that marks a found difference. */
function drawFoundMarker(diff, t) {
  const foundAt = game.foundAt.get(currentScene().differences.indexOf(diff)) || 0;
  const age = game.sceneTime - foundAt;
  const pop = age < 0.45 ? easeOutBack(clamp(age / 0.45, 0, 1)) : 1;
  const breathe = 1 + Math.sin(t * 2.4 + diff.x * 0.02) * 0.02;
  const radius = Math.max(diff.r * 0.92, 21) * pop * breathe;
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.95)';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,246,229,0.95)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, Math.max(radius - 6, 8), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Prune finished effects; called once a frame. */
function drawEffects() {
  game.mistakeMarks = game.mistakeMarks.filter((m) => game.sceneTime - m.at <= 0.8);
  game.sparkles = game.sparkles.filter((s) => game.sceneTime - s.at <= 0.85);
  game.floaters = game.floaters.filter((f) => game.sceneTime - f.at <= 1.2);
  if (game.hintRing && game.sceneTime > game.hintRing.until) game.hintRing = null;
}

/** Falling confetti over the stage. */
function drawConfetti(t) {
  game.confetti = game.confetti.filter((piece) => {
    const age = game.sceneTime - piece.born;
    return piece.y + piece.vy * age < STAGE_H + 30 && age < 9;
  });
  for (const piece of game.confetti) {
    const age = game.sceneTime - piece.born;
    const x = piece.x + piece.vx * age + Math.sin(age * 3.1 + piece.rot) * 13;
    const y = piece.y + piece.vy * age;
    if (y < -30) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(piece.rot + piece.vr * age);
    ctx.fillStyle = piece.colour;
    const squash = Math.abs(Math.sin(age * 4.4 + piece.rot));
    ctx.fillRect(-piece.w / 2, -piece.w * 0.32 * squash - 0.8, piece.w, piece.w * 0.64 * squash + 1.6);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

/** Convert a mouse event to panel coordinates, or null outside the panels. */
function eventToPanel(event) {
  const rect = canvas.getBoundingClientRect();
  const stageX = (event.clientX - rect.left) * (STAGE_W / rect.width);
  const stageY = (event.clientY - rect.top) * (STAGE_H / rect.height);
  for (const panel of [0, 1]) {
    const origin = panelOrigin(panel);
    const x = stageX - origin.x;
    const y = stageY - origin.y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) return { panel, x, y };
  }
  return null;
}

canvas.addEventListener('pointermove', (event) => {
  game.hover = eventToPanel(event);
  if (game.hover) game.crosshair.visible = false;
});
canvas.addEventListener('pointerleave', () => { game.hover = null; });
canvas.addEventListener('pointerdown', (event) => {
  audioEnsure();
  audioStartAmbient();
  const hit = eventToPanel(event);
  if (hit) markAt(hit.panel, hit.x, hit.y);
});

/** Move the keyboard crosshair, wrapping between the two panels. */
function moveCrosshair(dx, dy) {
  const cross = game.crosshair;
  cross.visible = true;
  cross.x += dx;
  cross.y = clamp(cross.y + dy, 8, PANEL_H - 8);
  if (cross.x > PANEL_W - 8) {
    if (cross.panel === 0) { cross.panel = 1; cross.x = 10; }
    else cross.x = PANEL_W - 8;
  }
  if (cross.x < 8) {
    if (cross.panel === 1) { cross.panel = 0; cross.x = PANEL_W - 10; }
    else cross.x = 8;
  }
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  audioEnsure();
  if (key === 'm') { toggleSound(); return; }
  if (key === 'p' || key === 'escape') {
    if (game.mode === 'playing' || game.mode === 'paused') togglePause();
    return;
  }
  if (game.mode !== 'playing') return;
  const step = event.shiftKey ? 42 : 15;
  if (key === 'arrowleft' || key === 'a') moveCrosshair(-step, 0);
  else if (key === 'arrowright' || key === 'd') moveCrosshair(step, 0);
  else if (key === 'arrowup' || key === 'w') moveCrosshair(0, -step);
  else if (key === 'arrowdown' || key === 's') moveCrosshair(0, step);
  else if (key === 'enter' || key === ' ') {
    game.crosshair.visible = true;
    markAt(game.crosshair.panel, game.crosshair.x, game.crosshair.y);
  } else if (key === 'h') useHint();
  else if (key === 'r') restartScene();
});

/** Restart the current scene, refunding its points. */
function restartScene() {
  game.score = game.scoreAtSceneStart;
  startScene(game.sceneIndex);
}

/** Sound on/off, button label included. */
function toggleSound() {
  audioEnsure();
  audioSetMuted(!audioState.muted);
  els['btn-sound'].textContent = audioState.muted ? 'Sound: Off' : 'Sound: On';
  if (!audioState.muted) playClickSound();
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

function wireButtons() {
  const click = (id, fn) => els[id].addEventListener('click', () => {
    audioEnsure();
    audioStartAmbient();
    playClickSound();
    fn();
  });
  click('btn-hint', useHint);
  click('btn-pause', () => togglePause());
  click('btn-sound', toggleSound);
  click('btn-restart', () => { if (game.mode !== 'title') restartScene(); });
  click('btn-menu', showTitle);
  click('btn-play-all', () => startRun(true, 0));
  click('btn-resume', () => togglePause());
  click('btn-pause-restart', restartScene);
  click('btn-pause-menu', showTitle);
  click('btn-next-level', () => {
    const next = (game.sceneIndex + 1) % SCENES.length;
    if (next === 0 && !game.playAll) startRun(false, 0);
    else startScene(next);
  });
  click('btn-level-menu', showTitle);
  click('btn-win-again', () => startRun(true, 0));
  click('btn-win-menu', showTitle);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'playing' && !game.shotMode) togglePause(true);
  });
}

/* ------------------------------------------------------------------ */
/* Screenshot modes: fixed states for the entry's screenshots          */
/* ------------------------------------------------------------------ */

/** Set up a deterministic mid-game state for a screenshot. */
function setupShotMode(shot) {
  game.shotMode = shot;
  game.frozenTime = 12.5;
  game.sceneTime = 12.5;
  if (shot === 'title') {
    showTitle();
    return;
  }
  if (shot === 'cover' || shot === 'scene2') {
    const sceneIndex = shot === 'cover' ? 0 : 1;
    game.playAll = true;
    game.score = shot === 'cover' ? 430 : 1640;
    startScene(sceneIndex);
    const preFound = shot === 'cover' ? [0, 2, 5, 7] : [1, 4, 6];
    for (const index of preFound) {
      game.found.add(index);
      game.foundAt.set(index, 4 + index);
    }
    game.elapsed = shot === 'cover' ? 83 : 64;
    game.hintsLeft = 2;
    game.hover = shot === 'cover'
      ? { panel: 1, x: 330, y: 300 }
      : { panel: 0, x: 180, y: 330 };
    buildProgressDots();
    updateHud();
    setStatus(shot === 'cover'
      ? '<strong>Found!</strong> A lantern changed its colour. <strong>6 remain.</strong>'
      : '<strong>Found!</strong> The windowsill flowers changed colour. <strong>7 remain.</strong>');
    return;
  }
  if (shot === 'win') {
    game.playAll = true;
    game.score = 4210;
    game.totalElapsed = 512;
    game.totalMistakes = 7;
    game.hintsUsed = 2;
    game.stars = [3, 2, 3];
    game.sceneIndex = 2;
    game.elapsed = 214;
    game.hintsLeft = 1;
    game.found = new Set(SCENES[2].differences.map((diff, i) => i));
    game.foundAt = new Map(SCENES[2].differences.map((diff, i) => [i, 3 + i * 0.4]));
    game.mode = 'win';
    spawnConfetti(190, 'win-shot-confetti');
    for (const piece of game.confetti) piece.born = 10.6;
    els['win-stars'].innerHTML = starsMarkup(8, 9);
    els['win-stat-score'].textContent = String(game.score);
    els['win-stat-time'].textContent = formatTime(game.totalElapsed);
    els['win-stat-mistakes'].textContent = String(game.totalMistakes);
    els['win-stat-hints'].textContent = String(game.hintsUsed);
    hideOverlays();
    els['overlay-win'].classList.remove('hidden');
    buildProgressDots();
    updateHud();
    setStatus('Every difference found. <strong>The lanterns all agree.</strong>');
  }
}

/* ------------------------------------------------------------------ */
/* Main loop and start-up                                              */
/* ------------------------------------------------------------------ */

/** One animation frame: advance clocks, render, repeat. */
function frame(now) {
  const dt = Math.min((now - game.lastFrameAt) / 1000 || 0, 0.1);
  game.lastFrameAt = now;
  if (!game.shotMode) {
    if (game.mode !== 'paused') game.sceneTime += dt;
    if (game.mode === 'playing') {
      game.elapsed += dt;
      game.totalElapsed += dt;
      els['hud-time'].textContent = formatTime(game.elapsed);
    }
    game.shake = Math.max(0, game.shake - dt * 2.6);
  }
  render();
  requestAnimationFrame(frame);
}

/** Size the canvas backing store for the display's pixel ratio. */
function fitCanvas() {
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  canvas.width = STAGE_W * dpr;
  canvas.height = STAGE_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function init() {
  loadStars();
  fitCanvas();
  wireButtons();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot && ['cover', 'title', 'scene2', 'win'].includes(shot)) {
    setupShotMode(shot);
  } else {
    showTitle();
  }
  requestAnimationFrame(frame);
}

// A small handle for automated play-testing in a headless browser.
window.__twinLanterns = { game, markAt, useHint, startRun, startScene, SCENES };

init();
