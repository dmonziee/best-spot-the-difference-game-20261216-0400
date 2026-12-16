# Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dmonziee/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dmonziee/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference hunt in three lamplit scenes, painted entirely with
canvas vector drawing and played offline in a desktop browser. Two pictures
hang side by side, alike in every brushstroke but a few: click each difference
you find — in either picture — and a golden ring marks it in both.

## The scenes

1. **Lantern Lane** — a village street at dusk: paper lanterns on strings, a
   clock tower, a market stall, a bakery sign and a cat on the steps.
2. **The Cozy Bakery** — warm bread, jam jars, a chalkboard menu, pendant
   lamps and a cat asleep on the rug.
3. **Koi Pond Garden** — maple shade, a red arched bridge, a stone lantern,
   a frog on its lily pad and koi gliding under the surface.

Each scene hides **10 differences**: colours that changed, objects that
vanished or appeared, clocks that jumped, a sign that lost a letter, a cake
that lost a layer. The scenes are alive while you hunt — lanterns sway, stars
twinkle, steam curls, koi swim — identically in both panels, so only the
planted differences ever disagree.

## How to play

- **Mouse:** click a difference in either panel. A ring marks it in both,
  sparkles burst, and the counter ticks down. Wrong clicks cost 25 points and
  shake the frame.
- **Keyboard:** arrows or WASD steer a crosshair between the panels,
  Enter/Space marks, **H** spends a hint, **P**/Esc pauses, **M** mutes,
  **R** restarts the scene. Hold Shift to move the crosshair faster.
- **Hints:** three per scene. A hint rings one hiding place in teal for a few
  seconds and costs 50 points.
- **Scoring:** 100 points per find, plus a streak bonus for finds in a row,
  plus a time bonus for finishing under par. Each scene earns up to three
  stars; finish all three for the full nine.

Sound is synthesized live with WebAudio — chimes, a soft mistake buzz, a
little fanfare and a quiet evening pad underneath. No audio files, no images,
no network: everything is drawn and sounded by the code in `game/`.

## Running it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

Deterministic screenshot states are built in: `?shot=cover`, `?shot=title`,
`?shot=scene2` and `?shot=win` render fixed mid-game moments.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.
- `game/index.html` — page shell: header, HUD, overlays.
- `game/css/style.css` — page chrome and cards.
- `game/src/rng.js` — seeded randomness, so both panels always match.
- `game/src/paint.js` — canvas painting primitives (lanterns, cats, koi…).
- `game/src/scenes.js` — the three scene painters and their differences.
- `game/src/audio.js` — WebAudio-synthesized sound.
- `game/src/game.js` — game state, input, markers, scoring, screenshot modes.
- `screenshots/` — real renders of the game, cover first.

## License

MIT — see `LICENSE`.
