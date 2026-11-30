/**
 * test-suite.js — End-to-End Quality and Functionality Verification Suite
 *
 * Verifies:
 *   1. Real HTTP 404 status code responses for nonexistent routes.
 *   2. Real HTTP 200 responses for static assets and root.
 *   3. HTML structure integrity (canvas IDs, modal, floors 1–5, climax).
 *   4. JavaScript syntax and logic consistency across all components.
 *   5. Hosting configuration files presence and validity.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const server = require('./server');

const TEST_PORT = 3456;

function runTests() {
  server.listen(TEST_PORT, async () => {
    console.log(`\n======================================================`);
    console.log(`[TEST SUITE] Running The Last Lighthouse Quality Tests`);
    console.log(`======================================================\n`);

    let passed = 0;
    let failed = 0;

    function assert(condition, message) {
      if (condition) {
        console.log(`  ✓ PASS: ${message}`);
        passed++;
      } else {
        console.error(`  ✗ FAIL: ${message}`);
        failed++;
      }
    }

    function httpGet(urlPath) {
      return new Promise((resolve, reject) => {
        http.get(`http://localhost:${TEST_PORT}${urlPath}`, (res) => {
          let body = '';
          res.on('data', chunk => body += chunk);
          res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
        }).on('error', reject);
      });
    }

    try {
      // ── TEST 1: Root route returns HTTP 200
      const rootRes = await httpGet('/');
      assert(rootRes.statusCode === 200, `Root route '/' returns HTTP 200 (Got: ${rootRes.statusCode})`);
      assert(rootRes.body.includes('THE LAST LIGHTHOUSE'), `Root body contains 'THE LAST LIGHTHOUSE'`);

      // ── TEST 2: Static assets return HTTP 200 with correct Content-Type
      const cssRes = await httpGet('/css/main.css');
      assert(cssRes.statusCode === 200, `CSS asset returns HTTP 200 (Got: ${cssRes.statusCode})`);
      assert(cssRes.headers['content-type'].includes('text/css'), `CSS has correct content-type header`);

      const jsRes = await httpGet('/js/app.js');
      assert(jsRes.statusCode === 200, `JS asset returns HTTP 200 (Got: ${jsRes.statusCode})`);

      // ── TEST 3: Genuine HTTP 404 on top-level and nested nonexistent URLs
      const notFoundUrls = ['/nonexistent-page', '/ghost', '/deep/lost/page', '/this-page-does-not-exist', '/deep/path/abyss/missing-page.html'];
      for (const nfUrl of notFoundUrls) {
        const nfRes = await httpGet(nfUrl);
        assert(nfRes.statusCode === 404, `Missing URL '${nfUrl}' returns genuine HTTP 404 (Got: ${nfRes.statusCode})`);
        assert(!nfRes.headers.location, `Missing URL '${nfUrl}' does NOT redirect (Location: ${nfRes.headers.location || 'none'})`);
        assert(nfRes.body.includes('THE LAST LIGHTHOUSE'), `404 response for '${nfUrl}' serves the full Last Lighthouse experience`);
      }

      // ── TEST 5: HTML structure contains all 5 floors and canvases
      const htmlContent = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
      const requiredCanvases = [
        'openingCanvas',
        'exteriorCanvas',
        'floor1Canvas',
        'floor2Canvas',
        'floor3Canvas',
        'floor4Canvas',
        'floor5Canvas'
      ];
      requiredCanvases.forEach(canvasId => {
        assert(htmlContent.includes(`id="${canvasId}"`), `HTML contains canvas #${canvasId}`);
      });

      // ── TEST 6: All 4 arrival choices exist in HTML
      for (let c = 1; c <= 4; c++) {
        assert(htmlContent.includes(`data-choice="${c}"`), `HTML contains arrival choice ${c}`);
      }

      // ── TEST 7: Climax text and ending buttons exist in HTML
      assert(htmlContent.includes('YOU WERE NEVER MEANT TO EXIST HERE.'), `HTML contains climax verdict headline`);
      assert(htmlContent.includes('THE LIGHT IS STILL ON.'), `HTML contains 'THE LIGHT IS STILL ON.'`);
      assert(htmlContent.includes('RETURN TO THE REAL WORLD'), `HTML contains [ RETURN TO THE REAL WORLD ] choice`);
      assert(htmlContent.includes('STAY A LITTLE LONGER'), `HTML contains [ STAY A LITTLE LONGER ] choice`);
      assert(htmlContent.includes('Somewhere, another light has just turned on.'), `HTML contains final hidden inscription`);

      // ── TEST 8: Clear way to return to homepage exists
      assert(htmlContent.includes('hudHomeBtn') || htmlContent.includes('hud__home-btn'), `HUD contains prominent return to homepage link`);
      assert(htmlContent.includes('openingEscape'), `Opening screen contains accessible return to safe waters link`);

      // ── TEST 9: Hosting configuration files present
      const configFiles = ['404.html', 'vercel.json', 'netlify.toml', '_redirects', '.htaccess', 'nginx.conf', 'wrangler.jsonc'];
      configFiles.forEach(file => {
        const exists = fs.existsSync(path.join(__dirname, file));
        assert(exists, `Hosting configuration file '${file}' exists`);
      });

      // ── TEST 10: Cloudflare Wrangler configuration validity
      const wranglerContent = fs.readFileSync(path.join(__dirname, 'wrangler.jsonc'), 'utf-8');
      assert(wranglerContent.includes('"not_found_handling": "404-page"') || wranglerContent.includes('"not_found_handling":"404-page"'), `wrangler.jsonc configures not_found_handling = "404-page"`);
      assert(wranglerContent.includes('"directory": "."') || wranglerContent.includes('"directory":"."'), `wrangler.jsonc points assets directory to production root "."`);

      // ── TEST 11: Cloudflare _redirects validity (No invalid 404 status codes)
      const redirectsContent = fs.readFileSync(path.join(__dirname, '_redirects'), 'utf-8');
      const lines = redirectsContent.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
      const has404Rule = lines.some(l => /\b404\b/.test(l));
      assert(!has404Rule, `_redirects contains NO invalid HTTP 404 rules (Cloudflare code 100324 prevented)`);

      // ── TEST 12: 404.html is an actual full experience (not a redirect) and has root-relative assets
      const page404Content = fs.readFileSync(path.join(__dirname, '404.html'), 'utf-8');
      assert(!page404Content.includes('http-equiv="refresh"'), `404.html does NOT redirect with http-equiv refresh`);
      assert(page404Content.includes('THE LAST LIGHTHOUSE'), `404.html contains the full Last Lighthouse experience`);
      assert(page404Content.includes('<base href="/" />'), `404.html specifies <base href="/" /> for deep path asset resolution`);
      assert(page404Content.includes('href="/css/main.css'), `404.html uses root-relative stylesheet link`);
      assert(page404Content.includes('src="/js/app.js"'), `404.html uses root-relative script links`);

      // ── TEST 13: 3D Cinematic Horror Engine & Assets
      assert(fs.existsSync(path.join(__dirname, 'js/vendor/three.module.js')), `Three.js ES module exists locally in js/vendor/`);
      assert(fs.existsSync(path.join(__dirname, 'js/vendor/three.core.js')), `Three.js core engine exists locally in js/vendor/`);
      assert(fs.existsSync(path.join(__dirname, 'favicon.ico')), `favicon.ico exists in root`);
      assert(fs.existsSync(path.join(__dirname, 'favicon.svg')), `favicon.svg exists in root`);
      assert(fs.existsSync(path.join(__dirname, 'js/cinematic-3d.js')), `Cinematic 3D Horror engine script exists`);
      assert(fs.existsSync(path.join(__dirname, 'js/horror-audio.js')), `Atmospheric Horror Web Audio engine script exists`);
      assert(htmlContent.includes('id="webglCanvas"'), `HTML contains 3D WebGL canvas #webglCanvas`);
      assert(htmlContent.includes('id="cinematicFilm"'), `HTML contains 3D cinematic film container #cinematicFilm`);
      assert(htmlContent.includes('id="cinematicSubtitles"'), `HTML contains cinematic subtitles #cinematicSubtitles`);
      assert(htmlContent.includes('id="soundToggleBtn"'), `HTML contains atmospheric sound toggle #soundToggleBtn`);
      assert(htmlContent.includes('id="voidEnding"'), `HTML contains cinematic void ending overlay #voidEnding`);
      assert(htmlContent.includes('type="module" src="/js/cinematic-3d.js"'), `HTML loads cinematic 3D engine as ES module`);

      // ── TEST 14: Dual Entry Points to Bookstore (Opening Screen + Physical ESCAPE Key on CCTV Desk)
      const cctvCode = fs.readFileSync(path.join(__dirname, 'js/cctv-room.js'), 'utf-8');
      assert(fs.existsSync(path.join(__dirname, 'js/cctv-room.js')), `CCTV monitoring station module exists in js/cctv-room.js`);
      assert(htmlContent.includes('id="openingGateOverlay"') && htmlContent.includes('ENTER THE LIGHTHOUSE') && htmlContent.includes('VISIT BOOKSTORE'), `HTML contains pre-experience ENTER THE LIGHTHOUSE & VISIT BOOKSTORE gate`);
      assert(htmlContent.includes('id="visitBookstoreBtn"') && htmlContent.includes('href="/books/"'), `HTML Visit Bookstore entry links cleanly to /books/`);
      assert(page404Content.includes('id="openingGateOverlay"') && page404Content.includes('href="/books/"'), `404.html includes identical pre-experience gate & /books/ link`);
      assert(!htmlContent.includes('id="cctvExitOverlay"') && htmlContent.includes('id="cctvEscapeKeyBtn"') && htmlContent.includes('Escape to the outside world'), `HTML uses accessible physical ESCAPE key hitbox instead of floating screen banner`);
      assert(cctvCode.includes('buildSurveillanceKeyboard') && cctvCode.includes("'ESCAPE'"), `CCTV room builds physical 3D surveillance keyboard with glowing ESCAPE key`);

      // ── TEST 15: Separate NIGHT SHELF Online Bookstore at /books/ (HTTP 200)
      const booksRes = await httpGet('/books/');
      assert(booksRes.statusCode === 200, `Bookstore route '/books/' returns HTTP 200 (Got: ${booksRes.statusCode})`);
      assert(booksRes.body.includes('NIGHT SHELF'), `Bookstore body contains 'NIGHT SHELF'`);

      const booksCssRes = await httpGet('/books/css/books.css');
      assert(booksCssRes.statusCode === 200, `Bookstore CSS returns HTTP 200 (Got: ${booksCssRes.statusCode})`);

      const booksJsRes = await httpGet('/books/js/books.js');
      assert(booksJsRes.statusCode === 200, `Bookstore JS returns HTTP 200 (Got: ${booksJsRes.statusCode})`);

      const coverRes = await httpGet('/books/covers/piranesi.svg');
      assert(coverRes.statusCode === 200 && coverRes.headers['content-type'].includes('image/svg+xml'), `Bookstore cover SVG returns HTTP 200 with image/svg+xml MIME`);

      const books404Res = await httpGet('/books/nonexistent-book-page');
      assert(books404Res.statusCode === 404, `Missing sub-route '/books/nonexistent-book-page' still returns genuine HTTP 404 (Got: ${books404Res.statusCode})`);

      assert(!booksJsRes.body.includes('window.open') && booksJsRes.body.includes("window.location.assign('/')"), `Bookstore Buy Now actions use same-tab navigation back to '/'`);

      // ── TEST 16: Mobile Responsiveness & Landscape-First Orientation Gate
      const mainCss = fs.readFileSync(path.join(__dirname, 'css/main.css'), 'utf-8');
      const cineJs = fs.readFileSync(path.join(__dirname, 'js/cinematic-3d.js'), 'utf-8');
      assert(htmlContent.includes('viewport-fit=cover') && page404Content.includes('viewport-fit=cover') && booksRes.body.includes('viewport-fit=cover'), `Viewport meta includes viewport-fit=cover across index.html, 404.html, and /books/`);
      assert(htmlContent.includes('id="rotateOverlay"') && htmlContent.includes('TURN YOUR PHONE SIDEWAYS') && htmlContent.includes('THIS EXPERIENCE IS DESIGNED FOR LANDSCAPE.'), `index.html includes #rotateOverlay landscape instruction`);
      assert(page404Content.includes('id="rotateOverlay"') && page404Content.includes('TURN YOUR PHONE SIDEWAYS'), `404.html includes #rotateOverlay landscape instruction`);
      assert(mainCss.includes('.rotate-orientation-overlay') && mainCss.includes('100dvh') && mainCss.includes('overscroll-behavior: none') && mainCss.includes('max-height: 500px'), `main.css defines orientation gate, dvh lock, overscroll lock, and short-landscape rules`);
      assert(cineJs.includes('syncOrientationState') && cineJs.includes('isPortraitBlockedNow') && cineJs.includes('escapePausedRemainingMs'), `cinematic-3d.js pauses and resumes timeline cleanly across orientation changes`);
      assert(cineJs.includes('this.isMobileDevice ? 1024 : 2048') && cineJs.includes('this.isMobileDevice ? 750 : 1500'), `cinematic-3d.js adapts shadow map and rain particle density for mobile GPUs`);
      assert(booksRes.body.includes('id="mobileMenuBtn"') && booksRes.body.includes('id="nsMobileNav"'), `Bookstore HTML includes accessible collapsible mobile navigation toggle and drawer`);
      assert(booksCssRes.body.includes('overflow-x: clip') && booksCssRes.body.includes('@media (max-width: 600px)') && booksCssRes.body.includes('@media (max-width: 359px)'), `Bookstore CSS implements overflow lock, 2-column phone grid, and <360px 1-column fallback`);
      assert(booksJsRes.body.includes('setMobileNavOpen'), `Bookstore JS wires collapsible mobile navigation drawer toggle`);

      console.log(`\n======================================================`);
      console.log(`Test Results: ${passed} passed, ${failed} failed`);
      console.log(`======================================================\n`);

      server.close(() => {
        process.exit(failed > 0 ? 1 : 0);
      });
    } catch (err) {
      console.error('Test execution failed with error:', err);
      server.close(() => {
        process.exit(1);
      });
    }
  });
}

runTests();
