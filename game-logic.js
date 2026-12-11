(function (root) {
  'use strict';

  var BOARD_SIZE = 8;
  var SCORE_MAX = 999999;
  var TRAY_SIZE = 3;
  var MAX_NAME_LENGTH = 20;

  var PIECE_CATALOG = [
    { id: 'DOT_1X1', name: 'Dot 1x1', cells: [[0, 0]], colorId: 6, weight: 3 },
    { id: 'LINE_1X2_H', name: 'Line 1x2 Horizontal', cells: [[0, 0], [0, 1]], colorId: 1, weight: 5 },
    { id: 'LINE_2X1_V', name: 'Line 2x1 Vertical', cells: [[0, 0], [1, 0]], colorId: 1, weight: 5 },
    { id: 'LINE_1X3_H', name: 'Line 1x3 Horizontal', cells: [[0, 0], [0, 1], [0, 2]], colorId: 2, weight: 5 },
    { id: 'LINE_3X1_V', name: 'Line 3x1 Vertical', cells: [[0, 0], [1, 0], [2, 0]], colorId: 2, weight: 5 },
    { id: 'LINE_1X4_H', name: 'Line 1x4 Horizontal', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], colorId: 1, weight: 4 },
    { id: 'LINE_4X1_V', name: 'Line 4x1 Vertical', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], colorId: 1, weight: 4 },
    { id: 'LINE_1X5_H', name: 'Line 1x5 Horizontal', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], colorId: 5, weight: 2 },
    { id: 'LINE_5X1_V', name: 'Line 5x1 Vertical', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], colorId: 5, weight: 2 },
    { id: 'RECT_2X2', name: 'Rectangle 2x2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], colorId: 6, weight: 5 },
    { id: 'RECT_2X3', name: 'Rectangle 2x3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], colorId: 6, weight: 2 },
    { id: 'RECT_3X2', name: 'Rectangle 3x2', cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], colorId: 6, weight: 2 },
    { id: 'RECT_3X3', name: 'Rectangle 3x3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], colorId: 6, weight: 2 },
    { id: 'CORNER_3_TL', name: 'Corner 3 Top-Left', cells: [[0, 0], [0, 1], [1, 0]], colorId: 2, weight: 4 },
    { id: 'CORNER_3_TR', name: 'Corner 3 Top-Right', cells: [[0, 0], [0, 1], [1, 1]], colorId: 2, weight: 4 },
    { id: 'CORNER_3_BL', name: 'Corner 3 Bottom-Left', cells: [[0, 0], [1, 0], [1, 1]], colorId: 2, weight: 4 },
    { id: 'CORNER_3_BR', name: 'Corner 3 Bottom-Right', cells: [[0, 1], [1, 0], [1, 1]], colorId: 2, weight: 4 },
    { id: 'L4_0', name: 'L4 0deg', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], colorId: 3, weight: 3 },
    { id: 'L4_90', name: 'L4 90deg', cells: [[0, 0], [0, 1], [0, 2], [1, 0]], colorId: 3, weight: 3 },
    { id: 'L4_180', name: 'L4 180deg', cells: [[0, 0], [0, 1], [1, 1], [2, 1]], colorId: 3, weight: 3 },
    { id: 'L4_270', name: 'L4 270deg', cells: [[0, 2], [1, 0], [1, 1], [1, 2]], colorId: 3, weight: 3 },
    { id: 'J4_0', name: 'J4 0deg', cells: [[0, 1], [1, 1], [2, 0], [2, 1]], colorId: 3, weight: 3 },
    { id: 'J4_90', name: 'J4 90deg', cells: [[0, 0], [1, 0], [1, 1], [1, 2]], colorId: 3, weight: 3 },
    { id: 'J4_180', name: 'J4 180deg', cells: [[0, 0], [0, 1], [1, 0], [2, 0]], colorId: 3, weight: 3 },
    { id: 'J4_270', name: 'J4 270deg', cells: [[0, 0], [0, 1], [0, 2], [1, 2]], colorId: 3, weight: 3 },
    { id: 'CORNER_5_TL', name: 'Corner 5 Top-Left', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], colorId: 3, weight: 2 },
    { id: 'CORNER_5_TR', name: 'Corner 5 Top-Right', cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], colorId: 3, weight: 2 },
    { id: 'CORNER_5_BL', name: 'Corner 5 Bottom-Left', cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], colorId: 3, weight: 2 },
    { id: 'CORNER_5_BR', name: 'Corner 5 Bottom-Right', cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]], colorId: 3, weight: 2 },
    { id: 'T_UP', name: 'T Up', cells: [[0, 1], [1, 0], [1, 1], [1, 2]], colorId: 5, weight: 3 },
    { id: 'T_RIGHT', name: 'T Right', cells: [[0, 0], [1, 0], [1, 1], [2, 0]], colorId: 5, weight: 3 },
    { id: 'T_DOWN', name: 'T Down', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], colorId: 5, weight: 3 },
    { id: 'T_LEFT', name: 'T Left', cells: [[0, 1], [1, 0], [1, 1], [2, 1]], colorId: 5, weight: 3 },
    { id: 'S_H', name: 'S Horizontal', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], colorId: 4, weight: 3 },
    { id: 'S_V', name: 'S Vertical', cells: [[0, 0], [1, 0], [1, 1], [2, 1]], colorId: 4, weight: 3 },
    { id: 'Z_H', name: 'Z Horizontal', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], colorId: 4, weight: 3 },
    { id: 'Z_V', name: 'Z Vertical', cells: [[0, 1], [1, 0], [1, 1], [2, 0]], colorId: 4, weight: 3 }
  ];

  function createEmptyBoard() {
    var board = [];
    for (var r = 0; r < BOARD_SIZE; r++) {
      var row = [];
      for (var c = 0; c < BOARD_SIZE; c++) {
        row.push(0);
      }
      board.push(row);
    }
    return board;
  }

  function cloneBoard(board) {
    var copy = [];
    for (var r = 0; r < board.length; r++) {
      copy.push(board[r].slice());
    }
    return copy;
  }

  function clonePiece(piece) {
    return {
      id: piece.id,
      name: piece.name,
      cells: piece.cells.map(function (cell) {
        return [cell[0], cell[1]];
      }),
      colorId: piece.colorId,
      weight: piece.weight
    };
  }

  function getPieceBounds(piece) {
    if (!piece || !Array.isArray(piece.cells) || piece.cells.length === 0) {
      return { rows: 0, cols: 0 };
    }
    var maxRow = 0;
    var maxCol = 0;
    for (var i = 0; i < piece.cells.length; i++) {
      var dr = piece.cells[i][0];
      var dc = piece.cells[i][1];
      if (dr > maxRow) maxRow = dr;
      if (dc > maxCol) maxCol = dc;
    }
    return { rows: maxRow + 1, cols: maxCol + 1 };
  }

  function canPlacePiece(board, piece, row, col) {
    if (!Array.isArray(board) || board.length !== BOARD_SIZE) {
      return false;
    }
    if (!piece || !Array.isArray(piece.cells) || piece.cells.length === 0) {
      return false;
    }
    if (!Number.isInteger(row) || !Number.isInteger(col)) {
      return false;
    }
    for (var i = 0; i < piece.cells.length; i++) {
      var targetRow = row + piece.cells[i][0];
      var targetCol = col + piece.cells[i][1];
      if (
        targetRow < 0 ||
        targetRow >= BOARD_SIZE ||
        targetCol < 0 ||
        targetCol >= BOARD_SIZE
      ) {
        return false;
      }
      if (!Array.isArray(board[targetRow]) || board[targetRow][targetCol] !== 0) {
        return false;
      }
    }
    return true;
  }

  function placePiece(board, piece, row, col) {
    if (!canPlacePiece(board, piece, row, col)) {
      throw new Error('Cannot place piece at (' + row + ', ' + col + ').');
    }
    var nextBoard = cloneBoard(board);
    for (var i = 0; i < piece.cells.length; i++) {
      var targetRow = row + piece.cells[i][0];
      var targetCol = col + piece.cells[i][1];
      nextBoard[targetRow][targetCol] = piece.colorId;
    }
    return nextBoard;
  }

  function findCompletedLines(board) {
    var rows = [];
    var cols = [];

    for (var r = 0; r < BOARD_SIZE; r++) {
      var rowFull = true;
      for (var c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c] === 0) {
          rowFull = false;
          break;
        }
      }
      if (rowFull) {
        rows.push(r);
      }
    }

    for (var colIndex = 0; colIndex < BOARD_SIZE; colIndex++) {
      var colFull = true;
      for (var rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex++) {
        if (board[rowIndex][colIndex] === 0) {
          colFull = false;
          break;
        }
      }
      if (colFull) {
        cols.push(colIndex);
      }
    }

    return { rows: rows, cols: cols };
  }

  function clearLines(board, completedLines) {
    var nextBoard = cloneBoard(board);
    var rows = (completedLines && Array.isArray(completedLines.rows)) ? completedLines.rows : [];
    var cols = (completedLines && Array.isArray(completedLines.cols)) ? completedLines.cols : [];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      for (var c = 0; c < BOARD_SIZE; c++) {
        nextBoard[r][c] = 0;
      }
    }

    for (var j = 0; j < cols.length; j++) {
      var colIndex = cols[j];
      for (var rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex++) {
        nextBoard[rowIndex][colIndex] = 0;
      }
    }

    return {
      board: nextBoard,
      clearedLines: rows.length + cols.length
    };
  }

  function calculateMoveScore(pieceCellCount, clearedLines, currentCombo) {
    var placementScore = pieceCellCount * 1;
    var clearScore = 0;
    var nextCombo = 0;
    var comboBonus = 0;

    if (clearedLines >= 1) {
      clearScore = clearedLines * 100 + (clearedLines - 1) * 50;
      nextCombo = currentCombo + 1;
      comboBonus = nextCombo >= 2 ? 50 * (nextCombo - 1) : 0;
    }

    return {
      placementScore: placementScore,
      clearScore: clearScore,
      comboBonus: comboBonus,
      turnScore: placementScore + clearScore + comboBonus,
      nextCombo: nextCombo
    };
  }

  function hasAnyValidPlacement(board, piece) {
    if (!piece) {
      return false;
    }
    for (var r = 0; r < BOARD_SIZE; r++) {
      for (var c = 0; c < BOARD_SIZE; c++) {
        if (canPlacePiece(board, piece, r, c)) {
          return true;
        }
      }
    }
    return false;
  }

  function isGameOver(board, tray) {
    if (!Array.isArray(tray)) {
      return true;
    }
    for (var i = 0; i < tray.length; i++) {
      var piece = tray[i];
      if (piece !== null && hasAnyValidPlacement(board, piece)) {
        return false;
      }
    }
    return true;
  }

  function pickWeightedPiece(candidates, rng) {
    var totalWeight = 0;
    for (var i = 0; i < candidates.length; i++) {
      totalWeight += candidates[i].weight;
    }
    var roll = rng() * totalWeight;
    var cumulative = 0;
    for (var j = 0; j < candidates.length; j++) {
      cumulative += candidates[j].weight;
      if (roll < cumulative) {
        return clonePiece(candidates[j]);
      }
    }
    return clonePiece(candidates[candidates.length - 1]);
  }

  function generateTray(board, rng) {
    var randomFn = typeof rng === 'function' ? rng : Math.random;
    var placeable = PIECE_CATALOG.filter(function (piece) {
      return hasAnyValidPlacement(board, piece);
    });

    var tray = [];
    if (placeable.length > 0) {
      var guaranteedIndex = Math.min(TRAY_SIZE - 1, Math.floor(randomFn() * TRAY_SIZE));
      for (var i = 0; i < TRAY_SIZE; i++) {
        if (i === guaranteedIndex) {
          tray.push(pickWeightedPiece(placeable, randomFn));
        } else {
          tray.push(pickWeightedPiece(PIECE_CATALOG, randomFn));
        }
      }
      return tray;
    }

    for (var j = 0; j < TRAY_SIZE; j++) {
      tray.push(pickWeightedPiece(PIECE_CATALOG, randomFn));
    }
    return tray;
  }

  function createInitialState(rng) {
    var emptyBoard = createEmptyBoard();
    return {
      board: emptyBoard,
      tray: generateTray(emptyBoard, rng),
      score: 0,
      combo: 0,
      gameOver: false,
      submissionStatus: 'idle'
    };
  }

  function applyMove(state, trayIndex, row, col, rng) {
    if (!state || !Array.isArray(state.tray)) {
      throw new Error('Invalid game state.');
    }
    if (!Number.isInteger(trayIndex) || trayIndex < 0 || trayIndex >= state.tray.length) {
      throw new Error('Invalid tray index: ' + trayIndex);
    }
    var piece = state.tray[trayIndex];
    if (!piece) {
      throw new Error('Tray slot ' + trayIndex + ' is empty.');
    }

    var placedBoard = placePiece(state.board, piece, row, col);
    var completedLines = findCompletedLines(placedBoard);
    var clearedResult = clearLines(placedBoard, completedLines);
    var scoreResult = calculateMoveScore(
      piece.cells.length,
      clearedResult.clearedLines,
      state.combo
    );

    var nextTray = state.tray.slice();
    nextTray[trayIndex] = null;
    var allUsed = nextTray.every(function (slot) {
      return slot === null;
    });
    if (allUsed) {
      nextTray = generateTray(clearedResult.board, rng);
    }

    var gameOver = isGameOver(clearedResult.board, nextTray);
    var nextScore = state.score + scoreResult.turnScore;

    return {
      board: clearedResult.board,
      tray: nextTray,
      score: nextScore,
      combo: scoreResult.nextCombo,
      gameOver: gameOver,
      lastTurn: {
        placementScore: scoreResult.placementScore,
        clearScore: scoreResult.clearScore,
        comboBonus: scoreResult.comboBonus,
        turnScore: scoreResult.turnScore,
        nextCombo: scoreResult.nextCombo,
        clearedLines: clearedResult.clearedLines,
        clearedRows: completedLines.rows,
        clearedCols: completedLines.cols
      }
    };
  }

  function validateSubmissionInput(input, scoreMax) {
    var limit = typeof scoreMax === 'number' ? scoreMax : SCORE_MAX;
    var errors = [];

    var rawName = input && typeof input.name === 'string' ? input.name : '';
    var normalizedName = rawName.trim();
    var hasControlChars = /[\u0000-\u001F\u007F]/.test(normalizedName);

    if (
      !input ||
      typeof input.name !== 'string' ||
      normalizedName.length < 1 ||
      normalizedName.length > MAX_NAME_LENGTH ||
      hasControlChars
    ) {
      errors.push('INVALID_NAME');
    }

    var score = input ? input.score : undefined;
    if (
      typeof score !== 'number' ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > limit
    ) {
      errors.push('INVALID_SCORE');
    }

    return {
      valid: errors.length === 0,
      normalizedName: normalizedName,
      score: score,
      errors: errors
    };
  }

  var api = {
    BOARD_SIZE: BOARD_SIZE,
    SCORE_MAX: SCORE_MAX,
    TRAY_SIZE: TRAY_SIZE,
    MAX_NAME_LENGTH: MAX_NAME_LENGTH,
    PIECE_CATALOG: PIECE_CATALOG,
    createEmptyBoard: createEmptyBoard,
    cloneBoard: cloneBoard,
    getPieceBounds: getPieceBounds,
    canPlacePiece: canPlacePiece,
    placePiece: placePiece,
    findCompletedLines: findCompletedLines,
    clearLines: clearLines,
    calculateMoveScore: calculateMoveScore,
    hasAnyValidPlacement: hasAnyValidPlacement,
    isGameOver: isGameOver,
    generateTray: generateTray,
    createInitialState: createInitialState,
    applyMove: applyMove,
    validateSubmissionInput: validateSubmissionInput
  };

  root.KakuTileLogic = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
