import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.env.QA_OUTPUT);
assert(!out.startsWith(root + path.sep), 'EVIDENCE_OUTSIDE_CHECKOUT');
fs.mkdirSync(out, { recursive: true });
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
assert.match(process.env.QA_EXPECTED_SHA || '', /^[a-f0-9]{40}$/);
assert.equal(sha, process.env.QA_EXPECTED_SHA, 'EXACT_PR_HEAD_REQUIRED');
assert.equal(process.env.QA_BASE_SHA, 'b59944ea833cac8b5889d82ed7f8e96764ab3fb2', 'APPROVED_BASE_REQUIRED');
const approved = JSON.parse(fs.readFileSync(dir + '/approved-artifact.json'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const write = (name, value) => fs.writeFileSync(out + '/' + name, JSON.stringify(value, null, 2) + '\n');
const rows = [], servers = [];
function files(base, sub = '') {
  return fs.readdirSync(path.join(base, sub), { withFileTypes: true }).flatMap(e => {
    const n = sub ? sub + '/' + e.name : e.name;
    assert(!e.isSymbolicLink(), 'NO_SYMLINK_ARTIFACT');
    return e.isDirectory() ? files(base, n) : [n];
  }).sort();
}
const manifest = base => files(base).map(name => {
  const b = fs.readFileSync(base + '/' + name);
  return { name, bytes: b.length, sha256: hash(b) };
});
function exportBlobs(destination) {
  fs.mkdirSync(destination);
  const tree = execFileSync('git', ['ls-tree', '-rz', '--full-tree', sha], { cwd: root }).toString('utf8').split('\0').filter(Boolean).map(line => {
    const [metadata, name] = line.split('\t'), [mode, type, oid] = metadata.split(' ');
    assert.equal(type, 'blob'); assert.equal(mode, '100644');
    assert(!name.startsWith('/') && !name.split('/').includes('..'));
    return { name, oid };
  });
  const batch = execFileSync('git', ['cat-file', '--batch'], { cwd: root,
    input: tree.map(r => r.oid).join('\n') + '\n', maxBuffer: 100e6 });
  let offset = 0;
  for (const row of tree) {
    const end = batch.indexOf(10, offset), header = batch.subarray(offset, end).toString().split(' ');
    assert.equal(header[0], row.oid); assert.equal(header[1], 'blob');
    const bytes = Number(header[2]), data = batch.subarray(end + 1, end + 1 + bytes);
    assert.equal(data.length, bytes); assert.equal(batch[end + 1 + bytes], 10);
    offset = end + bytes + 2;
    fs.mkdirSync(path.dirname(destination + '/' + row.name), { recursive: true });
    fs.writeFileSync(destination + '/' + row.name, data);
    Object.assign(row, { bytes, sha256: hash(data) });
  }
  assert.equal(offset, batch.length);
  return tree;
}
async function command(name, executable, args, cwd, expectedTests) {
  const started = new Date().toISOString(), log = out + '/' + name + '.log';
  const output = fs.createWriteStream(log);
  let text = '';
  const status = await new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd, env: { ...process.env,
      PLAYWRIGHT_MODULE: dir + '/safe-chrome.mjs', QA_OUTPUT: out,
      BUNDLE_GEMFILE: dir + '/Gemfile', JEKYLL_ENV: 'production', PAGES_ENV: 'dotcom',
      PAGES_REPO_NWO: 'Robinlee0929/chinese-chess-training',
      JEKYLL_BUILD_REVISION: sha, GIT_OPTIONAL_LOCKS: '0',
      GIT_DIR: execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: root, encoding: 'utf8' }).trim(),
      GIT_WORK_TREE: cwd }, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { output.write(chunk); text += chunk; });
    child.on('error', reject); child.on('close', code => resolve(code));
  });
  await new Promise(resolve => output.end(resolve));
  rows.push({ name, sha, args, started, ended: new Date().toISOString(), status, logSHA256: hash(fs.readFileSync(log)) });
  write('steps.json', rows);
  assert.equal(status, 0, name + ' FAILED; see raw log');
  if (expectedTests) for (const [label, count] of Object.entries({ tests: expectedTests, pass: expectedTests, fail: 0, skipped: 0 }))
    assert.match(text, new RegExp('^# ' + label + ' ' + count + '$', 'm'), name + ' EXACT_COUNT_' + label);
}
function artifact(source, site, mode) {
  const result = manifest(site);
  assert.deepEqual(result.map(x => x.name).sort(), [...approved.paths].sort(), mode + ' EXACT_80_PATHS');
  for (const row of approved.runtime) assert.deepEqual(fs.readFileSync(site + '/' + row.name), fs.readFileSync(source + '/' + row.name), mode + ' RAW_RUNTIME_' + row.name);
  assert.equal(approved.runtime.length, 76);
  assert(!result.some(r => /^(staging|tools|\.git|node_modules)\//.test(r.name)));
  write(mode + '-artifact.json', { sha, derivedOFF: mode === 'off', artifact: result, runtime: approved.runtime.map(r => ({ name: r.name, sha256: hash(fs.readFileSync(source + '/' + r.name)) })) });
  return result;
}
async function serve(site, list) {
  const allow = new Map(list.map(r => [r.name, r]));
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const prefix = '/chinese-chess-training/';
    const name = decodeURIComponent(u.pathname.slice(prefix.length)) || 'index.html';
    const row = u.pathname.startsWith(prefix) && allow.get(name);
    if (!row) { res.writeHead(404); res.end(); return; }
    const bytes = fs.readFileSync(site + '/' + name);
    if (hash(bytes) !== row.sha256) { res.writeHead(500); res.end('artifact changed'); return; }
    res.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : name.endsWith('.html') ? 'text/html' : 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(bytes);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);
  return 'http://127.0.0.1:' + server.address().port + '/chinese-chess-training/';
}
try {
  const on = out + '/source-on', off = out + '/source-off';
  const tree = exportBlobs(on);
  const immutableSource = manifest(on);
  write('source-manifest.json', { sha, tree });
  for (const expected of approved.runtime) {
    const actual = tree.find(r => r.name === expected.name);
    assert.equal(actual?.oid, expected.oid, 'RUNTIME_OID_' + expected.name);
    assert.equal(actual?.sha256, expected.sha256, 'RUNTIME_BYTES_' + expected.name);
  }
  assert.match(fs.readFileSync(on + '/ai-coach-config.js', 'utf8'), /export const AI_COACH_ENABLED = true;/);
  await command('baseline-667', process.execPath, JSON.parse(fs.readFileSync(dir + '/baseline.json')), on, 667);
  await command('coach-28', process.execPath, ['--test', 'staging/production-ai-coach/coach-test.mjs'], on, 28);
  await command('cache-16', process.execPath, ['--test', 'tools/bump-cache-test.mjs'], on, 16);
  await command('coach-negative-13', process.execPath, ['staging/production-ai-coach/negative-test.mjs', out + '/coach-negative'], on);
  const negatives = JSON.parse(fs.readFileSync(out + '/coach-negative/results.json'));
  assert.equal(negatives.status, 'PASS');
  assert.equal(negatives.negative.length, 13);
  assert(negatives.negative.every(r => r.importSucceeded && r.initializationSucceeded && r.detected));
  assert.deepEqual(manifest(on), immutableSource, 'NODE_TEST_CHANGED_SOURCE');
  const before = manifest(on);
  await command('cache-readonly', process.execPath, ['tools/bump-cache.mjs', '--check'], on);
  assert.deepEqual(manifest(on), before, 'READONLY_CHECK_CHANGED_BYTES');
  assert.match(fs.readFileSync(on + '/index.html', 'utf8'), /main\.js\?v=6f3287c158/);
  fs.cpSync(on, off, { recursive: true });
  const config = fs.readFileSync(off + '/ai-coach-config.js', 'utf8');
  assert.equal(config.split('AI_COACH_ENABLED = true').length, 2);
  fs.writeFileSync(off + '/ai-coach-config.js', config.replace('AI_COACH_ENABLED = true', 'AI_COACH_ENABLED = false'));
  await command('off-cache-bump', process.execPath, ['tools/bump-cache.mjs'], off);
  const offBefore = manifest(off);
  await command('off-cache-readonly', process.execPath, ['tools/bump-cache.mjs', '--check'], off);
  assert.deepEqual(manifest(off), offBefore);
  assert.match(fs.readFileSync(off + '/ai-coach-config.js', 'utf8'), /export const AI_COACH_ENABLED = false;/);
  assert.match(fs.readFileSync(off + '/index.html', 'utf8'), /main\.js\?v=30d455397b/);
  write('off-source-manifest.json', { parent: sha, derivedOFF: true, files: offBefore });
  for (const [mode, source] of [['on', on], ['off', off]]) {
    await command(mode + '-jekyll', 'bundle', ['exec', 'ruby', '-r', 'github-pages', '-S', 'jekyll', 'build', '--safe', '--config', source + '/_config.yml,' + dir + '/pages-context.yml', '--source', source, '--destination', out + '/site-' + mode], source);
  }
  const onFiles = artifact(on, out + '/site-on', 'on'), offFiles = artifact(off, out + '/site-off', 'off');
  // Negative manifest control: removing a required Worker must fail the same validator.
  const worker = out + '/site-on/ai-coach-worker.js', bytes = fs.readFileSync(worker);
  fs.unlinkSync(worker);
  try { assert.throws(() => artifact(on, out + '/site-on', 'on-missing-worker'), { code: 'ERR_ASSERTION' }); }
  finally { fs.writeFileSync(worker, bytes); }
  assert.equal(hash(fs.readFileSync(worker)), hash(bytes));
  write('manifest-negative.json', { sha, initialized: true, missingWorkerDetected: true, restoredSHA256: hash(bytes) });
  const onURL = await serve(out + '/site-on', onFiles), offURL = await serve(out + '/site-off', offFiles);
  for (const [name, script, urls, expectedPositive, expectedNegative] of [
    ['coach-chrome', 'browser-test.mjs', [onURL], 34, 7],
    ['viewport-chrome', 'viewport-browser-test.mjs', [onURL], 14, 8],
    ['off-on-chrome', 'release-gate-browser-test.mjs', [offURL, onURL], 11, 5]
  ]) {
    const args = ['staging/production-ai-coach/' + script, ...urls, out + '/' + name];
    if (name === 'coach-chrome') args.push(offURL); // Existing suite requires ON, output, OFF.
    await command(name, process.execPath, args, on);
    const result = JSON.parse(fs.readFileSync(out + '/' + name + '/results.json'));
    assert.equal(result.status, 'PASS');
    assert.equal((result.positive || result.results).length, expectedPositive);
    assert.equal(result.negative.length, expectedNegative);
    assert(result.negative.every(r => r.detected &&
      (name === 'viewport-chrome' ? r.initialized && r.imported : r.initializationSucceeded && r.importSucceeded)));
  }
  assert.deepEqual(manifest(on), immutableSource, 'TEST_CHANGED_SOURCE');
  write('RESULT.json', { status: 'PASS', sha, base: process.env.QA_BASE_SHA, cache: approved.cache, offCache: '30d455397b', runtimeUnchanged: true,
    overlappingSuitesNotSummed: true, artifact: 80, runtime: 76,
    deployment: 'NOT_AUTHORIZED', rows });
} catch (error) {
  write('FAILURE.json', { status: 'BLOCKED', sha, error: error.stack, rows });
  throw error;
} finally {
  for (const server of servers) await new Promise(resolve => server.close(resolve));
}
