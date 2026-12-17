// Lumi's Twin Lanterns — game state, input, rendering, shot modes.
'use strict';

const STAGE_W = 1240, STAGE_H = 520, FIND_POINTS = 100;
const PANEL_LEFT = { x: 16, y: 40 }, PANEL_RIGHT = { x: 632, y: 40 };
const PAR_SECONDS = [210, 210, 240, 210, 240, 240];
const DIFFICULTIES = {
  casual: { label: 'Casual', hints: 5, penalty: 10, hintCost: 50, mult: 1,
    subset: [0, 1, 3, 4, 6, 7, 9], blurb: '7 diffs · 5 hints · gentle' },
  classic: { label: 'Classic', hints: 3, penalty: 25, hintCost: 50, mult: 1,
    subset: null, blurb: '10 diffs · 3 hints' },
  expert: { label: 'Expert', hints: 1, penalty: 50, hintCost: 100, mult: 1.5,
    subset: null, countdown: 180, blurb: '10 diffs · 1 hint · 3:00 · ×1.5' },
};

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const lensCanvas = document.createElement('canvas');
lensCanvas.width = PANEL_W; lensCanvas.height = PANEL_H;

const freshVs = () => ({ score: [0, 0], finds: [0, 0], owner: [] });
const game = {
  mode: 'title', playMode: 'journey', blink: false, album: new Set(),
  rivalFound: 0, rivalTimer: 0, rivalNext: 12, raceWins: 0,
  sceneIndex: 0, playAll: true, found: new Set(), foundAt: new Map(),
  score: 0, scoreAtSceneStart: 0, elapsed: 0, totalElapsed: 0,
  mistakes: 0, totalMistakes: 0, totalFinds: 0, hintsLeft: 3, hintsUsed: 0,
  streak: 0, bestCombo: 1, lastCombo: 1, difficulty: 'classic', best: {},
  runStats: [], magnifier: false, sceneTime: 0, lastFrameAt: 0, shake: 0,
  mistakeMarks: [], hintRing: null, floaters: [], sparkles: [], confetti: [],
  hover: null, crosshair: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  cross2: { panel: 1, x: PANEL_W / 2, y: PANEL_H / 2, visible: false }, rings: [], vs: freshVs(),
  stars: [], shotMode: null, frozenTime: null, daily: false, dailySet: null,
  dailyDate: null, dailyDone: new Set(), badges: new Set(), a11y: {},
};
const PCOL = ['#ffb84d', '#ff7eb6']; const isVs = () => game.playMode === 'versus';

const els = {};
document.querySelectorAll('[id]').forEach((el) => { els[el.id] = el; });
const txt = (id, v) => { els[id].textContent = v; };
const html = (id, v) => { els[id].innerHTML = v; };
const show = (id) => els[id].classList.remove('hidden');

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
function currentScene() { return SCENES[game.sceneIndex]; }
function diff() { return DIFFICULTIES[isVs() ? 'classic' : game.difficulty]; }
function activeIndices(scene) {
  if (game.dailySet && (!scene || scene === currentScene())) return game.dailySet;
  const all = (scene || currentScene()).differences.map((d, i) => i);
  return diff().subset ? diff().subset.filter((i) => i < all.length) : all;
}
function remainingCount() { return activeIndices().length - game.found.size; }
function comboMult() { return Math.min(5, 1 + Math.floor(game.streak / 2)); }
function accuracyPct(finds, mistakes) {
  return finds + mistakes === 0 ? 100 : Math.round(100 * finds / (finds + mistakes));
}
function timeText() {
  return formatTime(diff().countdown
    ? Math.max(0, diff().countdown - game.elapsed) : game.elapsed);
}
function bestKey(scene) { return scene.id + ':' + game.difficulty; }
function setStatus(s) { html('status-line', s); }
const lsGet = (k) => localStorage.getItem('twin-lanterns-' + k);
const lsSet = (k, v) => localStorage.setItem('twin-lanterns-' + k, v);
/* Lifetime stats. */
const life = { f: 0, c: 0, t: 0, s: 0, v: 0 };
function saveLife() {
  if (!game.shotMode) try { lsSet('life', JSON.stringify(life)); } catch (e) {}
}
const bumpLife = (...ks) => {
  if (!game.shotMode) { ks.forEach((k) => life[k]++); saveLife(); }
};
function loadPrefs() {
  game.stars = SCENES.map(() => 0);
  try {
    const stored = (k) => { try { return JSON.parse(lsGet(k) || 'null'); }
      catch (err) { return null; } };
    const arr = (k) => { const v = stored(k);
      return Array.isArray(v) ? v : []; };
    const stars = arr('stars');
    game.stars = SCENES.map((scene, i) => clamp(stars[i] | 0, 0, 3));
    const best = stored('best') || {};
    game.best = {};
    if (best && typeof best === 'object') {
      for (const [k, v] of Object.entries(best)) {
        if (Number.isFinite(v) && v > 0 && v < 86400) game.best[k] = v;
      }
    }
    if (DIFFICULTIES[lsGet('difficulty')]) game.difficulty = lsGet('difficulty');
    if (['race', 'journey', 'versus'].includes(lsGet('mode'))) game.playMode = lsGet('mode');
    if (isVs()) game.difficulty = 'classic';
    game.badges = new Set(arr('badges').filter((id) =>
      BADGES.some((b) => b[0] === id)));
    game.dailyDone = new Set(arr('dailyDone').filter((d) =>
      /^\d{4}-\d{2}-\d{2}$/.test(d)));
    const savedLife = stored('life');
    if (savedLife) for (const k of 'fctsv') {
      if (Number.isFinite(savedLife[k]) && savedLife[k] >= 0) life[k] = savedLife[k];
    }
    const a11y = stored('a11y');
    game.a11y = {};
    if (a11y && typeof a11y === 'object') {
      for (const k of ['shape', 'contrast', 'big']) {
        if (a11y[k]) game.a11y[k] = true;
      }
    }
  } catch (err) { /* storage unavailable */ }
  game.album = albumLoad(); applyA11y();
}
function savePrefs() {
  if (game.shotMode) return;
  try {
    lsSet('stars', JSON.stringify(game.stars));
    lsSet('best', JSON.stringify(game.best));
    lsSet('difficulty', game.difficulty);
    lsSet('mode', game.playMode);
    for (const k of ['badges', 'dailyDone', 'a11y']) {
      lsSet(k, JSON.stringify(k === 'a11y' ? game[k] : [...game[k]]));
    }
    albumSave(game.album);
  } catch (err) { /* storage unavailable */ }
}
function starsMarkup(count, total) {
  return '★'.repeat(count) + (count < total
    ? `<span class="dim">${'★'.repeat(total - count)}</span>` : '');
}
const albumTotal = () =>
  SCENES.reduce((sum, scene) => sum + scene.differences.length, 0);
const albumText = () => `${albumCount(game.album)}/${albumTotal()}`;

