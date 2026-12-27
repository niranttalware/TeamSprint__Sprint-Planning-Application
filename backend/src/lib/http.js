class HttpError extends Error {
  /** `field` names the form input the message belongs to, when there is one. */
  constructor(status, message, { field, code } = {}) {
    super(message);
    this.status = status;
    this.field = field;
    this.code = code;
  }
}

/** Lets async route handlers throw; Express 4 does not catch rejected promises itself. */
const route = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

module.exports = { HttpError, route };
