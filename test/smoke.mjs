// Smoke test: catches bad merges cheaply. Static checks only, Node built-ins only.
// Run: node test/smoke.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(process.env.SMOKE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
const failures = [];
const fail = (msg) => failures.push(msg);
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

// Root files to check: tracked ones when in a git repo (plus untracked-but-not-ignored, so
// the check also works before commit), else every root file.
function rootFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\n').filter((f) => f && !f.includes('/') && existsSync(join(ROOT, f)));
  } catch {
    return readdirSync(ROOT).filter((f) => !f.startsWith('.'));
  }
}
const files = rootFiles();
const jsFiles = files.filter((f) => f.endsWith('.js'));

// 1. Conflict markers
for (const f of files.filter((f) => /\.(js|html|md)$/.test(f))) {
  read(f).split('\n').forEach((line, i) => {
    if (/^(<{7}|>{7})( |$)/.test(line) || /^={7}\s*$/.test(line)) fail(`${f}:${i + 1}: git conflict marker: ${line.trim()}`);
  });
}

// 2. Syntax: every root .js must parse as an ES module
for (const f of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', '--input-type=module'], { input: read(f), stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    const msg = String(e.stderr || e.message).split('\n').filter(Boolean).slice(0, 4).join(' | ');
    fail(`${f}: syntax error: ${msg}`);
  }
}

// Blank out comments, strings, template literals and regex literals (keeps offsets and newlines).
function strip(src) {
  let out = '', i = 0, last = '';
  const n = src.length;
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { let j = src.indexOf('\n', i); if (j < 0) j = n; out += blank(src.slice(i, j)); i = j; continue; }
    if (c === '/' && d === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; out += blank(src.slice(i, j)); i = j; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out += c + blank(src.slice(i + 1, j)) + (src[j] === c ? c : ''); i = j + 1; last = c; continue;
    }
    if (c === '`') { // template literal; nested ${ } handled by depth counting
      let j = i + 1, depth = 0;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (depth === 0 && src[j] === '`') break;
        if (src[j] === '$' && src[j + 1] === '{') { depth++; j += 2; continue; }
        if (depth > 0 && src[j] === '}') depth--;
        j++;
      }
      out += '`' + blank(src.slice(i + 1, j)) + '`'; i = j + 1; last = '`'; continue;
    }
    if (c === '/' && /[(,=:[!&|?{};+\-*%<>~^]|^$/.test(last)) { // regex literal
      let j = i + 1, cls = false;
      while (j < n && src[j] !== '\n' && (cls || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
      j++; while (j < n && /[a-z]/i.test(src[j])) j++;
      out += blank(src.slice(i, j)); i = j; last = '/'; continue;
    }
    out += c; if (!/\s/.test(c)) last = c; i++;
  }
  return out;
}

// Collect exported names from comment/string-stripped source.
function exportsOf(code) {
  const names = new Set();
  let reexportAll = false;
  const re = /(^|[\n;}])\s*export\s+/g;
  let m;
  while ((m = re.exec(code))) {
    let p = re.lastIndex;
    const rest = code.slice(p);
    let mm;
    if ((mm = /^default\b/.exec(rest))) { names.add('default'); continue; }
    if ((mm = /^(?:async\s+)?function\s*\*?\s*([\w$]+)/.exec(rest)) || (mm = /^class\s+([\w$]+)/.exec(rest))) { names.add(mm[1]); continue; }
    if ((mm = /^\*\s*as\s+([\w$]+)/.exec(rest))) { names.add(mm[1]); continue; }
    if (/^\*/.test(rest)) { reexportAll = true; continue; }
    if ((mm = /^\{([^}]*)\}/.exec(rest))) {
      for (const part of mm[1].split(',')) { const t = part.trim(); if (t) names.add(t.split(/\s+as\s+/).pop().trim()); }
      continue;
    }
    if ((mm = /^(?:const|let|var)\s+/.exec(rest))) { parseDeclarators(code, p + mm[0].length, names); continue; }
  }
  return { names, reexportAll };
}

