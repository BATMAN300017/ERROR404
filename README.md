# The Last Lighthouse — Interactive 404 Experience

**Somewhere beyond the edge of the known world, there is a lighthouse.**

It does not appear on maps. No ships are supposed to reach it. Nobody knows who built it.
The lighthouse itself is a 404 page that has existed for so long that it has become a place of its own.

An interactive, spatial narrative built with pure HTML, CSS, and modern JavaScript Canvas and Web Audio API (zero frameworks, zero build step required).

---

## Story Journey & Floor Progression

### Opening Scene — The Threshold
- **Atmospheric Canvas**: Distant lighthouse silhouette, dark ocean waves, slow-rotating cold blue beacon (`#9BC8E8`), layered storm clouds, and drifting fog.
- **Narrative Reveal**:
  - *"THE SEA DOESN'T BRING PEOPLE HERE BY ACCIDENT."*
  - *"Were you supposed to find this place?"*
- **Four Arrival Choices**:
  1. *"I was looking for something I lost."*
  2. *"I followed a light that shouldn't exist."*
  3. *"I was searching for a place I remember."*
  4. *"I don't know how I got here."*
- Choosing any answer records the state, influences subsequent dialogue across all scenes, and transitions immediately to the shoreline.

### Scene 2 — Arrival at the Lighthouse
- Closer, towering perspective from the rocky shore.
- Crashing surf, rain streaks, wet rocks, stone path.
- The arched doorway stands slightly ajar with warm amber light leaking out.
- Weathered rock inscription: *"Not everyone who arrives here is lost. Some were looking for something that was never there."*
- `[ ENTER THE LIGHTHOUSE ]` leads into the tower.

### Floor 1 — The Entrance
- An abandoned circular entrance hall with stone masonry and spiral stairs.
- Discoverable interactive objects:
  - **Old Compass**: Needles twitching towards the lighthouse core.
  - **Broken Clock**: Frozen permanently at 4:04 (*"The clocks stopped here. The sea did not."*).
  - **Empty Photograph Frame**: Faded portrait (*"Someone was here before you."*).
  - **Bottled Note**: Salt-encrusted chart (*"If you're reading this, don't look down."*).

### Floor 2 — The Staircase
- Narrow spiral stone staircase winding into cold blue mist.
- Interactive stone messages and tally markings.
- Slit window showing rain and sweeping beacon beam.
- Climbing steps advances perspective and reveals the hidden inscription:
  *"Every step you take has already been taken by someone who never found the bottom again."*

### Floor 3 — The Windows
- Circular observation room with 4 impossible vistas:
  1. **Window I**: A sunny beach with turquoise tide and golden sun despite the storm.
  2. **Window II**: The same lighthouse viewed from afar on its rocks, watching itself.
  3. **Window III**: A 19th-century clipper ship motionless in perpetual fog.
  4. **Window IV**: An endless dark abyss with no horizon line.
- Inscription: *"If you can see the lighthouse from here, you're standing in the wrong place."*

### Floor 4 — The Signal Room
- Paranormal maritime radio station with glowing vacuum tubes and rotating radar display.
- **Tactile Analog Frequency Dial**: Adjustable by dragging slider, step buttons, or arrow keys.
- Radio frequency broadcasts:
  - `404.1 MHz`: *"Can anyone hear me?"*
  - `404.2 MHz`: *"The light is not for ships."*
  - `404.4 MHz`: *"You weren't supposed to come this far."*
  - `404.5 MHz`: **Hidden transmission**: *"I THINK THE LIGHTHOUSE IS THE THING WE'RE LOOKING FOR."* (Unlocks access to Floor 5).
  - `404.7 MHz`: *"This station doesn't exist."*
  - `404.9 MHz`: *"The ocean is not outside."*

### Floor 5 — The Lantern Room & The Final Revelation
- 360-degree panoramic glass room with storm rain streaking down the panes.
- Massive rotating Fresnel lens assembly casting sweeps of cold blue light across the room.
- Central CRT computer terminal.
- Wall inscription: *"If you made it this far, you already know something is wrong."*
- **Terminal Activation & Truth**:
  - `SYSTEM RECOVERING...` → `404 THIS PLACE DOES NOT EXIST.`
  - The lighthouse beam stops rotating. The storm ocean becomes unnaturally still and vanishes. The fog disappears. The horizon dissolves into an endless dark void.
  - Distant floating wireframes of broken webpage containers, ghost image placeholders, and severed HTML text fragments drift silently outside the glass.
  - Terminal recalls the visitor's original opening answer (`ORIGIN:`).
  - Progressive narrative reveal:
    - *"You thought you were looking for a place."*
    - *"But this place was never there."*
    - *"Every lost page needs somewhere to disappear."*
    - *"This is where they end up."*
    - **THE LIGHTHOUSE IS THE ERROR.**
- **Climax Screen**:
  - Full-screen cinematic typography: **"YOU WERE NEVER MEANT TO EXIST HERE."**
  - Subtitle: **THE LIGHT IS STILL ON.**
  - `[ RETURN TO THE REAL WORLD ]` — returns safely to the website homepage.
  - `[ STAY A LITTLE LONGER ]` — reveals the final hidden inscription: *"Somewhere, another light has just turned on."* and the parting question: *"If this place never existed, why did it remember you?"*

---

## File Architecture

```
ERROR404/
├── index.html              — Single entry point with all floor sections
├── 404.html                — GitHub Pages 404 redirection handler
├── README.md               — Narrative and architectural documentation
├── css/
│   └── main.css            — Atmospheric tokens, CRT effects, layout, modals
└── js/
    ├── state.js            — Observable state store (floors, clues, frequency)
    ├── audio.js            — Web Audio procedural ocean & radio static synthesizer
    ├── canvas-opening.js   — Opening scene canvas renderer
    ├── canvas-exterior.js  — Shoreline arrival canvas renderer
    ├── canvas-floor1.js    — Floor 1 (The Entrance) canvas
    ├── canvas-floor2.js    — Floor 2 (The Staircase) canvas
    ├── canvas-floor3.js    — Floor 3 (The Windows) canvas
    ├── canvas-floor4.js    — Floor 4 (The Signal Room & Radar) canvas
    ├── canvas-floor5.js    — Floor 5 (The Lantern Room & Fresnel lens) canvas
    ├── scenes.js           — Scene manager with dark cinematic cross-fades
    └── app.js              — Interaction logic, clue modals, radio tuner, terminal
```

## Running Locally

Simply open `index.html` in any modern web browser or serve with:
```bash
python -m http.server 8000
# or
npx serve .
```
No npm packages or build compilation steps are required.
