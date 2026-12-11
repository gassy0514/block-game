'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../game-logic.js');
const config = require('../config.js');

test('UT-GL-01: createEmptyBoard returns an 8x8 grid filled with zeros', () => {
  const board = logic.createEmptyBoard();
  assert.equal(board.length, 8);
  for (let r = 0; r < 8; r++) {
    assert.equal(board[r].length, 8);
    for (let c = 0; c < 8; c++) {
      assert.equal(board[r][c], 0);
    }
  }
});

test('UT-GL-02: PIECE_CATALOG has 37 unique pieces and placement validation works', () => {
  assert.equal(logic.PIECE_CATALOG.length, 37);
  assert.equal(logic.SCORE_MAX, config.SCORE_MAX);

  const ids = new Set();
  const emptyBoard = logic.createEmptyBoard();

  for (const piece of logic.PIECE_CATALOG) {
    assert.equal(ids.has(piece.id), false, `Duplicate piece id: ${piece.id}`);
    ids.add(piece.id);
    assert.ok(piece.cells.length >= 1);
    assert.ok(piece.colorId >= 1 && piece.colorId <= 6);
    assert.ok(piece.weight > 0);
    assert.equal(logic.canPlacePiece(emptyBoard, piece, 0, 0), true);

    const bounds = logic.getPieceBounds(piece);
    const maxR = logic.BOARD_SIZE - bounds.rows;
    const maxC = logic.BOARD_SIZE - bounds.cols;
    assert.equal(logic.canPlacePiece(emptyBoard, piece, maxR, maxC), true);
    assert.equal(logic.canPlacePiece(emptyBoard, piece, maxR + 1, maxC), false);
    assert.equal(logic.canPlacePiece(emptyBoard, piece, maxR, maxC + 1), false);
    assert.equal(logic.canPlacePiece(emptyBoard, piece, -1, 0), false);
    assert.equal(logic.canPlacePiece(emptyBoard, piece, 0.5, 0), false);
  }

  const lineH = logic.PIECE_CATALOG.find((p) => p.id === 'LINE_1X3_H');
  const placed = logic.placePiece(emptyBoard, lineH, 2, 3);
  assert.equal(emptyBoard[2][3], 0);
  assert.equal(placed[2][3], lineH.colorId);
  assert.equal(placed[2][4], lineH.colorId);
  assert.equal(placed[2][5], lineH.colorId);
  assert.equal(logic.canPlacePiece(placed, lineH, 2, 4), false);

  assert.throws(() => {
    logic.placePiece(placed, lineH, 2, 4);
  });
});

test('UT-GL-03: findCompletedLines and clearLines handle single, multi, and cross clears', () => {
  const board1 = logic.createEmptyBoard();
  for (let c = 0; c < 8; c++) {
    board1[3][c] = 1;
  }
  const foundRow = logic.findCompletedLines(board1);
  assert.deepEqual(foundRow, { rows: [3], cols: [] });
  const clearedRow = logic.clearLines(board1, foundRow);
  assert.equal(clearedRow.clearedLines, 1);
  assert.deepEqual(clearedRow.board[3], [0, 0, 0, 0, 0, 0, 0, 0]);

  const board2 = logic.createEmptyBoard();
  for (let r = 0; r < 8; r++) {
    board2[r][5] = 2;
  }
  const foundCol = logic.findCompletedLines(board2);
  assert.deepEqual(foundCol, { rows: [], cols: [5] });
  const clearedCol = logic.clearLines(board2, foundCol);
  assert.equal(clearedCol.clearedLines, 1);
  for (let r = 0; r < 8; r++) {
    assert.equal(clearedCol.board[r][5], 0);
  }

  const boardCross = logic.createEmptyBoard();
  for (let i = 0; i < 8; i++) {
    boardCross[0][i] = 3;
    boardCross[7][i] = 3;
    boardCross[i][2] = 4;
  }
  boardCross[4][4] = 6;
  const foundCross = logic.findCompletedLines(boardCross);
  assert.deepEqual(foundCross, { rows: [0, 7], cols: [2] });
  const clearedCross = logic.clearLines(boardCross, foundCross);
  assert.equal(clearedCross.clearedLines, 3);
  assert.equal(clearedCross.board[0][2], 0);
  assert.equal(clearedCross.board[7][2], 0);
  assert.equal(clearedCross.board[4][2], 0);
  assert.equal(clearedCross.board[4][4], 6);
});

