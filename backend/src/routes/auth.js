const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/user');
const check = require('../lib/validate');
const { HttpError, route } = require('../lib/http');
const { createToken, loadUser } = require('../middleware/auth');

const router = express.Router();

// Slows down password guessing. Successful logins do not count.
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many failed attempts. Try again in 15 minutes.' },
});

const session = (user) => ({ token: createToken(user), user: user.toView() });

router.get('/setup', route(async (req, res) => {
  res.json({ needsSetup: (await User.countDocuments()) === 0 });
}));

// Only the very first account can be created without logging in. It becomes the admin.
router.post('/setup', route(async (req, res) => {
  if (await User.countDocuments()) throw new HttpError(403, 'Setup is already complete. Please log in.');
  const user = await User.create({
    name: check.text(req.body, 'name', 'Name', { max: 80 }),
    email: check.email(req.body),
    passwordHash: await User.hashPassword(check.password(req.body)),
    role: 'admin',
  });
  res.status(201).json(session(user));
}));

router.post('/login', loginLimit, route(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Enter your email and password');
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const matches = user && await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new HttpError(401, 'Email or password is incorrect');
  if (!user.active) throw new HttpError(403, 'This account is switched off. Ask your manager.');
  res.json(session(user));
}));

router.get('/me', loadUser, (req, res) => res.json(req.user.toView()));

router.post('/password', loadUser, loginLimit, route(async (req, res) => {
  const user = await User.findById(req.user.id).select('+passwordHash');
  const current = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  if (!await bcrypt.compare(current, user.passwordHash)) {
    check.fail('currentPassword', 'Current password is incorrect');
  }
  const next = check.password(req.body, 'newPassword', 'New password');
  if (next === current) check.fail('newPassword', 'Choose a password you are not using now');
  user.passwordHash = await User.hashPassword(next);
  user.mustChangePassword = false;
  user.tokenVersion += 1;
  await user.save();
  res.json(session(user));
}));

module.exports = router;
