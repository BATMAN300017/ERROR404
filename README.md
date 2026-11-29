# The Last Lighthouse — Genuine HTTP 404 Interactive Experience

**Somewhere beyond the edge of the known world, there is a lighthouse.**

It does not appear on maps. No ships are supposed to reach it. Nobody knows who built it.
The lighthouse itself is a 404 page that has existed for so long that it has become a place of its own.

An interactive, spatial narrative built with pure HTML, CSS, and modern JavaScript Canvas and Web Audio API (zero frameworks, zero build step required).

---

## 1. Genuine HTTP 404 Status & Hosting Configuration

This project is configured as a **genuine HTTP 404 experience**. Requests to non-existent URLs return an actual **HTTP 404 Not Found** status code in the response headers rather than an HTTP 200 SPA fallback:

### Deployment Platforms

| Platform | Configuration File | Behavior |
| :--- | :--- | :--- |
| **Node.js Server** | `server.js` | Built-in zero-dependency HTTP server that explicitly responds with `HTTP 404` header for any non-existent route and serves the 404 narrative. |
| **GitHub Pages** | `404.html` | When an unknown URL is requested, GitHub Pages automatically responds with `HTTP 404` header and serves `404.html` directly with zero client redirects. |
| **Vercel** | `vercel.json` | Explicitly configured route rule returning `status: 404` for all missing paths. |
| **Netlify** | `netlify.toml` / `_redirects` | Contains `/* /404.html 404` returning actual `404` status for all missing routes. |
| **Apache** | `.htaccess` | Contains `ErrorDocument 404 /404.html` returning native `404` status code. |
| **Nginx** | `nginx.conf` | Contains `error_page 404 /404.html;` for reverse proxy and static hosting. |

### Clear Return to Homepage

Visitors always have multiple accessible routes back to safe waters:
- **HUD Top Header**: Persistent `[ HOME ]` button and clickable brand link.
- **Floor Navigation Bar**: Dedicated `HOME` button alongside floor pills and `SHORE` button.
- **Opening Scene**: Escape link at the bottom: `← Return to safe waters (Homepage)`.
- **Climax Scene**: `[ RETURN TO THE REAL WORLD ]` choice returns visitor directly to root.

---

## 2. Story Journey & Floor Progression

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

## 3. Accessibility & Responsive Design

- **Keyboard Navigation**: Complete Tab/Shift+Tab navigation, Enter/Space activation on all buttons, Arrow keys on the radio slider, and Escape key dismissal on the discovery modal.
- **Visible Focus Rings**: High-contrast `outline: 2px solid #9BC8E8` with `outline-offset: 3px` and subtle glow.
- **Touch-Friendly Targets**: All interactive elements satisfy minimum 44x44px touch bounding boxes on mobile screens.
- **Zero Horizontal Overflow**: Guaranteed clean viewports with `max-width: 100vw; overflow-x: hidden;`.
- **Contrast Compliance**: Muted ivory (`#E5DFD2`) and fog grey (`#B8C1C8`) on deep navy (`#080D14`) exceed WCAG AAA contrast ratio standards (> 7:1).
- **Reduced Motion**: Respects `prefers-reduced-motion: reduce`, disabling film grain oscillations and rapid transitions.
- **Audio Control**: Sound is **OFF** by default, with complete textual alternatives for all audio cues.

---

## 4. Running Locally & Testing

### Start the Server (Real HTTP 404 Responses)
```bash
node server.js
# or
npm start
```
Open your browser to:
- `http://localhost:3000/` (Homepage — HTTP 200)
- `http://localhost:3000/any-unknown-page` (The Last Lighthouse — Genuine HTTP 404)

### Run the Automated Test Suite
```bash
node test-suite.js
# or
npm test
```
The test suite validates:
- Real HTTP 404 network status code responses on nonexistent URLs.
- HTTP 200 network status on static assets.
- Complete canvas elements and floor scene integrity.
- Full narrative and interactive clue presence.
- Hosting configuration files existence.

---

## 5. File Architecture

```
ERROR404/
├── index.html              — Main application entry point
├── 404.html                — Genuine 404 entry point for GitHub Pages & static hosts
├── server.js               — Zero-dependency Node.js server with HTTP 404 routing
├── test-suite.js           — Automated test suite verifying network status & DOM
├── package.json            — Project scripts (npm start, npm test)
├── vercel.json             — Vercel routing configuration (status: 404)
├── netlify.toml            — Netlify routing configuration (status = 404)
├── wrangler.jsonc          — Cloudflare Workers Static Assets configuration (not_found_handling = "404-page")
├── _redirects              — Cloudflare Pages / Workers redirects configuration
├── .htaccess               — Apache 404 error document rule
├── nginx.conf              — Nginx 404 error page reference snippet
├── README.md               — Documentation, architecture, and testing guide
├── css/
│   └── main.css            — Atmospheric tokens, CRT effects, layout, modals, a11y
└── js/
    ├── state.js            — Observable state store (floors, clues, frequency)
    ├── audio.js            — Web Audio procedural ocean, radio static, and void drone
    ├── canvas-opening.js   — Opening scene canvas renderer
    ├── canvas-exterior.js  — Shoreline arrival canvas renderer
    ├── canvas-floor1.js    — Floor 1 (The Entrance) canvas
    ├── canvas-floor2.js    — Floor 2 (The Staircase) canvas
    ├── canvas-floor3.js    — Floor 3 (The Windows) canvas
    ├── canvas-floor4.js    — Floor 4 (The Signal Room & Radar) canvas
    ├── canvas-floor5.js    — Floor 5 (The Lantern Room & Void) canvas
    ├── scenes.js           — Scene manager with dark cinematic cross-fades
    └── app.js              — Interaction logic, clue modals, radio tuner, terminal
```
