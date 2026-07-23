// apps/web/electron/build.cjs
// Builds the PayrollOS Windows desktop installer.
// Creates a staging directory with production-only dependencies,
// then runs electron-builder.
const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const webDir = path.join(__dirname, '..');
const stagingDir = path.join(webDir, 'release');
const rootDir = path.join(webDir, '..', '..');

const log = (m) => console.log(`[build] ${m}`);
const logError = (m) => console.error(`[build:ERROR] ${m}`);

function rm(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}
function copyDir(src, dest, exclude = []) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (exclude.includes(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d, exclude);
    else fs.copyFileSync(s, d);
  }
}

// ─── 1. Clean staging ────────────────────────────────────────────────────────
log('Preparing staging directory...');
rm(stagingDir);
fs.mkdirSync(stagingDir, { recursive: true });

// ─── 2. Copy app files ───────────────────────────────────────────────────────
log('Copying .next build output...');
copyDir(path.join(webDir, '.next'), path.join(stagingDir, '.next'), ['cache']);

log('Copying electron/, prisma/, public/...');
copyDir(path.join(webDir, 'electron'), path.join(stagingDir, 'electron'));
copyDir(path.join(webDir, 'prisma'), path.join(stagingDir, 'prisma'));
if (fs.existsSync(path.join(webDir, 'public'))) {
  copyDir(path.join(webDir, 'public'), path.join(stagingDir, 'public'));
}

log('Copying config files...');
fs.copyFileSync(path.join(webDir, 'next.config.mjs'), path.join(stagingDir, 'next.config.mjs'));
fs.copyFileSync(path.join(webDir, 'after-pack.cjs'), path.join(stagingDir, 'after-pack.cjs'));

// ─── 3. Create production package.json ───────────────────────────────────────
log('Creating production package.json...');
const webPkg = JSON.parse(fs.readFileSync(path.join(webDir, 'package.json'), 'utf8'));

// Strip workspace deps (transpiled into .next) and devDeps
const deps = { ...webPkg.dependencies };
delete deps['@payrollos/db'];
delete deps['@payrollos/compliance-interface'];
// Add prisma client directly (was transitive via @payrollos/db)
deps['@prisma/client'] = '^5.22.0';
deps['prisma'] = '^5.22.0';
deps['bcryptjs'] = deps['bcryptjs'] || '^2.4.3';

const prodPkg = {
  name: 'payrollos-desktop',
  version: '1.0.0',
  description: 'PayrollOS - Desktop Payroll Management',
  author: 'CRAMS Creative',
  main: 'electron/main.cjs',
  dependencies: deps,
  build: {
    appId: 'com.crams.payrollos',
    productName: 'PayrollOS',
    directories: { output: 'dist-electron' },
    files: [
      '.next/**/*',
      '!.next/cache/**',
      'electron/**/*',
      'prisma/**/*',
      'public/**/*',
      'node_modules/**/*',
      'node_modules/.prisma/**/*',
      'node_modules/.bin/**/*',
      'package.json',
      'next.config.mjs',
    ],
    win: {
      target: 'nsis',
      icon: 'electron/icon.ico',
    },
    nsis: {
      oneClick: false,
      perMachine: false,
      allowToChangeInstallationDirectory: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: 'PayrollOS',
    },
    publish: {
      provider: 'github',
      owner: 'GMSnowFlakes',
      repo: 'PayrollOS',
    },
    asar: false,
    afterPack: './after-pack.cjs',
  },
};

fs.writeFileSync(
  path.join(stagingDir, 'package.json'),
  JSON.stringify(prodPkg, null, 2)
);
log('Production package.json written.');

// ─── 4. Install production dependencies ──────────────────────────────────────
log('Installing production dependencies (npm --omit=dev)...');
try {
  execSync('npm install --omit=dev --no-audit --no-fund', {
    cwd: stagingDir,
    stdio: 'inherit',
    timeout: 300000,
  });
  log('Dependencies installed.');
} catch (err) {
  logError(`npm install failed: ${err.message}`);
  process.exit(1);
}

// Install electron + electron-builder (needed by the packager)
log('Installing electron + electron-builder...');
try {
  execSync('npm install --no-audit --no-fund --save-dev electron electron-builder prisma@5.22.0 electron-updater', {
    cwd: stagingDir,
    stdio: 'inherit',
    timeout: 600000,
  });
  log('electron + electron-builder + prisma installed.');
} catch (err) {
  logError(`electron install failed: ${err.message}`);
  process.exit(1);
}

// ─── 5. Generate Prisma client ───────────────────────────────────────────────
log('Generating Prisma client...');
try {
  const dbUrl = `file:${path.join(stagingDir, 'prisma', 'payrollos-template.db')}`;
  execSync(`npx prisma generate --schema="prisma/schema.prisma"`, {
    cwd: stagingDir,
    env: { ...process.env, DATABASE_URL: dbUrl },
    stdio: 'inherit',
    timeout: 120000,
  });
  log('Prisma client generated.');
} catch (err) {
  logError(`prisma generate failed: ${err.message}`);
  process.exit(1);
}

// ─── 6. Verify template DB exists ─────────────────────────────────────────────
const templateDb = path.join(stagingDir, 'prisma', 'payrollos-template.db');
if (!fs.existsSync(templateDb)) {
  logError('Template DB not found! Building it...');
  execSync(`node electron/seed.cjs`, {
    cwd: stagingDir,
    env: { ...process.env, DATABASE_URL: `file:${templateDb}` },
    stdio: 'inherit',
    timeout: 60000,
  });
}

// ─── 7. Build the installer ──────────────────────────────────────────────────
log('Running electron-builder --win...');
try {
  execSync('npx electron-builder --win', {
    cwd: stagingDir,
    stdio: 'inherit',
    timeout: 600000,
  });
  log('Installer built successfully!');
} catch (err) {
  logError(`electron-builder failed: ${err.message}`);
  process.exit(1);
}

// ─── 8. Report ────────────────────────────────────────────────────────────────
const distDir = path.join(stagingDir, 'dist-electron');
if (fs.existsSync(distDir)) {
  const files = fs.readdirSync(distDir);
  log('Output files:');
  for (const f of files) {
    const stat = fs.statSync(path.join(distDir, f));
    log(`  ${f} (${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
  }
}
log('Done!');
