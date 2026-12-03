const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireRole, wrap, fail, str, num } = require('../middleware');
const { verifyTransfer, addrOk, escrowAddress, isMock, network } = require('../chain');
const S = require('../services');
const J = require('../serialize');

const CHAINS = ['ethereum', 'solana'];
const getOrder = (id) => db.prepare('SELECT o.*,u.name user_name,u.email user_email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?').get(Number(id));
const txUsed = (tx, id) => db.prepare('SELECT 1 FROM orders WHERE (lock_tx=? OR deliver_tx=?) AND id!=?').get(tx, tx, id);
const winnerBid = (o) => o.accepted_bid_id ? db.prepare('SELECT b.*,t.name trader_name,t.email trader_email FROM bids b JOIN users t ON t.id=b.trader_id WHERE b.id=?').get(o.accepted_bid_id) : null;
const setting = (k) => Number(db.setting(k));

// ── Lists ──

// A user's own orders.
router.get('/orders', requireRole('user'), (req, res) => {
  const orders = db.prepare('SELECT o.*,(SELECT COUNT(*) FROM bids WHERE order_id=o.id) bid_count,(SELECT MAX(receive_amount) FROM bids WHERE order_id=o.id) best FROM orders o WHERE user_id=? ORDER BY id DESC').all(req.user.id);
  res.json({ orders: orders.map(J.orderRow) });
});

// Limits and defaults for the "new order" form. (Registered before /orders/:id so "config" is not read as an id.)
router.get('/orders/config', requireRole('user'), (req, res) => res.json({
  min: setting('min_order'), max: setting('max_order'), expiry: setting('order_expiry_minutes'),
  feePercent: setting('fee_percent'), lockMinutes: setting('lock_minutes'), deliveryMinutes: setting('delivery_minutes')
}));

// Everything on the trader desk: orders open for bids, the trader's own bids, and their totals.
router.get('/trader/desk', requireRole('trader'), (req, res) => {
  const id = req.user.id;
  const open = db.prepare("SELECT o.*,(SELECT MAX(receive_amount) FROM bids WHERE order_id=o.id) best,(SELECT receive_amount FROM bids WHERE order_id=o.id AND trader_id=?) my_bid FROM orders o WHERE status='OPEN' ORDER BY id DESC").all(id);
  const mine = db.prepare('SELECT b.*,o.amount,o.status order_status,o.from_chain,o.to_chain,o.expires_at order_expires_at FROM bids b JOIN orders o ON o.id=b.order_id WHERE b.trader_id=? ORDER BY b.id DESC').all(id);
  const won = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(o.amount),0) vol FROM orders o JOIN bids b ON b.id=o.accepted_bid_id WHERE b.trader_id=? AND o.status='COMPLETED'").get(id);
  res.json({ open: open.map(J.orderRow), mine: mine.map(J.myBidRow), won: { count: won.n, volume: won.vol }, feePercent: setting('fee_percent') });
});

// ── Create ──

router.post('/orders', requireRole('user'), (req, res) => {
  const from_chain = str(req.body.fromChain), to_chain = str(req.body.toChain), dest_address = str(req.body.destAddress).trim();
  const amount = num(req.body.amount), min_receive = num(req.body.minReceive);
  const err = (m) => fail(res, 400, m);
  if (!CHAINS.includes(from_chain) || !CHAINS.includes(to_chain) || from_chain === to_chain) return err('Choose two different chains.');
  if (!(amount >= setting('min_order') && amount <= setting('max_order'))) return err(`Amount must be between ${db.setting('min_order')} and ${db.setting('max_order')} USDT.`);
  if (!(min_receive > 0 && min_receive <= amount)) return err('Minimum receive must be more than 0 and at most the order amount.');
  if (!addrOk[to_chain](dest_address)) return err(`That is not a valid ${to_chain} address.`);
  const minutes = Math.min(Math.max(num(req.body.expiry) || 60, 5), 1440);
  const id = Number(db.prepare('INSERT INTO orders(user_id,amount,from_chain,to_chain,dest_address,min_receive,expires_at) VALUES(?,?,?,?,?,?,?)')
    .run(req.user.id, amount, from_chain, to_chain, dest_address, min_receive, S.inMinutes(minutes)).lastInsertRowid);
  S.addEvent(id, 'Order created.');
  S.notifyNewOrder(getOrder(id));                        // emails traders in background
  const io = req.app.locals.io;
  io.to('role:trader').emit('order:new', { id, amount, from_chain, to_chain });
  S.touch(io, id);
  res.status(201).json({ id, message: 'Order published. Traders have been notified.' });
});

// ── One order ──

