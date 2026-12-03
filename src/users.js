const db = require('./db');

// The signed-in user for a session, without the password hash. Used by the API and by socket.io.
const loadUser = (uid) => uid
  ? db.prepare('SELECT id,name,email,role,status,eth_address,sol_address,notify FROM users WHERE id=?').get(uid) || null
  : null;

module.exports = { loadUser };
