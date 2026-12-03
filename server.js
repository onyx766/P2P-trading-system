require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');
const db = require('./src/db');
const { tick } = require('./src/services');
const { loadUser } = require('./src/users');

// `npm run dev` passes --dev: the React app is then served straight from client/ by Vite, with hot reload.
// Without it (npm start) the built app in dist/ is served.
const dev = process.argv.includes('--dev');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { serveClient: false });
app.locals.io = io;

const sess = session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 3600 * 1000 }
});
io.engine.use(sess);

io.on('connection', (s) => {
  const u = loadUser(s.request.session && s.request.session.uid);
  if (!u || u.status === 'banned') return;
  s.join('user:' + u.id); s.join('role:' + u.role);
  s.on('watch', (id) => {
    const o = db.prepare('SELECT user_id FROM orders WHERE id=?').get(Number(id));
    if (o && (u.role !== 'user' || o.user_id === u.id)) s.join('order:' + Number(id));
  });
  s.on('unwatch', (id) => s.leave('order:' + Number(id)));
});

// ── JSON API (everything the React app talks to lives under /api) ──
const api = express.Router();
api.use(express.json({ limit: '100kb' }));
api.use(sess);
api.use((req, res, next) => {
  req.user = loadUser(req.session.uid);
  if (req.user && req.user.status === 'banned') { req.session.destroy(() => {}); req.user = null; }
  res.setHeader('Cache-Control', 'no-store');
  next();
});
api.use(require('./src/routes/auth'));
api.use(require('./src/routes/orders'));
api.use('/admin', require('./src/routes/admin'));
api.use((req, res) => res.status(404).json({ error: 'Not found.' }));
api.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') return res.status(400).json({ error: 'That request could not be read.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
app.use('/api', api);

// ── The React app ──
async function serveFrontend() {
  if (dev) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: { server } },
      appType: 'spa',
      // Two dev servers on one checkout must not share Vite's library cache, or each breaks the other's pages
      // when it re-prepares libraries. Set VITE_CACHE_DIR (for example node_modules/.vite-3000) on the second one.
      // Resolved from the project folder; Vite on its own would resolve it from client/.
      ...(process.env.VITE_CACHE_DIR && { cacheDir: path.resolve(__dirname, process.env.VITE_CACHE_DIR) }),
    });
    app.use(vite.middlewares);
    return;
  }
  const dist = path.join(__dirname, 'dist');
  const index = path.join(dist, 'index.html');
  if (!fs.existsSync(index)) throw new Error('No built frontend found in dist/. Run "npm run build" first (npm start does it for you).');
  app.use(express.static(dist, {
    index: false,
    // Vite puts a content hash in every file name under assets/, so those can be cached for good.
    setHeaders: (res, file) => { if (file.includes(path.sep + 'assets' + path.sep)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); }
  }));
  // Any other page URL (/dashboard, /orders/12, ...) is a route inside the React app, so it gets index.html.
  app.get('*', (req, res) => {
    if (path.extname(req.path)) return res.status(404).end();   // a missing file, not a page
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(index);
  });
}

serveFrontend().then(() => {
  setInterval(() => tick(io), 30 * 1000);
  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    console.log(`P2P Swap running at http://localhost:${port}${dev ? ' (dev mode, hot reload on)' : ''}`);
    require('./src/startup').notifyStartup(io).catch((e) => console.error('[startup]', e.message));
    require('./src/chain').network();   // start looking up which networks the RPC endpoints are on (live mode only)
  });
}).catch((e) => { console.error(e.message); process.exit(1); });
