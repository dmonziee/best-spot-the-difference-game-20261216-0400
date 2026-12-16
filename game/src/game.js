// Twin Lanterns — spot the difference. Two panels, the original and its
// changed twin; click a difference in either and a ring marks both. Six
// scenes, three difficulties, combo scoring, accuracy, best times, a
// magnifier lens and keyboard crosshair (arrows/WASD + Enter).
// Screenshot modes (?shot=cover|title|scene2|scene4|scene5|scene6|win) set
// up fixed, deterministic states for the entry's screenshots.

'use strict';

const STAGE_W = 1240;
const STAGE_H = 520;
const PANEL_LEFT = { x: 16, y: 40 };
const PANEL_RIGHT = { x: 632, y: 40 };
const FIND_POINTS = 100;
const PAR_SECONDS = [210, 210, 240, 210, 240, 240];
// Difficulty rules: active difference subset, hints, penalties, score
// multiplier and (Expert) a countdown that only gates the time bonus.
const DIFFICULTIES = {
  casual: { label: 'Casual', hints: 5, penalty: 10, hintCost: 50, mult: 1,
    subset: [0, 1, 3, 4, 6, 7, 9], blurb: '7 differences · 5 hints · gentle' },
  classic: { label: 'Classic', hints: 3, penalty: 25, hintCost: 50, mult: 1,
    subset: null, blurb: '10 differences · 3 hints' },
  expert: { label: 'Expert', hints: 1, penalty: 50, hintCost: 100, mult: 1.5,
    subset: null, countdown: 180, blurb: '10 diffs · 1 hint · 3:00 · score ×1.5' },
};

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const lensCanvas = document.createElement('canvas'); // magnifier offscreen
lensCanvas.width = PANEL_W;
lensCanvas.height = PANEL_H;

const game = {
  mode: 'title', // title | playing | paused | levelDone | win
  sceneIndex: 0,
  playAll: true,
  found: new Set(),
  foundAt: new Map(), // diff index -> scene-time of the find
  score: 0,
  scoreAtSceneStart: 0,
  elapsed: 0,
  totalElapsed: 0,
  mistakes: 0,
  totalMistakes: 0,
  totalFinds: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  streak: 0,
  bestCombo: 1,
  lastCombo: 1,
  difficulty: 'classic',
  best: {}, // 'sceneId:difficulty' -> best seconds
  runStats: [], // per-scene {stars, time, accuracy} this run
  magnifier: false,
  sceneTime: 0,
  lastFrameAt: 0,
  shake: 0,
  mistakeMarks: [],
  hintRing: null,
  floaters: [],
  sparkles: [],
  confetti: [],
  hover: null,
  crosshair: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  stars: [],
  shotMode: null,
  frozenTime: null,
};

const els = {};
for (const id of [
  'hud-scene-label', 'hud-scene-name', 'hud-found', 'hud-score', 'hud-time',
  'hud-time-label', 'hud-combo', 'hud-combo-chip', 'hud-accuracy', 'hud-hints',
  'btn-hint', 'btn-zoom', 'btn-pause', 'btn-sound', 'btn-restart', 'btn-menu',
  'overlay-title', 'overlay-pause', 'overlay-level', 'overlay-win',
  'title-subtitle', 'difficulty-select', 'level-select', 'btn-play-all',
  'btn-resume', 'btn-pause-restart', 'btn-pause-menu', 'level-done-title',
  'level-stars', 'level-stat-time', 'level-stat-accuracy',
  'level-stat-mistakes', 'level-stat-bonus', 'level-stat-score',
  'level-stat-best', 'btn-next-level', 'btn-level-menu', 'win-subtitle',
  'win-stars', 'win-breakdown', 'win-stat-score', 'win-stat-time',
  'win-stat-accuracy', 'win-stat-combo', 'win-stat-difficulty',
  'win-stat-hints', 'btn-win-again', 'btn-win-menu', 'progress-dots',
  'status-line',
]) {
  els[id] = document.getElementById(id);
}

/* Helpers */

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function currentScene() {
  return SCENES[game.sceneIndex];
}

/** The active difficulty's rule set. */
function diff() { return DIFFICULTIES[game.difficulty]; }

/** Indices of the differences in play (Casual plays a subset of seven). */
function activeIndices(scene) {
  const all = (scene || currentScene()).differences.map((d, i) => i);
  return diff().subset ? diff().subset.filter((i) => i < all.length) : all;
}

