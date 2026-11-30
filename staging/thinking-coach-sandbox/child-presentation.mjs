// Presentation only. No board, legal moves, session object or analysis enters this module.
export function childPresentation({ stage, side, depth, hasBranch }) {
  if (!['observe','candidate','defense','variation','reflect'].includes(stage)
      || !['red','black'].includes(side) || !Number.isInteger(depth) || depth < 0
      || typeof hasBranch !== 'boolean') throw new TypeError('INVALID_PRESENTATION');
  const step = stage === 'observe' ? 1 : stage === 'candidate' ? 2 : 3;
  const question = {
    observe:'看看棋盤，誰需要被保護？',
    candidate:'你想先走哪一步？',
    defense:'如果你是對手，會怎麼回應？',
    variation:'再走一步，你的想法還成立嗎？',
    reflect:'剛才有什麼沒想到？說說看。',
  }[stage];
  const action = stage === 'observe' ? 'start' : stage === 'reflect' ? 'continue'
    : depth >= 2 && hasBranch ? 'reflect' : null;
  return Object.freeze({ step, question, turn:side === 'red' ? '輪到紅方' : '輪到黑方',
    action, actionLabel:{ start:'開始試走', continue:'繼續試走', reflect:'說說我的想法' }[action] ?? '',
    textRequired:false, quality:'NOT_PROVEN' });
}

// Child wording never asks for an advanced-only control or a written response.
const childHints = Object.freeze({
  observe:['先找雙方將帥，再看看誰受到威脅。','先分清楚：現在被攻擊，還是下一步才可能發生？'],
  candidate:['你想用這一步改變什麼？可以說出來。','想像走完以後，原來的保護還在嗎？對方可能怎麼走？'],
  defense:['換你當對手，你會先處理哪個威脅？','試著看看對手能不能避開、擋住攻擊，或吃回棋子。'],
  variation:['對手走完後，你原本的想法還成立嗎？','一次想一個半回合。每一步都看看將帥安全、吃子與可能的回吃。'],
  reflect:['哪個回應是你沒想到的？可以說說看。','比較你真的試過的兩種想法；還沒試過的部分，先說不確定。'],
});
export function childHint(stage, level) {
  if (!Object.hasOwn(childHints,stage) || ![1,2].includes(level)) throw new TypeError('INVALID_CHILD_HINT');
  return childHints[stage][level-1];
}