router.get('/orders/:id', requireAuth, (req, res) => {
  const o = getOrder(req.params.id);
  const u = req.user;
  if (!o || (u.role === 'user' && o.user_id !== u.id)) return fail(res, 404, 'Order not found.');
  const win = winnerBid(o);
  let bids = db.prepare('SELECT b.*,t.name trader_name FROM bids b JOIN users t ON t.id=b.trader_id WHERE order_id=? ORDER BY receive_amount DESC, b.id').all(o.id);
  const best = bids.length ? bids[0].receive_amount : null;
  const myBid = u.role === 'trader' ? bids.find(b => b.trader_id === u.id) : null;
  if (u.role === 'trader') bids = bids.filter(b => b.trader_id === u.id);   // traders see only their own bid
  const events = db.prepare('SELECT * FROM events WHERE order_id=? ORDER BY id DESC').all(o.id);
  const isOwner = o.user_id === u.id, isWinner = !!win && win.trader_id === u.id;

  // Escrow details go only to the people who act on them: the owner (to pay in) and admins (to pay out).
  const showEscrow = isOwner || u.role === 'admin';
  const escrow = showEscrow ? escrowAddress(o.from_chain) || null : null;
  const token = showEscrow && o.from_chain === 'ethereum' ? process.env.ETH_USDT_CONTRACT || null : null;
  const net = network();
  // "Pay from wallet" is offered only for a live Ethereum order whose network and addresses are all known.
  const walletPay = isOwner && !isMock() && o.from_chain === 'ethereum' && net.ethChainId && addrOk.ethereum(escrow) && addrOk.ethereum(token)
    ? { chainId: net.ethChainId, token, to: escrow } : null;
  // Admins settle from escrow on the order's source chain, so they get both parties' saved addresses there, and emails.
  const savedAddress = (uid) => {
    const r = db.prepare('SELECT eth_address,sol_address FROM users WHERE id=?').get(uid);
    return (r && (o.from_chain === 'ethereum' ? r.eth_address : r.sol_address)) || null;
  };
  const adminInfo = u.role === 'admin' ? {
    userEmail: o.user_email, refundAddress: savedAddress(o.user_id),
    traderEmail: win ? win.trader_email : null, payoutAddress: win ? savedAddress(win.trader_id) : null
  } : null;

  res.json({
    order: J.order(o, u),
    bids: bids.map(J.bid), best, myBid: myBid ? J.bid(myBid) : null,
    win: win ? { id: win.id, traderName: win.trader_name, receiveAmount: win.receive_amount } : null,
    events: events.map(J.event),
    isOwner, isWinner, demo: isMock(),
    escrow, walletPay, network: net, adminInfo,
    payout: o.amount - (o.fee || 0),
    feePercent: setting('fee_percent'), lockMinutes: setting('lock_minutes'), deliveryMinutes: setting('delivery_minutes')
  });
});

router.post('/orders/:id/bid', requireRole('trader'), (req, res) => {
  const o = getOrder(req.params.id);
  const amt = num(req.body.receiveAmount);
  if (!o || o.status !== 'OPEN' || new Date(o.expires_at) < new Date()) return fail(res, 409, 'This order is no longer open.');
  if (!(amt >= o.min_receive && amt <= o.amount)) return fail(res, 400, `Your bid must be between ${o.min_receive} and ${o.amount} USDT.`);
  db.prepare(`INSERT INTO bids(order_id,trader_id,receive_amount,note) VALUES(?,?,?,?)
    ON CONFLICT(order_id,trader_id) DO UPDATE SET receive_amount=excluded.receive_amount, note=excluded.note, created_at=CURRENT_TIMESTAMP`)
    .run(o.id, req.user.id, amt, str(req.body.note).slice(0, 200));
  S.addEvent(o.id, `New bid: ${amt} ${o.token} delivered.`);
  S.emailUser(o.user_id, `New bid on order #${o.id}`, `A trader offers to deliver ${amt} ${o.token} on ${o.to_chain}.`, o.id);
  const io = req.app.locals.io;
  io.to('order:' + o.id).emit('order:update', { id: o.id });
  S.touch(io, o.id);
  res.json({ message: 'Bid placed. You can improve it any time before the user accepts.' });
});

router.post('/orders/:id/accept/:bidId', requireRole('user'), (req, res) => {
  const o = getOrder(req.params.id);
  const bid = db.prepare('SELECT * FROM bids WHERE id=? AND order_id=?').get(Number(req.params.bidId), Number(req.params.id));
  if (!o || o.user_id !== req.user.id || o.status !== 'OPEN' || !bid) return fail(res, 409, 'Cannot accept this bid.');
  const fee = +(o.amount * setting('fee_percent') / 100).toFixed(6);
  db.prepare("UPDATE bids SET status=CASE WHEN id=? THEN 'ACCEPTED' ELSE 'REJECTED' END WHERE order_id=?").run(bid.id, o.id);
  S.setStatus(req.app.locals.io, o.id, 'ACCEPTED', `Bid of ${bid.receive_amount} accepted. Waiting for the user to lock funds.`,
    { accepted_bid_id: bid.id, fee, expires_at: S.inMinutes(db.setting('lock_minutes')) });
  S.emailUser(bid.trader_id, `Your bid won order #${o.id}`, `The user accepted your bid of ${bid.receive_amount}. Wait for the funds-locked email before sending anything.`, o.id);
  res.json({ message: `Bid accepted. Lock your funds within ${db.setting('lock_minutes')} minutes.` });
});

