// Run from the checkout. All suites use a fresh, byte-exact Git snapshot.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { QA_EXPECTED_SHA: head, QA_BASE_SHA: base, QA_OUTPUT } = process.env;
const out = path.resolve(QA_OUTPUT);
const source = out + '-source', site = out + '-site';
const locks = path.resolve('tools/pr32-ci');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const hash = data => createHash('sha256').update(data).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (name, value) => fs.writeFileSync(out + '/' + name, JSON.stringify(value, null, 2) + '\n');
assert(!out.startsWith(process.cwd() + path.sep) && out !== process.cwd());
for (const sha of [head, base]) assert.match(sha || '', /^[0-9a-f]{40}$/);
assert.equal(git('rev-parse', 'HEAD'), head);
assert.equal(git('rev-parse', base + '^{commit}'), base);
assert.equal(process.version, 'v22.23.2');

// Get the policy from the event's base, never from a PR-selected manifest.
const prefix = ['--test', '--test-reporter=tap', '--test-concurrency=1'];
const core = JSON.parse(git('show', base + ':tools/pr32-ci/baseline.json'));
assert.deepEqual(core.slice(0, 3), prefix);
assert(core.length >= 30 && core.slice(3).every(n => /^[\w-]+-test\.mjs$/.test(n)));
const baseFiles = git('ls-tree', '-r', '--name-only', base).split('\n');
const isTest = name => /^[^/]*test\.mjs$/.test(name);
const releaseJS = name => /^(?:game-transfer\/.*|[^/]+)\.js$/.test(name);

// The QA-only change can land before the product. Once either tree contains
// any part of training, omitting a test or a runtime file must fail closed.
const trainingTest = 'puzzle-training-test.mjs';
const trainingBrowser = 'tools/training/browser.mjs';
const trainingFiles = [trainingTest, trainingBrowser, 'tools/training/fixture.mjs',
  'puzzle-schedule.js', 'puzzle-training-store.js', 'puzzle-training-ui.js'];
function requiresTraining(files) {
  const enabled = trainingFiles.some(name => baseFiles.includes(name) || files.has(name));
  if (enabled) for (const name of trainingFiles) assert(files.has(name), 'Missing ' + name);
  return enabled;
}

function prepare() {
  git('diff', '--exit-code', base, head, '--', 'tools/pr32-ci', 'tools/check-pages-artifact.mjs',
    'tools/bump-cache.mjs', 'tools/vendor', '_config.yml', 'LICENSE');
  const tree = git('ls-tree', '-rz', '--full-tree', head).split('\0').filter(Boolean).map(line => {
    const match = /^100(?:644|755) blob ([a-f0-9]{40})\t([^\t\n]+)$/.exec(line);
    assert(match && !match[2].split('/').some(x => !x || x === '..' || x.includes('\\')), line);
    return { name: match[2], oid: match[1] };
  });
  // Preserve the base test inventory and published modules, even when no longer imported.
  const files = new Set(tree.map(row => row.name));
  requiresTraining(files);
  for (const name of baseFiles.filter(n => isTest(n) || releaseJS(n))) assert(files.has(name), 'Missing ' + name);
  const batch = execFileSync('git', ['cat-file', '--batch'], {
    input: tree.map(r => r.oid).join('\n') + '\n', maxBuffer: 100e6 });
  fs.mkdirSync(source);
  let offset = 0;
  for (const row of tree) {
    const end = batch.indexOf(10, offset);
    const [oid, type, size] = batch.subarray(offset, end).toString().split(' ');
    assert.equal(oid, row.oid);
    assert.equal(type, 'blob');
    offset = end + 1 + Number(size);
    const data = batch.subarray(end + 1, offset);
    assert.equal(batch[offset++], 10);
    assert.equal(createHash('sha1').update('blob ' + size + '\0').update(data).digest('hex'), oid);
    fs.mkdirSync(path.dirname(source + '/' + row.name), { recursive: true });
    fs.writeFileSync(source + '/' + row.name, data);
    Object.assign(row, { bytes: data.length, sha256: hash(data) });
  }
  assert.equal(offset, batch.length);
  write('source.json', { head, base, tree, core, node: process.version, run: process.env.GITHUB_RUN_ID });
}

const steps = [];
async function check(name, operation) {
  const row = { name, start: new Date().toISOString() };
  try {
    row.result = await operation();
    row.status = 'PASS';
  } catch (error) {
    row.status = 'FAIL';
    row.error = error.stack;
    process.exitCode = 1;
  }
  steps.push(row);
  row.end = new Date().toISOString();
  write('results.json', { head, base, steps });
  console.log(name, row.status, row.error || row.result || '');
  return row.status === 'PASS';
}

