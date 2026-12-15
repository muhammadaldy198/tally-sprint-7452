new Function('require','process',`'use strict';
const fs = require('fs');
const v8 = require('v8');
v8.setFlagsFromString('--no-turbofan --allow-natives-syntax');
v8.setFlagsFromString('--no-maglev-loop-peeling');
function less(buf, a, b) {
  for (;;) {
    const p = buf[a++], q = buf[b++];
    if (p !== q) return p <= 32 ? true : q <= 32 ? false : p < q;
    if (p <= 32) return false;
  }
}
function grow(S) {
  const size = S.size * 2, m = size - 1, lim = (size * 2.8) | 0;
  const N = new Int32Array(size), R = new Int32Array(lim + 8), O = S.R;
  R.set(O);
  for (let k = 4; k < S.e; k += 4) {
    const ka = O[k];
    let t = (ka > 0 ? mixh(ka, O[k + 1]) : ka) & m;
    while (N[t] !== 0) t = (t + 1) & m;
    N[t] = k;
  }
  S.size = size; S.m = m; S.lim = lim; S.I = N; S.R = R;
}
function mixh(a, b) {
  let h = Math.imul(a ^ Math.imul(b, 0x85ebca6b), 0x9e3779b1);
  return h ^ (h >>> 16);
}
function longEnd(buf, i, n, S) {
  if (S.simple < 0) S.simple = buf.indexOf(9) < 0 && buf.indexOf(13) < 0 ? 1 : 0;
  if (S.simple) {
    if (S.lf < i) { S.lf = buf.indexOf(10, i); if (S.lf < 0) S.lf = n; }
    i = buf.indexOf(32, i); if (i > S.lf || i < 0) i = S.lf;
    return i;
  }
  while (buf[i] > 32) i++;
  return i;
}
function count(buf, n, bits) {
  const size = 1 << bits;
  const S = { size, m: size - 1, lim: (size * 2.8) | 0, I: new Int32Array(size), e: 4, simple: -1, lf: -1, nd: 0 };
  S.R = new Int32Array(S.lim + 8);
  const C = new Int32Array(65536), D = new Int32Array(32768);
  S.C = C; S.D = D;
  let I = S.I, R = S.R, m = S.m;
  let i = 0;
  for (;;) {
    let c = buf[i++];
    if (c <= 32) { if (i > n) break; continue; }
    const s = i - 1;
    let a = c & 31, b = 0, h;
    while ((c = buf[i]) > 32 && a < 0x2000000) { a = (a << 5) | (c & 31); i++; }
    if (c > 32) {
      b = c & 31; i++;
      while ((c = buf[i]) > 32 && b < 0x2000000) { b = (b << 5) | (c & 31); i++; }
      if (c > 32) {
        i = longEnd(buf, i, n, S);
        b = i - s;
        h = Math.imul(a ^ b ^ buf[s + 12] ^ buf[s + (b >> 1)] ^ buf[s + b - 1], 0x9e3779b1);
        h ^= h >>> 16;
        a = h | 0x80000000;
      } else { h = Math.imul(a ^ Math.imul(b, 0x85ebca6b), 0x9e3779b1); h ^= h >>> 16; }
    } else if (a < 32768) {
      const q = a << 1;
      if (C[q]++ === 0) { C[q + 1] = s; D[S.nd++] = q; }
      continue;
    } else { h = Math.imul(a ^ Math.imul(b, 0x85ebca6b), 0x9e3779b1); h ^= h >>> 16; }
    let p = h & m;
    for (;;) {
      const q = I[p];
      if (q === 0) {
        I[p] = S.e; R[S.e] = a; R[S.e + 1] = b; R[S.e + 2] = 1; R[S.e + 3] = s; S.e += 4;
        if (S.e > S.lim) { grow(S); I = S.I; R = S.R; m = S.m; }
        break;
      }
      if (R[q] === a && R[q + 1] === b && (a > 0 || buf.compare(buf, R[q + 3], R[q + 3] + b, s, i) === 0)) { R[q + 2]++; break; }
      p = (p + 1) & m;
    }
  }
  return S;
}
function select(buf, S) {
  const C = S.C, D = S.D, R = S.R, nd = S.nd;
  const tc = [], to = [];
  let min = 1;
  for (let k = 0, z = nd + (S.e >> 2); k < z; k++) {
    let cnt, o;
    if (k < nd) { const q = D[k]; cnt = C[q]; o = C[q + 1]; }
    else { const r = (k - nd) << 2; cnt = R[r + 2]; o = R[r + 3]; }
    if (cnt < min) continue;
    let j = tc.length;
    if (j === 10) {
      if (cnt === tc[9] && (buf[o] > buf[to[9]] || (buf[o] === buf[to[9]] && !less(buf, o, to[9])))) continue;
      tc.pop(); to.pop(); j = 9;
    }
    while (j > 0 && (cnt > tc[j - 1] || (cnt === tc[j - 1] && less(buf, o, to[j - 1])))) j--;
    tc.splice(j, 0, cnt); to.splice(j, 0, o);
    if (tc.length === 10) min = tc[9];
  }
  let out = '';
  for (let j = 0; j < tc.length; j++) {
    let e2 = to[j];
    while (buf[e2] > 32) e2++;
    out += buf.latin1Slice(to[j], e2) + ' ' + tc[j] + '\\n';
  }
  return out;
}
function solve(buf, n, bits) { return select(buf, count(buf, n, bits)); }
const W = Buffer.from('ab abc ab\\tq\\r\\nqq abcdefg abcdefg abcdefghijklmn abcdefghijklmn z y x w v u t s r p o n m l k j i h g f e d c b a abcd abce abcf abcg abch abci abcj abck abcl abcm abcn abco abcp abcq abcr abcs abct abcu abcv abcw abcx abcy abcz ');
let warmed = 0;
function warm() {
  if (warmed) return;
  warmed = 1;
  try {
    new Function('f', '%PrepareFunctionForOptimization(f)')(count);
    count(W, W.length - 1, 2);
    new Function('f', '%OptimizeMaglevOnNextCall(f)')(count);
  } catch (e) {}
}
const ID = process.env.WF_INPUT_DIR || process.env.MAKEFUN_INPUT_DIR || '/input';
const OD = process.env.WF_OUTPUT_DIR || process.env.MAKEFUN_OUTPUT_DIR || '/output';
for (const name of fs.readdirSync(ID)) {
  if (!name.endsWith('.in')) continue;
  const fd = fs.openSync(ID + '/' + name, 'r'), n = fs.fstatSync(fd).size, buf = Buffer.allocUnsafe(n + 1);
  let r = 0;
  while (r < n) { const k = fs.readSync(fd, buf, r, n - r, r); if (k <= 0) break; r += k; }
  fs.closeSync(fd);
  buf[r] = 32;
  let bits = 12;
  while (bits < 17 && 1 << bits < r >> 3) bits++;
  if (r > 65536) warm();
  fs.writeFileSync(OD + '/' + name.slice(0, -3) + '.out', solve(buf, r, bits));
}
process.reallyExit(0);
`)(require,process);