router.post('/orders/:id/lock', requireRole('user'), wrap(async (req, res) => {
  const o = getOrder(req.params.id);
  const tx = str(req.body.tx).trim();
  if (!o || o.user_id !== req.user.id || o.status !== 'ACCEPTED') return fail(res, 409, 'Funds cannot be locked for this order now.');
  if (txUsed(tx, o.id)) return fail(res, 409, 'That transaction was already used on another order.');
  const v = await verifyTransfer(o.from_chain, tx, escrowAddress(o.from_chain), o.amount);
  if (!v.ok) return fail(res, 400, v.error);
  const win = winnerBid(o);
  S.setStatus(req.app.locals.io, o.id, 'LOCKED', 'Funds locked in escrow. Trader must deliver now.',
    { lock_tx: tx, expires_at: S.inMinutes(db.setting('delivery_minutes')) });
  S.emailUser(win.trader_id, `Order #${o.id}: funds locked, deliver now`, `Send ${win.receive_amount} ${o.token} to ${o.dest_address} on ${o.to_chain} within ${db.setting('delivery_minutes')} minutes, then submit the tx hash.`, o.id);
  res.json({ message: 'Funds locked. The trader has been told to deliver.' });
}));

router.post('/orders/:id/deliver', requireRole('trader'), wrap(async (req, res) => {
  const o = getOrder(req.params.id), win = o && winnerBid(o);
  const tx = str(req.body.tx).trim();
  if (!o || !win || win.trader_id !== req.user.id || o.status !== 'LOCKED') return fail(res, 409, 'You cannot deliver on this order now.');
  if (txUsed(tx, o.id)) return fail(res, 409, 'That transaction was already used on another order.');
  const v = await verifyTransfer(o.to_chain, tx, o.dest_address, win.receive_amount);
  if (!v.ok) return fail(res, 400, v.error);
  S.setStatus(req.app.locals.io, o.id, 'DELIVERED', 'Trader delivered. Waiting for user confirmation.', { deliver_tx: tx });
  S.emailUser(o.user_id, `Order #${o.id}: funds delivered`, `The trader sent ${win.receive_amount} ${o.token} to your ${o.to_chain} address. Please confirm receipt.`, o.id);
  res.json({ message: 'Delivery recorded. The user will confirm and the payout will be released.' });
}));

router.post('/orders/:id/confirm', requireRole('user'), (req, res) => {
  const o = getOrder(req.params.id), win = o && winnerBid(o);
  if (!o || o.user_id !== req.user.id || o.status !== 'DELIVERED') return fail(res, 409, 'Nothing to confirm.');
  S.setStatus(req.app.locals.io, o.id, 'COMPLETED', 'User confirmed receipt. Payout pending from escrow.');
  S.emailUser(win.trader_id, `Order #${o.id} completed`, 'The user confirmed receipt. Your payout will be released from escrow.', o.id);
  res.json({ message: 'Trade completed. Thanks!' });
});

router.post('/orders/:id/dispute', requireAuth, (req, res) => {
  const o = getOrder(req.params.id), win = o && winnerBid(o);
  const reason = str(req.body.reason).trim().slice(0, 300);
  const party = o && (o.user_id === req.user.id || (win && win.trader_id === req.user.id));
  if (!party || !['LOCKED', 'DELIVERED'].includes(o.status) || !reason) return fail(res, 400, 'Cannot open a dispute (a reason is required).');
  S.setStatus(req.app.locals.io, o.id, 'DISPUTED', `Dispute opened by ${req.user.role}: ${reason}`, { dispute_reason: reason });
  res.json({ message: 'Dispute opened. An admin will review it.' });
});

router.post('/orders/:id/cancel', requireRole('user'), (req, res) => {
  const o = getOrder(req.params.id);
  if (!o || o.user_id !== req.user.id || !['OPEN', 'ACCEPTED'].includes(o.status)) return fail(res, 409, 'This order cannot be cancelled.');
  db.prepare("UPDATE bids SET status='REJECTED' WHERE order_id=?").run(o.id);
  S.setStatus(req.app.locals.io, o.id, 'CANCELLED', 'Order cancelled by user.');
  res.json({ message: 'Order cancelled.' });
});

module.exports = router;
