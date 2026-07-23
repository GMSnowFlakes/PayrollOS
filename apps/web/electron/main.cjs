// apps/web/electron/main.cjs
// Electron main process for PayrollOS desktop app.
const { app, BrowserWindow, shell, dialog } = require('electron');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');

const isDev = !app.isPackaged;

// ─── Logging ─────────────────────────────────────────────────────────────────
const logDir = path.join(app.getPath('userData'), 'logs');
fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, `payrollos-${new Date().toISOString().replace(/[:.]/g, '-')}.log`);
const logStream = fs.createWriteStream(logFile, { flags: 'a' });
function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try { logStream.write(line + '\n'); } catch (_) { /* ignore */ }
}
log('=== PayrollOS starting ===');
log(`isPackaged=${app.isPackaged}, isDev=${isDev}`);
log(`userData=${app.getPath('userData')}`);
log(`__dirname=${__dirname}`);
log(`process.execPath=${process.execPath}`);
log(`process.resourcesPath=${process.resourcesPath}`);

// ─── Paths ───────────────────────────────────────────────────────────────────
// __dirname works correctly in both dev (apps/web/electron) and
// packaged (resources/app.asar/electron or resources/app/electron).
const appDir = path.join(__dirname, '..');
log(`appDir=${appDir}`);
log(`appDir exists: ${fs.existsSync(appDir)}`);

// ─── Database ────────────────────────────────────────────────────────────────
function getDbPath() {
  return path.join(app.getPath('userData'), 'payrollos.db');
}

function getTemplateDbPath() {
  // Check both asar and unpacked locations
  const asarPath = path.join(appDir, 'prisma', 'payrollos-template.db');
  const unpackedPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'prisma', 'payrollos-template.db');
  if (!isDev && fs.existsSync(unpackedPath)) return unpackedPath;
  return asarPath;
}

function runNodeScript(scriptPath, args, env, timeoutMs) {
  // Use ELECTRON_RUN_AS_NODE to run scripts with the Electron binary as Node.js
  const childEnv = { ...env, ELECTRON_RUN_AS_NODE: '1' };
  try {
    execFileSync(process.execPath, [scriptPath, ...args], {
      cwd: appDir,
      env: childEnv,
      stdio: 'pipe',
      timeout: timeoutMs || 60000,
    });
    return true;
  } catch (err) {
    if (err.stdout) log(`  stdout: ${err.stdout.toString().slice(0, 500)}`);
    if (err.stderr) log(`  stderr: ${err.stderr.toString().slice(0, 500)}`);
    log(`  Script failed: ${err.message}`);
    return false;
  }
}

function ensureDatabase() {
  const dbPath = getDbPath();
  process.env.DATABASE_URL = `file:${dbPath}`;
  log(`DATABASE_URL = file:${dbPath}`);

  if (fs.existsSync(dbPath)) {
    log('Database already exists — skipping initialization.');
    return;
  }

  log('First run: initializing database...');

  // Strategy 1: copy pre-seeded template DB
  const template = getTemplateDbPath();
  log(`Template DB path: ${template}`);
  log(`Template exists: ${fs.existsSync(template)}`);
  if (fs.existsSync(template)) {
    try {
      // Read from template (handles asar via Electron's patched fs)
      const data = fs.readFileSync(template);
      fs.writeFileSync(dbPath, data);
      log(`Copied template database (${data.length} bytes) to ${dbPath}`);
      return;
    } catch (err) {
      log(`Template copy failed: ${err.message} — trying runtime init.`);
    }
  }

  // Strategy 2: runtime initialization via prisma db push + seed
  const schemaPath = path.join(appDir, 'prisma', 'schema.prisma');
  const prismaBin = path.join(appDir, 'node_modules', 'prisma', 'build', 'index.js');
  log(`Running prisma db push (schema: ${schemaPath})...`);

  // Run prisma db push using ELECTRON_RUN_AS_NODE
  if (!runNodeScript(prismaBin, ['db', 'push', '--skip-generate', `--schema=${schemaPath}`],
      { ...process.env, DATABASE_URL: `file:${dbPath}` }, 120000)) {
    log('prisma db push failed — will try seed anyway.');
  }

  // Run seed script
  const seedPath = path.join(appDir, 'electron', 'seed.cjs');
  log(`Running seed: ${seedPath}`);
  runNodeScript(seedPath, [], { ...process.env, DATABASE_URL: `file:${dbPath}` }, 60000);
}

