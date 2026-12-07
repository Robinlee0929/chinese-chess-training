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
    variation:'輪到你再走一步，你想怎麼走？',
    reflect:'剛才有什麼沒想到？說說看。',
  }[stage];
  const action = stage === 'observe' ? 'start' : stage === 'reflect' ? 'continue'
    : depth >= 2 && hasBranch ? 'reflect' : null;
  return Object.freeze({ step, question, turn:side === 'red' ? '輪到紅方' : '輪到黑方',
    action, actionLabel:{ start:'開始試走', continue:'繼續試走', reflect:'說說我的想法' }[action] ?? '',
    textRequired:false, quality:'NOT_PROVEN' });
}

// Child wording never asks for an advanced-only control or a written response.
export function childHint(stage, level, side='red') {
  if (!['observe','candidate','defense','variation','reflect'].includes(stage) || ![1,2].includes(level)
      || !['red','black'].includes(side)) throw new TypeError('INVALID_CHILD_HINT');
  const own=side==='red'?'紅方':'黑方',other=side==='red'?'黑方':'紅方';
  const hints={
    observe:[`先在棋盤上找找${own}的${side==='red'?'帥':'將'}在哪裡。`,`再找找${other}的${side==='red'?'將':'帥'}在哪裡。`],
    candidate:[`想想你希望${own}這一步做什麼。`,`想想${own}走完後，${other}可能怎麼走。`],
    defense:[`現在換你當${own}，想想要走哪一枚棋子。`,`想想${own}走完後，${other}可能怎麼走。`],
    variation:[`輪到${own}了，想想下一步要做什麼。`,`想想${own}走完後，${other}可能怎麼走。`],
    reflect:['想想剛才哪一步讓你意外，可以說出來。','想想你下次想改試哪一步，可以說出來。'],
  };
  return hints[stage][level-1];
}

export function childHintNext(stage,side) {
  childHint(stage,1,side); // Validate the same narrow presentation inputs.
  if(stage==='observe')return '回到棋盤後，按「開始試走」。';
  if(stage==='reflect')return '回到棋盤後，按「繼續試走」。';
  return `請在棋盤點一枚${side==='red'?'紅方':'黑方'}棋子。`;
}

// Only the accepted model.check() scalar projection may enter this renderer.
// Legality is established by the played-node contract, never inferred from a board.
export function childFactLines(f,side,played) {
  if(!played||!['red','black'].includes(side)||!f||f.kind!=='CANONICAL_FACT'
      ||typeof f.checked!=='boolean'||!(f.capture===null||['K','A','B','N','R','C','P'].includes(f.capture))
      ||!['REFUTED','SUPPORTED_FOR_NEXT_MOVE_ONLY','NOT_APPLICABLE_TERMINAL'].includes(f.recapture)
      ||(f.recapture==='NOT_APPLICABLE_TERMINAL'&&!f.terminal))throw new TypeError('UNVERIFIED_CHILD_FACTS');
  const other=side==='red'?'紅方':'黑方';
  const lines=['棋規：這一步符合棋規。',f.checked?'將軍：有形成將軍。':'將軍：沒有形成將軍。',
    f.capture?'吃子：有吃到棋子。':'吃子：沒有吃到棋子。',
    f.recapture==='REFUTED'?`被吃回：${other}下一步可以照棋規吃掉剛走的棋子。`:
      f.recapture==='SUPPORTED_FOR_NEXT_MOVE_ONLY'?`被吃回：${other}下一步不能照棋規吃掉剛走的棋子。`:'被吃回：這個練習局面已結束，沒有下一步可檢查。'];
  if(f.terminal?.reason==='checkmate')lines.push('這個棋面已將死。');
  else if(f.terminal?.reason==='stalemate')lines.push('輪到的一方已沒有符合棋規的走法。');
  return Object.freeze(lines);
}

export function childNextOperation(stage,side,selected=false,terminal=false) {
  childHint(stage,1,side);
  const turn=side==='red'?'紅方':'黑方';
  if(terminal)return '這條路線已結束。請按「悔棋」，或按「回到起點」試別的走法。';
  if(stage==='observe')return '先看看棋盤。準備好後，請按「開始試走」。';
  if(stage==='reflect')return '可以說說剛才沒想到的地方。想再下棋，請按「繼續試走」。';
  return selected?`已選好${turn}棋子。請點想走到的位置；按 Esc 可取消。`:
    `輪到${turn}。請點一枚${turn}棋子，再點你想走到的位置。`;
}

export function childFactStory(f,side,played) {
  const verified=childFactLines(f,side,played),opponent=side==='red'?'紅方':'黑方';
  return Object.freeze([verified[0],f.checked?`將軍：${opponent}現在被將軍，下一步需要應付。`:'將軍：這一步沒有將軍。',
    f.capture?(f.recapture==='REFUTED'?'吃子：你剛才吃到一枚棋子，但對方下一步可能吃回你的棋子。':'吃子：你剛才吃到一枚棋子。'):'吃子：這一步沒有吃到棋子。',
    ...verified.slice(3)]);
}