/* Daily, badges, access */
const BADGES = [
  ['first', '1', 'First Find', 'find a difference'],
  ['clear', '★', 'Scene Clear', 'clear any scene'],
  ['nohint', '◇', 'Unaided', 'clear without a hint'],
  ['perfect', '◎', 'Perfect Eye', 'clear, no mistakes'],
  ['combo', '×5', 'Combo ×5', 'reach a ×5 combo'],
  ['race', '»', 'Nox Beaten', 'win a race scene'],
  ['album30', '30', 'Album 30', 'journal 30 differences'],
  ['album60', '60', 'Album Complete', 'journal all 60'],
  ['streak3', '3', 'Daily Devotee', '3-day daily streak'],
  ['expert', 'E', 'Expert Clear', 'clear on Expert']];
const A11Y = [['shape', '◆ Diamond markers'], ['contrast', 'High contrast'],
  ['big', 'Larger text']];
const pad2 = (n) => String(n).padStart(2, '0');
const dayStr = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayStr = () => game.dailyDate || dayStr(new Date());
function shiftDay(str, n) {
  const d = new Date(str + 'T12:00'); d.setDate(d.getDate() + n);
  return dayStr(d);
}
function dailyInfo(date) {
  const day = date || todayStr();
  const rng = makeRng(seedFromWord('daily-lantern-' + day));
  const scene = Math.floor(rng() * SCENES.length);
  const order = SCENES[scene].differences.map((d, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { date: day, scene, set: order.slice(0, 7) };
}
function dailyStreak() {
  let n = 0;
  const off = game.dailyDone.has(todayStr()) ? 0 : -1;
  while (game.dailyDone.has(shiftDay(todayStr(), off - n))) n++;
  return n;
}
function startDaily() { const i = dailyInfo(); startRun(false, i.scene, i.set); }
let toastTimer = 0; const toastQueue = [];
function award(id) {
  const badge = BADGES.find((b) => b[0] === id);
  if (!badge || game.shotMode || game.badges.has(id)) return;
  game.badges.add(id); savePrefs(); toastQueue.push(badge); showToast();
}
function showToast() {
  if (toastTimer || !toastQueue.length) return;
  const [, icon, name, desc] = toastQueue.shift();
  txt('toast', `Badge unlocked ${icon} ${name} — ${desc}`);
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show'); toastTimer = 0; showToast();
  }, 3200);
}
function applyA11y() {
  document.body.className =
    [game.a11y.contrast && 'hc', game.a11y.big && 'big'].filter(Boolean).join(' ');
}
function renderExtras() {
  const info = dailyInfo(), done = game.dailyDone.has(info.date);
  html('btn-daily', `◆ Daily Lantern · ${SCENES[info.scene].name}` +
    `<small>${done ? 'Lit today ✓' : '7 changes today'} · streak ${dailyStreak()}</small>`);
  html('daily-dots', [-6, -5, -4, -3, -2, -1, 0].map((n) => {
    const day = shiftDay(info.date, n);
    return `<span class="ddot${game.dailyDone.has(day) ? ' on' : ''}" title="${day}"></span>`;
  }).join(''));
  html('badges',
    `<span class="extras-label">Badges ${game.badges.size}/${BADGES.length}</span>` +
    BADGES.map(([id, icon, name, desc]) => {
      const on = game.badges.has(id);
      const label = `${name} — ${desc}${on ? '' : ' (locked)'}`;
      return `<span class="badge${on ? ' on' : ''}" role="img" title="${label}"` +
        ` aria-label="${label}"><i>${icon}</i></span>`;
    }).join(''));
  html('a11y', '<span class="extras-label">Access</span>');
  for (const [key, label] of A11Y) {
    const button = document.createElement('button');
    button.className = 'a11y-btn' + (game.a11y[key] ? ' selected' : '');
    button.textContent = label;
    button.setAttribute('aria-pressed', String(!!game.a11y[key]));
    button.addEventListener('click', () => {
      game.a11y[key] = !game.a11y[key];
      applyA11y(); savePrefs(); renderExtras();
    });
    els.a11y.appendChild(button);
  }
}
function updateRaceBar() {
  const total = activeIndices().length;
  const visible = game.playMode === 'race' && game.mode !== 'title';
  els['race-bar-wrap'].classList.toggle('hidden', !visible);
  els['rival-fill'].style.width =
    (total ? 100 * game.rivalFound / total : 0) + '%';
  txt('rival-count', `${RIVAL_NAME} ${game.rivalFound}/${total}`);
}
function buildPills(id, items, current, cls, onPick) {
  html(id, '');
  for (const [key, label, blurb] of items) {
    const button = document.createElement('button');
    button.className = cls + (key === current ? ' selected' : '');
    button.setAttribute('aria-pressed', String(key === current));
    button.innerHTML = `${label}<small>${blurb}</small>`;
    button.addEventListener('click', () => {
      audioEnsure(); playClickSound(); onPick(key);
    });
    els[id].appendChild(button);
  }
}
const playAllLabel = () => isVs() ? 'Versus — most finds wins'
  : game.playMode === 'race' ? `Race ${RIVAL_NAME} through ${SCENES.length} scenes`
    : `Begin ${GUIDE_NAME}'s journey`;
function buildModeSelect() {
  buildPills('mode-select', [['journey', 'Journey', 'story with ' + GUIDE_NAME],
    ['race', 'Race ' + RIVAL_NAME, 'rival finds too'], ['versus', 'Versus 2P', 'P1 vs P2']],
    game.playMode, 'mode-btn', (key) => {
      game.playMode = key;
      if (isVs()) { game.difficulty = 'classic'; buildDifficultySelect(); }
      savePrefs(); buildModeSelect(); buildLevelSelect(); updateHud(); txt('btn-play-all', playAllLabel());
    });
}
function openHow() {
  txt('life-stats', `Lifetime: ${life.f} found · ` +
    `${accuracyPct(life.f, Math.max(0, life.c - life.f))}% accuracy ` +
    `(${life.c} clicks) · ${formatTime(life.t)} played · ` +
    `${life.s} scenes · ${life.v} versus wins`);
  show('overlay-how');
}
function closeHow() { els['overlay-how'].classList.add('hidden'); try { lsSet('seen-how', '1'); } catch (err) {} }
function openAlbum() { renderAlbum(game.album, SCENES); show('overlay-album'); }
function closeAlbum() { els['overlay-album'].classList.add('hidden'); }
function toggleBlink() {
  if (game.mode !== 'playing' && game.mode !== 'paused') return;
  game.blink = !game.blink;
  setStatus(game.blink
    ? '<strong>Blink Compare on.</strong> The original ghosts over its twin.'
    : 'Blink Compare off.');
  updateHud();
}
function loseRace() {
  game.mode = 'lose'; game.blink = false;
  txt('lose-text', `${RIVAL_NAME} found all ${activeIndices().length} first; ` +
    `you ringed ${game.found.size}. Blink, breathe, race again.`);
  hideOverlays(); show('overlay-lose');
  setStatus(`<strong>${RIVAL_NAME} wins.</strong> Retry to take it back.`);
  updateHud();
}

