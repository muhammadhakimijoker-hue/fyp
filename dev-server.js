// Local development server: serves ./public and runs the same /api/solve handler Vercel uses.
//   npm run dev            -> http://localhost:3000   (needs GEMINI_API_KEY in .env.local)
//   MOCK_GEMINI=1 npm run dev  -> fake AI answers, no key/network needed (UI testing)
const http = require('http');
const fs = require('fs');
const path = require('path');

try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env.local'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#') && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* no .env.local – fine */ }

if (process.env.MOCK_GEMINI) {
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    if (String(url).includes('generativelanguage.googleapis.com')) {
      const body = JSON.parse(opts.body);
      const parts = body.contents[0].parts;
      const text = parts.filter((p) => p.text).map((p) => p.text.split('\n')[0]).join(' ');
      const hasImage = parts.some((p) => p.inline_data);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: `MOCK SOLUTION\nQuestion: ${text}\nImage attached: ${hasImage}\nStep 1: …\nFinal answer: 42` }] } }] }), { status: 200 });
    }
    return realFetch(url, opts);
  };
  console.log('MOCK_GEMINI enabled – AI answers are fake.');
}

const handler = require('./api/solve.js');
const PUBLIC = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/solve') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = null; }
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
      handler(req, res);
    });
    return;
  }
  const rel = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) { res.statusCode = 403; return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
}).listen(process.env.PORT || 3000, () => console.log(`MathSmart on http://localhost:${process.env.PORT || 3000}`));
