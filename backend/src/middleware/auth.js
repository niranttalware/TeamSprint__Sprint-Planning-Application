const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/user');
const { LEAD_ROLES, isAdmin } = require('../lib/access');
const { HttpError, route } = require('../lib/http');

const createToken = (user) =>
  jwt.sign({ sub: user.id, v: user.tokenVersion }, config.jwtSecret, { expiresIn: '8h' });

/** Checks the token and loads the user on every request, so role changes apply immediately. */
const loadUser = route(async (req, res, next) => {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  let payload;
  try {
    if (scheme !== 'Bearer') throw new Error('No token');
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Please log in');
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.active || user.tokenVersion !== payload.v) throw new HttpError(401, 'Please log in again');
  req.user = user;
  next();
});

const requireNewPassword = (req, res, next) =>
  next(req.user.mustChangePassword
    ? new HttpError(403, 'Choose your own password first', { code: 'PASSWORD_CHANGE_REQUIRED' })
    : undefined);

const requireLogin = [loadUser, requireNewPassword];

const requireManager = (req, res, next) =>
  next(LEAD_ROLES.includes(req.user.role) ? undefined : new HttpError(403, 'Only managers can do this'));

const requireAdmin = (req, res, next) =>
  next(isAdmin(req.user) ? undefined : new HttpError(403, 'Only the admin can do this'));

module.exports = { createToken, loadUser, requireLogin, requireManager, requireAdmin };