function startScene(index) {
  Object.assign(game, { sceneIndex: index, found: new Set(),
    foundAt: new Map(), elapsed: 0, mistakes: 0, hintsLeft: diff().hints,
    streak: 0, lastCombo: 1, shake: 0, mistakeMarks: [], hintRing: null,
    floaters: [], sparkles: [], confetti: [], rings: [], hover: null,
    magnifier: false, blink: false, rivalFound: 0, rivalTimer: 0,
    rivalNext: raceInterval(game.difficulty, index), scoreAtSceneStart: game.score, vs: freshVs() });
  game.crosshair.visible = game.cross2.visible = isVs();
  game.snap = { score: game.score, totalElapsed: game.totalElapsed,
    totalFinds: game.totalFinds, totalMistakes: game.totalMistakes,
    hintsUsed: game.hintsUsed, bestCombo: game.bestCombo,
    raceWins: game.raceWins };
  game.mode = 'playing';
  hideOverlays(); buildProgressDots(); updateHud();
  setStatus(`<strong>${GUIDE_NAME}:</strong> ${storyLine(index, 'intro')}` +
    (game.daily ? ' <strong>Daily Lantern — 7 changes.</strong>'
      : game.playMode === 'race'
        ? ` <strong>${RIVAL_NAME} is hunting too.</strong>` : ''));
  canvas.focus({ preventScroll: true });
}

function startRun(playAll, fromScene, dailySet) {
  if (game.shotMode) {
    game.shotMode = null; game.frozenTime = null; game.dailyDate = null;
    els.hud.style.visibility = els.controls.style.visibility = '';
    loadPrefs();
  }
  Object.assign(game, { playAll, score: 0, totalElapsed: 0, totalMistakes: 0,
    totalFinds: 0, hintsUsed: 0, bestCombo: 1, raceWins: 0, blink: false,
    runStats: [], daily: !!dailySet, dailySet: dailySet || null });
  startScene(fromScene || 0);
}

function showTitle() {
  Object.assign(game, { mode: 'title', sceneIndex: 0, found: new Set(),
    foundAt: new Map(), hintRing: null, mistakeMarks: [], score: 0,
    elapsed: 0, mistakes: 0, streak: 0, hintsLeft: diff().hints,
    magnifier: false, blink: false, rivalFound: 0, hover: null,
    daily: false, dailySet: null });
  txt('title-subtitle',
    `Help ${GUIDE_NAME} relight six twin lanterns, one picture at a time`);
  txt('story-text',
    `${GUIDE_NAME}: “Every twin lantern is hiding changes. Walk with me.”`);
  txt('btn-play-all', playAllLabel());
  txt('btn-album', `Difference Album · ${albumText()}`);
  buildDifficultySelect(); buildModeSelect(); renderExtras(); buildLevelSelect();
  const chapter = game.stars.findIndex((s) => s < 3);
  renderJourney(game.stars, chapter < 0 ? SCENES.length - 1 : chapter);
  hideOverlays(); show('overlay-title');
  buildProgressDots(); updateHud();
  setStatus(`<strong>${GUIDE_NAME}:</strong> Blink with B, race ${RIVAL_NAME}, ` +
    'journal every find.');
}

function hideOverlays() {
  document.querySelectorAll('.overlay')
    .forEach((el) => el.classList.add('hidden'));
}

function buildDifficultySelect() {
  buildPills('difficulty-select',
    Object.entries(DIFFICULTIES).map(([k, r]) => [k, r.label, r.blurb]),
    game.difficulty, 'diff-btn', (key) => {
      if (isVs()) return; // Versus always plays Classic rules
      game.difficulty = key; game.hintsLeft = diff().hints;
      savePrefs(); buildDifficultySelect(); buildLevelSelect(); updateHud();
    });
}
function buildLevelSelect() {
  html('level-select', '');
  SCENES.forEach((scene, i) => {
    const button = document.createElement('button');
    button.className = 'level-card';
    const preview = document.createElement('canvas');
    preview.width = 148; preview.height = 111;
    const pctx = preview.getContext('2d');
    pctx.scale(148 / PANEL_W, 111 / PANEL_H);
    scene.paint(pctx, 0, 2.5);
    const best = game.best[bestKey(scene)];
    const info = document.createElement('span');
    info.innerHTML =
      `<span class="level-num">Chapter ${i + 1} · ${activeIndices(scene).length} diffs</span>` +
      `<span class="level-name">${scene.name}</span>` +
      `<span class="level-tag">${scene.tagline}</span>` +
      `<span class="level-stars">${starsMarkup(game.stars[i] || 0, 3)}</span>` +
      `<span class="level-meta">Best ${best != null ? formatTime(best) : '—'} · ${diff().label}</span>`;
    button.append(preview, info);
    button.addEventListener('click', () => {
      audioEnsure(); audioStartAmbient(); playClickSound(); startRun(false, i);
    });
    els['level-select'].appendChild(button);
  });
}
function updateTimeHud() {
  txt('hud-time', timeText());
  els['hud-time'].classList.toggle('warn',
    !!diff().countdown && diff().countdown - game.elapsed <= 30);
}
function buildProgressDots() {
  html('progress-dots', activeIndices().map((i) =>
    `<span class="dot${game.found.has(i) ? ' found' : ''}"></span>`).join(''));
}
function updateHud() {
  txt('hud-scene-label', `Scene ${game.sceneIndex + 1} · ${diff().label}` +
    (game.daily ? ' · Daily' : game.playMode === 'race' ? ' · Race' : isVs() ? ' · Versus' : ''));
  txt('hud-scene-name', currentScene().name);
  txt('hud-found', `${game.found.size} of ${activeIndices().length} found` +
    ` · ${remainingCount()} remain`);
  txt('hud-score', game.score);
  const vsHud = isVs() && game.mode !== 'title';
  txt('hud-score-label', vsHud ? 'P1 WASD+F' : 'Score');
  txt('hud-combo-label', vsHud ? 'P2 Arrows+Enter' : 'Combo');
  els['hud-score-chip'].classList.toggle('hud-p1', vsHud);
  els['hud-combo-chip'].classList.toggle('hud-p2', vsHud);
  txt('hud-time-label', diff().countdown ? 'Bonus time' : 'Time');
  updateTimeHud();
  const combo = comboMult();
  txt('hud-combo', '×' + combo);
  if (vsHud) {
    txt('hud-score', `${game.vs.score[0]} · ${game.vs.finds[0]}`);
    txt('hud-combo', `${game.vs.score[1]} · ${game.vs.finds[1]}`);
  }
  if (combo > game.lastCombo && !game.shotMode) {
    const chip = els['hud-combo-chip'];
    chip.classList.remove('pulse'); void chip.offsetWidth;
    chip.classList.add('pulse');
  }
  game.lastCombo = combo;
  txt('hud-accuracy', accuracyPct(game.found.size, game.mistakes) + '%');
  txt('hud-hints',
    '●'.repeat(game.hintsLeft) + '○'.repeat(Math.max(0, diff().hints - game.hintsLeft)));
  els['btn-hint'].disabled = game.mode !== 'playing' || game.hintsLeft <= 0;
  for (const [id, on] of [['btn-blink', game.blink], ['btn-zoom', game.magnifier]]) {
    els[id].classList.toggle('primary', on);
    els[id].setAttribute('aria-pressed', String(on));
  }
  els['btn-blink'].disabled = game.mode !== 'playing' && game.mode !== 'paused';
  txt('btn-pause', game.mode === 'paused' ? 'Resume' : 'Pause');
  updateRaceBar();
}

