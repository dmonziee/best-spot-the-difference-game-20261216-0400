# Lumi's Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dmonziee/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dmonziee/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A story spot-the-difference journey in six lamplit scenes, painted entirely
with canvas vector drawing and played offline in a desktop browser. Guide
**Lumi** from Lantern Lane to the Night Train Station, relighting six twin
lanterns. Two pictures hang side by side, alike in every brushstroke but a
few: click each difference you find — in either picture — and a golden ring
marks it in both. Use **Blink Compare** to ghost the original over its twin,
race rival **Nox** scene by scene, and journal all 60 differences in the
Difference Album.

## The scenes

1. **Lantern Lane** — a village street at dusk: paper lanterns on strings, a
   clock tower, a market stall, a bakery sign and a cat on the steps.
2. **The Cozy Bakery** — warm bread, jam jars, a chalkboard menu, pendant
   lamps and a cat asleep on the rug.
3. **Koi Pond Garden** — maple shade, a red arched bridge, a stone lantern,
   a frog on its lily pad and koi gliding under the surface.
4. **Harbour at Dawn** — first light over the fishing fleet: a striped
   lighthouse sweeping its beam, bobbing boats, gulls and a harbour cat.
5. **Snowy Cabin** — aurora ribbons over a lamplit log cabin, a snowman, a
   sled, an owl and a fish under the pond ice.
6. **Night Train Station** — the Moonvale express is boarding tonight: steam,
   a station clock, departure board, suitcases and a cat.

Each scene hides **10 differences**: colours that changed, objects that
vanished or appeared, clocks that jumped, a sign that lost a letter, a cake
that lost a layer. The scenes are alive while you hunt — lanterns sway, stars
twinkle, steam curls, koi swim — identically in both panels, so only the
planted differences ever disagree.

## How to play

Pick a difficulty on the title screen — **Casual** (7 differences, 5 hints,
gentle penalties), **Classic** (10 differences, 3 hints) or **Expert**
(10 differences, 1 hint, steeper penalties, score ×1.5 and a 3:00 bonus
countdown) — and a mode: **Journey** follows Lumi's story and journey map,
**Race Nox** adds a rival who finds differences on a timer, or **Versus 2P**
pits two players on one screen (P1 mouse/WASD+F, P2 arrows+Enter; most
finds wins, then rematch). Play all six
scenes or jump into one from its card, each with a live painted preview,
stars earned and your best time.

- **Mouse:** click a difference in either panel. A ring marks it in both,
  sparkles burst, and the counter ticks down. Wrong clicks cost points and
  shake the frame.
- **Keyboard:** arrows or WASD steer a crosshair between the panels,
  Enter/Space marks, **B** toggles Blink Compare, **H** spends a hint,
  **Z** toggles the magnifier, **L** opens the album on the title screen,
  **P**/Esc pauses, **M** mutes, **R** restarts the scene. Hold Shift to
  move faster. **How to play** on the title screen recaps the rules.
- **Blink Compare:** the original smoothly ghosts over its twin so changed
  details pop, while markers and the counter stay readable.
- **Race Nox:** Nox's progress bar fills as the rival finds differences.
  Finish first for a margin bonus; if Nox finishes first, retry the scene.
- **Difference Album:** every difference you ever find is journaled by name,
  grouped by scene, with completion percentage kept between visits.
- **Daily Lantern:** one seeded scene a day with 7 changes and a streak
  tracker, plus **10 badges** to earn along the way.
- **Accessibility:** diamond markers, high contrast and larger text toggles
  on the title screen.
- **Lifetime stats & sharing:** finds, accuracy, time, scenes and versus
  wins persist (**How to play**); **Share result** copies your win summary.
- **Magnifier:** a circular 2× lens follows the mouse for close inspection;
  clicks still mark differences normally.
- **Hints:** a hint rings one hiding place in teal for a few seconds and
  costs points.
- **Scoring:** 100 points per find, multiplied by your combo (chain finds
  without a mistake to raise it up to ×5), plus a time bonus for finishing
  under par. Accuracy is tracked live. Each scene earns up to three stars;
  finish all six for the full eighteen, with a per-scene breakdown, best
  combo and best-time records kept between visits.

Sound is synthesized live with WebAudio — chimes, a soft mistake buzz, a
little fanfare and per-scene ambient themes underneath. No audio files, no images,
no network: everything is drawn and sounded by the code in `game/`.

## Running it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

Deterministic screenshot states are built in: `?shot=cover` (Blink Compare at
the harbour), `?shot=title` (journey map and modes), `?shot=scene5` (Race
Nox in the Snowy Cabin) and `?shot=win` (story ending and album completion).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.
- `game/index.html` — page shell: header, HUD, overlays.
- `game/css/style.css` — page chrome and cards.
- `game/src/rng.js` — seeded randomness, so both panels always match.
- `game/src/paint.js` — canvas painting primitives (lanterns, cats, koi…).
- `game/src/scenes.js` — the first three scene painters and their differences.
- `game/src/scene-harbour.js`, `scene-cabin.js`, `scene-station.js` — scenes
  four to six, same painter contract.
- `game/src/audio.js` — WebAudio-synthesized sound.
- `game/src/journey.js` — Lumi/Nox story lines, journey map, Difference
  Album persistence/rendering, race pacing and guide art.
- `game/src/game.js` — game state, Blink Compare, race timer, difficulties,
  combo scoring, magnifier, input, markers, screenshot modes.
- `screenshots/` — real renders of the game, cover first.

## License

MIT — see `LICENSE`.
