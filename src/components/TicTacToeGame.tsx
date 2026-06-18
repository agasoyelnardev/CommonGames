import React, { useEffect } from 'react';
import { Translations } from '../locales';
import { triggerSound } from '../utils/audio';

interface TicTacToeGameProps {
  translations: Translations;
  gameState: {
    board: (string | null)[];
    turn: 'X' | 'O';
    winner: string | null;
    isDraw: boolean;
  };
  onGameStateChange: (newState: any) => void;
  mySide: 'player1' | 'player2' | 'spectator' | null;
  isAiOpponent: boolean;
}

export default function TicTacToeGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
}: TicTacToeGameProps) {
  const { board, turn, winner, isDraw } = gameState;

  // Track winner sounds so we only play once
  useEffect(() => {
    if (winner) {
      if ((mySide === 'player2' && winner === 'O') || (mySide !== 'player2' && winner === 'X') || !mySide) {
        triggerSound('win');
      } else {
        triggerSound('lose');
      }
    } else if (isDraw) {
      triggerSound('block');
    }
  }, [winner, isDraw]);

  // X is player1 (you), O is player2 (computer/other player)
  const isMyTurn = !mySide || mySide === 'spectator'
    ? false
    : (isAiOpponent
        ? (turn === 'X')
        : true // local Pass & Play allows anyone to tap
      );

  const checkWinner = (b: (string | null)[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
      [0, 4, 8], [2, 4, 6],             // diagonals
    ];
    for (const [a, c, d] of lines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) {
        return b[a];
      }
    }
    return null;
  };

  const checkDraw = (b: (string | null)[]) => {
    return b.every((cell) => cell !== null);
  };

  const makeMove = (index: number) => {
    if (board[index] || winner || isDraw) return;
    if (!isMyTurn) return;

    triggerSound('tap');

    const nextBoard = [...board];
    nextBoard[index] = turn;

    const nextWinner = checkWinner(nextBoard);
    const nextDraw = !nextWinner && checkDraw(nextBoard);
    const nextTurn = turn === 'X' ? 'O' : 'X';

    onGameStateChange({
      board: nextBoard,
      turn: nextTurn,
      winner: nextWinner,
      isDraw: nextDraw,
    });
  };

  // Trigger computer/AI opponent move if enabled and turn is 'O'
  useEffect(() => {
    if (isAiOpponent && turn === 'O' && !winner && !isDraw) {
      const timer = setTimeout(() => {
        const availableIdx = board
          .map((cell, idx) => (cell === null ? idx : null))
          .filter((idx) => idx !== null) as number[];

        if (availableIdx.length > 0) {
          const bestCell = findSmartMove(board, 'O') ?? findSmartMove(board, 'X') ?? availableIdx[Math.floor(Math.random() * availableIdx.length)];
          
          triggerSound('slide');
          
          const nextBoard = [...board];
          nextBoard[bestCell] = 'O';

          const nextWinner = checkWinner(nextBoard);
          const nextDraw = !nextWinner && checkDraw(nextBoard);
          const nextTurn = 'X';

          onGameStateChange({
            board: nextBoard,
            turn: nextTurn,
            winner: nextWinner,
            isDraw: nextDraw,
          });
        }
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [turn, isAiOpponent, winner, isDraw]);

  const findSmartMove = (currentBoard: (string | null)[], player: 'X' | 'O'): number | null => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
      [0, 4, 8], [2, 4, 6],             // diagonals
    ];
    for (const [a, c, d] of lines) {
      const cells = [currentBoard[a], currentBoard[c], currentBoard[d]];
      const count = cells.filter((val) => val === player).length;
      const empty = cells.filter((val) => val === null).length;
      if (count === 2 && empty === 1) {
        if (currentBoard[a] === null) return a;
        if (currentBoard[c] === null) return c;
        if (currentBoard[d] === null) return d;
      }
    }
    return null;
  };

  const resetMatch = () => {
    onGameStateChange({
      board: Array(9).fill(null),
      turn: 'X',
      winner: null,
      isDraw: false,
    });
  };

  return (
    <div className="flex flex-col items-center p-2 w-full max-w-sm mx-auto justify-between flex-1 h-full min-h-[280px] gap-1.5 select-none font-sans animate-fade-in">
      {/* Header Info */}
      <div className="text-center w-full mb-1">
        <h3 className="text-xs font-black text-indigo-400 tracking-widest uppercase mb-0.5">
          {translations.games.tictactoe}
        </h3>
        <p className="text-[10px] text-white/50">
          {winner ? (
            <span className="text-emerald-400 font-extrabold uppercase animate-pulse">
              {translations.winner}: {winner} ({translations.gameOver})
            </span>
          ) : isDraw ? (
            <span className="text-amber-400 font-extrabold uppercase animate-pulse">
              {translations.gameOver} - DRAW
            </span>
          ) : (
            <span>
              {translations.turn}: <strong className="text-indigo-400">{turn === 'X' ? '❌ X' : '⭕ O'}</strong>
              {mySide && ` (You: ${mySide === 'player1' ? 'X' : 'O'})`}
            </span>
          )}
        </p>
      </div>

      {/* Grid Board */}
      <div className="grid grid-cols-3 gap-2 bg-black border-4 border-[#15151a] p-3 rounded-2xl shadow-2xl w-full aspect-square max-w-[280px]">
        {board.map((cell, idx) => {
          return (
            <button
              id={`tictactoe-cell-${idx}`}
              key={idx}
              onClick={() => makeMove(idx)}
              disabled={cell !== null || !!winner || isDraw}
              className={`aspect-square flex items-center justify-center rounded-xl bg-[#121216] hover:bg-[#1a1a24] text-3xl font-black transition-all duration-150 duration-150 border border-white/5 active:scale-95 ${
                cell === 'X'
                  ? 'text-rose-500 shadow-[inset_0_0_12px_rgba(244,63,94,0.15)]'
                  : cell === 'O'
                  ? 'text-indigo-400 shadow-[inset_0_0_12px_rgba(129,140,248,0.15)]'
                  : 'text-transparent'
              }`}
            >
              {cell === 'X' ? 'X' : cell === 'O' ? 'O' : ''}
            </button>
          );
        })}
      </div>

      {/* Reset button controls */}
      <div className="flex gap-2.5 mt-4">
        <button
          id="btn-tictactoe-restart"
          onClick={resetMatch}
          className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[10px] uppercase tracking-wider rounded-xl transition-all duration-150 active:scale-95 shadow-md flex items-center gap-1.5 border border-indigo-500/20"
        >
          🔄 {translations.resetGame}
        </button>
      </div>
    </div>
  );
}