function markAt(panel, x, y, player = 0) {
  if (game.mode !== 'playing') return;
  const diffs = currentScene().differences;
  const active = activeIndices();
  let best = -1, bestDist = Infinity;
  for (const i of active) {
    if (game.found.has(i)) continue;
    const dist = Math.hypot(diffs[i].x - x, diffs[i].y - y);
    if (dist <= Math.max(diffs[i].r, 32) && dist < bestDist) {
      best = i; bestDist = dist;
    }
  }

  if (best >= 0) {
    game.found.add(best); game.foundAt.set(best, game.sceneTime);
    if (isVs()) { game.vs.owner[best] = player; game.vs.finds[player] += 1; }
    const combo = comboMult();
    if (!isVs()) game.streak += 1;
    game.totalFinds += 1; bumpLife('f', 'c');
    const journaled = !game.shotMode &&
      albumRecord(game.album, currentScene().id, best);
    if (journaled) savePrefs();
    award('first');
    if (comboMult() >= 5) award('combo');
    if (albumCount(game.album) >= 30) award('album30');
    if (albumCount(game.album) >= 60) award('album60');
    game.bestCombo = Math.max(game.bestCombo, comboMult());
    const points = isVs() ? FIND_POINTS : Math.round(FIND_POINTS * combo * diff().mult);
    if (isVs()) game.vs.score[player] += points; else game.score += points;
    playFindSound(game.streak);
    spawnSparkles(panel, diffs[best].x, diffs[best].y);
    const col = isVs() ? PCOL[player] : '#ffd166';
    for (const p of [0, 1]) game.rings.push({ panel: p, x: diffs[best].x, y: diffs[best].y, at: game.sceneTime, colour: col });
    game.floaters.push({ panel, x: diffs[best].x, y: diffs[best].y - diffs[best].r - 6,
      text: (isVs() ? `P${player + 1} +` : '+') + points, at: game.sceneTime, colour: col });
    buildProgressDots();
    if (remainingCount() === 0) completeScene();
    else if (isVs()) setStatus(`<strong>P${player + 1} found!</strong> ${diffs[best].label} · ` +
      `<strong>P1 ${game.vs.finds[0]}–P2 ${game.vs.finds[1]}</strong> · ${remainingCount()} left.`);
    else setStatus(`<strong>Found!</strong> ${diffs[best].label}` +
      (combo > 1 ? ` <strong>Combo ×${combo}!</strong>` : '') +
      (journaled ? ` Album ${albumText()}.` : '') +
      ` <strong>${remainingCount()} remain.</strong>`);
  } else {
    const near = (d) => Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 32);
    if (diffs.some((d, i) => game.found.has(i) && near(d))) {
      setStatus(`That one is already ringed — <strong>${remainingCount()} remain.</strong>`);
      return;
    }
    if (diffs.some((d, i) => !active.includes(i) && near(d))) {
      setStatus(`Sharp eye — not counted on ${diff().label}. ` +
        `<strong>${remainingCount()} remain.</strong>`);
      return;
    }
    game.mistakes += 1; game.totalMistakes += 1; game.streak = 0; bumpLife('c');
    if (isVs()) {
      game.vs.score[player] = Math.max(0, game.vs.score[player] - diff().penalty);
    } else game.score = Math.max(0, game.score - diff().penalty);
    game.shake = 1;
    game.mistakeMarks.push({ panel, x, y, at: game.sceneTime });
    game.floaters.push({ panel, x, y: y - 18, text: (isVs() ? `P${player + 1} −` : '−') + diff().penalty,
      at: game.sceneTime, colour: isVs() ? PCOL[player] : '#ff9d9d' });
    playMistakeSound();
    setStatus(`${isVs() ? `P${player + 1}: not` : 'Not'} there. <strong>−${diff().penalty} points.</strong>`);
  }
  updateHud();
}

function useHint() {
  if (game.mode !== 'playing' || game.hintsLeft <= 0) return;
  const unfound = activeIndices().filter((i) => !game.found.has(i));
  if (unfound.length === 0) return;
  const rng = makeRng((Date.now() % 100000) + game.found.size * 131);
  const pick = unfound[Math.floor(rng() * unfound.length)];
  game.hintsLeft -= 1; game.hintsUsed += 1;
  if (!isVs()) game.score = Math.max(0, game.score - diff().hintCost);
  game.hintRing = { index: pick, until: game.sceneTime + 2.4 };
  playHintSound();
  setStatus(isVs() ? 'Shared hint — a lantern glows…' : `A lantern glows… <strong>−${diff().hintCost} points.</strong>`);
  updateHud();
}

function showWin() {
  game.mode = 'win';
  const totalStars = SCENES.reduce((sum, scene, i) =>
    sum + ((game.runStats[i] || {}).stars ?? game.stars[i] ?? 0), 0);
  txt('win-subtitle',
    `You found every difference in all ${SCENES.length} scenes on ${diff().label}` +
    (game.playMode === 'race'
      ? ` and outran ${RIVAL_NAME} in ${game.raceWins}/${SCENES.length} scenes.` : '.'));
  txt('win-story', `${GUIDE_NAME}: “The last twin lantern is lit. ` +
    `Album ${albumText()} — every change has a name.”`);
  html('win-stars', starsMarkup(totalStars, 3 * SCENES.length) +
    ` <span class="of">${totalStars}/${3 * SCENES.length}</span>`);
  html('win-breakdown', SCENES.map((scene, i) => {
    const row = game.runStats[i] ||
      { stars: game.stars[i] || 0, time: 0, accuracy: 100 };
    return `<div class="win-row"><span>${i + 1}. ${scene.name}</span>` +
      `<span class="wr-stars">${starsMarkup(row.stars, 3)}</span>` +
      `<span>${formatTime(row.time)}</span><span>${row.accuracy}% accurate</span></div>`;
  }).join(''));
  for (const [id, value] of [
    ['win-stat-score', game.score], ['win-stat-time', formatTime(game.totalElapsed)],
    ['win-stat-accuracy', accuracyPct(game.totalFinds, game.totalMistakes) + '%'],
    ['win-stat-combo', '×' + game.bestCombo],
    ['win-stat-difficulty', diff().label], ['win-stat-hints', game.hintsUsed],
  ]) txt(id, value);
  game.winStars = totalStars; txt('btn-share', 'Share result');
  els['btn-share'].classList.toggle('hidden', !!game.shotMode);
  hideOverlays(); show('overlay-win');
  setStatus(`<strong>${GUIDE_NAME}:</strong> Journey complete — album ${albumText()}.`);
}

