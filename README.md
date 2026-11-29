# The Last Lighthouse

**Somewhere beyond the edge of the known world, there is a lighthouse.**

It does not appear on maps. No ships are supposed to reach it. Nobody knows who built it.

This is an immersive narrative 404 experience — a cinematic, full-screen interactive story built with pure HTML, CSS, and JavaScript (no frameworks, no build step required).

---

## Project Structure

```
ERROR404/
├── index.html              — Entry point
├── 404.html                — GitHub Pages 404 redirect
├── css/
│   └── main.css            — All styles (tokens, scenes, animations)
└── js/
    ├── state.js            — Tiny observable state store
    ├── audio.js            — Procedural Web Audio API ocean ambience
    ├── canvas-opening.js   — Opening scene canvas renderer
    ├── canvas-exterior.js  — Lighthouse exterior canvas renderer
    ├── scenes.js           — Scene manager (transitions)
    └── app.js              — Bootstrap, interaction, story logic
```

## Features

- **Full-screen canvas environments** — procedurally animated lighthouse, storm clouds, ocean waves, rotating beam, fog, rain
- **Staggered narrative text** — cinematic reveal sequence with timing
- **Four arrival choices** — immediately transition the story on selection, no reload
- **Persistent choice state** — selected answer flows through all subsequent scenes
- **Procedural ambient audio** — layered filtered noise simulating ocean wind/waves; OFF by default
- **Film grain + vignette** — atmospheric overlays
- **Letterbox cinematic bars** — appear on exterior scene entry
- **Zero dependencies** — no npm, no build, works from `file://` or any static host

## Running Locally

Just open `index.html` in a browser. No server required.

```bash
# Or with any static server:
npx serve .
python -m http.server 8000
```

## Deploying to GitHub Pages

1. Push to `main`
2. Go to **Settings → Pages → Source: main / root**
3. Visit `https://BATMAN300017.github.io/ERROR404/`

## Extending the Story

The scene architecture is built for expansion. To add a new scene:

1. Add a `<section class="scene scene--yourscene" id="scene-yourscene">` in `index.html`
2. Register a canvas controller in `scenes.js` → `CANVAS_CONTROLLERS`
3. Write `js/canvas-yourscene.js`
4. Call `SceneManager.transitionTo('yourscene')` from `app.js`

---

*"The sea doesn't bring people here by accident."*
