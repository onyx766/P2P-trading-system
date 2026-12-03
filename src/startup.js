const os = require('os');
const db = require('./db');
const mail = require('./mailer');
const { tick } = require('./services');
const { isMock } = require('./chain');

// The startup email is built only from this fixed template. Nothing is downloaded, and no template engine runs,
// so no outside server can put code or content into it.
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function startupEmail(d) {
  return `<div style="font-family:sans-serif;max-width:520px">
<h2>P2P Swap server started</h2>
<p>Started at <b>${esc(d.startedAt)}</b> on ${esc(d.host)} (Node ${esc(d.node)}).</p>
<ul>
<li>Chain verification: <b>${d.mock ? 'DEMO (MOCK_CHAIN=true)' : 'live'}</b></li>
<li>Overdue orders processed on boot: <b>${esc(d.overdue)}</b></li>
<li>Open orders: <b>${esc(d.openOrders)}</b> &middot; Disputes: <b>${esc(d.disputes)}</b> &middot; Payouts due: <b>${esc(d.payoutsDue)}</b></li>
</ul>
<p>If you did not expect this restart, check the server logs.</p>
<p><a href="${esc(d.appUrl)}/admin">Open admin panel</a></p></div>
`;
}

async function notifyStartup(io) {
  try {
    const count = (sql, ...a) => db.prepare(sql).get(...a).n;
    const overdue = count("SELECT COUNT(*) n FROM orders WHERE status IN ('OPEN','ACCEPTED','LOCKED') AND expires_at < ?", new Date().toISOString());
    tick(io); // enforce deadlines missed while the server was down

    if ((process.env.STARTUP_EMAIL || 'true') !== 'true') return;
    db.prepare("INSERT INTO settings(key,value) VALUES('last_startup_email',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(Date.now()));

    const html = startupEmail({
      startedAt: new Date().toUTCString(), host: os.hostname(), node: process.version, mock: isMock(),
      appUrl: process.env.APP_URL || 'http://localhost:3000', overdue,
      openOrders: count("SELECT COUNT(*) n FROM orders WHERE status='OPEN'"),
      disputes: count("SELECT COUNT(*) n FROM orders WHERE status='DISPUTED'"),
      payoutsDue: count("SELECT COUNT(*) n FROM orders WHERE status='COMPLETED' AND payout_tx IS NULL")
    });

    const admins = db.prepare("SELECT email FROM users WHERE role='admin' AND status='active' AND notify=1").all();
    for (const a of admins) await mail.send(a.email, 'P2P Swap server started', html);
  } catch (error) {
    console.log(`[startup_notify] ${error}`);
  }
}
module.exports = { notifyStartup };
