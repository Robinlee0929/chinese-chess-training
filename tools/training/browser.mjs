import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { evidence } from '../browser-evidence.mjs';
import { puzzle, sample } from './fixture.mjs';
import { SCHEDULE_KEY, JOURNAL_KEY } from '../../puzzle-training-store.js';
import { PRACTICE_ANALYTICS_KEY } from '../../puzzle-analytics.js';

// One process per phase. The reviewed runner supplies the outer limits and
// checks the complete inventory. No optional skip flags or implicit all-in-one run.
const phase = process.argv[4];
const budgets = new Map([
  ['1440x960-round', 90000], ['1440x960-replay', 50000], ['1440x960-retry', 65000],
  ['390x844', 70000], ['NC5', 30000], ['NC7', 30000],
]);
assert(budgets.has(phase), 'Expected viewport, NC5 or NC7');
const started = new Date().toISOString();
console.log('START', phase, started);
const url = new URL(process.argv[2]);
assert.ok(url.protocol === 'http:' && ['127.0.0.1','localhost'].includes(url.hostname));
const out = path.resolve(process.argv[3]);
await mkdir(out);
const driver = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const engine = process.env.TRAINING_BROWSER || 'chrome';
const browser = engine === 'chrome' ? await driver.chromium.launch({ channel: 'chrome', chromiumSandbox: true, headless: true })
  : await driver.firefox.launch({ headless: !process.env.GITHUB_ACTIONS });