// Parse `a = 1, b = f(x, y), {c, d} = obj;` starting at pos; add declared names.
function parseDeclarators(code, pos, names) {
  const n = code.length;
  while (pos < n) {
    while (/\s/.test(code[pos] || '')) pos++;
    if (code[pos] === '{' || code[pos] === '[') { // destructuring pattern
      const close = code[pos] === '{' ? '}' : ']';
      let depth = 0, j = pos;
      for (; j < n; j++) { if ('{['.includes(code[j])) depth++; else if ('}]'.includes(code[j]) && --depth === 0) break; }
      const pat = code.slice(pos + 1, j);
      for (const part of pat.split(',')) {
        const t = part.split('=')[0].trim().split(':').pop().replace(/^\.\.\./, '').trim();
        if (/^[\w$]+$/.test(t)) names.add(t);
      }
      pos = j + 1; void close;
    } else {
      const id = /^[\w$]+/.exec(code.slice(pos));
      if (!id) return;
      names.add(id[0]); pos += id[0].length;
    }
    // skip initializer to the next top-level comma or end of statement
    let depth = 0, prev = '';
    for (; pos < n; pos++) {
      const c = code[pos];
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) { if (depth === 0) return; depth--; }
      else if (depth === 0 && c === ';') return;
      else if (depth === 0 && c === ',') break;
      else if (depth === 0 && c === '\n') {
        const next = (/\S/.exec(code.slice(pos)) || [''])[0];
        if (!/[,=+\-*/&|?:(>.]/.test(prev) && !/[,.?:+\-*/&|=(]/.test(next)) return; // ASI-style end
      }
      if (!/\s/.test(c)) prev = c;
    }
    if (code[pos] !== ',') return;
    pos++;
  }
}

// 3. Relative imports resolve to existing files and exported names
const info = {};
for (const f of jsFiles) { const code = strip(read(f)); info[f] = { code, ...exportsOf(code) }; }

function exportSet(f, seen = new Set()) {
  if (seen.has(f)) return new Set();
  seen.add(f);
  const out = new Set(info[f].names);
  if (info[f].reexportAll) {
    for (const m of read(f).matchAll(/export\s+\*\s+from\s+['"](\.[^'"]+)['"]/g)) {
      const t = join(dirname(f), m[1]).replace(/^\.\//, '');
      if (info[t]) for (const x of exportSet(t, seen)) out.add(x);
    }
  }
  return out;
}

for (const f of jsFiles) {
  const raw = read(f), code = info[f].code;
  // Imports: use raw text (specifiers are strings), but only where the keyword sits in real code.
  const impRe = /(^|[\n;}])\s*import\s+([\w$*{][^;'"]*?)\s*from\s*(['"])(\.{1,2}\/[^'"]+)\3/g;
  let m;
  while ((m = impRe.exec(raw))) {
    const kwPos = m.index + m[0].indexOf('import', m[1].length);
    if (code.slice(kwPos, kwPos + 6) !== 'import') continue; // inside a comment or string
    const clause = m[2].trim(), spec = m[4];
    const target = join(dirname(f), spec).replace(/^\.\//, '');
    if (!existsSync(join(ROOT, target))) { fail(`${f}: import '${spec}' does not resolve to a file`); continue; }
    if (!info[target]) { if (target.endsWith('.js')) fail(`${f}: import '${spec}' is not a tracked root .js file`); continue; }
    const have = exportSet(target);
    const need = [];
    const ns = /\*\s*as\s+([\w$]+)/.exec(clause);
    if (ns) {
      const uses = new RegExp(`(?<![.\\w$])${ns[1].replace(/\$/g, '\\$')}\\.([\\w$]+)`, 'g');
      for (const u of code.matchAll(uses)) need.push(u[1]);
    } else {
      const dflt = /^([\w$]+)\s*(,|$)/.exec(clause);
      if (dflt) need.push('default');
      const braces = /\{([^}]*)\}/.exec(clause);
      if (braces) for (const part of braces[1].split(',')) { const t = part.trim(); if (t) need.push(t.split(/\s+as\s+/)[0].trim()); }
    }
    for (const name of new Set(need)) if (!have.has(name)) fail(`${f}: imports '${name}' from '${spec}' but ${target} does not export it`);
  }
}

// 4. index.html: module script target and getElementById/$ ids
if (!files.includes('index.html')) fail('index.html is missing');
else {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script\b[^>]*\btype\s*=\s*["']module["'][^>]*\bsrc\s*=\s*["']([^"']+)["']/g)];
  if (!scripts.length) fail('index.html: no <script type="module" src=...> found');
  for (const s of scripts) if (!/^(https?:)?\/\//.test(s[1]) && !existsSync(join(ROOT, s[1].replace(/^\.\//, '').split(/[?#]/)[0]))) fail(`index.html: module script '${s[1]}' does not exist`);
  const ids = new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map((x) => x[1]));
  if (files.includes('main.js')) {
    const main = read('main.js');
    const used = new Set();
    for (const x of main.matchAll(/getElementById\(\s*(['"])([^'"`$]+)\1\s*\)/g)) used.add(x[2]);
    for (const x of main.matchAll(/(?<![\w$.])\$\(\s*(['"])([^'"`$]+)\1\s*\)/g)) used.add(x[2]);
    for (const id of used) if (!id.startsWith('set-') && !ids.has(id)) fail(`main.js: uses element id '${id}' which is not in index.html`);
  }
}

// 5. Multiplayer room topics: every topic used via world.emit/world.on must be declared in
// room-topics.json (the game is published with that file; undeclared topics are silently dropped).
{
  const used = new Map(); // topic -> first "file:line"
  for (const f of jsFiles) {
    const raw = read(f), code = info[f].code;
    // Only calls on the room object (`world` or `room`); other .on()/.emit() users are ignored.
    const callRe = /(?<![\w$.])(?:world|room)\s*\.\s*(?:emit|on)\s*\(\s*/g;
    let m;
    while ((m = callRe.exec(code))) {
      const line = code.slice(0, m.index).split('\n').length;
      const lit = /^(['"])([^'"\\\n]*)\1\s*[,)]/.exec(raw.slice(callRe.lastIndex, callRe.lastIndex + 200));
      if (!lit) { fail(`${f}:${line}: room topics must be string literals so they can be checked against room-topics.json`); continue; }
      if (!used.has(lit[2])) used.set(lit[2], `${f}:${line}`);
    }
  }
  let declared = null;
  if (!files.includes('room-topics.json')) fail('room-topics.json is missing (declare every multiplayer topic and its level there)');
  else {
    try { declared = JSON.parse(read('room-topics.json')); }
    catch (e) { fail(`room-topics.json: not valid JSON: ${e.message}`); }
  }
  if (declared !== null) {
    if (typeof declared !== 'object' || Array.isArray(declared)) fail('room-topics.json: must be a flat object mapping topic to level');
    else {
      for (const [t, level] of Object.entries(declared)) {
        if (level !== 'interact' && level !== 'admin') fail(`room-topics.json: topic '${t}' has level ${JSON.stringify(level)}; must be "interact" or "admin"`);
        if (!used.has(t)) fail(`room-topics.json: lists topic '${t}' but no code uses it; remove it from room-topics.json`);
      }
      for (const [t, where] of used) if (!Object.hasOwn(declared, t)) fail(`${where}: topic '${t}' is used in code but missing from room-topics.json; add it to room-topics.json`);
    }
  }
}

if (failures.length) {
  console.error(`SMOKE TEST FAILED (${failures.length} problem${failures.length > 1 ? 's' : ''}):`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`smoke test OK: ${files.length} root files, ${jsFiles.length} JS modules checked`);
