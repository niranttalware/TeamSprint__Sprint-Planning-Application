const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');
const { upgradeToTeams } = require('./lib/upgrade');

mongoose
  .connect(config.mongoUrl, { serverSelectionTimeoutMS: 8000 })
  .then(async () => {
    console.log('Connected to MongoDB');
    await upgradeToTeams();
    app.listen(config.port, () => console.log(`API is listening on port ${config.port}`));
  })
  .catch((err) => {
    console.error('Could not start. Is the MongoDB service running?\n', err.message);
    process.exit(1);
  });