async function run(name, args, env = {}, exe = process.execPath, timeout = 600000) {
  const file = out + '/' + name + '.log';
  const fd = fs.openSync(file, 'wx');
  try {
    const child = spawn(exe, args, { cwd: source, stdio: ['ignore', fd, fd], windowsHide: true,
      env: { ...process.env, ...env }, timeout, killSignal: 'SIGKILL' });
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', (code, signal) => {
        if (signal === 'SIGKILL') reject(Object.assign(Error(name + ' killed at time limit ' + timeout + 'ms'),
          { code: 'TIMEOUT' }));
        else resolve(code);
      });
    });
    const log = fs.readFileSync(file, 'utf8');
    if (code === 2 && /^TIMEOUT (?:NC[57]|1440x960-(?:round|replay|retry)|390x844) /m.test(log))
      throw Object.assign(Error(name + ' inner deadline'), { code: 'TIMEOUT' });
    if (code !== 0) console.error(log.match(/^not ok .*|^  error: .*$/gm) || log.slice(-1800));
    assert.equal(code, 0, name + ' exit ' + code);
    return log;
  } finally { fs.closeSync(fd); }
}

// Independent child processes. A failed or timed-out phase never satisfies or
// consumes another phase. Keep a second, monotonic deadline for the whole group.
async function phases(name, limit, plan, execute) {
  const deadline = performance.now() + limit;
  const evidence = { limit, phases: [] };
  const values = [];
  const record = row => {
    write(name + '-phases.json', evidence);
    console.log(name, JSON.stringify(row));
  };
  for (const [phase, budget] of plan) {
    const timeout = Math.min(budget, Math.floor(deadline - performance.now()));
    const row = { phase, budget, timeout, start: new Date().toISOString(), status: 'START' };
    evidence.phases.push(row);
    record(row);
    const start = performance.now();
    try {
      if (timeout <= 0) throw Object.assign(Error('Parent deadline'), { code: 'TIMEOUT' });
      const value = await execute(phase, timeout);
      if (performance.now() - start > timeout) throw Object.assign(Error('Phase deadline'), { code: 'TIMEOUT' });
      values.push(value);
      row.status = 'PASS';
    } catch (error) {
      row.status = error.code === 'TIMEOUT' ? 'TIMEOUT' : 'FAIL';
      row.error = error.message;
    } finally {
      row.end = new Date().toISOString();
      record(row);
    }
  }
  assert(values.length === plan.length && performance.now() <= deadline, name + ' phase failure or deadline');
  return values;
}

