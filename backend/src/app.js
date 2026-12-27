const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { HttpError } = require('./lib/http');
const { requireLogin, requireManager } = require('./middleware/auth');

const app = express();
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/team', requireLogin, requireManager, require('./routes/team'));
app.use('/api/sprints', requireLogin, requireManager, require('./routes/sprints'));
app.use('/api/tasks', requireLogin, require('./routes/tasks'));
app.use('/api/reports', requireLogin, require('./routes/reports'));
app.use('/api', (req, res, next) => next(new HttpError(404, 'Not found')));

// After "npm run build", the API also serves the website, so one server is enough.
const site = path.join(__dirname, '..', '..', 'frontend', 'dist', 'frontend', 'browser');
if (fs.existsSync(path.join(site, 'index.html'))) {
  app.use(express.static(site));
  app.get('*', (req, res) => res.sendFile(path.join(site, 'index.html')));
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, field: err.field, code: err.code });
  }
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ message: 'The request could not be read' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
});

module.exports = app;
