const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const WORK = process.cwd();
const UP = process.argv[2];

const out = execFileSync('git', ['ls-files', '-z'], { cwd: WORK, maxBuffer: 64 * 1024 * 1024 });
const files = out.toString('utf8').split('\0').filter(Boolean);
let deleted = 0;
for (const f of files) {
  try {
    fs.unlinkSync(path.join(WORK, f));
    deleted++;
  } catch (_) {
    /* already gone */
  }
}
console.log('deleted tracked files:', deleted, '/', files.length);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name === '.git') continue;
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isSymbolicLink()) continue;
    else fs.copyFileSync(s, d);
  }
}
copyDir(UP, WORK);
console.log('copied upstream tree from', UP);
