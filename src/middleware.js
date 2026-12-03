// Shared helpers for the JSON API. Errors are always { error: "message" } with a matching HTTP status.
const fail = (res, status, error) => res.status(status).json({ error });

const requireAuth = (req, res, next) => req.user ? next() : fail(res, 401, 'Please sign in first.');
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return fail(res, 401, 'Please sign in first.');
  return roles.includes(req.user.role) ? next() : fail(res, 403, 'You do not have access to this page.');
};
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// JSON bodies can hold anything, so read fields through these instead of trusting their type.
const str = (v) => typeof v === 'string' ? v : '';
const num = (v) => typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

module.exports = { fail, requireAuth, requireRole, wrap, str, num };