const report = { phase, started, engine, version: browser.version(), status: 'FAIL', checks: [], errors: [], console: [] };
const trace = evidence(out, engine);
trace.checkpoint(phase);
const check = msg => { trace.checkpoint(msg); console.log('PASS', msg, new Date().toISOString()); report.checks.push(msg); };
const wrongMessage = '這一步合法，但未符合錄製答案。再試一次。';
function assertMessage(message) { assert.equal(message, wrongMessage); }
function assertFailure(message) {
  assert.match(message, /未確認儲存/);
  assert.match(message, /本次練習尚未保存/);
  assert.match(message, /關頁可能遺失/);
  assert.doesNotMatch(message, /下次複習|獨立完成|已儲存/);
}
const timeout = setTimeout(() => {
  trace.checkpoint(phase + ' TIMEOUT');
  console.error('TIMEOUT', phase, new Date().toISOString());
  process.exit(2);
}, budgets.get(phase));
async function suite(size, mutant = '') {
  const [width,height] = size.split('x').map(Number);
  const mobile = width < 500;
  const ctx = await browser.newContext({ viewport: { width,height }, hasTouch: mobile,
    ...(engine === 'chrome' ? { isMobile: mobile } : {}) });
  trace.observe(ctx);
  await ctx.route('**/*', async route => {
    const target = new URL(route.request().url());
    if (target.origin !== url.origin && !target.href.startsWith('https://cdn.jsdelivr.net/npm/three@0.160.0/')) {
      report.errors.push('Unexpected ' + target.origin);
      return route.abort();
    }
    if (mutant && target.pathname.endsWith('/main.js')) {
      const response = await route.fetch();
      const body = await response.text();
      const changed = mutant === 'NC5'
        ? body.replace('本次練習尚未保存。排程未確認儲存。請返回題庫重試，重整或關頁可能遺失結果。', '獨立完成，排程已儲存')
        : body.replace(wrongMessage, '這是客觀棋理錯誤。');
      assert.notEqual(changed, body);
      return route.fulfill({ response, body: changed });
    }
    return route.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8500);
  page.on('pageerror', e => report.errors.push(e.message));
  // Record the delivered coordinates and the board's response, including a
  // missed first selection. No synthetic events or corrective clicks.
  await page.addInitScript(() => {
    for (const type of ['pointerdown','pointerup','click']) document.addEventListener(type, event => {
      const app = window.__chess;
      if (event.target !== app?.renderer.domElement) return;
      const state = app.practiceState;
      console.debug('QA board ' + JSON.stringify({ type, trusted: event.isTrusted, x: event.clientX, y: event.clientY,
        selected: app.selected, busy: app.busy, app: app.appState, ply: state?.currentPly, mistakes: state?.mistakes }));
    });
  });
  page.on('console', m => {
    if (m.text().startsWith('QA board ')) trace.log('board-input', JSON.parse(m.text().slice(9)));
    if (['warning','error'].includes(m.type())) report.console.push([m.type(),m.text().slice(0,300)]);
  });
  const el = id => page.locator('#' + id);
  const click = id => trace.action(id, () => mobile ? el(id).tap() : el(id).click());
  const shot = name => trace.action(name, () => page.screenshot({ path: path.join(out, size + '-' + (mutant || name) + '.png') }));
  const get = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const record = async id => (await get(SCHEDULE_KEY)).records.find(r => r.puzzleId === id);
  const file = data => ({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(data) });
  async function move(r,c,y, from = null) {
    // The library and practice panels have different widths. The practice
    // state changes before ResizeObserver and the first mesh render.
    const point = await page.waitForFunction(({r,c,y,from}) => {
      const app = window.__chess, canvas = app.renderer.domElement, stage = canvas.parentElement;
      const state = app.practiceState, selected = app.selected;
      if (document.hidden || app.busy || app.appState !== 'PUZZLE_PRACTICING'
        || state?.status !== 'practicing' || state.currentSide !== state.practiceSide
        || !canvas.clientWidth || !canvas.clientHeight || canvas.clientWidth !== stage.clientWidth
        || canvas.clientHeight !== stage.clientHeight || app.camera.aspect !== stage.clientWidth / stage.clientHeight
        || (from && (selected?.r !== from.r || selected.c !== from.c))) return false;
      const mesh = app.pieces.find(m => m.userData.r === r && m.userData.c === c);
      if (y && (!mesh || !mesh.position.clone().setFromMatrixPosition(mesh.matrixWorld).equals(mesh.position))) return false;
      const rect = canvas.getBoundingClientRect();
      const v = app.camera.position.clone().set(c-4,y,4.5-r).project(app.camera);
      const x = rect.x + (v.x+1)*rect.width/2, z = rect.y + (1-v.y)*rect.height/2;
      if (document.elementFromPoint(x,z) !== canvas) return false;
      return { x, z, r, c, selected, puzzle: app.practiceAttempt?.puzzleId, turn: state.currentSide,
        ply: state.currentPly, mistakes: state.mistakes, rect: rect.toJSON(), aspect: app.camera.aspect };
    }, {r,c,y,from});
    const projected = await point.jsonValue();
    await point.dispose();
    trace.log('board-target', projected);
    const { x, z } = projected;
    if (mobile) await page.touchscreen.tap(x,z);
    else await page.mouse.click(x,z);
  }
  async function solve() {
    await move(6,8,0.36);
    await move(9,8,0.36,{ r: 6, c: 8 });
    await page.waitForFunction(() => window.__chess.appState === 'PUZZLE_PRACTICE_COMPLETE');
    return el('practiceMessage').innerText();
  }
  async function alternative() {
    await move(3,0,0.36);
    await move(4,0,0,{ r: 3, c: 0 });
    await page.waitForFunction(() => window.__chess.practiceState.mistakes === 1);
    return el('practiceMessage').innerText();
  }
  async function failWrite() {
    await page.evaluate(k => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key,v) {
        if (key === k) throw new DOMException('test quota', 'QuotaExceededError');
        set.call(this,key,v);
      };
    }, SCHEDULE_KEY);
  }
  async function start() {
    await click('startToday');
    await el('btnPracticeHint').waitFor({ state: 'visible' });
    await ready('A');
  }
  async function ready(id) {
    await page.waitForFunction(id => {
      const x = window.__chess;
      return x.appState === 'PUZZLE_PRACTICING' && !x.busy && x.practiceAttempt?.puzzleId === id
        && x.practiceState?.status === 'practicing' && x.renderer.domElement.clientWidth > 0;
    }, id);
  }
  async function downloadFile(id, expected, dest) {
    // In headed Firefox a new competing tab can leave the writer in the
    // background. Readiness must not consume the actual download deadline.
    const foreground = await page.evaluate(() => document.visibilityState);
    trace.log('download-ready', { id, foreground });
    await page.bringToFront();
    await page.waitForFunction(() => document.visibilityState === 'visible');
    const target = el(id + ':enabled');
    await target.waitFor();
    // With a live competing tab, locator actionability previously timed out
    // before any click was observed. Verify the hit target before arming the
    // event deadline, then dispatch exactly one native pointer click.
    const conflict = engine === 'chrome' && !mobile && id === 'exportTrainingEvidence'
      && ctx.pages().length > 1;
    let activate = () => click(id);
    if (conflict) {
      const hit = await page.waitForFunction(async id => {
        const button = document.getElementById(id);
        const a = button.getBoundingClientRect();
        await new Promise(resolve => requestAnimationFrame(resolve));
        const b = button.getBoundingClientRect();
        const x = b.x + b.width/2, y = b.y + b.height/2;
        if (document.hidden || !button.matches(':enabled') || !button.checkVisibility()
          || a.x !== b.x || a.y !== b.y || a.width !== b.width || a.height !== b.height
          || !b.width || !b.height || document.elementFromPoint(x,y) !== button) return false;
        return { x, y };
      }, id);
      const { x, y } = await hit.jsonValue();
      await hit.dispose();
      trace.log('conflict-target', { x, y });
      activate = () => trace.action(id, () => page.mouse.click(x,y));
    }
    const trusted = await target.evaluateHandle(button => {
      const observed = { count: 0, trusted: false };
      button.addEventListener('click', event => {
        observed.count++;
        observed.trusted = event.isTrusted;
        console.debug('QA download click ' + button.id + ' trusted=' + event.isTrusted);
      }, { capture: true, once: true });
      return observed;
    });
    const [download] = await Promise.all([
      trace.action('download event ' + id, () => page.waitForEvent('download', { timeout: 8500 })),
      activate(),
    ]);
    assert.deepEqual(await trusted.jsonValue(), { count: 1, trusted: true });
    await trusted.dispose();
    assert.equal(download.suggestedFilename(), expected);
    await trace.action('save ' + path.basename(dest), () => download.saveAs(dest));
    assert.equal(await download.failure(), null);
  }
  // Build each desktop precondition from scratch through the actual store,
  // in this context only. No copied production data or cross-phase files.
  async function seed(withRecovery) {
    const rows = ['A', 'B', 'C', 'D'].map(id => puzzle(id, id === 'B' ? [] : ['雙車']));
    await page.evaluate(async ({ rows, withRecovery }) => {
      const { createTrainingStore } = await import('./puzzle-training-store.js');
      let instant = Date.now() - 1000;
      const now = () => new Date(instant++).toISOString();
      const store = createTrainingStore({ storage: localStorage, locks: navigator.locks, now });
      await store.acquire();
      try {
        store.puzzles.importPuzzles(rows);
        function complete(puzzleId, mistakes = 0, hints = 0) {
          store.puzzles.markPracticeStarted(puzzleId);
          store.finish({ ...store.begin(puzzleId), attempt: { puzzleId, startedAt: now(), endedAt: now(),
            outcome: 'completed', mistakes, hintRequests: hints, maxHintLevel: hints } });
        }
        complete('A');
        complete('A');
        complete('B', 1, 1);
        complete('C', 0, 1);
        if (withRecovery) {
          store.puzzles.deletePuzzle('B');
          const state = store.read();
          store.save({ ...state, records: state.records.filter(r => r.puzzleId !== 'B') });
          complete('D');
        }
        store.ready();
      } finally { store.close(); }
    }, { rows, withRecovery });
    assert.equal(await get(JOURNAL_KEY), null);
    assert.equal((await record('A')).stage, 1);
    assert.equal((await record('A')).completed, 2);
    assert.equal((await record('C')).stage, 0);
    if (withRecovery) {
      assert.equal(await record('B'), undefined);
      assert.equal((await record('D')).stage, 1);
      assert.equal((await get(PRACTICE_ANALYTICS_KEY)).puzzles.find(p => p.puzzleId === 'D').aggregate.attemptCount, 1);
    } else {
      assert.equal((await record('B')).inBook, true);
      assert.equal(await record('D'), undefined);
    }
    await click('btnLibrary');
    await el('libraryPanel').waitFor();
    assert.equal(await el('trainingAlert').isVisible(), false);
    if (!withRecovery) await click('openToday');
  }
  async function round() {
    await click('btnLibrary');
    await el('libraryPanel').waitFor();
    await el('puzzleImportFile').setInputFiles(file(sample()));
    await click('btnLibraryImportConfirm');
    await page.locator('[data-library-action="book"]').first().click();
    await click('openToday');
    await page.waitForFunction(() => document.querySelector('#toast').classList.contains('hidden'));
    assert.match(await el('todayTitle').innerText(), /3 題/);
    if (!mutant) {
      await el('startToday:enabled').waitFor();
      await shot('today');
      assert.ok(await el('libraryPanel').evaluate(e => e.scrollWidth <= e.clientWidth + 1));
      check(size + ' boot, import, manual book, daily queue and layout');
    }
    await start();
    assert.equal(await get(PRACTICE_ANALYTICS_KEY), null);
    assert.equal(await el('practiceHintMessage').isVisible(), false);
    if (mutant) {
      if (mutant === 'NC5') {
        await failWrite();
        const message = await solve();
        assert.ok(await get(JOURNAL_KEY));
        assert.throws(() => assertFailure(message), assert.AssertionError);
      } else {
        const message = await alternative();
        assert.throws(() => assertMessage(message), assert.AssertionError);
      }
      check(mutant + ' injected mutation detected');
      return;
    }
    assert.match(await solve(), /獨立完成.*第 1 階.*下次複習/);
    await shot('complete');
    const one = await record('A');
    assert.equal(one.stage, 1);
    await click('btnPracticeRestart');
    await solve();
    assert.equal((await record('A')).stage, 1);
    assert.equal((await record('A')).dueAt, one.dueAt);
    check(size + ' independent completion, restart, same-day repeat');
    await click('btnNextTraining');
    await ready('B');
    assertMessage(await alternative());
    await click('btnPracticeHint');
    assert.match(await solve(), /未符合錄製答案/);
    assert.equal((await record('B')).inBook, true);
    await click('btnNextTraining');
    await click('btnPracticeHint');
    assert.match(await solve(), /提示後完成/);
    assert.equal((await record('C')).stage, 0);
    await click('btnNextTraining');
    assert.match(await el('todayTitle').innerText(), /今天的複習已完成/);
    await click('openBook');
    assert.match(await el('trainingList').innerText(), /未分類/);
    await shot('book');
    check(size + ' alternative, mistake priority, hints, next and finite round');
    await trace.action('reload', () => page.reload());
    await page.waitForFunction(() => !!window.__chess);
    await click('btnLibrary');
    await click('openToday');
    assert.equal((await record('A')).stage, 1);
    await click('trainingSettings > summary');
    const backupPath = path.join(out, size + '-schedule.json');
    await downloadFile('exportSchedule', 'chess-schedule.json', backupPath);
    const data = await readFile(backupPath, 'utf8');
    const original = await get(SCHEDULE_KEY);
    await el('scheduleFile').setInputFiles(file(data));
    await click('restoreCancel');
    assert.deepEqual(await get(SCHEDULE_KEY), original);
    await el('scheduleFile').setInputFiles(file(data + '!'));
    await page.waitForFunction(() => document.querySelector('#settingsResult').textContent.includes('無法還原'));
    assert.deepEqual(await get(SCHEDULE_KEY), original);
    await click('openBook');
    await page.locator('#trainingList button').last().click();
    assert.equal((await record('B')).inBook, false);
    await click('openToday');
    await el('scheduleFile').setInputFiles(file(data));
    await click('restoreConfirm');
    assert.deepEqual(await get(SCHEDULE_KEY), original);
    check(size + ' reload, download, cancel, corrupt reject and confirmed restore');
    return one;
  }
  async function replay() {
    if (!mobile) {
      const other = await ctx.newPage();
      other.setDefaultTimeout(9000);
      await other.goto(url.href, { timeout: 20000 });
      await other.waitForFunction(() => !!window.__chess);
      await other.locator('#btnLibrary').click();
      await other.waitForFunction(() => document.querySelector('#trainingError').textContent.includes('其他分頁'));
      // The refused page must be able to acquire the lock after an explicit
      // release. Neither owner may lose or duplicate a recorded completion.
      const saved = await get(SCHEDULE_KEY);
      const history = await get(PRACTICE_ANALYTICS_KEY);
      await page.bringToFront();
      await click('backLibrary');
      await click('btnLibraryExit');
      await el('libraryPanel').waitFor({ state: 'hidden' });
      await other.bringToFront();
      await other.locator('#btnLibrary').click();
      await other.locator('#libraryPanel').waitFor();
      assert.equal(await other.locator('#trainingAlert').isVisible(), false);
      await other.locator('#btnLibraryExit').click();
      await other.locator('#libraryPanel').waitFor({ state: 'hidden' });
      await other.close();
      await page.bringToFront();
      await click('btnLibrary');
      await el('libraryPanel').waitFor();
      await click('openToday');
      assert.deepEqual(await get(SCHEDULE_KEY), saved);
      assert.deepEqual(await get(PRACTICE_ANALYTICS_KEY), history);
      trace.checkpoint('writer returned after real lock handoff');
      check(size + ' real competing tab refused');
    }
    await click('backLibrary');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[data-puzzle-id="B"] [data-library-action="delete"]').click();
    await click('openBook');
    assert.doesNotMatch(await el('trainingList').innerText(), /練習 B/);
    await click('backLibrary');
    await page.locator('[data-puzzle-id="D"] [data-library-action="practice"]').click();
    await ready('D');
    await failWrite();
    assertFailure(await solve());
    assert.ok(await get(JOURNAL_KEY));
    await shot('failed');
    await trace.action('reload', () => page.reload());
    await page.waitForFunction(() => !!window.__chess);
    await click('btnLibrary');
    await click('retryTraining');
    assert.equal(await get(JOURNAL_KEY), null);
    assert.equal((await record('D')).stage, 1);
    assert.equal((await get(PRACTICE_ANALYTICS_KEY)).puzzles.find(p => p.puzzleId === 'D').aggregate.attemptCount, 1);
    check(size + ' delete and partial save reload recovery without double count');
  }
  async function retry(one) {
    await page.clock.setFixedTime(new Date(Date.parse(one.dueAt) + 86400000));
    await click('openToday');
    await start();
    await click('btnNextTraining');
    assert.equal((await record('A')).lastOutcome, 'ABANDONED');
    assert.equal((await record('A')).stage, 1);
    await click('btnPracticeExit');
    await start();
    await solve();
    assert.equal((await record('A')).stage, 2);
    check(size + ' injected clock, defer and delayed promotion');

    const countA = async () => (await get(PRACTICE_ANALYTICS_KEY)).puzzles
      .find(p => p.puzzleId === 'A').aggregate.attemptCount;
    const before = await countA();
    await click('btnPracticeRestart');
    await page.evaluate(k => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === k) {
          Storage.prototype.setItem = set;
          throw new DOMException('quota before journal', 'QuotaExceededError');
        }
        return set.call(this, key, value);
      };
    }, JOURNAL_KEY);
    assertFailure(await solve());
    assert.equal(await get(JOURNAL_KEY), null);
    assert.equal(await countA(), before);
    await click('btnPracticeExit');
    await el('trainingAlert').waitFor({ state: 'visible' });
    assert.match(await el('trainingError').innerText(), /本次練習尚未保存.*只在此頁.*關頁可能遺失/);
    async function downloadEvidence(label) {
      const dest = path.join(out, size + '-' + label + '.json');
      await downloadFile('exportTrainingEvidence', 'chess-practice-recovery.json', dest);
      return JSON.parse(await readFile(dest, 'utf8'));
    }
    const { pendingAttempt } = await downloadEvidence('volatile');
    assert.equal(pendingAttempt.attempt.puzzleId, 'A');
    assert.equal(await countA(), before);
    await click('retryTraining');
    assert.equal((await record('A')).lastAttemptId, pendingAttempt.attemptId);
    assert.equal(await countA(), before + 1);
    assert.equal(await get(JOURNAL_KEY), null);
    assert.equal(await el('trainingAlert').isVisible(), false);
    check(size + ' pre-journal warning, evidence download and exact retry');

    if (!mobile) {
      const legacy = await ctx.newPage();
      await trace.action('legacy page', () => legacy.goto(url.href, { timeout: 20000 }));
      const key = 'chinese-chess-training:puzzles:v1';
      const written = await legacy.evaluate(key => {
        const data = JSON.parse(localStorage.getItem(key));
        data.puzzles.push({ ...data.puzzles[0], id: 'foreign', title: 'Other tab' });
        const value = JSON.stringify(data);
        localStorage.setItem(key, value);
        return value;
      }, key);
      await page.bringToFront();
      await el('trainingAlert').waitFor({ state: 'visible' });
      assert.match(await el('trainingError').innerText(), /其他分頁.*停止儲存/);
      assert(await el('retryTraining').isDisabled());
      const evidence = await downloadEvidence('conflict');
      assert.equal(evidence.lastEvent.attemptId, pendingAttempt.attemptId);
      assert.equal(evidence.conflicts.find(c => c.key === key).newValue, written);
      assert.deepEqual(await get(key), JSON.parse(written));
      await legacy.close();
      check(size + ' real external import detected and evidence retained');
    }
  }
  try {
    await trace.boot(page, url.href, () => !!window.__chess, 20000 + 8500);
    assert.equal(page.url(), url.href);
    assert.match(await page.title(), /中國象棋/);
    assert.ok(await el('btnLibrary').isVisible());
    assert.equal(await page.locator('vite-error-overlay, nextjs-portal').count(), 0);
    if (phase === '1440x960-replay') {
      await seed(false);
      await replay();
    } else if (phase === '1440x960-retry') {
      await seed(true);
      await retry(await record('A'));
    } else {
      const one = await round();
      if (mobile) {
        await replay();
        await retry(one);
      }
    }
  } catch (error) {
    await shot('error').catch(() => {});
    console.error(report, await el('trainingError').textContent({ timeout: 1000 }).catch(() => ''));
    throw error;
  } finally { await ctx.close(); }
}
try {
  if (phase.startsWith('NC')) await suite('1440x960', phase);
  else await suite(phase.split('-')[0]);
  assert.deepEqual(report.errors, []);
  report.status = 'PASS';
} finally {
  await browser.close();
  clearTimeout(timeout);
  trace.checkpoint(phase + ' ' + report.status);
  report.ended = new Date().toISOString();
  console.log(report.status, phase, report.ended);
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report,null,2));
}
