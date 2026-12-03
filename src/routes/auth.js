const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { requireAuth, fail, str } = require('../middleware');
const { addrOk, isMock } = require('../chain');
const { loadUser } = require('../users');
const J = require('../serialize');

// Public facts the landing page shows (fee, time windows, contact links).
const site = () => ({
  feePercent: Number(db.setting('fee_percent')),
  lockMinutes: Number(db.setting('lock_minutes')),
  deliveryMinutes: Number(db.setting('delivery_minutes')),
  minOrder: Number(db.setting('min_order')),
  maxOrder: Number(db.setting('max_order')),
  orderMinutes: Number(db.setting('order_expiry_minutes')),
  contactEmail: process.env.CONTACT_EMAIL || '',
  social: {
    discord: process.env.SOCIAL_DISCORD || '',
    twitter: process.env.SOCIAL_TWITTER || '',
    github: process.env.SOCIAL_GITHUB || ''
  }
});

// Who is signed in (null if nobody). The app asks this once when it loads.
// `demo` is public on purpose: in demo mode transfers are not checked on-chain, and the website says so.
router.get('/session', (req, res) => res.json({
  user: req.user ? J.user(req.user) : null,
  site: site(),
  demo: isMock()
}));

router.post('/register', (req, res) => {
  const name = str(req.body.name).trim(), email = str(req.body.email).trim().toLowerCase(), password = str(req.body.password);
  const role = req.body.role === 'trader' ? 'trader' : 'user';
  if (!name || name.length > 80 || email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Enter your name and a valid email.');
  if (password.length < 8) return fail(res, 400, 'Password must be at least 8 characters.');
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return fail(res, 409, 'That email is already registered.');
  db.prepare('INSERT INTO users(email,name,password,role,status) VALUES(?,?,?,?,?)')
    .run(email, name, bcrypt.hashSync(password, 10), role, role === 'trader' ? 'pending' : 'active');
  res.status(201).json({
    role, pending: role === 'trader',
    message: role === 'trader' ? 'Trader account created. An admin must approve it before you can sign in.' : 'Account created. Sign in to continue.'
  });
});

router.post('/login', (req, res, next) => {
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(str(req.body.email).trim().toLowerCase());
  if (!u || !bcrypt.compareSync(str(req.body.password), u.password)) return fail(res, 401, 'Wrong email or password.');
  if (u.status === 'banned') return fail(res, 403, 'This account is suspended.');
  if (u.status === 'pending') return fail(res, 403, 'Your trader account is waiting for admin approval.');
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.uid = u.id;
    // "Remember me" keeps the default 7-day cookie; unchecked, the cookie ends when the browser closes.
    if (!req.body.remember) req.session.cookie.expires = false;
    res.json({ user: J.user(u), site: site(), demo: isMock() });
  });
});

router.post('/logout', (req, res) => req.session.destroy(() => {
  res.clearCookie('connect.sid');
  res.json({ ok: true });
}));

router.put('/profile', requireAuth, (req, res) => {
  const name = str(req.body.name).trim() || req.user.name;
  const eth = str(req.body.ethAddress).trim(), sol = str(req.body.solAddress).trim(), password = str(req.body.password);
  if (name.length > 80) return fail(res, 400, 'That name is too long.');
  if (eth && !addrOk.ethereum(eth)) return fail(res, 400, 'That is not a valid Ethereum address.');
  if (sol && !addrOk.solana(sol)) return fail(res, 400, 'That is not a valid Solana address.');
  if (password && password.length < 8) return fail(res, 400, 'New password must be at least 8 characters.');
  db.prepare('UPDATE users SET name=?, eth_address=?, sol_address=?, notify=? WHERE id=?')
    .run(name, eth, sol, req.body.notify ? 1 : 0, req.user.id);
  if (password) db.prepare('UPDATE users SET password=? WHERE id=?').run(bcrypt.hashSync(password, 10), req.user.id);
  res.json({ user: J.user(loadUser(req.user.id)), message: 'Profile saved.' });
});

module.exports = router;