function remainingCount() {
  return activeIndices().length - game.found.size;
}

/** Combo multiplier from the current find streak, capped at ×5. */
function comboMult() { return Math.min(5, 1 + Math.floor(game.streak / 2)); }

/** Accuracy percentage for a finds/mistakes pair. */
function accuracyPct(finds, mistakes) {
  return finds + mistakes === 0 ? 100 : Math.round(100 * finds / (finds + mistakes));
}

/** HUD clock text: elapsed, or Expert's countdown to the bonus deadline. */
function timeText() {
  return diff().countdown
    ? formatTime(Math.max(0, diff().countdown - game.elapsed))
    : formatTime(game.elapsed);
}

/** localStorage key for a scene's best time at the current difficulty. */
function bestKey(scene) { return scene.id + ':' + game.difficulty; }

function setStatus(html) {
  els['status-line'].innerHTML = html;
}

/** Stars, best times and difficulty, kept between visits when allowed. */
function loadPrefs() {
  game.stars = SCENES.map(() => 0);
  try {
    const stars = JSON.parse(window.localStorage.getItem('twin-lanterns-stars') || '[]');
    if (Array.isArray(stars)) {
      game.stars = SCENES.map((scene, i) => clamp(stars[i] | 0, 0, 3));
    }
    const best = JSON.parse(window.localStorage.getItem('twin-lanterns-best') || '{}');
    game.best = {};
    if (best && typeof best === 'object') {
      for (const [k, v] of Object.entries(best)) {
        if (Number.isFinite(v) && v > 0 && v < 86400) game.best[k] = v;
      }
    }
    const saved = window.localStorage.getItem('twin-lanterns-difficulty');
    if (DIFFICULTIES[saved]) game.difficulty = saved;
  } catch (err) { /* storage unavailable: records live for this visit only */ }
}

function savePrefs() {
  if (game.shotMode) return;
  try {
    window.localStorage.setItem('twin-lanterns-stars', JSON.stringify(game.stars));
    window.localStorage.setItem('twin-lanterns-best', JSON.stringify(game.best));
    window.localStorage.setItem('twin-lanterns-difficulty', game.difficulty);
  } catch (err) { /* see loadPrefs */ }
}

function starsMarkup(count, total) {
  let html = '';
  for (let i = 0; i < total; i++) {
    html += i < count ? '★' : '<span class="dim">★</span>';
  }
  return html;
}

/* Scene flow, difficulty select, scene cards */

function startScene(index) {
  game.sceneIndex = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.elapsed = 0;
  game.mistakes = 0;
  game.hintsLeft = diff().hints;
  game.streak = 0;
  game.lastCombo = 1;
  game.shake = 0;
  game.mistakeMarks = [];
  game.hintRing = null;
  game.floaters = [];
  game.sparkles = [];
  game.confetti = [];
  game.hover = null;
  game.magnifier = false;
  game.crosshair.visible = false;
  game.scoreAtSceneStart = game.score;
  game.snap = { score: game.score, totalElapsed: game.totalElapsed,
    totalFinds: game.totalFinds, totalMistakes: game.totalMistakes,
    hintsUsed: game.hintsUsed, bestCombo: game.bestCombo };
  game.mode = 'playing';
  hideOverlays();
  buildProgressDots();
  updateHud();
  setStatus('Scene ' + (index + 1) + ' of ' + SCENES.length + ' · ' + diff().label +
    ' — <strong>' + currentScene().name + '</strong>. ' +
    activeIndices().length + ' differences are hiding.');
  canvas.focus({ preventScroll: true });
}

function startRun(playAll, fromScene) {
  if (game.shotMode) {
    game.shotMode = null;
    game.frozenTime = null;
    loadPrefs();
  }
  game.playAll = playAll;
  game.score = 0;
  game.totalElapsed = 0;
  game.totalMistakes = 0;
  game.totalFinds = 0;
  game.hintsUsed = 0;
  game.bestCombo = 1;
  game.runStats = [];
  startScene(fromScene || 0);
}

