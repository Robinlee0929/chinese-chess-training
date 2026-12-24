// Usage: node tools/fen-browser-test.mjs http://127.0.0.1:PORT/chinese-chess-training/ NEW_OUTPUT
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { evidence } from './browser-evidence.mjs';
import { terminal } from './game-transfer-fixtures.mjs';

const url = new URL(process.argv[2]);
assert.ok(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
const out = path.resolve(process.argv[3]);
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
assert.ok(out !== root && !out.startsWith(root + path.sep));
await mkdir(out, { recursive: false });
const driver = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const engine = process.env.FEN_BROWSER || 'chrome';
assert.ok(['chrome', 'firefox'].includes(engine));
// Standard Firefox graphics policy from PR #29. Hosted Firefox runs under Xvfb.
const browser = engine === 'firefox'
  ? await driver.firefox.launch({ headless: process.env.GITHUB_ACTIONS !== 'true', firefoxUserPrefs: {
    'webgl.angle.force-warp': false, 'webgl.force-enabled': false, 'extensions.blocklist.enabled': true,
  } })
  : await driver.chromium.launch({ channel: 'chrome', chromiumSandbox: true, headless: true });
const report = { url: url.href, engine, version: browser.version(), [engine]: browser.version(), checks: [], console: [], errors: [] };
const start = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';
const mid = 'r3k2nr/4a4/2n1b2c1/2p3p1p/4p4/2P1P4/P5P1P/1C2B1N2/4A4/RN2K3R b - - 0 1';
const mate = '3pkp3/9/9/9/9/9/9/3Rp4/9/4K4 w - - 0 1';
const reviewFen = '4k4/9/9/9/9/R8/9/9/9/3K5 b - - 0 1';
const nextFen = '5k3/9/9/9/9/R8/9/9/9/3K5 w - - 0 1';
const trace = evidence(out, engine);
let page, active;
const loc = css => page.locator(css);
const click = css => trace.action(css, () => loc(css).click());
const toolbar = async css => {
  if (!await loc(css).isVisible()) await click('#btnMore');
  await click(css);
};
const capture = () => page.evaluate(() => {
  const x = window.__chess;
  return { board: x.board, turn: x.turn, history: x.history, game: x.normalGameRecordSession,
    review: x.gameReview, state: x.appState, editor: x.editorDraft, confirmed: x.editorResult,
    recorded: x.recordedPuzzleResult, practice: x.practiceState, attempt: x.practiceAttempt,
    storage: { ...localStorage }, writes: window.fenQA.writes };
});
const matchSource = (before, after) => assert.deepEqual(after, before, 'source changed');
const snapshot = name => trace.action(name, () => page.screenshot({ path: path.join(out, name + '.png') }));
const pass = name => {
  trace.checkpoint(name);
  report.checks.push(name);
  console.log('PASS', name, new Date().toISOString());
};
const bounds = async () => {
  const result = await loc('#fenDialog').evaluate(d => {
    const r = d.getBoundingClientRect();
    return d.scrollWidth <= d.clientWidth && r.left >= 0 && r.top >= 0
      && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && d.open;
  });
  assert.ok(result, 'dialog fits viewport');
};
async function output(entry, expected) {
  // Opening a new game animates the camera and writes its own final view preference.
  // Snapshot all storage only after the export control signals that it has settled.
  await loc(entry + ':enabled').waitFor();
  const before = await capture();
  await click(entry);
  await loc('#fenDialog').waitFor({ state: 'visible' });
  // Issue independent reads of the same settled dialog together. Never batch
  // input actions or allow the next action to race a screenshot or assertion.
  const [value, readOnly] = await Promise.all([
    loc('#fenText').inputValue(), loc('#fenText').evaluate(e => e.readOnly), bounds(),
  ]);
  assert.equal(value, expected);
  assert.ok(readOnly);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await loc('#fenDialog').waitFor({ state: 'hidden' });
  matchSource(before, await capture());
}
async function load(text) {
  await click('#btnFenImport');
  await loc('#fenText').fill(text);
  if (await loc('#fenAcknowledge').isVisible()) await loc('#fenAcknowledge').check();
  await click('#fenApply');
  const [valid, result] = await page.evaluate(() => [__chess.checkEditorMeshInvariant().ok, __chess.editorResult]);
  assert.ok(valid);
  assert.equal(result, null);
}
async function hit(r, c) {
  const point = await page.evaluate(([r, c]) => {
    const x = window.__chess, rect = x.renderer.domElement.getBoundingClientRect();
    const p = x.camera.position.clone().set(c - 4, .18, 4.5 - r).project(x.camera);
    return [rect.x + (p.x + 1) * rect.width / 2, rect.y + (1 - p.y) * rect.height / 2];
  }, [r, c]);
  await page.mouse.click(...point);
}
async function open(viewport, mutant = '') {
  // Firefox supports touch and viewport sizing, but has no Playwright isMobile mode.
  const context = await browser.newContext({ viewport, hasTouch: viewport.width < 500,
    ...(engine === 'chrome' ? { isMobile: viewport.width < 500 } : {}) });
  active = context;
  trace.observe(context);
  await context.route('**/*', route => {
    const target = new URL(route.request().url());
    if (target.origin === url.origin || target.href.startsWith('https://cdn.jsdelivr.net/npm/three@0.160.0/'))
      return route.continue();
    report.errors.push('Unexpected network destination ' + target.origin);
    return route.abort();
  });
  await context.addInitScript(() => {
    window.fenQA = { writes: [], clipboard: '', deny: false };
    Object.defineProperty(navigator, 'clipboard', { value: { async writeText(text) {
      if (fenQA.deny) throw Error('test denied');
      fenQA.clipboard = text;
    } } });
    for (const [obj, names] of [[Storage.prototype, ['setItem', 'removeItem', 'clear']],
      [IDBObjectStore.prototype, ['put', 'add', 'delete', 'clear']]]) {
      for (const name of names) {
        const original = obj[name];
        obj[name] = function (...args) {
          fenQA.writes.push(name + ':' + (this instanceof Storage ? args[0] : this.name));
          return original.apply(this, args);
        };
      }
    }
  });
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('requestfailed', request => report.console.push(request.url() + ' ' + request.failure()?.errorText));
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => {
    if (['warning', 'error'].includes(m.type())) report.console.push(m.text());
    if (m.type() === 'error') report.errors.push(m.text());
  });
  if (mutant) {
    const invalid = mutant === 'NC4';
    const needle = invalid ? 'if (!result.formatValid) {' : 'show(`' + '${label}・';
    await page.route(/\/fen-ui\.js\?v=/, async route => {
      const response = await route.fetch();
      const source = await response.text();
      assert.equal(source.split(needle).length, 2);
      const replacement = invalid ? needle + " window.injection = true; load({ ...origin.position, sideToMove: 'black' });"
        : "window.injection = true; window.__chess.history.push({ nota: '污染' }); " + needle;
      await route.fulfill({ response, body: source.replace(needle, replacement) });
    });
  }
  await trace.action('navigate', () => page.goto(url.href));
  await page.waitForFunction(() => window.__chess && !__chess.busy && !__chess.aiThinking
    && !document.getElementById('btnGameExport').hidden && !document.getElementById('btnFenGame').hidden);
  assert.equal(page.url(), url.href);
  assert.match(await page.title(), /中國象棋/);
  assert.equal(await loc('#stage canvas').count(), 1);
  assert.ok(await loc('#btnEditor').isVisible());
  assert.equal(await loc('vite-error-overlay, nextjs-portal, #webpack-dev-server-client-overlay').count(), 0);
  return context;
}

