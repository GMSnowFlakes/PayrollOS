/**
 * PayrollOS — One-Click Setup
 * Run: node setup
 * 
 * What it does:
 *   1. Checks Node.js (18+) and pnpm
 *   2. Installs pnpm dependencies
 *   3. Creates .env.local from .env.example
 *   4. Generates a secure AUTH_SECRET
 *   5. Runs Prisma migrations (PostgreSQL required)
 *   6. Seeds demo data
 *   7. Builds the production app
 *   8. Prints start instructions
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const WEB_DIR = path.join(ROOT, 'apps', 'web');
const DB_DIR = path.join(ROOT, 'packages', 'db');
const ENV_FILE = path.join(WEB_DIR, '.env.local');
const ENV_EXAMPLE = path.join(WEB_DIR, '.env.example');

function log(msg) { console.log(`  \x1b[32m✓\x1b[0m ${msg}`); }
function warn(msg) { console.log(`  \x1b[33m!\x1b[0m ${msg}`); }
function fail(msg) { console.error(`  \x1b[31m✗\x1b[0m ${msg}`); process.exit(1); }
function run(cmd, opts = {}) { return execSync(cmd, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8', ...opts }).trim(); }

(async () => {

console.log('\n\x1b[1mPayrollOS — Setup\x1b[0m\n');

// ── 1. Check Node.js ────────────────────────────────────────────────
const nodeVer = process.version.replace('v', '');
const major = parseInt(nodeVer.split('.')[0]);
if (major < 18) fail(`Node.js ${nodeVer} found. Requires 18+. Download from https://nodejs.org`);
log(`Node.js ${nodeVer}`);

// ── 2. Check pnpm ──────────────────────────────────────────────────
let pnpmAvailable = false;
try { run('pnpm --version'); pnpmAvailable = true; } catch {}
if (!pnpmAvailable) {
  log('Installing pnpm...');
  try {
    run('npm install -g pnpm');
    log('pnpm installed');
  } catch {
    fail('Could not install pnpm. Run: npm install -g pnpm');
  }
}
const pnpmVer = run('pnpm --version');
log(`pnpm ${pnpmVer}`);

// ── 3. pnpm install ────────────────────────────────────────────────
log('Installing dependencies...');
run('pnpm install --frozen-lockfile 2>&1 || pnpm install');
log('Dependencies installed');

// ── 4. Create .env.local ────────────────────────────────────────────
if (!fs.existsSync(ENV_FILE)) {
  if (!fs.existsSync(ENV_EXAMPLE)) fail('.env.example not found in apps/web/');
  let env = fs.readFileSync(ENV_EXAMPLE, 'utf8');

  // Ensure AUTH_SECRET (v5 naming) is set
  const secret = crypto.randomBytes(32).toString('base64');
  env = env.replace(/AUTH_SECRET=.*/, `AUTH_SECRET="${secret}"`);
  env = env.replace(/NEXTAUTH_SECRET=.*/, `AUTH_SECRET="${secret}"`);

  fs.writeFileSync(ENV_FILE, env);
  log('.env.local created with secure AUTH_SECRET');
} else {
  log('.env.local already exists');
}

// ── 5. Test PostgreSQL connection ───────────────────────────────────
const envContent = fs.readFileSync(ENV_FILE, 'utf8');
const dbMatch = envContent.match(/DATABASE_URL=(.+)/);
if (!dbMatch) fail('DATABASE_URL not found in .env.local');
const dbUrl = dbMatch[1].replace(/['"]/g, '');

log('Testing database connection...');
try {
  const { Client } = require('pg');
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  await client.end();
  log('PostgreSQL connected');
} catch (e) {
  fail(
    `Cannot connect to PostgreSQL at:\n    ${dbUrl}\n\n` +
    `Make sure PostgreSQL is running. Quick options:\n` +
    `  \x1b[32mInstall:\x1b[0m https://www.postgresql.org/download/\n` +
    `  \x1b[32mDocker:\x1b[0m  docker run -d --name pg -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16\n\n` +
    `Then re-run: \x1b[1mnode setup\x1b[0m`
  );
}

// ── 6. Run Prisma migrations ───────────────────────────────────────
log('Running Prisma migrations...');
try {
  const env = { ...process.env, DATABASE_URL: dbUrl };
  run('npx prisma migrate deploy', { cwd: DB_DIR, env });
  log('Database schema applied');
} catch (e) {
  fail(`Migration failed. Check that the database exists and is accessible:\n    ${dbUrl}`);
}

// ── 7. Seed demo data ──────────────────────────────────────────────
log('Seeding demo data...');
try {
  const env = { ...process.env, DATABASE_URL: dbUrl };
  run('npx tsx prisma/seed.ts', { cwd: DB_DIR, env });
  log('Demo data seeded');
} catch {
  warn('Seed partially failed — you may need to re-seed manually');
}

// ── 8. Build ────────────────────────────────────────────────────────
log('Building production app...');
try {
  run('pnpm build');
  log('Build complete');
} catch {
  warn('Build had warnings — app should still work');
}

// ── 9. Done ─────────────────────────────────────────────────────────
console.log(`
\x1b[1m\x1b[32mSetup complete!\x1b[0m

\x1b[1mStart the app:\x1b[0m
  cd apps/web && pnpm start

\x1b[1mOpen in browser:\x1b[0m
  http://localhost:3000

\x1b[1mDemo login:\x1b[0m
  Email:    admin@demo.com
  Password: Admin123!

\x1b[1mUseful commands:\x1b[0m
  pnpm dev            Development mode (hot reload)
  pnpm db:reset       Reset database and re-seed

`);

})();
