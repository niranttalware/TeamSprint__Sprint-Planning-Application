const mongoose = require('mongoose');
const { HttpError } = require('./http');
const { isValidDate } = require('./dates');

// Each check returns a clean value or throws a 400 naming the field.
// Requiring real strings also stops query objects such as {"$ne": null} reaching MongoDB.
const fail = (field, message) => { throw new HttpError(400, message, { field }); };

function text(body, field, label, { max = 120, required = true } = {}) {
  const value = body?.[field] ?? '';
  if (typeof value !== 'string') fail(field, `${label} must be text`);
  const clean = value.trim();
  if (required && !clean) fail(field, `${label} is required`);
  if (clean.length > max) fail(field, `${label} can be at most ${max} characters`);
  return clean;
}

function email(body) {
  const value = text(body, 'email', 'Email', { max: 200 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) fail('email', 'Enter a valid email address');
  return value;
}

function password(body, field = 'password', label = 'Password') {
  const value = body?.[field];
  if (typeof value !== 'string' || value.length < 8) fail(field, `${label} must be at least 8 characters`);
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(value) > 72) fail(field, `${label} is too long`);
  return value;
}

function date(body, field, label) {
  const value = body?.[field];
  if (!value) fail(field, `${label} is required`);
  if (!isValidDate(value)) fail(field, `${label} is not a valid date`);
  return value;
}

function hours(body, field, label, { required = true, min = 0.25 } = {}) {
  const value = body?.[field];
  if (value === undefined || value === null || value === '') {
    if (required) fail(field, `${label} is required`);
    return null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(field, `${label} must be a number`);
  if (value < min) fail(field, min ? `${label} must be at least ${min}` : `${label} cannot be negative`);
  if (value > 1000) fail(field, `${label} can be at most 1000`);
  return Math.round(value * 100) / 100;
}

function oneOf(body, field, label, options) {
  if (!options.includes(body?.[field])) fail(field, `${label} must be one of: ${options.join(', ')}`);
  return body[field];
}

function id(value, notFound, field) {
  if (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value)) {
    throw new HttpError(field ? 400 : 404, notFound, { field });
  }
  return value;
}

module.exports = { text, email, password, date, hours, oneOf, id, fail };
