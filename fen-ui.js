import { RED, name } from './game.js?v=152c5cf95a';
import { serializeFen, validateFen } from './fen.js?v=152c5cf95a';

const el = id => document.getElementById(id);
const sideName = side => side === RED ? '紅方' : '黑方';

function renderPreview(container, position) {
  const counts = { red: 0, black: 0 };
  const pieces = [];
  container.replaceChildren();
  for (let r = 9; r >= 0; r--) {
    for (const [c, piece] of position.board[r].entries()) {
      const point = document.createElement('span');
      if (piece) {
        counts[piece.side]++;
        point.className = piece.side;
        point.textContent = name(piece.side, piece.type);
        pieces.push(`${'abcdefghi'[c]}${r} ${sideName(piece.side)}${point.textContent}`);
      }
      container.append(point);
    }
  }
  container.setAttribute('aria-label', '黑上紅下。' + pieces.join('、'));
  container.hidden = false;
  return `${sideName(position.sideToMove)}行棋・紅 ${counts.red} 子、黑 ${counts.black} 子`;
}

export function attachFenUI({ readFenSource, fenReady, load, notify }) {
  const dialog = el('fenDialog'), field = el('fenText'), status = el('fenStatus');
  const board = el('fenBoard'), apply = el('fenApply'), copy = el('fenCopy');
  const replace = el('fenReplace'), acknowledge = el('fenAcknowledge');
  let origin = null, preview = null, generation = 0;

  function show(label, text, draft = null) {
    if (dialog.open) return;
    generation++;
    origin = draft;
    preview = null;
    board.hidden = replace.hidden = true;
    acknowledge.checked = false;
    apply.disabled = true;
    apply.hidden = !draft;
    copy.hidden = !!draft;
    field.readOnly = !draft;
    field.value = text;
    el('fenHeading').textContent = draft ? '貼上 FEN' : '匯出 FEN';
    el('fenSource').textContent = label;
    status.textContent = draft ? '貼上後會在此預覽，確認前不會更動棋盤。' : '可直接選取文字或按「複製 FEN」。';
    status.classList.remove('warning');
    el('fenClose').textContent = draft ? '取消' : '關閉';
    dialog.showModal();
    field.focus();
  }

  function exportPosition(position, label) {
    try {
      show(`${label}・${sideName(position.sideToMove)}行棋`, serializeFen(position));
    } catch {
      notify('無法讀取完整棋面，請關閉視窗並重新選取局面。');
    }
  }

  const wait = () => notify('請等待 AI 思考及棋步動畫完成，確認棋面後再試。');
  for (const [id, kind] of [['btnFenEditor', 'editor'], ['btnFenGame', 'game'], ['btnFenPuzzle', 'puzzle']]) {
    el(id).addEventListener('click', () => {
      const source = readFenSource(kind);
      if (!source) return wait();
      exportPosition(source.position, source.label);
    });
    el(id).hidden = false;
  }
  el('btnFenImport').addEventListener('click', () => {
    const source = readFenSource('editor');
    if (!source) return wait();
    show('黑方在上，紅方在下。輪走方請填 w（紅）或 b（黑）。', '', source);
  });
  el('btnFenImport').parentElement.hidden = false;

  // The game's opening animation can outlast the export chooser opening.
  // Keep the snapshot action visibly unavailable until the pieces settle.
  const chooser = el('gameExportDialog'), gameButton = el('btnFenGame');
  function syncGameButton() {
    if (!chooser.open) return;
    const ready = fenReady();
    gameButton.disabled = !ready;
    gameButton.textContent = ready ? '匯出目前局面 FEN' : '等待棋面穩定後匯出 FEN…';
    if (!ready) requestAnimationFrame(syncGameButton);
  }
  new MutationObserver(syncGameButton).observe(chooser, { attributes: true, attributeFilter: ['open'] });

  function updateApply() {
    apply.disabled = !preview || (origin.replacesDraft && !acknowledge.checked);
  }
  field.addEventListener('input', () => {
    if (!origin) return;
    preview = null;
    acknowledge.checked = false;
    board.hidden = replace.hidden = true;
    apply.disabled = true;
    const result = validateFen(field.value);
    status.classList.toggle('warning', !result.playable);
    if (!result.formatValid) {
      status.textContent = result.error.message;
      return;
    }
    const summary = renderPreview(board, result.editor);
    const terminal = result.error?.code === 'TERMINAL_POSITION';
    // A completed position may be edited. Never replace a draft with an illegal setup.
    const allowed = result.editable && (result.playable || terminal);
    status.textContent = summary + '。' + (result.playable ? '可載入編輯，確認後可對弈。'
      : result.error.message + (allowed ? '可載入後修改。' : '請修正 FEN 再載入。'));
    if (!allowed) return;
    preview = { text: field.value, position: result.editor };
    replace.hidden = !origin.replacesDraft;
    updateApply();
  });
  acknowledge.addEventListener('change', updateApply);
  apply.addEventListener('click', () => {
    if (!dialog.open || !origin || !preview || preview.text !== field.value || apply.disabled) return;
    const current = readFenSource('editor');
    if (current?.position !== origin.position || (current.replacesDraft && !acknowledge.checked)) {
      status.textContent = '編輯局面已變更，請取消並重新貼上。';
      apply.disabled = true;
      return;
    }
    const position = preview.position;
    dialog.close();
    load(position);
  });

  copy.addEventListener('click', async () => {
    const request = ++generation;
    field.focus();
    field.select();
    try {
      await navigator.clipboard.writeText(field.value);
      if (request === generation && dialog.open) status.textContent = '已複製 FEN。';
    } catch {
      if (request !== generation || !dialog.open) return;
      status.textContent = '無法自動複製。文字已選取，請按 Ctrl+C、⌘C 或長按文字選擇「複製」。';
    }
  });
  el('fenClose').addEventListener('click', () => dialog.close());
  window.addEventListener('pagehide', () => { if (dialog.open) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    generation++;
    origin = preview = null;
    field.value = '';
    board.replaceChildren();
  });

  return {
    exportSaved(position) {
      if (!fenReady()) return wait();
      exportPosition({ board: position.initialBoard, sideToMove: position.sideToMove }, `我的局面・${position.title}`);
    },
  };
}
