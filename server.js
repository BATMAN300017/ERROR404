/**
 * server.js — Production / Development HTTP Server for Night Shelf & The Last Lighthouse
 *
 * Requirements:
 *   - Serves static assets (CSS, JS, etc.) with correct MIME types and HTTP 200.
 *   - Serves "/" with HTTP 200 (Night Shelf Bookstore).
 *   - Redirects "/books" and "/books/" to "/" with HTTP 301.
 *   - Serves any nonexistent route (including "/beyond-the-map") with a GENUINE HTTP 404
 *     and the complete The Last Lighthouse 404 experience!
 *   - Zero external dependencies (runs with standard Node.js).
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.wav':  'audio/wav',
  '.mp3':  'audio/mpeg',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
};

function serveFile(res, filePath, statusCode = 200) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('500 Internal Server Error');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(statusCode, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  });
}

function handle404(req, res) {
  // Check if 404.html or index.html exists to serve as the 404 experience
  const page404 = path.join(PUBLIC_DIR, '404.html');
  const indexPage = path.join(PUBLIC_DIR, 'index.html');

  const fileToServe = fs.existsSync(page404) ? page404 : indexPage;

  if (fs.existsSync(fileToServe)) {
    serveFile(res, fileToServe, 404);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found — The Last Lighthouse');
  }
}

const server = http.createServer((req, res) => {
  // Parse clean path
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  // Redirect legacy /books/ entry cleanly to root Bookstore (/)
  if (pathname === '/books' || pathname === '/books/') {
    res.writeHead(301, {
      'Location': '/',
      'Cache-Control': 'no-cache, must-revalidate'
    });
    res.end();
    return;
  }

  // Normalize path to prevent directory traversal
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  }

  const targetPath = path.join(PUBLIC_DIR, safePath);

  // Check if target is a file inside PUBLIC_DIR
  fs.stat(targetPath, (err, stats) => {
    if (!err && stats.isFile()) {
      // Existing file -> serve HTTP 200
      serveFile(res, targetPath, 200);
    } else if (!err && stats.isDirectory()) {
      const subIndex = path.join(targetPath, 'index.html');
      if (fs.existsSync(subIndex)) {
        serveFile(res, subIndex, 200);
      } else {
        // Nonexistent sub-resource -> Genuine HTTP 404
        handle404(req, res);
      }
    } else {
      // Route does NOT exist -> Return genuine HTTP 404 with 404 page!
      handle404(req, res);
    }
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[The Last Lighthouse] Server running on http://localhost:${PORT}`);
    console.log(`[The Last Lighthouse] Genuine HTTP 404 responses active for all unknown routes.`);
  });
}

module.exports = server;