// ─── Port finder ──────────────────────────────────────────────────────────────
function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

// ─── Next.js server ──────────────────────────────────────────────────────────
let nextProcess = null;

function startNextServer(port) {
  return new Promise((resolve, reject) => {
    // Resolve next binary — works inside asar via Electron's patched fs
    const nextBin = path.join(appDir, 'node_modules', 'next', 'dist', 'bin', 'next');
    log(`Next.js binary: ${nextBin}`);
    log(`Next binary exists: ${fs.existsSync(nextBin)}`);

    // ELECTRON_RUN_AS_NODE=1 makes the Electron binary behave as Node.js
    const env = {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      DATABASE_URL: process.env.DATABASE_URL,
      AUTH_SECRET: process.env.AUTH_SECRET || 'super-secret-key-for-demo-at-least-32-chars-long',
      AUTH_TRUST_HOST: 'true',
      NEXTAUTH_URL: `http://127.0.0.1:${port}`,
      HOSTNAME: '127.0.0.1',
    };

    log(`Spawning: ELECTRON_RUN_AS_NODE=1 "${process.execPath}" "${nextBin}" start -p ${port}`);

    nextProcess = spawn(process.execPath, [nextBin, 'start', '-p', String(port)], {
      cwd: appDir,
      env,
      shell: false,
      windowsHide: true,
    });

    nextProcess.stdout.on('data', (d) => {
      const text = d.toString().trim();
      if (text) log(`[next] ${text}`);
    });
    nextProcess.stderr.on('data', (d) => {
      const text = d.toString().trim();
      if (text) log(`[next:err] ${text}`);
    });
    nextProcess.on('error', (err) => log(`Next process error: ${err.message}`));
    nextProcess.on('exit', (code) => log(`Next process exited (code=${code})`));

    // Poll until server responds
    let attempts = 0;
    const maxAttempts = 120; // 120 seconds
    const timer = setInterval(() => {
      attempts++;
      const req = http.get(`http://127.0.0.1:${port}/`, (res) => {
        log(`  Probe ${attempts}: status ${res.statusCode}`);
        if (res.statusCode < 500) {
          clearInterval(timer);
          log(`Next.js ready after ${attempts}s`);
          res.resume();
          resolve();
        } else {
          res.resume();
        }
      });
      req.on('error', () => {
        if (attempts >= maxAttempts) {
          clearInterval(timer);
          reject(new Error(`Next.js did not respond within ${maxAttempts}s`));
        }
      });
      req.setTimeout(3000, () => req.destroy());
    }, 1000);
  });
}

// ─── Window ───────────────────────────────────────────────────────────────────
let mainWindow = null;

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, 'icon.ico'),
    title: 'PayrollOS',
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}`);
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    log('Window shown.');
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  try {
    ensureDatabase();
    const port = await findFreePort();
    log(`Port: ${port}`);
    await startNextServer(port);
    createWindow(port);
    log('Application started successfully.');
    // Auto-update checker
    if (app.isPackaged && mainWindow) {
      try { const { startUpdateChecker } = require('./updater.cjs'); startUpdateChecker(mainWindow); } catch (e) { log(`Update checker failed: ${e.message}`); }
    }
  } catch (err) {
    log(`FATAL: ${err.message}`);
    log(`Stack: ${err.stack || 'n/a'}`);
    dialog.showErrorBox('PayrollOS Error',
      `Failed to start: ${err.message}\n\nCheck logs at:\n${logFile}`);
    try { logStream.end(); } catch (_) { /* ignore */ }
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (nextProcess) { try { nextProcess.kill(); } catch (_) {} }
  app.quit();
});

app.on('before-quit', () => {
  if (nextProcess) { try { nextProcess.kill(); } catch (_) {} }
  try { logStream.end(); } catch (_) {}
});

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}