async function shareResult() {
  const text = `Lumi's Twin Lanterns — all six lanterns lit! Score ` +
    `${game.score} · ${game.winStars || 0}/${3 * SCENES.length} stars · ` +
    `${accuracyPct(game.totalFinds, game.totalMistakes)}% accuracy · ` +
    `${formatTime(game.totalElapsed)} · Album ${albumText()}.`;
  try { await navigator.clipboard.writeText(text); } catch (err) {
    const area = document.createElement('textarea');
    area.value = text; document.body.appendChild(area); area.select();
    try { document.execCommand('copy'); } catch (e) {}
    area.remove();
  }
  txt('btn-share', 'Copied!');
  setTimeout(() => txt('btn-share', 'Share result'), 2000);
}
function finishVersus() {
  const [a, b] = game.vs.finds, [sa, sb] = game.vs.score;
  const w = a !== b ? (a > b ? 0 : 1) : sa !== sb ? (sa > sb ? 0 : 1) : -1;
  if (w >= 0) bumpLife('v');
  if (game.daily) { game.dailyDone.add(todayStr()); savePrefs();
    if (dailyStreak() >= 3) award('streak3'); }
  game.mode = 'levelDone'; spawnConfetti(160); playLevelCompleteSound();
  txt('vs-title', w < 0 ? 'A perfect draw!' : `Player ${w + 1} wins ${a}–${b}!`);
  txt('vs-detail', `P1 ${a} finds · ${sa} pts — P2 ${b} finds · ${sb} pts · ${formatTime(game.elapsed)}`);
  hideOverlays(); show('overlay-vs'); updateHud();
  setStatus(w < 0 ? '<strong>Draw!</strong> Rematch?' : `<strong>Player ${w + 1} wins!</strong> Rematch?`);
}
function completeScene() {
  bumpLife('s');
  if (isVs()) { finishVersus(); return; }
  const par = diff().countdown || PAR_SECONDS[game.sceneIndex] || 210;
  let bonus = Math.max(0, Math.round((par - game.elapsed) * 3));
  if (game.playMode === 'race') {
    bonus += Math.max(0, activeIndices().length - game.rivalFound) * 75;
    game.raceWins += 1;
  }
  game.score += bonus;
  const stars = game.mistakes <= 2 && game.elapsed <= par ? 3
    : game.mistakes <= 5 && game.elapsed <= par * 1.8 ? 2 : 1;
  game.stars[game.sceneIndex] =
    Math.max(game.stars[game.sceneIndex] || 0, stars);
  const key = bestKey(currentScene());
  const previousBest = game.best[key];
  const newBest = previousBest == null || game.elapsed < previousBest;
  if (newBest) game.best[key] = Math.round(game.elapsed);
  if (game.daily) game.dailyDone.add(todayStr());
  savePrefs(); award('clear');
  if (game.hintsLeft >= diff().hints) award('nohint');
  if (!game.mistakes) award('perfect');
  if (game.playMode === 'race') award('race');
  if (game.difficulty === 'expert') award('expert');
  if (game.daily && dailyStreak() >= 3) award('streak3');
  game.runStats[game.sceneIndex] = { stars, time: game.elapsed,
    accuracy: accuracyPct(game.found.size, game.mistakes) };
  spawnConfetti(150);
  const isLast = game.sceneIndex === SCENES.length - 1;
  if (isLast && game.playAll) {
    playWinSound(); spawnConfetti(220); showWin();
  } else {
    game.mode = 'levelDone'; playLevelCompleteSound();
    txt('level-done-title', game.daily
      ? `Daily Lantern lit! Streak ${dailyStreak()}`
      : `${currentScene().name} — lantern lit!`);
    txt('level-story', `${GUIDE_NAME}: “${storyLine(game.sceneIndex, 'outro')}”` +
      (game.playMode === 'race'
        ? ` You beat ${RIVAL_NAME} ${activeIndices().length}–${game.rivalFound}.` : ''));
    html('level-stars', starsMarkup(stars, 3));
    for (const [id, value] of [
      ['level-stat-time', formatTime(game.elapsed)],
      ['level-stat-accuracy', accuracyPct(game.found.size, game.mistakes) + '%'],
      ['level-stat-mistakes', game.mistakes], ['level-stat-bonus', '+' + bonus],
      ['level-stat-score', game.score],
      ['level-stat-best', formatTime(game.best[key]) + (newBest ? ' · New best!' : '')],
    ]) txt(id, value);
    txt('btn-next-level', game.daily ? 'Back to title'
      : isLast ? 'Walk it again' : `Follow ${GUIDE_NAME} →`);
    hideOverlays(); show('overlay-level');
    setStatus(`<strong>Lantern lit!</strong> ${storyLine(game.sceneIndex, 'outro')}`);
  }
  updateHud();
}

function togglePause(force) {
  if (game.mode === 'playing') {
    game.mode = 'paused'; hideOverlays(); show('overlay-pause');
  } else if (game.mode === 'paused' && !force) {
    game.mode = 'playing'; hideOverlays();
    canvas.focus({ preventScroll: true });
  } else return;
  updateHud();
}

function spawnSparkles(panel, x, y) {
  const rng = makeRng(seedFromWord(`sparkle${game.found.size}x${Math.round(x)}`));
  for (let i = 0; i < 22; i++) {
    const angle = rng() * Math.PI * 2, speed = randRange(rng, 26, 110);
    game.sparkles.push({ panel, x, y, vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 34, at: game.sceneTime,
      colour: randPick(rng, ['#ffd166', '#ffb84d', '#fff3d0', '#ff8fa3']) });
  }
}
function spawnConfetti(count, seedWord) {
  const rng = makeRng(seedWord ? seedFromWord(seedWord) : (Date.now() % 1000000));
  const colours = ['#ffb84d', '#ff8fa3', '#3fb8a6', '#ffd166', '#9b6dd6', '#f7ead0'];
  for (let i = 0; i < count; i++) game.confetti.push({
    x: rng() * STAGE_W, y: -24 - rng() * 190, vx: randRange(rng, -26, 26),
    vy: randRange(rng, 62, 148), rot: rng() * Math.PI * 2,
    vr: randRange(rng, -5, 5), w: randRange(rng, 6, 11),
    colour: colours[i % colours.length], born: game.sceneTime });
}
function panelOrigin(panel) { return panel === 0 ? PANEL_LEFT : PANEL_RIGHT; }
function render() {
  const t = game.frozenTime !== null ? game.frozenTime : game.sceneTime;
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = vGrad(ctx, 0, STAGE_H, [[0, '#221d52'], [0.55, '#1a1642'], [1, '#130f33']]);
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  glowWash(ctx, STAGE_W / 2, 250, 560, '#ffb84d', 0.13);
  scatterPoints(seedFromWord('stage-stars'), 70,
    { x: 6, y: 4, w: STAGE_W - 12, h: STAGE_H - 8 }, 46)
    .forEach((star, i) => {
      ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1));
      fillCircle(ctx, star.x, star.y, 1.3, '#ffeec2');
    });
  ctx.globalAlpha = 1;
  const shakeX = game.shake > 0.01 ? Math.sin(game.sceneTime * 66) * 5 * game.shake : 0;
  drawPanelLabel(PANEL_LEFT, 'ORIGINAL');
  drawPanelLabel(PANEL_RIGHT, game.blink
    ? '◐ BLINK COMPARE — ORIGINAL GHOST' : 'THE TWIN — SPOT THE CHANGES');
  drawPanel(0, shakeX, t); drawPanel(1, shakeX, t);
  drawPaperLantern(ctx, STAGE_W / 2, 238, 15, '#ffb84d', '#d97e26', Math.sin(t * 1.2) * 0.05);
  drawGuide(ctx, STAGE_W / 2, 292, 46, game.mode === 'win' ? 'happy' : 'calm');
  drawEffects(t); drawConfetti(t);
  if (game.mode === 'paused') {
    ctx.fillStyle = '#0c0a2473';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}
