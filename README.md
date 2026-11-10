# PLAY

https://kriosad.github.io/skvoz-jump/

# Skvoz Jump

A small meme-style endless jumper built with Phaser 3. The game keeps the classic vertical jumper loop, but uses a paper notebook background, doodle platforms, a custom player sprite, stars, a menu, HUD, pause/mute controls, and a styled game-over screen.

## Run Locally

Serve the folder over HTTP because the game uses ES modules:

```powershell
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Test

Run the dependency-free smoke test:

```powershell
node tools/smoke-test.mjs
```

It checks the static entrypoint, Phaser scene wiring, key gameplay markers, and required `assets/Skvoz/` files.

## Controls

- Desktop: `Left` / `Right` arrows or `A` / `D`.
- Mobile: hold the left half of the game to move left, hold the right half to move right.
- `P` pauses, `M` toggles mute.

## Replace Assets

New project-specific files live in:

```text
assets/Skvoz/
```

- Replace `player.png` with another transparent PNG to change the main character.
- Replace `music.mp3` with your own background track. Keep the same filename for the simplest swap, or update the `music` preload path in `src/scenes/menu.js` and `src/scenes/game.js`.
- Current gameplay art uses the sliced PNG assets: `paper_bg.png`, `platform_green.png`, `platform_brown.png`, `platform_spring.png`, `star.png`, `pause_icon.png`, `wavy_divider.png`, and `monster_nevalyashka.png`.
- Source sheets are kept in `assets/Skvoz/source/`. Re-run `python tools/slice-skvoz-assets.py` after replacing those source files or adjusting crop boxes.

## Deploy To GitHub Pages

This is a static site. No build step is required.

1. Push the repository to GitHub.
2. Open repository settings.
3. Go to `Pages`.
4. Select the branch and root folder.
5. Save and open the generated Pages URL.

The game loads files with relative paths, so it works from a GitHub Pages project URL without changing a Vite `base` setting.

## Notes

- Phaser is stored locally at `src/lib/phaser-3.60.0.js`, so the deployed game does not need to load the engine from a CDN.
- The reference screenshot is used only as a visual moodboard. It is not embedded as the game background.