function showTitle() {
  game.mode = 'title';
  game.sceneIndex = 0;
  game.found = new Set();
  game.foundAt = new Map();
  game.hintRing = null;
  game.mistakeMarks = [];
  game.score = 0;
  game.elapsed = 0;
  game.mistakes = 0;
  game.streak = 0;
  game.hintsLeft = diff().hints;
  game.magnifier = false;
  game.hover = null;
  els['title-subtitle'].textContent =
    'A spot-the-difference hunt in ' + SCENES.length + ' lamplit scenes';
  els['btn-play-all'].textContent = 'Play all ' + SCENES.length + ' scenes';
  buildDifficultySelect();
  buildLevelSelect();
  hideOverlays();
  els['overlay-title'].classList.remove('hidden');
  buildProgressDots();
  updateHud();
  setStatus('Find every difference hiding between the two pictures.');
}

function hideOverlays() {
  for (const id of ['overlay-title', 'overlay-pause', 'overlay-level', 'overlay-win']) {
    els[id].classList.add('hidden');
  }
}

/** Difficulty pills on the title screen; the choice persists. */
function buildDifficultySelect() {
  els['difficulty-select'].innerHTML = '';
  for (const key of Object.keys(DIFFICULTIES)) {
    const rule = DIFFICULTIES[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'diff-btn' + (key === game.difficulty ? ' selected' : '');
    button.setAttribute('aria-pressed', String(key === game.difficulty));
    button.innerHTML = rule.label + '<small>' + rule.blurb + '</small>';
    button.addEventListener('click', () => {
      audioEnsure();
      playClickSound();
      game.difficulty = key;
      game.hintsLeft = diff().hints;
      savePrefs();
      buildDifficultySelect();
      buildLevelSelect();
      updateHud();
    });
    els['difficulty-select'].appendChild(button);
  }
}

/** Scene cards with live painted previews, stars and best times. */
function buildLevelSelect() {
  els['level-select'].innerHTML = '';
  SCENES.forEach((scene, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level-card';
    const preview = document.createElement('canvas');
    preview.width = 148;
    preview.height = 111;
    const pctx = preview.getContext('2d');
    pctx.scale(148 / PANEL_W, 111 / PANEL_H);
    scene.paint(pctx, 0, 2.5);
    const best = game.best[bestKey(scene)];
    const info = document.createElement('span');
    info.innerHTML =
      '<span class="level-num">Scene ' + (i + 1) + ' · ' +
      activeIndices(scene).length + ' diffs</span>' +
      '<span class="level-name">' + scene.name + '</span>' +
      '<span class="level-tag">' + scene.tagline + '</span>' +
      '<span class="level-stars">' + starsMarkup(game.stars[i] || 0, 3) + '</span>' +
      '<span class="level-meta">Best ' + (best != null ? formatTime(best) : '—') +
      ' · ' + diff().label + '</span>';
    button.appendChild(preview);
    button.appendChild(info);
    button.addEventListener('click', () => {
      audioEnsure();
      audioStartAmbient();
      playClickSound();
      startRun(false, i);
    });
    els['level-select'].appendChild(button);
  });
}

function buildProgressDots() {
  els['progress-dots'].innerHTML = '';
  for (const i of activeIndices()) {
    const dot = document.createElement('span');
    dot.className = 'dot' + (game.found.has(i) ? ' found' : '');
    els['progress-dots'].appendChild(dot);
  }
}

/** Refresh every HUD chip from the game state. */
function updateHud() {
  const scene = currentScene();
  els['hud-scene-label'].textContent = 'Scene ' + (game.sceneIndex + 1) +
    ' · ' + diff().label;
  els['hud-scene-name'].textContent = scene.name;
  els['hud-found'].textContent = game.found.size + ' of ' +
    activeIndices().length + ' found · ' + remainingCount() + ' remain';
  els['hud-score'].textContent = String(game.score);
  els['hud-time-label'].textContent = diff().countdown ? 'Bonus time' : 'Time';
  els['hud-time'].textContent = timeText();
  els['hud-time'].classList.toggle('warn',
    !!diff().countdown && diff().countdown - game.elapsed <= 30);
  const combo = comboMult();
  els['hud-combo'].textContent = '×' + combo;
  if (combo > game.lastCombo && !game.shotMode) {
    const chip = els['hud-combo-chip'];
    chip.classList.remove('pulse');
    void chip.offsetWidth;
    chip.classList.add('pulse');
  }
  game.lastCombo = combo;
  els['hud-accuracy'].textContent =
    accuracyPct(game.found.size, game.mistakes) + '%';
  els['hud-hints'].textContent =
    '●'.repeat(game.hintsLeft) + '○'.repeat(Math.max(0, diff().hints - game.hintsLeft));
  els['btn-hint'].disabled = game.mode !== 'playing' || game.hintsLeft <= 0;
  els['btn-zoom'].classList.toggle('primary', game.magnifier);
  els['btn-zoom'].setAttribute('aria-pressed', String(game.magnifier));
  els['btn-pause'].textContent = game.mode === 'paused' ? 'Resume' : 'Pause';
}

/* Marking, combo scoring, hints, completion */

/* Click/crosshair mark: nearest active unfound difference, else a mistake. */
function markAt(panel, x, y) {
  if (game.mode !== 'playing') return;
  const diffs = currentScene().differences;
  const active = activeIndices();
  let best = -1;
  let bestDist = Infinity;
  for (const i of active) {
    if (game.found.has(i)) continue;
    const dist = Math.hypot(diffs[i].x - x, diffs[i].y - y);
    if (dist <= Math.max(diffs[i].r, 32) && dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  }

  if (best >= 0) {
    game.found.add(best);
    game.foundAt.set(best, game.sceneTime);
    const combo = comboMult(); // streak before this find
    game.streak += 1;
    game.totalFinds += 1;
    game.bestCombo = Math.max(game.bestCombo, combo);
    const points = Math.round(FIND_POINTS * combo * diff().mult);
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
        (combo > 1 ? ' <strong>Combo ×' + combo + '!</strong>' : '') +
        ' <strong>' + remainingCount() + ' remain.</strong>');
    }
  } else {
    const near = (d) => Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 32);
    if (diffs.some((d, i) => game.found.has(i) && near(d))) {
      setStatus('That one is already ringed — <strong>' + remainingCount() + ' remain.</strong>');
      return;
    }
    if (diffs.some((d, i) => !active.includes(i) && near(d))) {
      setStatus('Sharp eye — but that change is not counted on ' +
        diff().label + '. <strong>' + remainingCount() + ' remain.</strong>');
      return;
    }
    game.mistakes += 1;
    game.totalMistakes += 1;
    game.streak = 0;
    game.score = Math.max(0, game.score - diff().penalty);
    game.shake = 1;
    game.mistakeMarks.push({ panel, x, y, at: game.sceneTime });
    game.floaters.push({
      panel, x, y: y - 18, text: '−' + diff().penalty,
      at: game.sceneTime, colour: '#ff9d9d',
    });
    playMistakeSound();
    setStatus('Not there — the twins agree at that spot. <strong>−' +
      diff().penalty + ' points.</strong>');
  }
  updateHud();
}

