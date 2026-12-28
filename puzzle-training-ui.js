import { dailyPlan, localDay, OUTCOMES, portable, previewRestore, recordFor,
  summary, toggleBook } from './puzzle-schedule.js?v=152c5cf95a';
import { WATCHED } from './puzzle-training-store.js?v=152c5cf95a';
import { parseStrictTransferJSON } from './game-transfer/strict-json.js?v=152c5cf95a';

const byId = id => document.getElementById(id);
const hide = (id, hidden) => byId(id).classList.toggle('hidden', hidden);
const text = (id, value) => { byId(id).textContent = value; };
const now = () => new Date().toISOString();
const date = value => new Date(value).toLocaleString('zh-TW', { hour12: false });
const phase = r => r.stage === 6 ? '已熟練' : '第 ' + r.stage + ' 階';
const dueText = r => r.dueAt ? '下次複習 ' + date(r.dueAt) : r.stage === 6 ? '可自主複習' : '尚未排程';

export function resultText(record) {
  return OUTCOMES[record.lastOutcome] + ' · ' + phase(record) + '・' + dueText(record);
}

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

export function createTrainingUI({ store, start, exit, list, toast, active }) {
  const panel = byId('libraryPanel');
  let mode, remaining = [], roundDay, attempted, preview, fileToken = 0, opening = false;
  let nextChange = Infinity, renderedDay;
  function volatileAttempt() {
    if (!attempted) return false;
    try { return store.pendingId() !== attempted.attemptId; }
    catch { return true; }
  }
  function warn(error) {
    const explanation = store.conflicted()
      ? '偵測到其他分頁寫入，已停止儲存。請先匯出核對資料，關閉其他分頁後核對差異。'
      : error?.message || '儲存失敗，請檢查瀏覽器權限與剩餘空間。';
    const message = (attempted ? '本次練習尚未保存。' : '') + (volatileAttempt()
      ? '結果只在此頁，重整、離開或關頁可能遺失。請先檢查剩餘空間。' : '') + explanation;
    hide('exportTrainingEvidence', !attempted && !store.conflicted() && !store.evidence().conflicts.length);
    byId('retryTraining').disabled = store.conflicted();
    text('trainingError', message);
    hide('trainingAlert', false);
    toast(message);
  }
  function run(action) {
    try { action(); } catch (error) { warn(error); }
  }
  function on(id, action) {
    byId(id).addEventListener('click', () => run(action));
  }
  function cancel() {
    fileToken++;
    preview = null;
    hide('restorePreview', true);
  }
  function close() {
    cancel();
    mode = null;
    remaining = [];
    store.close();
    delete panel.dataset.training;
    hide('trainingPanel', true);
    nav();
  }
  function nav() {
    for (const [id, value] of [['openToday', 'today'], ['openBook', 'book'], ['backLibrary', null]]) {
      byId(id).setAttribute('aria-pressed', String(mode === value));
    }
  }
  async function open(action) {
    if (opening) return;
    opening = true;
    try {
      await store.acquire();
      hide('trainingAlert', true);
      action();
      if (!active()) return close();
      if (store.pending() || attempted) warn(Error('上次儲存尚未完成，請重試儲存。'));
      else store.ready();
    } catch (error) {
      if (!active()) close();
      warn(error);
    } finally { opening = false; }
  }
  function current() {
    const loaded = store.puzzles.loadAll();
    if (loaded.issues.length) throw Error('請先檢查題庫或瀏覽器權限。');
    return loaded.puzzles;
  }
  function plan() {
    return dailyPlan(store.read(), current(), now());
  }
  function updateBook(puzzle) {
    store.ready();
    store.save(toggleBook(store.read(), puzzle, now()));
    const inBook = recordFor(store.read(), puzzle).inBook;
    toast(inBook ? '已加入錯題本，可隨時複習。' : '已移出錯題本，保留題目、排程和紀錄。');
    cancel();
    if (mode) render();
    else list();
  }
  function row({ puzzle, record }, queued) {
    const card = document.createElement('article');
    card.className = 'training-row';
    const last = OUTCOMES[record.lastOutcome] || (puzzle.practiceCount ? '舊題尚未排程' : '尚未練習');
    const detail = [puzzle.tags.join('、') || '未分類', last, phase(record)].join(' · ');
    const actions = document.createElement('div');
    actions.className = 'training-pair';
    const review = element('button', queued ? '練習' : '自主複習');
    review.type = 'button';
    review.onclick = () => run(() => play([puzzle.id]));
    const toggle = element('button', record.inBook ? '移出錯題本' : '加入錯題本');
    toggle.type = 'button';
    toggle.onclick = () => run(() => updateBook(puzzle));
    actions.append(review, toggle);
    card.append(element('h4', puzzle.title), element('p', detail + '\n' + dueText(record)), actions);
    return card;
  }
  function render() {
    if (!mode) return;
    const p = plan();
    renderedDay = localDay(now());
    nextChange = Infinity;
    for (const item of p.items) {
      if (item.record.dueAt && !item.due) nextChange = Math.min(nextChange, Date.parse(item.record.dueAt));
    }
    const book = mode === 'book';
    hide('dailyOverview', book);
    hide('bookFilter', !book);
    const cards = byId('trainingList');
    if (book) {
      const filter = byId('trainingTag');
      const prior = filter.value;
      const tags = [...new Set(p.book.flatMap(i => i.puzzle.tags))].sort();
      filter.replaceChildren(new Option('全部標籤', ''), new Option('未分類', '-'),
        ...tags.map(t => new Option(t, '+' + t)));
      filter.value = [...filter.options].some(o => o.value === prior) ? prior : '';
      const rows = p.book.filter(({ puzzle }) => !filter.value || (filter.value === '-'
        ? !puzzle.tags.length : puzzle.tags.includes(filter.value.slice(1))));
      text('trainingListTitle', rows.length ? '需要加強 · ' + rows.length + ' 題' : '目前沒有符合的題目');
      cards.replaceChildren(...rows.map(item => row(item, false)));
      return;
    }
    const ids = new Set(p.queue.map(i => i.puzzle.id));
    const overflow = p.due.filter(i => !ids.has(i.puzzle.id));
    const count = p.queue.length;
    const target = p.done + p.queue.filter(i => localDay(i.record.completedAt) !== renderedDay).length;
    text('todayTitle', count ? '今日待練 ' + count + ' 題' : overflow.length ? '今日已達上限' : '今天的複習已完成');
    byId('todayProgress').max = target || 1;
    byId('todayProgress').value = target ? p.done : 1;
    text('todayCounts', '今日完成 ' + p.done + ' / ' + target + ' 題　到期 ' + p.due.length + ' 題\n需要加強 '
      + p.book.length + '　新題 ' + p.fresh.length + '　已熟練 ' + p.mastered
      + (p.unplanned.length ? '\n舊題尚未排程 ' + p.unplanned.length + ' 題' : ''));
    hide('startToday', !count);
    const s = summary(p.items);
    text('trainingMetrics', '獨立完成率 ' + s.clean + '\n延遲複習成功率 ' + s.delayed
      + '\n提示 ' + s.hints + ' 次　錯題回收 ' + s.recovered + ' 次');
    text('trainingListTitle', count ? '本日題單' : p.items.length ? '' : '請返回題庫匯入或建立殺局。');
    cards.replaceChildren(...p.queue.map(item => row(item, true)));
    if (overflow.length) cards.append(element('h4', '其他已到期 · 可自主複習'), ...overflow.map(i => row(i, false)));
  }
  function show(view) {
    cancel();
    mode = view;
    nav();
    panel.scrollTop = 0;
    hide('trainingPanel', !view);
    if (!view) {
      delete panel.dataset.training;
      return list();
    }
    panel.dataset.training = view;
    byId('trainingList').replaceChildren();
    hide('startToday', true);
    const state = store.read();
    text('settingsResult', '');
    byId('dayLimit').value = state.limit;
    byId('newLimit').value = state.newLimit;
    render();
  }
  function play(ids) {
    store.ready();
    if (!ids.length) return render();
    cancel();
    roundDay = localDay(now());
    remaining = ids.slice(1);
    start(ids[0]);
  }
  function finish(event) {
    attempted = event;
    try {
      const saved = store.finish(event);
      if (!saved || saved.lastAttemptId !== event.attemptId) throw Error('無法確認本次結果，請先匯出核對。');
      attempted = null;
      return resultText(saved);
    } catch (error) {
      warn(Error('排程未確認儲存。請返回題庫重試，並檢查剩餘空間。' + error.message));
      return null;
    }
  }
  on('retryTraining', () => {
    const saved = store.retry(attempted);
    if (attempted && saved?.lastAttemptId !== attempted.attemptId) throw Error('請保留原頁並匯出核對。');
    store.ready();
    attempted = null;
    hide('trainingAlert', true);
    list();
    render();
    toast(saved ? '已復原 · ' + resultText(saved) : '資料可讀取。');
  });
  // Explicit, local-only recovery evidence. Never import untrusted receipts or
  // overwrite live data automatically. The user can compare the exact event.
  on('exportTrainingEvidence', () => {
    const data = { purpose: '人工核對用，請勿直接匯入', exportedAt: now(),
      pendingAttempt: attempted || null, ...store.evidence() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chess-practice-recovery.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  on('openToday', () => show('today'));
  on('openBook', () => show('book'));
  on('backLibrary', () => show(null));
  on('freePractice', () => show(null));
  on('startToday', () => play(plan().queue.map(i => i.puzzle.id)));
  on('btnNextTraining', () => {
    const next = remaining;
    exit();
    if (!attempted && next.length && roundDay === localDay(now())) play(next);
    else show('today');
  });
  byId('trainingTag').onchange = () => run(render);
  byId('trainingLimits').onsubmit = e => {
    e.preventDefault();
    run(() => {
      const limit = byId('dayLimit').valueAsNumber;
      const newLimit = byId('newLimit').valueAsNumber;
      if (newLimit > limit) return text('settingsResult', '新題數不能超過每日上限。');
      cancel();
      store.save({ ...store.read(), limit, newLimit });
      render();
      text('settingsResult', '已儲存每日題數。');
    });
  };
  on('exportSchedule', () => {
    store.ready();
    const data = JSON.stringify(portable(store.read(), current()));
    if (new TextEncoder().encode(data).length > 1048576) throw Error('排程已超過備份上限 1 MiB。');
    parseStrictTransferJSON(data);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chess-schedule.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  on('importSchedule', () => { cancel(); byId('scheduleFile').click(); });
  byId('scheduleFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    cancel();
    const token = fileToken;
    try {
      if (file.size > 1048576) throw Error();
      const data = parseStrictTransferJSON(await file.arrayBuffer());
      if (token !== fileToken) return;
      store.ready();
      const state = store.read();
      preview = previewRestore(state, current(), data);
      const { matched, conflicts, missing, changed, next } = preview;
      text('settingsResult', '');
      text('restoreText', '配對 ' + matched + ' 題，將覆寫 ' + conflicts + ' 筆排程。缺題 ' + missing
        + '、內容不符 ' + changed + '，一律略過。每日上限將改為 ' + next.limit + '，新題 ' + next.newLimit + '。');
      hide('restorePreview', false);
    } catch {
      if (token === fileToken) text('settingsResult', '無法還原。請檢查檔案格式、版本、1 MiB 上限與本機資料。');
    }
  };
  on('restoreCancel', () => { cancel(); text('settingsResult', '已取消，資料未變更。'); });
  on('restoreConfirm', () => {
    if (!preview) return;
    store.ready();
    store.save(preview.next);
    show('today');
    text('settingsResult', '已還原配對的排程與每日設定。');
  });
  window.addEventListener('storage', e => {
    if (e.storageArea !== window.localStorage || (e.key !== null && !WATCHED.includes(e.key))) return;
    store.invalidate(e.key, e.oldValue, e.newValue);
    cancel();
    if (active()) {
      warn(Error('偵測到其他分頁寫入，請先停止操作並核對資料。'));
      run(render);
    }
  });
  window.addEventListener('beforeunload', e => {
    if (!volatileAttempt()) return;
    e.preventDefault();
    e.returnValue = true;
  });
  window.addEventListener('pagehide', () => store.close());
  window.addEventListener('pageshow', e => { if (e.persisted && active()) open(render); });
  setInterval(() => {
    if (mode && !panel.classList.contains('hidden') && (Date.now() >= nextChange || localDay(now()) !== renderedDay)) run(render);
  }, 10000);
  return {
    open, close, finish, updateBook, begin: store.begin,
    membership(puzzles) {
      const ids = new Set();
      run(() => {
        for (const item of dailyPlan(store.read(), puzzles, now()).book) ids.add(item.puzzle.id);
      });
      return ids;
    },
    forget(ids) {
      run(() => {
        const state = store.read();
        const removed = new Set(ids);
        const records = state.records.filter(r => !removed.has(r.puzzleId));
        if (records.length !== state.records.length) store.save({ ...state, records });
      });
    },
    ready() {
      if (attempted) throw Error('請先返回題庫重試儲存。');
      store.ready();
    },
    back() {
      remaining = [];
      if (!mode && !attempted) return false;
      list();
      run(render);
      panel.scrollTop = 0;
      return true;
    },
    sync(complete, busy) {
      const btn = byId('btnNextTraining');
      hide('btnNextTraining', !mode);
      btn.disabled = busy || !!attempted;
      btn.textContent = !complete ? '稍後再練' : remaining.length ? '下一題' : '回到今日練習';
    },
  };
}