async function tap(name, args, minimum, controls = [], timeout) {
  const raw = await run(name, args, { GIT_DIR: git('rev-parse', '--absolute-git-dir'),
    GIT_WORK_TREE: source, GIT_OPTIONAL_LOCKS: '0' }, process.execPath, timeout);
  const text = raw.replaceAll('\r\n', '\n');
  const count = Number(text.match(/^# tests (\d+)$/m)?.[1]);
  assert(count >= minimum && text.includes('# pass ' + count + '\n'));
  for (const key of ['fail', 'cancelled', 'skipped', 'todo']) assert(text.includes('# ' + key + ' 0\n'), key);
  for (const id of controls) assert.match(text, new RegExp('^ok \\d+ - ' + id + ' .* mutant detected$', 'm'));
  if (name.startsWith('training-')) {
    const titles = [...text.matchAll(/^ok \d+ - (.+)$/gm)].map(m => m[1]);
    assert.equal(new Set(titles).size, count);
    assert.equal(titles.length, count);
    if (controls.length) assert.deepEqual(titles, [controls[0] + ' training mutant detected']);
    else assert(titles.every(t => t.startsWith('training: ')));
    return titles;
  }
  return { count, controls };
}

async function pages() {
  await run('jekyll', ['exec', 'ruby', '-r', 'github-pages', '-S', 'jekyll', 'build', '--safe',
    '--config', '_config.yml,tools/pr32-ci/pages-context.yml', '--source', source, '--destination', site],
    { JEKYLL_ENV: 'production', PAGES_ENV: 'dotcom', JEKYLL_BUILD_REVISION: head,
      PAGES_REPO_NWO: 'Robinlee0929/chinese-chess-training', BUNDLE_GEMFILE: locks + '/Gemfile' }, 'bundle');
  const { checkArtifact } = await import(pathToFileURL(source + '/tools/check-pages-artifact.mjs'));
  const verified = await checkArtifact(site);
  const runtime = verified.runtimeAssets.map(row => row.name);
  if (runtime.includes('puzzle-schedule.js')) assert(runtime.length >= 81 && verified.artifactFiles.length >= 85);
  for (const row of json(out + '/source.json').tree) if (releaseJS(row.name)) assert(runtime.includes(row.name), row.name);
  // Only these four additional documentation/theme files are produced by branch Pages.
  assert.deepEqual(verified.artifactFiles, [...runtime, 'README.md', 'assets/css/style.css',
    'game-transfer/README.md', 'game-transfer/index.html'].sort());
  write('pages.json', { head, ...verified, files: verified.artifactFiles.map(name =>
    ({ name, sha256: hash(fs.readFileSync(site + '/' + name)) })) });
  const broken = out + '-negative';
  fs.cpSync(site, broken, { recursive: true });
  fs.unlinkSync(broken + '/ai-coach-worker.js');
  await assert.rejects(checkArtifact(broken), /Missing runtime asset: ai-coach-worker.js/);
  fs.writeFileSync(broken + '/leaked-test.mjs', '');
  await assert.rejects(checkArtifact(broken), /Test\/development assets leaked/);
  return { files: verified.artifactFiles.length, runtime: runtime.length, missingWorker: 'detected', leak: 'detected' };
}

async function trainingNode() {
  const controls = ['NC1', 'NC2', 'NC3', 'NC4', 'NC6'];
  const plan = [['positive', 120000], ...controls.map(id => [id, 30000])];
  const groups = await phases('training', 600000, plan, (phase, timeout) => {
    const positive = phase === 'positive';
    const pattern = positive ? '^training: ' : '^' + phase + ' training mutant detected$';
    return tap('training-' + phase, [...prefix, '--test-name-pattern=' + pattern, trainingTest],
      positive ? 25 : 1, positive ? [] : [phase], timeout);
  });
  // Require each storage fault by name. Unrelated test growth cannot replace it.
  for (const title of [
    'training: lock handoff with distinct UUIDs and occupied sequence',
    'training: lock handoff with distinct UUIDs and foreign journal',
    'training: same puzzle and timestamp, distinct attempts survive handoff exactly once',
    'training: older same-puzzle event cannot reverse a later review',
    'training: quota before journal, no phantom completion after reload, original payload immutable',
    'training: independent import visible before the write is retained and stops the writer',
    'training: last-check race preserves notification evidence and freezes chinese-chess-training:puzzles:v1',
    'training: last-check race preserves notification evidence and freezes chinese-chess-training:practice-history:v1',
    'training: partial analytics and divergent old history must not be overwritten on recovery',
    'training: changed puzzle content or deletion cannot inherit or receive an old result',
  ]) assert(groups[0].includes(title), title);
  const titles = groups.flat();
  assert.equal(new Set(titles).size, titles.length);
  write('training-titles.json', titles);
  return { count: titles.length, controls };
}

const trainingChecks = [
  'boot, import, manual book, daily queue and layout',
  'independent completion, restart, same-day repeat',
  'alternative, mistake priority, hints, next and finite round',
  'reload, download, cancel, corrupt reject and confirmed restore',
  'delete and partial save reload recovery without double count',
  'injected clock, defer and delayed promotion',
  'pre-journal warning, evidence download and exact retry',
];

// Per engine: 490 s FEN + 380 s training = the previous 600 + 270 s.
// No child can borrow another scenario's deadline. Allow 15 s per group
// for startup, report processing and shutdown beyond the sum of child caps.
const trainingPlan = [
  ['1440x960-round', 95000, trainingChecks.slice(0, 4)],
  ['1440x960-replay', 55000, ['real competing tab refused', trainingChecks[4]]],
  ['1440x960-retry', 70000, [...trainingChecks.slice(5), 'real external import detected and evidence retained']],
  ['390x844', 75000, trainingChecks],
  ['NC5', 35000], ['NC7', 35000],
];

async function trainingBrowserPhases(name, engine, url, dir, env) {
  fs.mkdirSync(dir);
  const parts = await phases(name, 380000, trainingPlan, async (phase, timeout) => {
    const folder = dir + '/' + phase;
    await run(name + '-' + phase, [trainingBrowser, url, folder, phase], env, process.execPath, timeout);
    const part = json(folder + '/report.json');
    assert.equal(part.phase, phase);
    assert.equal(part.engine, engine);
    assert.equal(part.status, 'PASS');
    assert.deepEqual(part.errors, []);
    assert(part.version && Array.isArray(part.checks));
    if (phase.startsWith('NC')) assert.deepEqual(part.checks, [phase + ' injected mutation detected']);
    else {
      const labels = trainingPlan.find(([id]) => id === phase)[2];
      const size = phase.split('-')[0];
      assert.deepEqual(part.checks, labels.map(label => size + ' ' + label));
      const downloads = phase === '1440x960-retry' ? ['volatile', 'conflict']
        : phase === '390x844' ? ['schedule', 'volatile'] : phase === '1440x960-round' ? ['schedule'] : [];
      for (const kind of downloads) assert(fs.statSync(folder + '/' + size + '-' + kind + '.json').size > 0);
    }
    assert(part.started && part.ended && Date.parse(part.ended) >= Date.parse(part.started));
    assert(fs.statSync(folder + '/events.jsonl').size > 0);
    return part;
  });
  const checks = parts.flatMap(p => p.checks);
  assert.equal(new Set(checks).size, checks.length);
  assert(parts.every(p => p.version === parts[0].version));
  const report = { engine, version: parts[0].version, checks, errors: [], status: 'PASS' };
  write(name + '/report.json', report);
  return report;
}

async function browser(engine, training = false) {
  const prefix = '/chinese-chess-training/';
  const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
    '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.png': 'image/png' };
  const allowed = new Map(json(out + '/pages.json').runtimeAssets.map(row => {
    const data = fs.readFileSync(site + '/' + row.name);
    assert.equal(hash(data), row.sha256);
    return [row.name, data];
  }));
  const misses = [], timings = [];
  const server = http.createServer((req, res) => {
    const start = performance.now();
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    res.on('finish', () => timings.push({ pathname, status: res.statusCode, ms: performance.now() - start }));
    if (pathname === '/favicon.ico') return res.writeHead(204).end();
    const file = pathname.slice(prefix.length) || 'index.html';
    if (!pathname.startsWith(prefix) || !allowed.has(file)) {
      misses.push(pathname);
      return res.writeHead(404).end();
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Cache-Control': 'no-store' });
    res.end(allowed.get(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + prefix;
  const name = training ? 'training-' + engine : engine;
  const dir = out + '/' + name;
  try {
    const env = {
      [training ? 'TRAINING_BROWSER' : 'FEN_BROWSER']: engine,
      PLAYWRIGHT_MODULE: locks + (engine === 'chrome'
        ? '/safe-chrome.mjs' : '/node_modules/playwright/index.mjs') };
    if (!training) await run(name, ['tools/fen-browser-test.mjs', url, dir], env, process.execPath, 490000);
    const report = training ? await trainingBrowserPhases(name, engine, url, dir, env) : json(dir + '/report.json');
    assert.equal(report.status, 'PASS');
    assert.equal(report.engine, engine);
    assert.deepEqual(report.errors, []);
    assert.deepEqual(misses, []);
    if (training) {
      for (const size of ['1440x960', '390x844']) {
        for (const label of trainingChecks) assert(report.checks.includes(size + ' ' + label), size + ' ' + label);
        for (const shot of ['today', 'complete', 'book', 'failed']) {
          const folder = size === '390x844' ? size : shot === 'failed' ? '1440x960-replay' : '1440x960-round';
          assert(fs.statSync(dir + '/' + folder + '/' + size + '-' + shot + '.png').size > 0);
        }
      }
      for (const id of ['NC5', 'NC7']) assert(report.checks.includes(id + ' injected mutation detected'));
      assert(report.checks.includes('1440x960 real competing tab refused'));
      assert(report.checks.includes('1440x960 real external import detected and evidence retained'));
      return { engine, version: report.version, checks: report.checks.length };
    }
    assert.deepEqual(report.phases.map(p => [p.label, p.milliseconds]), [
      ['1440x960-editor', 155000], ['1440x960-mate', 55000], ['1440x960-review', 80000],
      ['390x844', 95000], ['NC4', 45000], ['NC5', 45000],
    ]);
    assert(report.phases.every(p => p.status === 'PASS' && p.start && p.end));
    assert(fs.statSync(dir + '/events.jsonl').size > 0);
    for (const size of ['1440x960', '390x844']) {
      assert(new Set(report.checks.filter(c => c.startsWith(size + ' '))).size >= 8);
      for (const label of [
        'boot, identity, content, no overlay',
        'opening import, active black turn after one move, live session retained',
        'preview, cancel, invalid, stale input, original confirmed draft unchanged',
        'editor, detached snapshot, clipboard success and denial with manual selection',
        'my positions read only',
        'record and save mate, puzzle starting position export',
        'completed record selected ply 0 and 1, keyboard isolation and re-import',
        'explicit fresh AI play, unstable export blocked and AI reply',
      ]) assert(report.checks.includes(size + ' ' + label), size + ' ' + label);
      for (const shot of ['start', 'preview', 'invalid', 'copy', 'review'])
        assert(fs.statSync(dir + '/' + size + '-' + shot + '.png').size > 0);
    }
    for (const id of ['NC4', 'NC5']) assert(report.checks.includes(id + ' injected mutation detected'));
    return { engine, version: report.version, checks: report.checks.length };
  } finally {
    server.close();
    write(name + '-http.json', { url, misses, timings });
  }
}

async function verify() {
  const snapshot = json(out + '/source.json');
  assert.equal(snapshot.head, head);
  assert.equal(snapshot.base, base);
  assert.deepEqual(snapshot.core, core);
  const expected = snapshot.tree.map(r => r.name).sort();
  const training = requiresTraining(new Set(expected));
  const unchanged = () => {
    assert.deepEqual(fs.readdirSync(source, { recursive: true, withFileTypes: true })
      .filter(e => !e.isDirectory()).map(e => path.relative(source, path.join(e.parentPath, e.name))
        .split(path.sep).join('/')).sort(), expected);
    for (const r of snapshot.tree) assert.equal(hash(fs.readFileSync(source + '/' + r.name)), r.sha256, r.name);
  };
  unchanged();
  await check('fen', () => tap('fen', [...prefix, 'fen-test.mjs'], 58, ['NC1', 'NC2', 'NC3', 'NC6']));
  await check('baseline', () => tap('baseline', core, 667));
  // Keep this in expanded too. A dedicated TAP stream prevents FEN control
  // names or unrelated test growth from satisfying the training minimums.
  if (training) await check('training', trainingNode);
  await check('coach-negative', async () => {
    await run('coach-negative', ['staging/production-ai-coach/negative-test.mjs', out + '-mutants']);
    const result = json(out + '-mutants/results.json');
    write('coach-negative.json', result);
    assert.equal(result.status, 'PASS');
    assert(result.negative.length >= 13 && result.negative.every(r =>
      r.importSucceeded && r.initializationSucceeded && r.detected));
    return result.negative.length;
  });
  await check('cache', async () => {
    const log = await run('cache', ['tools/bump-cache.mjs', '--check']);
    const version = fs.readFileSync(source + '/index.html', 'utf8').match(/main\.js\?v=([a-f0-9]{10})/)[1];
    assert(log.includes(version));
    return version;
  });
  if (await check('pages', async () => { unchanged(); return pages(); })) {
    await check('pages-smoke', async () => {
      await run('pages-smoke', ['tools/pages-artifact-smoke.mjs', site, out + '/pages-smoke'],
        { PLAYWRIGHT_MODULE: locks + '/safe-chrome.mjs' });
      assert.equal(json(out + '/pages-smoke/result.json').status, 'PASS');
    });
    for (const engine of ['chrome', 'firefox']) await check(engine, () => browser(engine));
    if (training) for (const engine of ['chrome', 'firefox']) {
      await check('training-' + engine, () => browser(engine, true));
    }
  } else {
    const blocked = ['pages-smoke', 'chrome', 'firefox'];
    if (training) blocked.push('training-chrome', 'training-firefox');
    for (const name of blocked) steps.push({ name, status: 'BLOCKED_BY_PAGES' });
  }
  // Include every additional root test (including new PR tests). No allowlisted failures.
  const extra = expected.filter(n => isTest(n) && !core.includes(n) && n !== 'fen-test.mjs');
  const args = [...prefix, ...extra, 'staging/production-ai-coach/coach-test.mjs', 'tools/bump-cache-test.mjs'];
  assert(extra.every(n => !n.startsWith('-')));
  write('expanded-args.json', args);
  await check('expanded', () => tap('expanded', args, training ? 766 : 736));
  await check('source-integrity', unchanged);
}

switch (process.argv[2]) {
  case 'prepare': prepare(); break;
  case 'verify': await verify(); break;
  default: throw Error('Use prepare then verify');
}