function useHint() {
  if (game.mode !== 'playing' || game.hintsLeft <= 0) return;
  const unfound = activeIndices().filter((i) => !game.found.has(i));
  if (unfound.length === 0) return;
  const rng = makeRng((Date.now() % 100000) + game.found.size * 131);
  const pick = unfound[Math.floor(rng() * unfound.length)];
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - diff().hintCost);
  game.hintRing = { index: pick, until: game.sceneTime + 2.4 };
  playHintSound();
  setStatus('A lantern glows near a hiding place… <strong>−' +
    diff().hintCost + ' points.</strong>');
  updateHud();
}

/** Fill the win screen: per-scene rows plus run totals. */
function showWin() {
  game.mode = 'win';
  const totalStars = SCENES.reduce((sum, scene, i) =>
    sum + ((game.runStats[i] || {}).stars ?? game.stars[i] ?? 0), 0);
  els['win-subtitle'].textContent = 'You found every difference in all ' +
    SCENES.length + ' scenes on ' + diff().label + '.';
  els['win-stars'].innerHTML = starsMarkup(totalStars, 3 * SCENES.length) +
    ' <span class="of">' + totalStars + '/' + 3 * SCENES.length + '</span>';
  els['win-breakdown'].innerHTML = SCENES.map((scene, i) => {
    const row = game.runStats[i] ||
      { stars: game.stars[i] || 0, time: 0, accuracy: 100 };
    return '<div class="win-row"><span>' + (i + 1) + '. ' + scene.name +
      '</span><span class="wr-stars">' + starsMarkup(row.stars, 3) +
      '</span><span>' + formatTime(row.time) + '</span><span>' +
      row.accuracy + '% accurate</span></div>';
  }).join('');
  els['win-stat-score'].textContent = String(game.score);
  els['win-stat-time'].textContent = formatTime(game.totalElapsed);
  els['win-stat-accuracy'].textContent =
    accuracyPct(game.totalFinds, game.totalMistakes) + '%';
  els['win-stat-combo'].textContent = '×' + game.bestCombo;
  els['win-stat-difficulty'].textContent = diff().label;
  els['win-stat-hints'].textContent = String(game.hintsUsed);
  hideOverlays();
  els['overlay-win'].classList.remove('hidden');
  setStatus('Every difference found. <strong>The lanterns all agree.</strong>');
}