// Keep stateful assertions together. Desktop flows have independent starting
// positions. The mobile run still exercises the entire original sequence.
async function liveEditor(tag) {
  await snapshot(tag + '-start');
  pass(tag + ' boot, identity, content, no overlay');
  await toolbar('#btnGameExport');
  await output('#btnFenGame', start);
  await click('#gameExportClose');
  await loc('#modeSel').selectOption('pvp');
  await page.evaluate(() => __chess.doMove({ r: 3, c: 4 }, { r: 4, c: 4 }));
  await page.waitForFunction(() => !__chess.busy);
  await toolbar('#btnGameExport');
  await output('#btnFenGame', 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/4P4/P1P3P1P/1C5C1/9/RNBAKABNR b - - 0 1');
  await click('#gameExportClose');
  await click('#btnEditor');
  await load(start);
  await output('#btnFenEditor', start);
  pass(tag + ' opening import, active black turn after one move, live session retained');
  await click('#btnEditorConfirm');
  const before = await capture();
  await click('#btnFenImport');
  await loc('#fenText').fill(mid);
  const cells = loc('#fenBoard span');
  const [count, cannon, horse, status, disabled] = await Promise.all([
    cells.count(), cells.nth(25).textContent(), cells.nth(82).textContent(),
    loc('#fenStatus').innerText(), loc('#fenApply').isDisabled(), bounds(), snapshot(tag + '-preview'),
  ]);
  assert.equal(count, 90);
  assert.equal(cannon, '砲');
  assert.equal(horse, '傌');
  assert.match(status, /黑方行棋/);
  assert.ok(disabled);
  await click('#fenClose');
  matchSource(before, await capture());
  await click('#btnFenImport');
  await loc('#fenText').fill(mid);
  await loc('#fenAcknowledge').check();
  for (const bad of [mid.split(' ')[0], '9/9/9/9/9/9/9/9/9/9 w', '4k4/9/9/9/9/9/9/9/9/4K4 b',
    '4k4/9/9/9/9/RRR6/9/9/9/3K5 b', 'x'.repeat(300), 'broken']) {
    await loc('#fenText').fill(bad);
    const [blocked, message, unchanged] = await Promise.all([
      loc('#fenApply').isDisabled(), loc('#fenStatus').innerText(), capture(),
    ]);
    assert.ok(blocked);
    assert.match(message, /請|必須|不可/);
    matchSource(before, unchanged);
  }
  await snapshot(tag + '-invalid');
  await loc('#fenText').fill('R3k4/8R/9/9/9/9/9/9/9/3K5 b');
  assert.match(await loc('#fenStatus').innerText(), /無法開始對弈.*可載入後修改/);
  await loc('#fenAcknowledge').check();
  assert.ok(await loc('#fenApply').isEnabled());
  await loc('#fenText').fill(mid);
  assert.ok(!await loc('#fenAcknowledge').isChecked());
  await page.keyboard.press('Escape');
  matchSource(before, await capture());
  pass(tag + ' preview, cancel, invalid, stale input, original confirmed draft unchanged');
  await load(mid.replace('0 1', '9 27'));
  const loaded = await capture();
  assert.equal(loaded.editor.sideToMove, 'black');
  assert.deepEqual(loaded.editor.initialBoard[7][7], { side: 'black', type: 'C' });
  for (const key of ['game', 'history', 'board', 'turn', 'recorded', 'practice', 'storage', 'writes']) {
    assert.deepEqual(loaded[key], before[key], key);
  }
  await click('#btnFenEditor');
  assert.equal(await loc('#fenText').inputValue(), mid);
  await click('#fenCopy');
  assert.equal(await page.evaluate(() => fenQA.clipboard), mid);
  await page.evaluate(() => { fenQA.deny = true; });
  await click('#fenCopy');
  assert.match(await loc('#fenStatus').innerText(), /長按/);
  assert.equal(await loc('#fenText').evaluate(t => t.value.slice(t.selectionStart, t.selectionEnd)), mid);
  await snapshot(tag + '-copy');
  await click('#fenClose');
  matchSource(loaded, await capture());
  pass(tag + ' editor, detached snapshot, clipboard success and denial with manual selection');
  await click('#btnEditorConfirm');
  await click('#btnSaveCustomPosition');
  await loc('#savedPositionTitle').fill('黑方中局');
  await click('#savedPositionSubmit');
  await loc('[data-action="fen"]:enabled').waitFor();
  await output('[data-action="fen"]', mid);
  await click('#savedPositionsClose');
  pass(tag + ' my positions read only');
}

async function recordMate(tag) {
  await load(mate);
  await click('#btnEditorConfirm');
  await click('#btnRecorderStart');
  const viewWrites = await page.evaluate(() => fenQA.writes.filter(key => key === 'setItem:xiangqi.viewPrefs.v1').length);
  await hit(2, 3);
  await hit(2, 4);
  await page.waitForFunction(() => !__chess.busy);
  // The canvas debounces view preference writes for 600 ms after pointerup.
  await page.waitForFunction(count => fenQA.writes.filter(key => key === 'setItem:xiangqi.viewPrefs.v1').length > count, viewWrites);
  await click('#btnRecorderFinish');
  await loc('#puzzleTitleInput').fill('一步殺');
  await click('#btnSavePuzzle');
  await click('#btnOpenLibrary');
  await output('#btnFenPuzzle', mate);
  await click('#btnLibraryExit');
  pass(tag + ' record and save mate, puzzle starting position export');
}

async function reviewAndPlay(tag) {
  await page.evaluate(async doc => {
    const { createGameRecordStore } = await import('./game-record-store.js');
    createGameRecordStore({ storage: localStorage }).saveGameRecord({ schemaVersion: 1, id: 'fen-review',
      createdAt: doc.exportedAt, completedAt: doc.exportedAt, initialPosition: doc.initialPosition,
      moves: doc.moves, mode: 'hard', result: doc.result });
    __chess.enterGameRecordLibrary();
    __chess.openStoredGameReview('fen-review');
  }, terminal('threefold-repetition'));
  await click('#btnGameReviewFirst');
  await click('#btnGameReviewExport');
  await output('#btnFenGame', reviewFen);
  await click('#gameExportClose');
  await click('#btnGameReviewNext');
  await click('#btnGameReviewExport');
  await output('#btnFenGame', nextFen);
  await click('#btnFenGame');
  const [text] = await Promise.all([loc('#fenText').inputValue(), snapshot(tag + '-review')]);
  await click('#fenClose');
  await click('#gameExportClose');
  const review = await capture();
  assert.equal(review.review.selectedPly, 1);
  await click('#btnGameReviewExit');
  await click('#btnEditor');
  await load(text);
  const roundtrip = await capture();
  assert.deepEqual(roundtrip.editor.initialBoard, review.review.snapshot.board);
  assert.equal(roundtrip.editor.sideToMove, review.review.snapshot.sideToMove);
  pass(tag + ' completed record selected ply 0 and 1, keyboard isolation and re-import');
  await click('#btnEditorConfirm');
  await click('#btnCustomPlay');
  await loc('#customPlayHumanSide').selectOption('red');
  await loc('#customPlayDifficulty').selectOption('easy');
  await click('#customPlayDialog [type=submit]');
  const game = await capture();
  assert.equal(game.history.length, 0);
  assert.equal(Object.hasOwn(game.game, 'sourceRecordId'), false);
  assert.deepEqual(game.board, roundtrip.editor.initialBoard);
  assert.equal(game.turn, 'red');
  await toolbar('#btnGameExport');
  await output('#btnFenGame', nextFen);
  await click('#gameExportClose');
  await page.evaluate(() => __chess.doMove({ r: 4, c: 0 }, { r: 5, c: 0 }));
  assert.ok(await loc('#btnGameExport').isDisabled());
  await page.waitForFunction(() => __chess.history.length === 2 && !__chess.busy && !__chess.aiThinking);
  pass(tag + ' explicit fresh AI play, unstable export blocked and AI reply');
}

async function negative(mutant) {
  if (mutant === 'NC4') {
    await click('#btnEditor');
    await click('#btnEditorStandard');
    await click('#btnFenImport');
  } else await toolbar('#btnGameExport');
  const before = await capture();
  if (mutant === 'NC4') await loc('#fenText').fill('bad');
  else await click('#btnFenGame');
  assert.ok(await page.evaluate(() => window.injection));
  const after = await capture();
  if (mutant === 'NC4') assert.equal(after.editor.sideToMove, 'black');
  else assert.equal(after.history.at(-1).nota, '污染');
  assert.throws(() => matchSource(before, after), { code: 'ERR_ASSERTION' });
  pass(mutant + ' injected mutation detected');
}

report.phases = [];
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };
async function scenario(label, viewport, milliseconds, exercise, mutant = '') {
  const phase = { label, milliseconds, status: 'START', start: new Date().toISOString() };
  report.phases.push(phase);
  trace.checkpoint(label);
  console.log('FEN', engine, JSON.stringify(phase));
  const start = performance.now();
  let expired = false;
  active = page = undefined;
  const timer = setTimeout(() => {
    expired = true;
    console.error('FEN budget exceeded', engine, label);
    // Abort only this scenario. The next starts after all its work settles.
    void active?.close().catch(error => trace.log('close-error', { reason: error.message }));
  }, milliseconds);
  try {
    await open(viewport, mutant);
    assert(!expired, label + ' startup timeout');
    await exercise(viewport.width + 'x' + viewport.height);
    phase.status = 'PASS';
  } catch (error) {
    phase.status = 'FAIL';
    phase.failure = error.stack;
    if (!expired && page && !page.isClosed()) await snapshot('failure-' + label).catch(() => {});
    console.error(label, error);
  } finally {
    try { await active?.close(); }
    finally {
      clearTimeout(timer);
      if (expired || performance.now() - start > milliseconds) phase.status = 'TIMEOUT';
      phase.end = new Date().toISOString();
      console.log('FEN', engine, JSON.stringify(phase));
      trace.checkpoint(label + ' ' + phase.status);
    }
  }
}
try {
  await scenario('1440x960-editor', desktop, 155000, liveEditor);
  await scenario('1440x960-mate', desktop, 55000, async tag => {
    await click('#btnEditor');
    await recordMate(tag);
  });
  await scenario('1440x960-review', desktop, 80000, reviewAndPlay);
  await scenario('390x844', mobile, 95000, async tag => {
    await liveEditor(tag);
    await recordMate(tag);
    await reviewAndPlay(tag);
  });
  for (const mutant of ['NC4', 'NC5']) {
    await scenario(mutant, { width: 1280, height: 900 }, 45000, () => negative(mutant), mutant);
  }
  assert(report.phases.length === 6 && report.phases.every(p => p.status === 'PASS'));
  assert.deepEqual(report.errors, []);
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL';
  report.failure = error.stack;
  throw error;
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
