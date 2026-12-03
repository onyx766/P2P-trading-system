// Shapes database rows into the JSON the React app receives.
// Every field is listed by hand so nothing private (password hashes, other people's emails) can leak by accident.

// SQLite's CURRENT_TIMESTAMP is "YYYY-MM-DD HH:MM:SS" in UTC; expires_at is already ISO. Send ISO either way.
const iso = (s) => !s ? null : (s.includes('T') ? s : s.replace(' ', 'T') + 'Z');

const user = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, status: u.status,
  ethAddress: u.eth_address || '', solAddress: u.sol_address || '', notify: !!u.notify
});

// Admin's user list.
const userRow = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, createdAt: iso(u.created_at) });

// One line in an order list (dashboards, admin tables).
const orderRow = (o) => ({
  id: o.id, amount: o.amount, token: o.token, fromChain: o.from_chain, toChain: o.to_chain,
  minReceive: o.min_receive, status: o.status, expiresAt: iso(o.expires_at), createdAt: iso(o.created_at),
  payoutTx: o.payout_tx || null,
  ...(o.bid_count !== undefined && { bidCount: o.bid_count }),
  ...(o.best !== undefined && { best: o.best }),
  ...(o.my_bid !== undefined && { myBid: o.my_bid }),
  ...(o.user_email !== undefined && { userEmail: o.user_email })
});

// The full order, for the order page. `viewer` decides whether the owner's name is included.
const order = (o, viewer) => ({
  id: o.id, amount: o.amount, token: o.token, fromChain: o.from_chain, toChain: o.to_chain,
  destAddress: o.dest_address, minReceive: o.min_receive, status: o.status,
  expiresAt: iso(o.expires_at), createdAt: iso(o.created_at), fee: o.fee || 0,
  lockTx: o.lock_tx || null, deliverTx: o.deliver_tx || null, payoutTx: o.payout_tx || null, refundTx: o.refund_tx || null,
  disputeReason: o.dispute_reason || null,
  ...(viewer.role !== 'user' && { userName: o.user_name })
});

const bid = (b) => ({
  id: b.id, traderName: b.trader_name, receiveAmount: b.receive_amount, note: b.note || '', status: b.status, createdAt: iso(b.created_at)
});

// A trader's own bid joined with a little of its order, for the trader desk.
const myBidRow = (b) => ({
  id: b.id, orderId: b.order_id, receiveAmount: b.receive_amount, status: b.status, createdAt: iso(b.created_at),
  amount: b.amount, orderStatus: b.order_status, fromChain: b.from_chain, toChain: b.to_chain, orderExpiresAt: iso(b.order_expires_at)
});

const event = (e) => ({ id: e.id, message: e.message, createdAt: iso(e.created_at) });

module.exports = { iso, user, userRow, orderRow, order, bid, myBidRow, event };