/** All differences found: bonus, stars, best time, confetti, next card. */
function completeScene() {
  const par = diff().countdown || PAR_SECONDS[game.sceneIndex] || 210;
  const bonus = Math.max(0, Math.round((par - game.elapsed) * 3));
  game.score += bonus;
  const stars = game.mistakes <= 2 && game.elapsed <= par ? 3
    : game.mistakes <= 5 && game.elapsed <= par * 1.8 ? 2 : 1;
  game.stars[game.sceneIndex] =
    Math.max(game.stars[game.sceneIndex] || 0, stars);
  const key = bestKey(currentScene());
  const previousBest = game.best[key];
  const newBest = previousBest == null || game.elapsed < previousBest;
  if (newBest) game.best[key] = Math.round(game.elapsed);
  savePrefs();
  game.runStats[game.sceneIndex] = {
    stars,
    time: game.elapsed,
    accuracy: accuracyPct(game.found.size, game.mistakes),
  };
  spawnConfetti(150);
  const isLast = game.sceneIndex === SCENES.length - 1;

  if (isLast && game.playAll) {
    playWinSound();
    spawnConfetti(220);
    showWin();
  } else {
    game.mode = 'levelDone';
    playLevelCompleteSound();
    els['level-done-title'].textContent = currentScene().name + ' — complete!';
    els['level-stars'].innerHTML = starsMarkup(stars, 3);
    els['level-stat-time'].textContent = formatTime(game.elapsed);
    els['level-stat-accuracy'].textContent =
      accuracyPct(game.found.size, game.mistakes) + '%';
    els['level-stat-mistakes'].textContent = String(game.mistakes);
    els['level-stat-bonus'].textContent = '+' + bonus;
    els['level-stat-score'].textContent = String(game.score);
    els['level-stat-best'].textContent = formatTime(game.best[key]) +
      (newBest ? ' · New best!' : '');
    els['btn-next-level'].textContent = isLast ? 'Play scene 1 again' : 'Next scene';
    hideOverlays();
    els['overlay-level'].classList.remove('hidden');
    setStatus('<strong>Scene complete!</strong> Every difference ringed.');
  }
  updateHud();
}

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

/* Particles */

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

/* Rendering + magnifier lens */

function panelOrigin(panel) {
  return panel === 0 ? PANEL_LEFT : PANEL_RIGHT;
}

function render() {
  const t = game.frozenTime !== null ? game.frozenTime : game.sceneTime;
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);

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

  drawPaperLantern(ctx, STAGE_W / 2, 238, 15, '#ffb84d', '#d97e26', Math.sin(t * 1.2) * 0.05);

  drawEffects(t);
  drawConfetti(t);

  if (game.mode === 'paused') {
    ctx.fillStyle = 'rgba(12,10,36,0.45)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}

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

function drawPanel(panel, shakeX, t) {
  const origin = panelOrigin(panel);
  const x = origin.x + shakeX;
  const y = origin.y;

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

  ctx.save();
  roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10);
  ctx.clip();
  ctx.translate(x, y);
  currentScene().paint(ctx, panel, t);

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

  for (const index of game.found) {
    const diff = currentScene().differences[index];
    drawFoundMarker(diff, t);
  }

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

  // Magnifier lens: a circular 2x zoom following the mouse.
  if (game.magnifier && game.mode === 'playing' &&
      game.hover && game.hover.panel === panel) {
    drawLens(panel, t);
  }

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

  ctx.strokeStyle = 'rgba(255,226,174,0.35)';
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10);
  ctx.stroke();
}

