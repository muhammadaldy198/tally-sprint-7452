// Oracle checks for the top-ten word counter in main.ts.
// Every case runs the program as a child process against a temp input
// folder and compares the output file with a plain Map-based reference.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const main = path.join(__dirname, 'main.ts');

function oracle(text) {
  const counts = new Map();
  for (const w of text.split(/\s+/)) {
    if (w) counts.set(w, (counts.get(w) || 0) + 1);
  }
  const rows = [...counts.entries()].sort((a, b) =>
    b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return rows.slice(0, 10).map(([w, c]) => w + ' ' + c).join('\n') +
    (rows.length ? '\n' : '');
}

function run(text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tally-'));
  const inDir = path.join(dir, 'in');
  const outDir = path.join(dir, 'out');
  fs.mkdirSync(inDir);
  fs.mkdirSync(outDir);
  fs.writeFileSync(path.join(inDir, 'case.in'), text);
  execFileSync(process.execPath, [main], {
    env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir },
  });
  const got = fs.readFileSync(path.join(outDir, 'case.out'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return got;
}

let seed = 987654321;
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

const cases = [
  '',
  'beta alpha beta gamma alpha beta\ndelta alpha\n',
  'a a a b b c',
  'ab aba abb ab aba ab',
  'constructor constructor toString valueOf constructor',
  'one\ttwo\r\nthree   four\n\nfive one two',
  '\t  solo\t solo\r\nduo  duo duo',
  'x'.repeat(3000) + ' ' + 'x'.repeat(2999) + 'a ' + 'x'.repeat(3000),
  'big '.repeat(70000) + 'small '.repeat(66000),
  'the quick brown fox jumps over the lazy dog the fox',
  'ab aba abaa abab abb abba abc abd b ba c zz '.repeat(3),
];
for (let i = 0; i < 60; i++) {
  const words = [];
  const n = 50 + Math.floor(rnd() * 500);
  for (let j = 0; j < n; j++) {
    const len = 1 + Math.floor(rnd() * 80);
    let w = '';
    for (let k = 0; k < len; k++) w += String.fromCharCode(97 + Math.floor(rnd() * 26));
    words.push(w);
  }
  const seps = [' ', '  ', '\t', '\n', '\r\n', '\r', ' \t '];
  let text = '';
  for (const w of words) text += w + seps[Math.floor(rnd() * seps.length)];
  cases.push(text);
}

let pass = 0;
for (const text of cases) {
  const got = run(text);
  const want = oracle(text);
  if (got !== want) {
    console.error('FAIL', JSON.stringify(text.slice(0, 80)));
    console.error('want', JSON.stringify(want));
    console.error('got ', JSON.stringify(got));
    process.exit(1);
  }
  pass++;
}
console.log('ALL PASS ' + pass + ' cases');