function drawPanelLabel(origin, text) {
  ctx.font = '700 13px system-ui,sans-serif';
  const w = ctx.measureText(text).width + 30, x = origin.x + PANEL_W / 2 - w / 2;
  fillRoundRect(ctx, x, 6, w, 26, 13, '#ffd69624');
  ctx.strokeStyle = '#ffd69673'; ctx.lineWidth = 1.4;
  roundRectPath(ctx, x, 6, w, 26, 13); ctx.stroke();
  ctx.fillStyle = '#ffe2ae'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, origin.x + PANEL_W / 2, 20);
}
function drawPanel(panel, shakeX, t) {
  const origin = panelOrigin(panel), x = origin.x + shakeX, y = origin.y;
  ctx.save();
  ctx.shadowColor = '#0009'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  fillRoundRect(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16, '#4a3626');
  ctx.restore();
  const frameGrad = vGrad(ctx, y - 7, y + PANEL_H + 7,
    [[0, '#8a5f36'], [0.5, '#6e4525'], [1, '#54341c']]);
  fillRoundRect(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16, frameGrad);
  ctx.strokeStyle = '#ffd69680'; ctx.lineWidth = 1.6;
  roundRectPath(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16); ctx.stroke();
  ctx.save(); roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10); ctx.clip();
  ctx.translate(x, y); currentScene().paint(ctx, panel, t);
  if (panel === 1 && game.blink) {
    ctx.save();
    ctx.globalAlpha = blinkAlpha(t);
    currentScene().paint(ctx, 0, t); ctx.restore();
    ctx.save();
    fillRoundRect(ctx, 221, 12, 150, 30, 15, '#141034d1');
    ctx.strokeStyle = '#7fe8dc'; ctx.lineWidth = 1.6;
    roundRectPath(ctx, 221, 12, 150, 30, 15); ctx.stroke();
    ctx.fillStyle = '#b8fff4';
    ctx.font = '800 14px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('◐ BLINK COMPARE', 296, 28); ctx.restore();
  }
  if (game.hintRing && game.sceneTime <= game.hintRing.until) {
    const diff = currentScene().differences[game.hintRing.index];
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);
    const fade = clamp((game.hintRing.until - game.sceneTime) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade * (0.55 + 0.45 * pulse);
    ctx.strokeStyle = '#7fe8dc'; ctx.lineWidth = 4;
    ctx.shadowColor = '#3fb8a6'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(diff.x, diff.y, diff.r + 12 + pulse * 7, 0, Math.PI * 2);
    ctx.stroke();
    if (game.a11y.shape) diamond(diff.x, diff.y, diff.r + 22 + pulse * 7, '#ffffff', 3.4);
    ctx.restore();
  }
  for (const index of game.found)
    drawFoundMarker(currentScene().differences[index], t);

  for (const mark of game.mistakeMarks) {
    if (mark.panel !== panel) continue;
    const age = game.sceneTime - mark.at;
    if (age > 0.75) continue;
    ctx.save(); ctx.globalAlpha = 1 - age / 0.75;
    ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.shadowColor = '#ff5050cc'; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(mark.x - 13, mark.y - 13); ctx.lineTo(mark.x + 13, mark.y + 13);
    ctx.moveTo(mark.x + 13, mark.y - 13); ctx.lineTo(mark.x - 13, mark.y + 13);
    ctx.stroke(); ctx.restore();
  }
  for (const spark of game.sparkles) {
    if (spark.panel !== panel) continue;
    const age = game.sceneTime - spark.at;
    if (age > 0.8) continue;
    drawSparkle(ctx, spark.x + spark.vx * age,
      spark.y + spark.vy * age + 130 * age * age,
      6.5 * (1 - age / 0.8) + 1.5, spark.colour, 1 - age / 0.8);
  }
  for (const ring of game.rings) {
    if (ring.panel !== panel) continue;
    const age = game.sceneTime - ring.at; if (age > 0.55) continue;
    ctx.save(); ctx.globalAlpha = 1 - age / 0.55; ctx.strokeStyle = ring.colour; ctx.lineWidth = 4 - age * 6;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, 10 + age * 95, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  for (const floater of game.floaters) {
    if (floater.panel !== panel) continue;
    const age = game.sceneTime - floater.at;
    if (age > 1.15) continue;
    ctx.save(); ctx.globalAlpha = 1 - Math.max(0, age - 0.55) / 0.6;
    ctx.font = '800 21px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = '#1e1432bf';
    const fy = floater.y - age * 34;
    ctx.strokeText(floater.text, floater.x, fy);
    ctx.fillStyle = floater.colour; ctx.fillText(floater.text, floater.x, fy);
    ctx.restore();
  }

  if (game.magnifier && game.mode === 'playing' &&
      game.hover && game.hover.panel === panel) drawLens(panel, t);
  if (game.mode === 'playing' && game.hover && game.hover.panel === panel)
    drawReticle(game.hover.x, game.hover.y, 17, '#fff3d0d9', 2);
  if (game.mode === 'playing' && game.crosshair.visible && game.crosshair.panel === panel)
    drawReticle(game.crosshair.x, game.crosshair.y, 19, isVs() ? PCOL[0] : '#7fe8dc', 2.6);
  if (isVs() && game.mode === 'playing' && game.cross2.visible && game.cross2.panel === panel)
    drawReticle(game.cross2.x, game.cross2.y, 19, PCOL[1], 2.6);
  ctx.restore();
  ctx.strokeStyle = '#ffe2ae59'; ctx.lineWidth = 1.6;
  roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10); ctx.stroke();
}
function drawReticle(x, y, r, colour, width) {
  ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = width;
  ctx.shadowColor = colour; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]])
    strokeLine(ctx, x + dx * (r + 2), y + dy * (r + 2),
      x + dx * (r + 9), y + dy * (r + 9), width, colour);
  fillCircle(ctx, x, y, 2.6, colour); ctx.restore();
}

const blinkAlpha = (t) => 0.18 + 0.62 * (0.5 + 0.5 * Math.sin(t * 4.2));
const markerR = (d) => Math.max(d.r * 0.92, 21);

