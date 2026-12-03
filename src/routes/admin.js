const router = require('express').Router();
const db = require('../db');
const { requireRole, fail, str, num } = require('../middleware');
const S = require('../services');
const J = require('../serialize');

router.use(requireRole('admin'));

const STATUSES = ['OPEN', 'ACCEPTED', 'LOCKED', 'DELIVERED', 'COMPLETED', 'DISPUTED', 'REFUNDED', 'CANCELLED', 'EXPIRED'];

router.get('/overview', (req, res) => {
  const count = (sql) => db.prepare(sql).get().n;
  const stats = {
    users: count("SELECT COUNT(*) n FROM users WHERE role='user'"),
    traders: count("SELECT COUNT(*) n FROM users WHERE role='trader' AND status='active'"),
    pending: count("SELECT COUNT(*) n FROM users WHERE status='pending'"),
    open: count("SELECT COUNT(*) n FROM orders WHERE status='OPEN'"),
    disputes: count("SELECT COUNT(*) n FROM orders WHERE status='DISPUTED'"),
    payouts: count("SELECT COUNT(*) n FROM orders WHERE status='COMPLETED' AND payout_tx IS NULL"),
    volume: count("SELECT COALESCE(SUM(amount),0) n FROM orders WHERE status='COMPLETED'"),
    fees: count("SELECT COALESCE(SUM(fee),0) n FROM orders WHERE status='COMPLETED'")
  };
  const attention = db.prepare("SELECT * FROM orders WHERE status='DISPUTED' OR (status='COMPLETED' AND payout_tx IS NULL) ORDER BY id DESC LIMIT 20").all();
  res.json({ stats, attention: attention.map(J.orderRow) });
});

router.get('/users', (req, res) => {
  const users = db.prepare("SELECT * FROM users WHERE role!='admin' ORDER BY (status='pending') DESC, id DESC").all();
  res.json({ users: users.map(J.userRow) });
});

router.post('/users/:id/:action', (req, res) => {
  const actions = {
    approve: { status: 'active', message: 'Trader approved.' },
    ban: { status: 'banned', message: 'Account suspended.' },
    unban: { status: 'active', message: 'Account restored.' }
  };
  const action = actions[req.params.action];
  const target = db.prepare("SELECT * FROM users WHERE id=? AND role!='admin'").get(Number(req.params.id));
  if (!action || !target) return fail(res, 404, 'That user or action does not exist.');
  db.prepare('UPDATE users SET status=? WHERE id=?').run(action.status, target.id);
  if (req.params.action === 'approve') require('../mailer').send(target.email, 'Your trader account is approved', '<p>You can now sign in and start bidding.</p>');
  res.json({ message: action.message });
});

router.get('/orders', (req, res) => {
  const st = STATUSES.includes(req.query.status) ? req.query.status : '';
  const orders = st
    ? db.prepare('SELECT o.*,u.email user_email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status=? ORDER BY o.id DESC').all(st)
    : db.prepare('SELECT o.*,u.email user_email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC').all();
  res.json({ orders: orders.map(J.orderRow) });
});

// decision: complete (dispute -> pay trader) | refund (dispute -> return to user) | payout (record payout tx)
router.post('/orders/:id/resolve', (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id=?').get(Number(req.params.id));
  const decision = str(req.body.decision), tx = str(req.body.tx).trim();
  const io = req.app.locals.io;
  if (!o) return fail(res, 404, 'Order not found.');
  const win = o.accepted_bid_id ? db.prepare('SELECT trader_id FROM bids WHERE id=?').get(o.accepted_bid_id) : null;
  if (o.status === 'DISPUTED' && decision === 'complete') {
    S.setStatus(io, o.id, 'COMPLETED', 'Admin resolved dispute in favour of the trader. Payout pending.');
    if (win) S.emailUser(win.trader_id, `Order #${o.id} dispute resolved`, 'The admin ruled in your favour. Payout will be released.', o.id);
  } else if (o.status === 'DISPUTED' && decision === 'refund') {
    S.setStatus(io, o.id, 'REFUNDED', 'Admin refunded the user' + (tx ? ` (tx ${tx})` : '') + '.', { refund_tx: tx || null });
    S.emailUser(o.user_id, `Order #${o.id} refunded`, 'The admin refunded your locked funds.', o.id);
  } else if (o.status === 'COMPLETED' && decision === 'payout' && tx) {
    db.prepare('UPDATE orders SET payout_tx=? WHERE id=?').run(tx, o.id);
    S.addEvent(o.id, `Payout sent to trader (tx ${tx}).`);
    if (win) S.emailUser(win.trader_id, `Order #${o.id} payout sent`, `Your payout was sent. Tx: ${tx}`, o.id);
    io.to('order:' + o.id).emit('order:update', { id: o.id, status: o.status });
    S.touch(io, o.id);
  } else return fail(res, 409, 'That action is not valid for this order.');
  res.json({ message: 'Saved.' });
});

const settingsValues = () => {
  const values = {}; for (const k of Object.keys(db.defaults)) values[k] = Number(db.setting(k));
  return values;
};
router.get('/settings', (req, res) => res.json({ values: settingsValues() }));

router.put('/settings', (req, res) => {
  const next = {};
  for (const k of Object.keys(db.defaults)) {
    const v = num(req.body[k]);
    if (!Number.isFinite(v) || v < 0) return fail(res, 400, 'Every setting must be a number of 0 or more.');
    next[k] = v;
  }
  if (next.fee_percent > 100) return fail(res, 400, 'The platform fee cannot be more than 100%.');
  if (next.min_order > next.max_order) return fail(res, 400, 'The minimum order cannot be larger than the maximum order.');
  for (const k of ['order_expiry_minutes', 'lock_minutes', 'delivery_minutes'])
    if (next[k] < 1) return fail(res, 400, 'Time windows must be at least 1 minute.');
  const save = db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  for (const [k, v] of Object.entries(next)) save.run(k, String(v));
  res.json({ values: settingsValues(), message: 'Settings saved.' });
});

module.exports = router;