/** Circular 2x lens over the hovered panel (panel coordinates). */
function drawLens(panel, t) {
  const { x: hx, y: hy } = game.hover;
  const radius = 84;
  const lctx = lensCanvas.getContext('2d');
  lctx.clearRect(0, 0, PANEL_W, PANEL_H);
  currentScene().paint(lctx, panel, t);
  const sx = clamp(hx - radius / 2, 0, PANEL_W - radius);
  const sy = clamp(hy - radius / 2, 0, PANEL_H - radius);
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(lensCanvas, sx, sy, radius, radius,
    hx - (hx - sx) * 2, hy - (hy - sy) * 2, radius * 2, radius * 2);
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 5;
  for (const index of game.found) {
    const d = currentScene().differences[index];
    ctx.beginPath();
    ctx.arc(hx + (d.x - hx) * 2, hy + (d.y - hy) * 2,
      Math.max(d.r * 0.92, 21) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3.5;
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(hx, hy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  fillCircle(ctx, hx, hy, 2.6, '#ffd166');
  ctx.restore();
}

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

function drawEffects() {
  game.mistakeMarks = game.mistakeMarks.filter((m) => game.sceneTime - m.at <= 0.8);
  game.sparkles = game.sparkles.filter((s) => game.sceneTime - s.at <= 0.85);
  game.floaters = game.floaters.filter((f) => game.sceneTime - f.at <= 1.2);
  if (game.hintRing && game.sceneTime > game.hintRing.until) game.hintRing = null;
}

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

/* Input */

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
  if ((key === 'enter' || key === ' ') &&
      document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  audioEnsure();
  if (key === 'm') { toggleSound(); return; }
  if (key === 'z') { toggleMagnifier(); return; }
  if (key === 'p' || key === 'escape') {
    if (game.mode === 'playing' || game.mode === 'paused') togglePause();
    return;
  }
  if (key === 'r' && (game.mode === 'playing' || game.mode === 'paused')) {
    restartScene();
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
});

/** Restart the current scene, refunding its points and tallies. */
function restartScene() {
  if (game.shotMode) { startRun(false, game.sceneIndex); return; }
  if (game.snap) Object.assign(game, game.snap);
  startScene(game.sceneIndex);
}

/** Magnifier lens on/off (Zoom button or Z). */
function toggleMagnifier() {
  game.magnifier = !game.magnifier;
  updateHud();
  setStatus(game.magnifier
    ? 'Magnifier on — the lens follows your mouse. Clicks still mark differences.'
    : 'Magnifier off.');
}

function toggleSound() {
  audioEnsure();
  audioSetMuted(!audioState.muted);
  els['btn-sound'].textContent = audioState.muted ? 'Sound: Off' : 'Sound: On';
  if (!audioState.muted) playClickSound();
}

/* Buttons */

function wireButtons() {
  // Mouse-clicked buttons drop focus; keyboard clicks keep it.
  document.addEventListener('click', (event) => {
    const button = event.target.closest && event.target.closest('button');
    if (button && event.detail > 0) button.blur();
  });
  const click = (id, fn) => els[id].addEventListener('click', () => {
    audioEnsure();
    audioStartAmbient();
    playClickSound();
    fn();
  });
  click('btn-hint', useHint);
  click('btn-zoom', toggleMagnifier);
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
    if (game.shotMode) startRun(true, next);
    else if (next === 0 && !game.playAll) startRun(false, 0);
    else startScene(next);
  });
  click('btn-level-menu', showTitle);
  click('btn-win-again', () => startRun(true, 0));
  click('btn-win-menu', showTitle);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'playing' && !game.shotMode) togglePause(true);
  });
}

/* Screenshot modes */