function drawLens(panel, t) { // 2x lens over the hovered panel
  const { x: hx, y: hy } = game.hover, radius = 84;
  const lctx = lensCanvas.getContext('2d');
  lctx.clearRect(0, 0, PANEL_W, PANEL_H);
  currentScene().paint(lctx, panel, t);
  if (panel === 1 && game.blink) {
    lctx.save();
    lctx.globalAlpha = blinkAlpha(t);
    currentScene().paint(lctx, 0, t); lctx.restore();
  }
  const sx = clamp(hx - radius / 2, 0, PANEL_W - radius);
  const sy = clamp(hy - radius / 2, 0, PANEL_H - radius);
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(lensCanvas, sx, sy, radius, radius,
    hx - (hx - sx) * 2, hy - (hy - sy) * 2, radius * 2, radius * 2);
  ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 5;
  for (const index of game.found) {
    const d = currentScene().differences[index];
    const mx = hx + (d.x - hx) * 2, my = hy + (d.y - hy) * 2;
    const mr = markerR(d) * 2;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.stroke();
    if (game.a11y.shape) diamond(mx, my, mr + 12, '#ffffff', 4);
  }
  ctx.restore(); ctx.save();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
  ctx.shadowColor = '#000a'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(hx, hy, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  fillCircle(ctx, hx, hy, 2.6, '#ffd166'); ctx.restore();
}

function drawFoundMarker(diff, t) {
  const index = currentScene().differences.indexOf(diff);
  const foundAt = game.foundAt.get(index) || 0;
  const main = isVs() && game.vs.owner[index] !== undefined ? PCOL[game.vs.owner[index]] : '#ffb84d';
  const age = game.sceneTime - foundAt;
  const pop = age < 0.45 ? easeOutBack(clamp(age / 0.45, 0, 1)) : 1;
  const breathe = 1 + Math.sin(t * 2.4 + diff.x * 0.02) * 0.02;
  const radius = markerR(diff) * pop * breathe;
  ctx.save();
  const ring = (r, w, colour) => {
    ctx.strokeStyle = colour; ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2); ctx.stroke();
  };
  ring(radius + 2, 8, '#2b1a08c7');
  ctx.shadowColor = main; ctx.shadowBlur = 14;
  ring(radius, 4.6, main);
  ctx.shadowBlur = 0;
  ring(Math.max(radius - 6, 8), 2.1, '#fff6e5f2');
  if (game.a11y.shape) diamond(diff.x, diff.y, radius + 9, '#ffffff', 3.4);
  ctx.restore();
}
function diamond(x, y, r, colour, w) {
  ctx.strokeStyle = colour; ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
  ctx.closePath(); ctx.stroke();
}

function drawEffects() {
  for (const [k, life] of [['mistakeMarks', 0.8], ['sparkles', 0.85], ['floaters', 1.2], ['rings', 0.6]])
    game[k] = game[k].filter((e) => game.sceneTime - e.at <= life);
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
    ctx.save(); ctx.translate(x, y);
    ctx.rotate(piece.rot + piece.vr * age);
    ctx.fillStyle = piece.colour;
    const squash = Math.abs(Math.sin(age * 4.4 + piece.rot));
    ctx.fillRect(-piece.w / 2, -piece.w * 0.32 * squash - 0.8,
      piece.w, piece.w * 0.64 * squash + 1.6);
    ctx.restore();
  }
}

function eventToPanel(event) {
  const rect = canvas.getBoundingClientRect();
  const stageX = (event.clientX - rect.left) * (STAGE_W / rect.width);
  const stageY = (event.clientY - rect.top) * (STAGE_H / rect.height);
  for (const panel of [0, 1]) {
    const origin = panelOrigin(panel), x = stageX - origin.x, y = stageY - origin.y;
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
  audioEnsure(); audioStartAmbient();
  const hit = eventToPanel(event);
  if (hit) markAt(hit.panel, hit.x, hit.y, 0); // mouse = P1
});
function moveCross(cross, dx, dy) {
  cross.visible = true; cross.x += dx;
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
  if (event.repeat && !['arrowup', 'arrowdown', 'arrowleft', 'arrowright',
    'w', 'a', 's', 'd'].includes(key)) return;
  if ((key === 'enter' || key === ' ') &&
      document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  audioEnsure();
  if (key === 'm') { toggleSound(); return; }
  if (key === 'b') { toggleBlink(); return; }
  if (key === 'l' && game.mode === 'title') { openAlbum(); return; }
  if (key === 'h' && game.mode === 'title') { openHow(); return; }
  if (key === 'y' && game.mode === 'title') { startDaily(); return; }
  if (key === 'escape' && !els['overlay-how'].classList.contains('hidden')) { closeHow(); return; }
  if (key === 'escape' && !els['overlay-album'].classList.contains('hidden')) { closeAlbum(); return; }
  if (key === 'z') { toggleMagnifier(); return; }
  if (key === 'p' || key === 'escape') {
    if (game.mode === 'playing' || game.mode === 'paused') togglePause();
    return;
  }
  if (key === 'r' && (game.mode === 'playing' || game.mode === 'paused')) {
    restartScene(); return;
  }
  if (game.mode !== 'playing') return;
  const step = event.shiftKey ? 42 : 15;
  const dir = { a: [-1, 0, 0], d: [1, 0, 0], w: [0, -1, 0], s: [0, 1, 0],
    arrowleft: [-1, 0, 1], arrowright: [1, 0, 1], arrowup: [0, -1, 1], arrowdown: [0, 1, 1] }[key];
  if (dir) moveCross(isVs() && dir[2] ? game.cross2 : game.crosshair, dir[0] * step, dir[1] * step);
  else if (key === 'f' && isVs()) markAt(game.crosshair.panel, game.crosshair.x, game.crosshair.y, 0);
  else if (key === 'enter' && isVs()) markAt(game.cross2.panel, game.cross2.x, game.cross2.y, 1);
  else if (key === 'enter' || key === ' ') {
    game.crosshair.visible = true;
    markAt(game.crosshair.panel, game.crosshair.x, game.crosshair.y, 0);
  } else if (key === 'h') useHint();
});
function restartScene() {
  if (game.shotMode) { startRun(false, game.sceneIndex); return; }
  if (game.snap) Object.assign(game, game.snap);
  startScene(game.sceneIndex);
}

function toggleMagnifier() {
  if (game.mode !== 'playing' && game.mode !== 'paused') return;
  game.magnifier = !game.magnifier; updateHud();
  setStatus(game.magnifier
    ? 'Magnifier on — the lens follows your mouse.'
    : 'Magnifier off.');
}
function toggleSound() {
  audioEnsure(); audioSetMuted(!audioState.muted);
  txt('btn-sound', audioState.muted ? 'Sound: Off' : 'Sound: On');
  if (!audioState.muted) playClickSound();
}

function wireButtons() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest && event.target.closest('button');
    if (button && event.detail > 0) button.blur();
  });
  const click = (id, fn) => els[id].addEventListener('click', () => {
    audioEnsure(); audioStartAmbient(); playClickSound(); fn();
  });
  for (const [id, fn] of [
    ['btn-hint', useHint], ['btn-blink', toggleBlink],
    ['btn-zoom', toggleMagnifier], ['btn-pause', () => togglePause()],
    ['btn-sound', toggleSound], ['btn-daily', startDaily],
    ['btn-restart', () => {
      if (['playing', 'paused', 'levelDone', 'lose'].includes(game.mode)) restartScene();
    }],
    ['btn-menu', showTitle], ['btn-play-all', () => startRun(true, 0)],
    ['btn-resume', () => togglePause()], ['btn-pause-restart', restartScene],
    ['btn-pause-menu', showTitle], ['btn-level-menu', showTitle],
    ['btn-win-again', () => startRun(true, 0)], ['btn-win-menu', showTitle],
    ['btn-share', shareResult],
    ['btn-album', openAlbum], ['btn-album-close', closeAlbum],
    ['btn-lose-retry', restartScene], ['btn-lose-menu', showTitle],
    ['btn-how', openHow], ['btn-how-close', closeHow], ['btn-vs-menu', showTitle],
    ['btn-vs-rematch', () => startScene(game.sceneIndex)],
  ]) click(id, fn);
  click('btn-next-level', () => {
    if (game.daily) { showTitle(); return; }
    const next = (game.sceneIndex + 1) % SCENES.length;
    if (game.shotMode) startRun(true, next);
    else if (next === 0 && !game.playAll) startRun(false, 0);
    else startScene(next);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'playing' && !game.shotMode) togglePause(true);
  });
}

