(function () {
  'use strict';

  var logic = window.KakuTileLogic;
  var config = window.KAKUTILE_CONFIG || {
    API_URL: '',
    GAME_ID: 'kakutile',
    APP_VERSION: '1.0.0',
    SCORE_MAX: 999999,
    MOCK_RANKING: []
  };

  var STORAGE_KEY_BEST = 'kakutile_best_score';
  var STORAGE_KEY_CLIENT_ID = 'kakutile_client_id';
  var RETURN_ANIMATION_MS = 200;
  var CLEAR_ANIMATION_MS = 220;

  var gameShellEl = document.querySelector('.game-shell');
  var boardGridEl = document.getElementById('board-grid');
  var trayListEl = document.getElementById('tray-list');
  var dragLayerEl = document.getElementById('drag-layer');
  var scoreValueEl = document.getElementById('score-value');
  var bestValueEl = document.getElementById('best-value');
  var comboValueEl = document.getElementById('combo-value');
  var restartBtnEl = document.getElementById('restart-btn');

  var modalEl = document.getElementById('gameover-modal');
  var modalDialogEl = modalEl.querySelector('.gameover-dialog');
  var finalScoreValueEl = document.getElementById('final-score-value');
  var scoreSubmitFormEl = document.getElementById('score-submit-form');
  var playerNameInputEl = document.getElementById('player-name');
  var submitScoreBtnEl = document.getElementById('submit-score-btn');
  var submitStatusEl = document.getElementById('submit-status');
  var rankingListEl = document.getElementById('ranking-list');
  var rankingModeLabelEl = document.getElementById('ranking-mode-label');
  var playAgainBtnEl = document.getElementById('play-again-btn');

  var boardCellEls = [];
  var gameState = logic.createInitialState();
  var bestScore = loadBestScore();
  var clientId = loadOrCreateClientId();
  var submissionState = 'idle';
  var currentSubmissionId = null;
  var gameSessionGeneration = 0;
  var rankingRequestSeq = 0;
  var dragPhase = 'idle';
  var activeDrag = null;
  var returnTimerId = null;
  var clearTimerId = null;
  var sessionMockRanking = initializeMockRanking(config.MOCK_RANKING);
  var mockSubmittedIds = {};

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      return;
    }
  }

  function loadBestScore() {
    var raw = safeGetStorage(STORAGE_KEY_BEST);
    if (!raw || !/^\d+$/.test(raw)) {
      return 0;
    }
    var parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > logic.SCORE_MAX) {
      return 0;
    }
    return parsed;
  }

  function saveBestScore(score) {
    var bounded = Math.max(0, Math.min(logic.SCORE_MAX, Math.floor(score)));
    safeSetStorage(STORAGE_KEY_BEST, String(bounded));
  }

  function generateIdentifier(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return prefix + window.crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    }
    var chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var token = '';
    for (var i = 0; i < 20; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return prefix + token;
  }

  function loadOrCreateClientId() {
    var existing = safeGetStorage(STORAGE_KEY_CLIENT_ID);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    var created = generateIdentifier('cli_');
    safeSetStorage(STORAGE_KEY_CLIENT_ID, created);
    return created;
  }

  function initializeMockRanking(source) {
    if (!Array.isArray(source)) {
      return [];
    }
    return source.map(function (entry) {
      return {
        name: String(entry.name || ''),
        score: Number(entry.score) || 0,
        timestamp: String(entry.timestamp || '')
      };
    });
  }

  function isMockMode() {
    return !config.API_URL || String(config.API_URL).trim() === '';
  }

  function sortAndSliceRanking(entries) {
    var sorted = entries.slice().sort(function (a, b) {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return String(a.timestamp).localeCompare(String(b.timestamp));
    });
    return sorted.slice(0, 10).map(function (entry, index) {
      return {
        rank: index + 1,
        name: entry.name,
        score: entry.score,
        timestamp: entry.timestamp
      };
    });
  }

  function buildBoardCells() {
    var fragment = document.createDocumentFragment();
    boardCellEls = [];
    for (var r = 0; r < logic.BOARD_SIZE; r++) {
      var rowEl = document.createElement('div');
      rowEl.className = 'board-row';
      rowEl.setAttribute('role', 'row');
      var rowEls = [];
      for (var c = 0; c < logic.BOARD_SIZE; c++) {
        var cellEl = document.createElement('div');
        cellEl.className = 'board-cell';
        cellEl.setAttribute('role', 'gridcell');
        cellEl.dataset.row = String(r);
        cellEl.dataset.col = String(c);
        rowEl.appendChild(cellEl);
        rowEls.push(cellEl);
      }
      fragment.appendChild(rowEl);
      boardCellEls.push(rowEls);
    }
    boardGridEl.replaceChildren(fragment);
  }

  function renderBoard(placedCells, clearedInfo) {
    for (var r = 0; r < logic.BOARD_SIZE; r++) {
      for (var c = 0; c < logic.BOARD_SIZE; c++) {
        var cellEl = boardCellEls[r][c];
        var colorId = gameState.board[r][c];
        cellEl.classList.remove(
          'tile-filled',
          'cell--preview-valid',
          'cell--preview-invalid',
          'cell--preview-clear',
          'cell--placed',
          'cell--clearing'
        );
        if (colorId > 0) {
          cellEl.classList.add('tile-filled');
          cellEl.dataset.color = String(colorId);
        } else {
          delete cellEl.dataset.color;
        }
      }
    }

    if (Array.isArray(placedCells)) {
      for (var i = 0; i < placedCells.length; i++) {
        var pr = placedCells[i][0];
        var pc = placedCells[i][1];
        if (boardCellEls[pr] && boardCellEls[pr][pc] && gameState.board[pr][pc] > 0) {
          boardCellEls[pr][pc].classList.add('cell--placed');
        }
      }
    }

    if (clearedInfo && (clearedInfo.rows.length > 0 || clearedInfo.cols.length > 0)) {
      if (clearTimerId !== null) {
        window.clearTimeout(clearTimerId);
        clearTimerId = null;
      }
      var clearingCells = [];
      for (var ri = 0; ri < clearedInfo.rows.length; ri++) {
        var rowIdx = clearedInfo.rows[ri];
        for (var col = 0; col < logic.BOARD_SIZE; col++) {
          boardCellEls[rowIdx][col].classList.add('cell--clearing');
          clearingCells.push(boardCellEls[rowIdx][col]);
        }
      }
      for (var ci = 0; ci < clearedInfo.cols.length; ci++) {
        var colIdx = clearedInfo.cols[ci];
        for (var row = 0; row < logic.BOARD_SIZE; row++) {
          boardCellEls[row][colIdx].classList.add('cell--clearing');
          clearingCells.push(boardCellEls[row][colIdx]);
        }
      }
      clearTimerId = window.setTimeout(function () {
        for (var k = 0; k < clearingCells.length; k++) {
          clearingCells[k].classList.remove('cell--clearing');
        }
        clearTimerId = null;
      }, CLEAR_ANIMATION_MS);
    }
  }

  function buildPieceGridElement(piece, cellSizePx, gapPx, classPrefix) {
    var bounds = logic.getPieceBounds(piece);
    var gridEl = document.createElement('div');
    gridEl.className = classPrefix;
    gridEl.style.gridTemplateColumns = 'repeat(' + bounds.cols + ', ' + cellSizePx + 'px)';
    gridEl.style.gridTemplateRows = 'repeat(' + bounds.rows + ', ' + cellSizePx + 'px)';
    gridEl.style.gap = gapPx + 'px';

    var cellMap = {};
    for (var i = 0; i < piece.cells.length; i++) {
      cellMap[piece.cells[i][0] + ',' + piece.cells[i][1]] = true;
    }

    for (var r = 0; r < bounds.rows; r++) {
      for (var c = 0; c < bounds.cols; c++) {
        var tileEl = document.createElement('div');
        tileEl.className = classPrefix + '-cell';
        if (cellMap[r + ',' + c]) {
          tileEl.classList.add('tile-filled');
          tileEl.dataset.color = String(piece.colorId);
        }
        gridEl.appendChild(tileEl);
      }
    }

    return gridEl;
  }

  function renderTray() {
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < logic.TRAY_SIZE; i++) {
      var piece = gameState.tray[i];
      var slotEl = document.createElement('div');
      slotEl.className = 'tray-slot';
      slotEl.dataset.trayIndex = String(i);

      if (piece) {
        slotEl.setAttribute('role', 'group');
        slotEl.setAttribute('aria-label', 'ピース ' + (i + 1) + ': ' + piece.cells.length + 'マス');
        var bounds = logic.getPieceBounds(piece);
        var maxDim = Math.max(bounds.rows, bounds.cols, 1);
        var miniSize = maxDim >= 5 ? 12 : maxDim === 4 ? 14 : 16;
        var pieceEl = buildPieceGridElement(piece, miniSize, 2, 'tray-piece');
        slotEl.appendChild(pieceEl);
      } else {
        slotEl.classList.add('tray-slot--empty');
        slotEl.setAttribute('aria-hidden', 'true');
      }

      fragment.appendChild(slotEl);
    }
    trayListEl.replaceChildren(fragment);
  }

  function renderStats() {
    scoreValueEl.textContent = String(gameState.score);
    bestValueEl.textContent = String(bestScore);
    comboValueEl.textContent = '×' + String(gameState.combo);
    if (gameState.combo >= 2) {
      comboValueEl.classList.add('stat-value--accent');
    } else {
      comboValueEl.classList.remove('stat-value--accent');
    }
  }

  function clearBoardPreview() {
    for (var r = 0; r < logic.BOARD_SIZE; r++) {
      for (var c = 0; c < logic.BOARD_SIZE; c++) {
        boardCellEls[r][c].classList.remove(
          'cell--preview-valid',
          'cell--preview-invalid',
          'cell--preview-clear'
        );
      }
    }
  }

  function updateBoardPreview(piece, row, col) {
    clearBoardPreview();

    var hasOverlap = false;
    for (var i = 0; i < piece.cells.length; i++) {
      var tr = row + piece.cells[i][0];
      var tc = col + piece.cells[i][1];
      if (tr >= 0 && tr < logic.BOARD_SIZE && tc >= 0 && tc < logic.BOARD_SIZE) {
        hasOverlap = true;
        break;
      }
    }

    if (!hasOverlap) {
      return;
    }

    var isValid = logic.canPlacePiece(gameState.board, piece, row, col);
    if (isValid) {
      var previewBoard = logic.placePiece(gameState.board, piece, row, col);
      var completed = logic.findCompletedLines(previewBoard);

      for (var rIdx = 0; rIdx < completed.rows.length; rIdx++) {
        var rowNum = completed.rows[rIdx];
        for (var colScan = 0; colScan < logic.BOARD_SIZE; colScan++) {
          boardCellEls[rowNum][colScan].classList.add('cell--preview-clear');
        }
      }
      for (var cIdx = 0; cIdx < completed.cols.length; cIdx++) {
        var colNum = completed.cols[cIdx];
        for (var rowScan = 0; rowScan < logic.BOARD_SIZE; rowScan++) {
          boardCellEls[rowScan][colNum].classList.add('cell--preview-clear');
        }
      }

      for (var j = 0; j < piece.cells.length; j++) {
        var vr = row + piece.cells[j][0];
        var vc = col + piece.cells[j][1];
        boardCellEls[vr][vc].classList.add('cell--preview-valid');
      }
    } else {
      for (var k = 0; k < piece.cells.length; k++) {
        var ir = row + piece.cells[k][0];
        var ic = col + piece.cells[k][1];
        if (ir >= 0 && ir < logic.BOARD_SIZE && ic >= 0 && ic < logic.BOARD_SIZE) {
          boardCellEls[ir][ic].classList.add('cell--preview-invalid');
        }
      }
    }
  }

  function computeSnapPosition(clientX, clientY, dragInfo) {
    var offsetY = dragInfo.pointerType === 'touch' ? 64 : 36;
    var pieceLeft = clientX - dragInfo.piecePixelWidth / 2;
    var pieceTop = clientY - offsetY - dragInfo.piecePixelHeight / 2;
    var boardRect = boardGridEl.getBoundingClientRect();
    var cellPitch = boardRect.width / logic.BOARD_SIZE;
    var col = Math.round((pieceLeft - boardRect.left) / cellPitch);
    var row = Math.round((pieceTop - boardRect.top) / cellPitch);

    return {
      pieceLeft: pieceLeft,
      pieceTop: pieceTop,
      row: row,
      col: col
    };
  }

  function cleanupWindowDragListeners() {
    window.removeEventListener('pointermove', handleWindowPointerMove);
    window.removeEventListener('pointerup', handleWindowPointerUp);
    window.removeEventListener('pointercancel', handleWindowPointerCancel);
    window.removeEventListener('blur', handleWindowBlur);
  }

  function finishReturnTransition() {
    if (returnTimerId !== null) {
      window.clearTimeout(returnTimerId);
      returnTimerId = null;
    }
    dragLayerEl.replaceChildren();
    var draggingSlots = trayListEl.querySelectorAll('.tray-slot--dragging');
    for (var i = 0; i < draggingSlots.length; i++) {
      draggingSlots[i].classList.remove('tray-slot--dragging');
    }
    activeDrag = null;
    dragPhase = 'idle';
  }

  function cancelDragWithReturnAnimation() {
    if (!activeDrag || dragPhase !== 'dragging') {
      return;
    }
    var dragInfo = activeDrag;
    cleanupWindowDragListeners();
    clearBoardPreview();

    var prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      finishReturnTransition();
      return;
    }

    dragPhase = 'invalid_drop_returning';
    var slotRect = dragInfo.slotEl.getBoundingClientRect();
    var targetLeft = slotRect.left + (slotRect.width - dragInfo.piecePixelWidth) / 2;
    var targetTop = slotRect.top + (slotRect.height - dragInfo.piecePixelHeight) / 2;

    dragInfo.ghostEl.classList.add('drag-ghost--returning');
    window.requestAnimationFrame(function () {
      if (dragPhase !== 'invalid_drop_returning' || !dragInfo.ghostEl.isConnected) {
        return;
      }
      dragInfo.ghostEl.style.transform =
        'translate3d(' + targetLeft + 'px, ' + targetTop + 'px, 0) scale(0.65)';
      dragInfo.ghostEl.style.opacity = '0.2';
    });

    returnTimerId = window.setTimeout(finishReturnTransition, RETURN_ANIMATION_MS);
  }

  function handleWindowPointerMove(e) {
    if (!activeDrag || dragPhase !== 'dragging' || e.pointerId !== activeDrag.pointerId) {
      return;
    }
    var pos = computeSnapPosition(e.clientX, e.clientY, activeDrag);
    activeDrag.lastRow = pos.row;
    activeDrag.lastCol = pos.col;
    activeDrag.ghostEl.style.transform =
      'translate3d(' + pos.pieceLeft + 'px, ' + pos.pieceTop + 'px, 0)';
    updateBoardPreview(activeDrag.piece, pos.row, pos.col);
  }

  function handleWindowPointerUp(e) {
    if (!activeDrag || dragPhase !== 'dragging' || e.pointerId !== activeDrag.pointerId) {
      return;
    }
    var dragInfo = activeDrag;
    var pos = computeSnapPosition(e.clientX, e.clientY, dragInfo);

    if (logic.canPlacePiece(gameState.board, dragInfo.piece, pos.row, pos.col)) {
      cleanupWindowDragListeners();
      clearBoardPreview();
      dragLayerEl.replaceChildren();
      dragInfo.slotEl.classList.remove('tray-slot--dragging');
      activeDrag = null;
      dragPhase = 'idle';

      var placedCells = dragInfo.piece.cells.map(function (cell) {
        return [pos.row + cell[0], pos.col + cell[1]];
      });
      gameState = logic.applyMove(gameState, dragInfo.trayIndex, pos.row, pos.col);

      if (gameState.score > bestScore) {
        bestScore = Math.min(logic.SCORE_MAX, gameState.score);
        saveBestScore(bestScore);
      }

      renderBoard(placedCells, {
        rows: gameState.lastTurn.clearedRows,
        cols: gameState.lastTurn.clearedCols
      });
      renderTray();
      renderStats();

      if (gameState.gameOver) {
        openGameOverModal();
      }
    } else {
      cancelDragWithReturnAnimation();
    }
  }

  function handleWindowPointerCancel(e) {
    if (!activeDrag || dragPhase !== 'dragging' || e.pointerId !== activeDrag.pointerId) {
      return;
    }
    cancelDragWithReturnAnimation();
  }

  function handleWindowBlur() {
    if (!activeDrag || dragPhase !== 'dragging') {
      return;
    }
    cancelDragWithReturnAnimation();
  }

  function handleTrayPointerDown(e) {
    if (gameState.gameOver || dragPhase !== 'idle') {
      return;
    }
    var slotEl = e.target.closest('.tray-slot');
    if (!slotEl || !trayListEl.contains(slotEl)) {
      return;
    }
    var trayIndex = Number(slotEl.dataset.trayIndex);
    var piece = gameState.tray[trayIndex];
    if (!piece) {
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) {
      return;
    }

    e.preventDefault();
    try {
      slotEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ignore capture error if pointer is already released
    }

    var boardRect = boardGridEl.getBoundingClientRect();
    var cellGap = 4;
    var cellSize = Math.max(20, (boardRect.width - cellGap * (logic.BOARD_SIZE - 1)) / logic.BOARD_SIZE);
    var bounds = logic.getPieceBounds(piece);
    var piecePixelWidth = bounds.cols * cellSize + (bounds.cols - 1) * cellGap;
    var piecePixelHeight = bounds.rows * cellSize + (bounds.rows - 1) * cellGap;

    var ghostEl = buildPieceGridElement(piece, cellSize, cellGap, 'drag-ghost');
    dragLayerEl.replaceChildren(ghostEl);
    slotEl.classList.add('tray-slot--dragging');

    dragPhase = 'dragging';
    activeDrag = {
      pointerId: e.pointerId,
      pointerType: e.pointerType || 'mouse',
      trayIndex: trayIndex,
      piece: piece,
      slotEl: slotEl,
      ghostEl: ghostEl,
      piecePixelWidth: piecePixelWidth,
      piecePixelHeight: piecePixelHeight,
      lastRow: -1,
      lastCol: -1
    };

    var initialPos = computeSnapPosition(e.clientX, e.clientY, activeDrag);
    activeDrag.lastRow = initialPos.row;
    activeDrag.lastCol = initialPos.col;
    ghostEl.style.transform =
      'translate3d(' + initialPos.pieceLeft + 'px, ' + initialPos.pieceTop + 'px, 0)';
    updateBoardPreview(piece, initialPos.row, initialPos.col);

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerCancel);
    window.addEventListener('blur', handleWindowBlur);
  }

  function setSubmitStatus(message, kind) {
    submitStatusEl.textContent = message;
    submitStatusEl.classList.remove('submit-status--error', 'submit-status--success');
    if (kind === 'error') {
      submitStatusEl.classList.add('submit-status--error');
    } else if (kind === 'success') {
      submitStatusEl.classList.add('submit-status--success');
    }
  }

  function renderRankingList(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
      var emptyEl = document.createElement('li');
      emptyEl.className = 'ranking-empty';
      emptyEl.textContent = 'まだ記録がありません。';
      rankingListEl.replaceChildren(emptyEl);
      return;
    }

    var fragment = document.createDocumentFragment();
    var topEntries = entries.slice(0, 10);
    for (var i = 0; i < topEntries.length; i++) {
      var entry = topEntries[i];
      var itemEl = document.createElement('li');
      itemEl.className = 'ranking-item';

      var rankEl = document.createElement('span');
      rankEl.className = 'ranking-rank';
      rankEl.textContent = String(entry.rank || i + 1);

      var nameEl = document.createElement('span');
      nameEl.className = 'ranking-name';
      nameEl.textContent = String(entry.name || '');

      var scoreEl = document.createElement('span');
      scoreEl.className = 'ranking-score';
      scoreEl.textContent = String(entry.score);

      itemEl.appendChild(rankEl);
      itemEl.appendChild(nameEl);
      itemEl.appendChild(scoreEl);
      fragment.appendChild(itemEl);
    }
    rankingListEl.replaceChildren(fragment);
  }

  function fetchAndRenderRanking() {
    rankingRequestSeq += 1;
    var requestSeq = rankingRequestSeq;
    var requestGeneration = gameSessionGeneration;

    if (isMockMode()) {
      rankingModeLabelEl.textContent = 'ローカルモック';
      renderRankingList(sortAndSliceRanking(sessionMockRanking));
      return Promise.resolve();
    }

    rankingModeLabelEl.textContent = 'オンライン';
    var loadingEl = document.createElement('li');
    loadingEl.className = 'ranking-empty';
    loadingEl.textContent = '読み込み中...';
    rankingListEl.replaceChildren(loadingEl);
    return fetch(config.API_URL, { method: 'GET' })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        if (requestSeq !== rankingRequestSeq || requestGeneration !== gameSessionGeneration) {
          return;
        }
        if (data && data.ok && Array.isArray(data.ranking)) {
          renderRankingList(data.ranking);
        } else {
          renderRankingList([]);
        }
      })
      .catch(function () {
        if (requestSeq !== rankingRequestSeq || requestGeneration !== gameSessionGeneration) {
          return;
        }
        var errEl = document.createElement('li');
        errEl.className = 'ranking-empty';
        errEl.textContent = 'ランキングの読み込みに失敗しました。';
        rankingListEl.replaceChildren(errEl);
      });
  }

  function openGameOverModal() {
    currentSubmissionId = generateIdentifier('sub_');
    submissionState = 'idle';
    submitScoreBtnEl.disabled = false;
    submitScoreBtnEl.textContent = 'スコアを送信';
    finalScoreValueEl.textContent = String(Math.min(logic.SCORE_MAX, gameState.score));
    setSubmitStatus('', 'neutral');
    if (gameShellEl) {
      gameShellEl.inert = true;
      gameShellEl.setAttribute('aria-hidden', 'true');
    }
    modalEl.hidden = false;
    fetchAndRenderRanking();
    if (
      modalDialogEl &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches
    ) {
      modalDialogEl.focus();
    } else {
      playerNameInputEl.focus();
    }
  }

  function closeGameOverModal() {
    var wasOpen = !modalEl.hidden;
    modalEl.hidden = true;
    if (gameShellEl) {
      gameShellEl.inert = false;
      gameShellEl.removeAttribute('aria-hidden');
    }
    if (wasOpen && restartBtnEl) {
      restartBtnEl.focus();
    }
  }

  function handleScoreSubmit(e) {
    e.preventDefault();
    if (submissionState !== 'idle') {
      return;
    }

    var scoreToSend = Math.min(logic.SCORE_MAX, Math.max(0, Math.floor(gameState.score)));
    var validation = logic.validateSubmissionInput(
      {
        name: playerNameInputEl.value,
        score: scoreToSend
      },
      logic.SCORE_MAX
    );

    if (!validation.valid) {
      if (validation.errors.indexOf('INVALID_NAME') !== -1) {
        setSubmitStatus('名前は1〜20文字（制御文字不可）で入力してください。', 'error');
        playerNameInputEl.focus();
      } else {
        setSubmitStatus('スコア値が不正のため送信できません。', 'error');
      }
      return;
    }

    submissionState = 'submitting';
    submitScoreBtnEl.disabled = true;
    submitScoreBtnEl.textContent = '送信中...';
    playerNameInputEl.blur();
    setSubmitStatus('送信中...', 'neutral');

    if (!currentSubmissionId) {
      currentSubmissionId = generateIdentifier('sub_');
    }

    var payload = {
      name: validation.normalizedName,
      score: validation.score,
      game: config.GAME_ID || 'kakutile',
      version: config.APP_VERSION || '1.0.0',
      submissionId: currentSubmissionId,
      clientId: clientId
    };

    if (isMockMode()) {
      if (mockSubmittedIds[payload.submissionId]) {
        submissionState = 'submitted';
        submitScoreBtnEl.textContent = '送信済み';
        setSubmitStatus('このスコアはすでに登録済みです。', 'success');
        return;
      }
      mockSubmittedIds[payload.submissionId] = true;
      sessionMockRanking.push({
        name: payload.name,
        score: payload.score,
        timestamp: new Date().toISOString()
      });
      submissionState = 'submitted';
      submitScoreBtnEl.textContent = '送信済み';
      setSubmitStatus('スコアをローカルランキングへ反映しました。', 'success');
      renderRankingList(sortAndSliceRanking(sessionMockRanking));
      return;
    }

    var requestGeneration = gameSessionGeneration;
    var requestSubmissionId = currentSubmissionId;

    fetch(config.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain; charset=utf-8'
      },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (result) {
        if (requestGeneration !== gameSessionGeneration || requestSubmissionId !== currentSubmissionId) {
          return;
        }
        if (result && result.ok) {
          submissionState = 'submitted';
          submitScoreBtnEl.disabled = true;
          submitScoreBtnEl.textContent = '送信済み';
          if (result.duplicate) {
            setSubmitStatus('このスコアはすでに登録済みです。', 'success');
          } else {
            setSubmitStatus('スコアを登録しました。', 'success');
          }
          fetchAndRenderRanking();
        } else {
          submissionState = 'idle';
          submitScoreBtnEl.disabled = false;
          submitScoreBtnEl.textContent = 'スコアを送信';
          setSubmitStatus(
            (result && result.message) || '送信に失敗しました。時間を空けてお試しください。',
            'error'
          );
        }
      })
      .catch(function () {
        if (requestGeneration !== gameSessionGeneration || requestSubmissionId !== currentSubmissionId) {
          return;
        }
        submissionState = 'idle';
        submitScoreBtnEl.disabled = false;
        submitScoreBtnEl.textContent = 'スコアを送信';
        setSubmitStatus('通信エラーが発生しました。再試行してください。', 'error');
      });
  }

  function restartGame() {
    gameSessionGeneration += 1;
    rankingRequestSeq += 1;
    cleanupWindowDragListeners();
    finishReturnTransition();
    clearBoardPreview();
    if (clearTimerId !== null) {
      window.clearTimeout(clearTimerId);
      clearTimerId = null;
    }

    gameState = logic.createInitialState();
    submissionState = 'idle';
    currentSubmissionId = null;
    submitScoreBtnEl.disabled = false;
    submitScoreBtnEl.textContent = 'スコアを送信';
    setSubmitStatus('', 'neutral');
    closeGameOverModal();
    renderBoard(null, null);
    renderTray();
    renderStats();
  }

  function init() {
    buildBoardCells();
    renderBoard(null, null);
    renderTray();
    renderStats();

    trayListEl.addEventListener('pointerdown', handleTrayPointerDown);
    restartBtnEl.addEventListener('click', restartGame);
    playAgainBtnEl.addEventListener('click', restartGame);
    submitScoreBtnEl.addEventListener('mousedown', function (e) {
      e.preventDefault();
    });
    scoreSubmitFormEl.addEventListener('submit', handleScoreSubmit);
  }

  init();
})();
