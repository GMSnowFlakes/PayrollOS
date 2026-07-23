const fs = require('fs');
const path = require('path');

module.exports = function copyPrismaClient(context) {
  const appDir = path.join(context.appOutDir, 'resources', 'app');

  // Try multiple source locations — electron-builder may copy after-pack.cjs
  // to different temp dirs, so __dirname isn't always reliable.
  const candidates = [
    path.join(__dirname, 'node_modules', '.prisma'),
    path.join(process.cwd(), 'node_modules', '.prisma'),
    path.join(context.packager.info.projectDir, 'node_modules', '.prisma'),
  ];

  let src = null;
  for (const c of candidates) {
    if (fs.existsSync(c)) { src = c; break; }
  }

  const dest = path.join(appDir, 'node_modules', '.prisma');

  if (src && fs.existsSync(src) && !fs.existsSync(dest)) {
    fs.cpSync(src, dest, { recursive: true });
    console.log(`after-pack: Copied .prisma/client from ${src} to ${dest}`);
  } else if (fs.existsSync(dest)) {
    console.log('after-pack: .prisma already exists in unpacked app');
  } else {
    console.error('after-pack: WARNING — .prisma not found! Tried:', candidates.join(', '));
  }
};
