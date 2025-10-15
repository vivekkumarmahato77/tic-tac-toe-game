(function(){
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const newBtn = document.getElementById('newBtn');
  const resetScoreBtn = document.getElementById('resetScoreBtn');
  const pvpBtn = document.getElementById('pvpBtn');
  const pvcBtn = document.getElementById('pvcBtn');
  const hintBtn = document.getElementById('hintBtn');
  const xScoreEl = document.getElementById('xScore');
  const oScoreEl = document.getElementById('oScore');
  const tiesEl = document.getElementById('ties');

  let board = Array(9).fill(null);
  let currentPlayer = 'X';
  let running = true;
  let mode = 'pvp';
  let scores = { X:0, O:0, ties:0 };

  const wins = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  function createBoard(){
    boardEl.innerHTML = '';
    for (let i=0;i<9;i++){
      const c = document.createElement('div');
      c.className = 'cell';
      c.setAttribute('role','button');
      c.setAttribute('tabindex','0');
      c.setAttribute('data-i', i);
      c.addEventListener('click', onCellClick);
      c.addEventListener('keydown', (e)=>{ if(e.key==='Enter'||e.key===' ') onCellClick(e) });
      boardEl.appendChild(c);
    }
  }

  function render(){
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach((cell, i)=>{
      cell.classList.remove('x','o','disabled','win-highlight');
      const val = board[i];
      cell.textContent = val ? val : '';
      if (val) cell.classList.add(val.toLowerCase());
      if (!running || val) cell.classList.add('disabled');
      else cell.classList.remove('disabled');
    });
    updateStatus();
  }

  function updateStatus(msg){
    if (msg){ statusEl.textContent = msg; return; }
    statusEl.textContent = running ? `${currentPlayer} to move` : 'Game over';
  }

  function onCellClick(e){
    const i = Number(e.currentTarget.getAttribute('data-i'));
    if (!running || board[i]) return;
    makeMove(i, currentPlayer);
    if (!running) return;
    if (mode === 'pvc' && currentPlayer === 'O'){
      setTimeout(cpuMove, 300);
    } else if (mode === 'pvc' && currentPlayer === 'X'){
      setTimeout(cpuMove, 300);
    }
  }

  function makeMove(i, player){
    if (board[i] || !running) return false;
    board[i] = player;
    const winnerInfo = checkWinner(board);
    if (winnerInfo){
      running = false;
      highlightWin(winnerInfo.combo);
      updateScores(winnerInfo.player);
      updateStatus(`${winnerInfo.player} wins!`);
    } else if (isBoardFull(board)){
      running = false;
      scores.ties++;
      tiesEl.textContent = scores.ties;
      updateStatus(`Draw`);
    } else {
      currentPlayer = (player === 'X') ? 'O' : 'X';
      updateStatus();
    }
    render();
    return true;
  }

  function checkWinner(bd){
    for (const combo of wins){
      const [a,b,c] = combo;
      if (bd[a] && bd[a] === bd[b] && bd[a] === bd[c]){
        return { player: bd[a], combo };
      }
    }
    return null;
  }

  function highlightWin(combo){
    const cells = boardEl.querySelectorAll('.cell');
    combo.forEach(i => cells[i].classList.add('win-highlight'));
  }

  function isBoardFull(bd){ return bd.every(cell => cell !== null); }

  function cpuMove(){
    if (!running) return;
    const best = findBestMove(board, 'O');
    if (best != null) makeMove(best, 'O');
  }

  function findBestMove(bd, player){
    const avail = bd.map((v,i)=> v===null ? i : null).filter(i=>i!==null);
    if (avail.length === 0) return null;
    let bestScore = -Infinity, bestMove = null;
    for (const i of avail){
      bd[i] = player;
      const score = minimax(bd, 0, false, player);
      bd[i] = null;
      if (score > bestScore){ bestScore = score; bestMove = i; }
    }
    return bestMove;
  }

  function minimax(bd, depth, isMaximizing, aiPlayer){
    const human = aiPlayer === 'O' ? 'X' : 'O';
    const winner = checkWinner(bd);
    if (winner){
      if (winner.player === aiPlayer) return 10 - depth;
      if (winner.player === human) return depth - 10;
    }
    if (isBoardFull(bd)) return 0;

    const avail = bd.map((v,i)=> v===null ? i : null).filter(i=>i!==null);
    if (isMaximizing){
      let best = -Infinity;
      for (const i of avail){
        bd[i] = aiPlayer;
        const score = minimax(bd, depth+1, false, aiPlayer);
        bd[i] = null;
        best = Math.max(best, score);
      }
      return best;
    } else {
      let best = Infinity;
      for (const i of avail){
        bd[i] = human;
        const score = minimax(bd, depth+1, true, aiPlayer);
        bd[i] = null;
        best = Math.min(best, score);
      }
      return best;
    }
  }

  function updateScores(winner){
    if (winner === 'X') scores.X++;
    else if (winner === 'O') scores.O++;
    xScoreEl.textContent = scores.X;
    oScoreEl.textContent = scores.O;
  }

  function newGame(){
    board = Array(9).fill(null);
    currentPlayer = 'X';
    running = true;
    render();
    updateStatus();
  }

  function resetScore(){
    scores = {X:0,O:0,ties:0};
    xScoreEl.textContent = 0;
    oScoreEl.textContent = 0;
    tiesEl.textContent = 0;
  }

  pvpBtn.addEventListener('click', ()=>{
    mode = 'pvp';
    pvpBtn.classList.add('active');
    pvpBtn.setAttribute('aria-pressed','true');
    pvcBtn.classList.remove('active');
    pvcBtn.setAttribute('aria-pressed','false');
    newGame();
  });

  pvcBtn.addEventListener('click', ()=>{
    mode = 'pvc';
    pvcBtn.classList.add('active');
    pvcBtn.setAttribute('aria-pressed','true');
    pvpBtn.classList.remove('active');
    pvpBtn.setAttribute('aria-pressed','false');
    newGame();
  });

  newBtn.addEventListener('click', newGame);
  resetScoreBtn.addEventListener('click', resetScore);

  hintBtn.addEventListener('click', ()=>{
    if (!running) return;
    const best = findBestMove(board, 'O');
    if (best == null) return;
    const cell = boardEl.querySelector(`.cell[data-i='${best}']`);
    if (!cell) return;
    cell.animate([
      { boxShadow:'0 0 0 0 rgba(6,182,212,0.0)' },
      { boxShadow:'0 0 20px 8px rgba(6,182,212,0.12)' },
      { boxShadow:'0 0 0 0 rgba(6,182,212,0.0)' }
    ], { duration:700, iterations:1 });
  });

  createBoard();
  render();

  window.ttt = { boardRef:()=>board, makeMove:(i,p)=>makeMove(i,p), newGame };
})();
