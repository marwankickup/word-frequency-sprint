// Word Frequency Sprint: the ten most frequent lowercase a-z words.
//
// Reads the only *.in file in MAKEFUN_INPUT_DIR (default /input) and writes
// <id>.out to MAKEFUN_OUTPUT_DIR (default /output): one "word count" line
// per word, highest count first, equal counts in ascending lexicographic
// (byte) order, with the tie at 10th place cut by that same order. Fewer
// than ten distinct words: all of them are written.
//
// Method: the text is scanned once. While scanning, each word's first
// eleven letters are packed into a base-27 number (exact up to 11 letters:
// 27^11 < 2^53). A word of at most 11 letters is counted in a custom
// open-addressing hash table over typed arrays, matched by its exact
// packed key, so no string is allocated for it. A longer word is counted
// through a Map keyed by the word itself (a slice of the input text), so
// equality is always the full word, never a bare hash: collisions can
// never merge two different words. The top ten are then picked in one
// pass over the distinct words, comparing counts first and word order
// second (packed words compare by their right-padded packed key, which
// orders exactly like the bytes, prefix words first).
const POW27 = [1, 27, 729, 19683, 531441, 14348907, 387420489, 10460353203, 282429536481, 7625597484987, 205891132094649, 5564053287859907];

function growEntries(st) {
  const nc = st.eCap * 2;
  const k = new Float64Array(nc); k.set(st.eKey); st.eKey = k;
  const nk = new Float64Array(nc); nk.set(st.eNK); st.eNK = nk;
  const h = new Int32Array(nc); h.set(st.eHash); st.eHash = h;
  const s = new Int32Array(nc); s.set(st.eStart); st.eStart = s;
  const l = new Int32Array(nc); l.set(st.eLen); st.eLen = l;
  const c = new Int32Array(nc); c.set(st.eCount); st.eCount = c;
  st.eCap = nc;
}

function growTable(st) {
  st.cap *= 2; st.mask = st.cap - 1;
  st.slots = new Int32Array(st.cap);
  const slots = st.slots, eHash = st.eHash, eLen = st.eLen, mask = st.mask;
  for (let e = 0; e < st.distinct; e++) {
    if (eLen[e] > 11) continue; // long words live in the Map, not the table
    let idx = eHash[e] & mask;
    while (slots[idx] !== 0) idx = (idx + 1) & mask;
    slots[idx] = e + 1;
  }
}

function addShort(st, key, start, len) {
  const imul = Math.imul;
  let h = imul((key >>> 0) ^ ((key / 4294967296) | 0), 0x9E3779B1);
  h ^= h >>> 16; h = imul(h, 0x85EBCA6B); h ^= h >>> 13;
  const slots = st.slots, mask = st.mask;
  let idx = h & mask;
  for (;;) {
    const s = slots[idx];
    if (s === 0) {
      if (st.distinct === st.eCap) growEntries(st);
      const e = st.distinct++;
      st.eKey[e] = key; st.eNK[e] = key * POW27[11 - len];
      st.eHash[e] = h; st.eStart[e] = start; st.eLen[e] = len; st.eCount[e] = 1;
      slots[idx] = e + 1;
      if (st.distinct * 10 > st.cap * 7) growTable(st);
      return;
    }
    const e = s - 1;
    if (st.eKey[e] === key) { st.eCount[e]++; return; }
    idx = (idx + 1) & mask;
  }
}

function addLong(text, st, start, end) {
  const w = text.slice(start, end);
  const e = st.longMap.get(w);
  if (e !== undefined) { st.eCount[e]++; return; }
  if (st.distinct === st.eCap) growEntries(st);
  const ne = st.distinct++;
  st.eKey[ne] = 0; st.eNK[ne] = -1; st.eHash[ne] = 0;
  st.eStart[ne] = start; st.eLen[ne] = end - start; st.eCount[ne] = 1;
  st.longMap.set(w, ne);
}

function countWords(text, st) {
  const n = text.length;
  let i = 0;
  while (i < n) {
    let c = text.charCodeAt(i);
    if (c < 97 || c > 122) { i++; continue; }
    const start = i;
    let key = 0, k = 0;
    while (i < n) {
      c = text.charCodeAt(i);
      if (c < 97 || c > 122) break;
      key = key * 27 + (c - 96);
      i++;
      if (++k === 11) break;
    }
    if (k === 11 && i < n) {
      c = text.charCodeAt(i);
      if (c >= 97 && c <= 122) {
        // word runs past 11 letters: scan to its end without packing
        i++;
        while (i < n) {
          c = text.charCodeAt(i);
          if (c < 97 || c > 122) break;
          i++;
        }
        addLong(text, st, start, i);
        continue;
      }
    }
    addShort(st, key, start, k);
  }
}

function wordOf(text, st, e) {
  const len = st.eLen[e];
  if (len > 11) return text.slice(st.eStart[e], st.eStart[e] + len);
  let k = st.eKey[e];
  const codes = new Array(len);
  for (let p = len - 1; p >= 0; p--) { const d = k % 27; codes[p] = 96 + d; k = (k - d) / 27; }
  return String.fromCharCode(...codes);
}

function selectAndFormat(text, st) {
  const eNK = st.eNK, eCount = st.eCount;
  const top = new Int32Array(10);
  let topLen = 0;
  for (let e = 0; e < st.distinct; e++) {
    const c = eCount[e];
    if (topLen === 10) {
      const wc = eCount[top[9]];
      if (c < wc) continue;
      if (c === wc) {
        const nkE = eNK[e], nkW = eNK[top[9]];
        if (nkE >= 0 && nkW >= 0) { if (nkE >= nkW) continue; }
        else if (!(wordOf(text, st, e) < wordOf(text, st, top[9]))) continue;
      }
    }
    let p = topLen < 10 ? topLen : 9;
    while (p > 0) {
      const o = top[p - 1];
      const oc = eCount[o];
      if (c < oc) break;
      if (c === oc) {
        const nkE = eNK[e], nkO = eNK[o];
        if (nkE >= 0 && nkO >= 0) { if (nkE >= nkO) break; }
        else if (!(wordOf(text, st, e) < wordOf(text, st, o))) break;
      }
      top[p] = o;
      p--;
    }
    top[p] = e;
    if (topLen < 10) topLen++;
  }
  let out = '';
  for (let t = 0; t < topLen; t++) {
    const e = top[t];
    out += wordOf(text, st, e) + ' ' + eCount[e] + '\n';
  }
  return out;
}

function solve(text) {
  const st = {
    cap: 1 << 17, mask: (1 << 17) - 1,
    slots: new Int32Array(1 << 17),
    eCap: 1 << 16,
    eKey: new Float64Array(1 << 16),
    eNK: new Float64Array(1 << 16),
    eHash: new Int32Array(1 << 16),
    eStart: new Int32Array(1 << 16),
    eLen: new Int32Array(1 << 16),
    eCount: new Int32Array(1 << 16),
    distinct: 0,
    longMap: new Map(),
  };
  countWords(text, st);
  return selectAndFormat(text, st);
}

function main() {
  const fs = require('node:fs');
  const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const names = fs.readdirSync(inDir);
  let id = '';
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith('.in')) { id = names[i].slice(0, -3); break; }
  }
  const text = fs.readFileSync(inDir + '/' + id + '.in', 'latin1');
  const out = solve(text);
  try {
    fs.writeFileSync(outDir + '/' + id + '.out', out);
  } catch (e) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outDir + '/' + id + '.out', out);
  }
}

main();
