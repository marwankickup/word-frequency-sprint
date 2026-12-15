// Word Frequency Sprint: top 10 most frequent lowercase a-z words.
// Input: the only *.in file in MAKEFUN_INPUT_DIR (default /input).
// Output: <id>.out in MAKEFUN_OUTPUT_DIR (default /output), one
// "word count" line per word, count descending, ties in ascending
// byte (lexicographic) order; ties at 10th place cut by that order.
const fs = require('node:fs');
const path = require('node:path');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inFile = process.argv[2];
let outFile = process.argv[3];
if (!inFile) {
  const names = fs.readdirSync(inDir);
  let id = null;
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith('.in')) { id = names[i].slice(0, -3); break; }
  }
  inFile = path.join(inDir, id + '.in');
  outFile = path.join(outDir, id + '.out');
}

const text = fs.readFileSync(inFile, 'latin1');
const n = text.length;
const counts = new Map();
let start = -1;
for (let i = 0; i <= n; i++) {
  const c = i < n ? text.charCodeAt(i) : 0;
  if (c >= 97 && c <= 122) {
    if (start < 0) start = i;
  } else if (start >= 0) {
    const w = text.slice(start, i);
    const prev = counts.get(w);
    counts.set(w, prev === undefined ? 1 : prev + 1);
    start = -1;
  }
}

const entries = Array.from(counts.entries());
entries.sort((a, b) => {
  if (a[1] !== b[1]) return b[1] - a[1];
  return a[0] < b[0] ? -1 : 1;
});

let out = '';
const top = entries.length < 10 ? entries.length : 10;
for (let i = 0; i < top; i++) out += entries[i][0] + ' ' + entries[i][1] + '\n';

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, out);