function setupShotMode(shot) {
  Object.assign(game, { shotMode: shot, frozenTime: 12.5, sceneTime: 12.5,
    difficulty: 'classic', best: {}, daily: false, dailySet: null,
    dailyDate: '2026-12-17', a11y: {},
    badges: new Set(BADGES.slice(0, 5).map((b) => b[0])),
    dailyDone: new Set(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']),
    stars: SCENES.map((scene, i) => [3, 2, 3, 2, 3, 2][i] || 0) });
  applyA11y();
  SCENES.forEach((scene, i) => {
    game.best[bestKey(scene)] = [96, 121, 143, 108, 132, 117][i] || 120;
  });
  game.playMode = shot === 'title' ? 'journey' : 'race';
  game.raceWins = shot === 'win' ? 6 : 0; game.album = new Set();
  let journalLeft = { title: 37, cover: 41, scene5: 48, win: 60 }[shot] || 0;
  for (const scene of SCENES) {
    scene.differences.forEach((d, i) => {
      if (journalLeft-- > 0) game.album.add(`${scene.id}:${i}`);
    });
  }
  if (shot === 'title') {
    showTitle();
    els.hud.style.visibility = els.controls.style.visibility = 'hidden';
    const pill = els['difficulty-select'].querySelector('.selected');
    if (pill) { pill.classList.remove('selected'); pill.style.borderColor = '#ffd166'; }
    return;
  }
  const midGame = {
    cover: { scene: 3, found: [0, 2, 4, 6, 8], score: 4675, elapsed: 83,
      streak: 4, mistakes: 1, hover: { panel: 1, x: 502, y: 90 },
      blink: true, rival: 4,
      status: `<strong>${GUIDE_NAME}:</strong> Blink Compare ghosts the ` +
        'original over its twin. <strong>Combo ×3! 5 remain.</strong>' },
    scene5: { scene: 4, found: [1, 2, 6, 9], score: 3200, elapsed: 91,
      streak: 4, mistakes: 1, hover: { panel: 0, x: 380, y: 280 }, rival: 3,
      status: `<strong>Race:</strong> You 4 · ${RIVAL_NAME} 3. ` +
        `${GUIDE_NAME} whispers, “Blink before the snow settles.”` },
  }[shot];
  if (midGame) {
    game.playAll = true; game.score = midGame.score;
    game.bestCombo = Math.max(1, 1 + Math.floor(midGame.streak / 2));
    startScene(Math.min(midGame.scene, SCENES.length - 1));
    for (const index of midGame.found) {
      game.found.add(index); game.foundAt.set(index, 4 + index);
    }
    Object.assign(game, { elapsed: midGame.elapsed, streak: midGame.streak,
      mistakes: midGame.mistakes, hintsLeft: 2, hover: midGame.hover,
      magnifier: !!midGame.lens, blink: !!midGame.blink,
      rivalFound: midGame.rival || 0, rivalTimer: 4 });
    buildProgressDots(); updateHud(); setStatus(midGame.status);
    return;
  }
  if (shot === 'win') {
    const rows = [[3, 96, 91], [2, 121, 83], [3, 143, 100],
      [2, 108, 77], [3, 132, 91], [2, 117, 83]]
      .map(([stars, time, accuracy]) => ({ stars, time, accuracy }));
    game.playAll = true;
    game.runStats = SCENES.map((scene, i) => rows[i] || rows[0]);
    game.stars = game.runStats.map((row) => row.stars);
    Object.assign(game, { score: 9860,
      totalElapsed: game.runStats.reduce((sum, row) => sum + row.time, 0),
      totalFinds: 10 * SCENES.length, totalMistakes: 9, hintsUsed: 4,
      bestCombo: 4, streak: 6, mistakes: 2, sceneIndex: SCENES.length - 1,
      elapsed: 117, hintsLeft: 1, rivalFound: 7 });
    game.found = new Set(activeIndices());
    game.foundAt = new Map([...game.found].map((i) => [i, 3 + i * 0.4]));
    spawnConfetti(190, 'win-shot-confetti');
    for (const piece of game.confetti) piece.born = 10.6;
    buildProgressDots(); showWin(); updateHud();
  }
}
function frame(now) {
  const dt = Math.min((now - game.lastFrameAt) / 1000 || 0, 0.1);
  game.lastFrameAt = now;
  if (!game.shotMode) {
    if (game.mode !== 'paused') game.sceneTime += dt;
    if (game.mode === 'playing') {
      game.elapsed += dt; game.totalElapsed += dt; life.t += dt;
      if ((game.lifeTick = (game.lifeTick || 0) + dt) >= 5) {
        game.lifeTick = 0; saveLife();
      }
      if (game.playMode === 'race') {
        game.rivalTimer += dt;
        while (game.rivalTimer >= game.rivalNext &&
            game.rivalFound < activeIndices().length) {
          game.rivalTimer -= game.rivalNext; game.rivalFound += 1;
          const jitter = makeRng(seedFromWord(
            `nox${game.sceneIndex}-${game.rivalFound}`))();
          game.rivalNext = raceInterval(game.difficulty, game.sceneIndex) *
            (0.85 + jitter * 0.35);
          if (game.rivalFound >= activeIndices().length) {
            loseRace(); break;
          }
          if ([1, Math.ceil(activeIndices().length / 2),
            activeIndices().length - 1].includes(game.rivalFound)) {
            playHintSound();
            setStatus(`<strong>${RIVAL_NAME}:</strong> ` +
              rivalLine(game.rivalFound, activeIndices().length) +
              ` <strong>You ${game.found.size} · ${RIVAL_NAME} ${game.rivalFound}.</strong>`);
          }
        }
        updateRaceBar();
      }
      updateTimeHud();
    }
    game.shake = Math.max(0, game.shake - dt * 2.6);
  }
  render(); requestAnimationFrame(frame);
}
function fitCanvas() {
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  canvas.width = STAGE_W * dpr; canvas.height = STAGE_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function init() {
  loadPrefs(); fitCanvas(); wireButtons();
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot && ['cover', 'title', 'scene5', 'win'].includes(shot)) {
    setupShotMode(shot);
  } else { showTitle(); try { if (!lsGet('seen-how')) openHow(); } catch (err) {} }
  requestAnimationFrame(frame);
}

window.__twinLanterns = { game, markAt, useHint, startRun, startScene,
  toggleBlink, openAlbum, closeAlbum, SCENES, dailyInfo, dailyStreak,
  startDaily, award, BADGES };

init();