/** Deterministic screenshot states; seeded, never reads localStorage. */
function setupShotMode(shot) {
  game.shotMode = shot;
  game.frozenTime = 12.5;
  game.sceneTime = 12.5;
  game.difficulty = 'classic';
  game.stars = SCENES.map((scene, i) => [3, 2, 3, 2, 3, 2][i] || 0);
  game.best = {};
  SCENES.forEach((scene, i) => {
    game.best[bestKey(scene)] = [96, 121, 143, 108, 132, 117][i] || 120;
  });
  if (shot === 'title') {
    showTitle();
    return;
  }
  const midGame = {
    cover: { scene: 3, found: [0, 2, 4, 8], score: 4675, elapsed: 83,
      streak: 4, mistakes: 1, hover: { panel: 1, x: 502, y: 90 }, lens: true,
      status: '<strong>Found!</strong> The harbour sign\'s spelling changed. ' +
        '<strong>Combo ×3! 6 remain.</strong>' },
    scene2: { scene: 1, found: [1, 4, 6], score: 1840, elapsed: 64,
      streak: 2, mistakes: 1, hover: { panel: 0, x: 180, y: 330 },
      status: '<strong>Found!</strong> The windowsill flowers changed ' +
        'colour. <strong>7 remain.</strong>' },
    scene4: { scene: 3, found: [0, 3, 5, 8], score: 720, elapsed: 77,
      streak: 3, mistakes: 1, hover: { panel: 1, x: 260, y: 240 } },
    scene5: { scene: 4, found: [1, 2, 6, 9], score: 690, elapsed: 91,
      streak: 4, mistakes: 2, hover: { panel: 0, x: 380, y: 280 } },
    scene6: { scene: 5, found: [0, 4, 7, 8], score: 705, elapsed: 69,
      streak: 2, mistakes: 1, hover: { panel: 1, x: 300, y: 320 } },
  }[shot];
  if (midGame) {
    game.playAll = true;
    game.score = midGame.score;
    game.bestCombo = Math.max(1, 1 + Math.floor(midGame.streak / 2));
    startScene(Math.min(midGame.scene, SCENES.length - 1));
    for (const index of midGame.found) {
      game.found.add(index);
      game.foundAt.set(index, 4 + index);
    }
    game.elapsed = midGame.elapsed;
    game.streak = midGame.streak;
    game.mistakes = midGame.mistakes;
    game.hintsLeft = 2;
    game.hover = midGame.hover;
    game.magnifier = !!midGame.lens;
    buildProgressDots();
    updateHud();
    setStatus(midGame.status ||
      '<strong>Found!</strong> <strong>' + remainingCount() + ' remain.</strong>');
    return;
  }
  if (shot === 'win') {
    const rows = [
      { stars: 3, time: 96, accuracy: 91 }, { stars: 2, time: 121, accuracy: 83 },
      { stars: 3, time: 143, accuracy: 100 }, { stars: 2, time: 108, accuracy: 77 },
      { stars: 3, time: 132, accuracy: 91 }, { stars: 2, time: 117, accuracy: 83 },
    ];
    game.playAll = true;
    game.runStats = SCENES.map((scene, i) => rows[i] || rows[0]);
    game.stars = game.runStats.map((row) => row.stars);
    game.score = 9860;
    game.totalElapsed = game.runStats.reduce((sum, row) => sum + row.time, 0);
    game.totalFinds = 10 * SCENES.length;
    game.totalMistakes = 8;
    game.hintsUsed = 4;
    game.bestCombo = 4;
    game.sceneIndex = SCENES.length - 1;
    game.elapsed = 117;
    game.hintsLeft = 1;
    game.found = new Set(activeIndices());
    game.foundAt = new Map([...game.found].map((i) => [i, 3 + i * 0.4]));
    spawnConfetti(190, 'win-shot-confetti');
    for (const piece of game.confetti) piece.born = 10.6;
    buildProgressDots();
    showWin();
    updateHud();
  }
}

/* Main loop */

function frame(now) {
  const dt = Math.min((now - game.lastFrameAt) / 1000 || 0, 0.1);
  game.lastFrameAt = now;
  if (!game.shotMode) {
    if (game.mode !== 'paused') game.sceneTime += dt;
    if (game.mode === 'playing') {
      game.elapsed += dt;
      game.totalElapsed += dt;
      els['hud-time'].textContent = timeText();
      els['hud-time'].classList.toggle('warn',
        !!diff().countdown && diff().countdown - game.elapsed <= 30);
    }
    game.shake = Math.max(0, game.shake - dt * 2.6);
  }
  render();
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  canvas.width = STAGE_W * dpr;
  canvas.height = STAGE_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function init() {
  loadPrefs();
  fitCanvas();
  wireButtons();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot && ['cover', 'title', 'scene2', 'scene4', 'scene5', 'scene6', 'win']
    .includes(shot)) {
    setupShotMode(shot);
  } else {
    showTitle();
  }
  requestAnimationFrame(frame);
}

window.__twinLanterns = { game, markAt, useHint, startRun, startScene, SCENES };

init();
