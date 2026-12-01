import {initialBoard,legalMoves,applyMove,hashBoard}from'../../game.js?v=356f6af929';
// Synthetic runtime evaluation positions; never imported by preview UI or Worker.
export function positions(){const middle=initialBoard();let side='red';for(let n=0;n<10;n++){let all=[];for(let r=0;r<10;r++)for(let c=0;c<9;c++)if(middle[r][c]?.side===side)for(const to of legalMoves(middle,r,c))all.push({from:{r,c},to});const move=all[(n*13+7)%all.length];applyMove(middle,move.from,move.to);side=side==='red'?'black':'red';}
const end=Array.from({length:10},()=>Array(9).fill(null));for(const[r,c,type,side]of [[0,4,'K','red'],[9,4,'K','black'],[4,4,'P','red'],[3,0,'R','red'],[3,2,'P','black'],[3,4,'R','black']])end[r][c]={type,side};
return [{name:'standard-opening',board:initialBoard(),side:'red'},{name:'synthetic-midgame',board:middle,side:'red'},{name:'rook-pawn-endgame',board:end,side:'red'},{name:'black-to-move',board:initialBoard(),side:'black'}];}

