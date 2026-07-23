/**
 * PayrollOS Distribution Builder
 * --------------------------------
 * Produces a clean source zip of the monorepo for distribution.
 * Excludes dev artifacts, git history, env files, and dev-internal docs.
 *
 * Usage:  node build-dist.cjs
 */
const { execSync } = require('child_process');
const fs   = require('fs');
const path = require('path');

const ROOT    = path.resolve(__dirname);
const DIST    = path.join(ROOT, 'dist');
const STAGING = path.join(ROOT, '.staging-dist');

const EXCLUDE_NAMES = new Set([
    '.git',
    '.turbo',
    '.devcontainer',
    '.claude',
    'node_modules',
    '.next',
    'dist',
    '.staging-dist',
    '.env',
    '.env.local',
    '.env.*',
    'payrollos-video',
    'docs',
    '.DS_Store',
    'Thumbs.db',
    'tsconfig.tsbuildinfo',
]);

const EXCLUDE_FILES = new Set([
    'ARCHITECTURE.md',
    'ROADMAP.md',
    'PROJECT_STATUS.md',
    'TESTING_GUIDE.md',
    'build-dist.cjs',
]);

const EXCLUDE_EXTS = new Set(['.tsbuildinfo', '.mp4']);

function copyDir(src, dest) {
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
        if (EXCLUDE_NAMES.has(entry.name)) continue;
        if (EXCLUDE_EXTS.has(path.extname(entry.name))) continue;
        if (EXCLUDE_FILES.has(entry.name)) continue;
        const srcPath  = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            fs.mkdirSync(destPath, { recursive: true });
            copyDir(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function rmDir(p) {
    if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

const ok   = m => console.log(`  ✓ ${m}`);
const info = m => console.log(`  → ${m}`);

const version = (() => {
    try {
        const raw = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
        return raw || '1.0.0';
    } catch { return '1.0.0'; }
})();

console.log(`\n PayrollOS Distribution Builder v${version}`);
console.log(' ═════════════════════════════════\n');

info('Staging source files...');
rmDir(STAGING);
fs.mkdirSync(STAGING, { recursive: true });
copyDir(ROOT, STAGING);
ok('Files staged\n');

info('Creating zip...');
fs.mkdirSync(DIST, { recursive: true });
const zipName = `payrollos-v${version}.zip`;
const zipPath = path.join(DIST, zipName);
rmDir(zipPath);

execSync(
    `tar -a -cf "${zipPath}" -C "${STAGING}" .`,
    { stdio: 'ignore' }
);
rmDir(STAGING);

const sizeMB = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1);
ok(`${zipName} created (${sizeMB} MB)\n`);

console.log(' Distribution ready in: dist/');
console.log(' ═════════════════════════════════\n');
console.log(`  dist/${zipName}   ← ship this on Gumroad`);
console.log('');