test('UT-GL-04: calculateMoveScore and applyMove compute placement, clear, combo, and refill', () => {
  const noClear = logic.calculateMoveScore(4, 0, 3);
  assert.deepEqual(noClear, {
    placementScore: 4,
    clearScore: 0,
    comboBonus: 0,
    turnScore: 4,
    nextCombo: 0
  });

  const firstClear = logic.calculateMoveScore(3, 1, 0);
  assert.deepEqual(firstClear, {
    placementScore: 3,
    clearScore: 100,
    comboBonus: 0,
    turnScore: 103,
    nextCombo: 1
  });

  const secondComboMulti = logic.calculateMoveScore(5, 2, 1);
  assert.deepEqual(secondComboMulti, {
    placementScore: 5,
    clearScore: 250,
    comboBonus: 50,
    turnScore: 305,
    nextCombo: 2
  });

  const thirdCombo = logic.calculateMoveScore(2, 3, 2);
  assert.deepEqual(thirdCombo, {
    placementScore: 2,
    clearScore: 400,
    comboBonus: 100,
    turnScore: 502,
    nextCombo: 3
  });

  const dot = logic.PIECE_CATALOG.find((p) => p.id === 'DOT_1X1');
  const board = logic.createEmptyBoard();
  for (let c = 0; c < 7; c++) {
    board[0][c] = 1;
    board[1][c] = 1;
  }

  let state = {
    board,
    tray: [dot, dot, dot],
    score: 0,
    combo: 0,
    gameOver: false,
    submissionStatus: 'idle'
  };

  state = logic.applyMove(state, 0, 0, 7);
  assert.equal(state.combo, 1);
  assert.equal(state.score, 101);
  assert.equal(state.tray[0], null);

  state = logic.applyMove(state, 1, 1, 7);
  assert.equal(state.combo, 2);
  assert.equal(state.score, 101 + 1 + 100 + 50);

  state = logic.applyMove(state, 2, 5, 5);
  assert.equal(state.combo, 0);
  assert.equal(state.score, 253);
  assert.equal(state.tray.length, 3);
  assert.ok(state.tray.every((p) => p !== null));
});

test('UT-GL-05: generateTray prioritizes at least one placeable piece when available', () => {
  const nearlyFull = logic.createEmptyBoard();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      nearlyFull[r][c] = 1;
    }
  }
  nearlyFull[4][4] = 0;

  let seed = 1;
  const deterministicRng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let trial = 0; trial < 100; trial++) {
    const tray = logic.generateTray(nearlyFull, deterministicRng);
    assert.equal(tray.length, 3);
    const anyPlaceable = tray.some((piece) => logic.hasAnyValidPlacement(nearlyFull, piece));
    assert.equal(anyPlaceable, true);
  }

  const completelyFull = logic.createEmptyBoard();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      completelyFull[r][c] = 2;
    }
  }
  const deadTray = logic.generateTray(completelyFull, deterministicRng);
  assert.equal(deadTray.length, 3);
  assert.equal(logic.isGameOver(completelyFull, deadTray), true);
});

test('UT-GL-06: isGameOver returns false if any remaining tray piece fits, true otherwise', () => {
  const board = logic.createEmptyBoard();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      board[r][c] = 1;
    }
  }
  board[0][0] = 0;
  board[0][1] = 0;

  const dot = logic.PIECE_CATALOG.find((p) => p.id === 'DOT_1X1');
  const rect3x3 = logic.PIECE_CATALOG.find((p) => p.id === 'RECT_3X3');

  assert.equal(logic.isGameOver(board, [null, rect3x3, dot]), false);
  assert.equal(logic.isGameOver(board, [null, rect3x3, null]), true);
  assert.equal(logic.isGameOver(board, [null, null, null]), true);
});

test('UT-GL-07: validateSubmissionInput enforces name and score bounds', () => {
  assert.equal(logic.validateSubmissionInput({ name: '', score: 100 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: '   ', score: 100 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: 'a'.repeat(21), score: 100 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: 'abc\ndef', score: 100 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: 'abc\u0007', score: 100 }).valid, false);

  const validSingle = logic.validateSubmissionInput({ name: '  A  ', score: 0 });
  assert.equal(validSingle.valid, true);
  assert.equal(validSingle.normalizedName, 'A');

  const validMax = logic.validateSubmissionInput({ name: 'あ'.repeat(20), score: 999999 });
  assert.equal(validMax.valid, true);

  const validHtmlLike = logic.validateSubmissionInput({ name: '<img src=x>', score: 500 });
  assert.equal(validHtmlLike.valid, true);
  assert.equal(validHtmlLike.normalizedName, '<img src=x>');

  assert.equal(logic.validateSubmissionInput({ name: 'Player', score: -1 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: 'Player', score: 1.5 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: 'Player', score: 1000000 }).valid, false);
  assert.equal(logic.validateSubmissionInput({ name: 'Player', score: Number.NaN }).valid, false);
});
