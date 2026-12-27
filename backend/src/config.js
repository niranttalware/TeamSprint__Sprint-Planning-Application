const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/Team_Sprint',
  jwtSecret: process.env.JWT_SECRET,
};

if (!config.jwtSecret || config.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET is missing or too short. Run "npm run setup" in the main project folder.');
}

module.exports = config;
