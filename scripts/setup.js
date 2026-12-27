// First-time setup: creates backend/.env with a random secret and installs packages.
const { execSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const envFile = path.join(root, 'backend', '.env');

if (fs.existsSync(envFile)) {
  console.log('backend/.env already exists, keeping it.');
} else {
  const example = fs.readFileSync(path.join(root, 'backend', '.env.example'), 'utf8');
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(envFile, example.replace('JWT_SECRET=', `JWT_SECRET=${secret}`));
  console.log('Created backend/.env');
}

for (const dir of ['.', 'backend', 'frontend']) {
  console.log(`\nInstalling packages in ${dir}`);
  execSync('npm install --no-fund --no-audit', { cwd: path.join(root, dir), stdio: 'inherit' });
}
console.log('\nSetup finished. Run "npm start", then open http://localhost:4300');
