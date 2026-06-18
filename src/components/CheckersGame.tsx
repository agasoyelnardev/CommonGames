import React, { useState, useEffect } from 'react';
import { Translations } from '../locales';
import { triggerSound } from '../utils/audio';

interface CheckersGameProps {
  translations: Translations;
  gameState: any; // State: { board, turn, winner }
  onGameStateChange: (newState: any) => void;
  mySide: 'player1' | 'player2' | 'spectator' | null;
  isAiOpponent: boolean;
  isOnline: boolean;
}

export default function CheckersGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
  isOnline,
}: CheckersGameProps) {
  const { board, turn, winner } = gameState; // turn: 'red' | 'black'
  const [selectedPiece, setSelectedPiece] = useState<{ r: number; c: number } | null>(null);
  const [validMoves, setValidMoves] = useState<{ r: number; c: number; jumpOver?: { r: number; c: number } }[]>([]);

  // Get valid moves for a selected piece
  const getMoves = (r: number, c: number, localBoard: any[][]): { r: number; c: number; jumpOver?: { r: number; c: number } }[] => {
    const piece = localBoard[r][c];
    if (!piece || piece.color !== turn) return [];
    
    const moves: { r: number; c: number; jumpOver?: { r: number; c: number } }[] = [];
    const color = piece.color;
    const opponentColor = color === 'red' ? 'black' : 'red';

    // Directions
    const diagonalDirs = [
      { dr: -1, dc: -1 }, { dr: -1, dc: 1 }, // Moving UP (for red or kings)
      { dr: 1, dc: -1 },  { dr: 1, dc: 1 },  // Moving DOWN (for black or kings)
    ];

    diagonalDirs.forEach(({ dr, dc }) => {
      // Standard checker direction restriction unless it is King
      if (!piece.isKing) {
        if (color === 'red' && dr > 0) return; // red cannot move down
        if (color === 'black' && dr < 0) return; // black cannot move up
      }

      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const dest = localBoard[nr][nc];
        if (!dest) {
          // Slide move
          moves.push({ r: nr, c: nc });
        } else if (dest.color === opponentColor) {
          // Check for jumping over
          const jr = nr + dr;
          const jc = nc + dc;
          if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !localBoard[jr][jc]) {
            moves.push({ r: jr, c: jc, jumpOver: { r: nr, c: nc } });
          }
        }
      }
    });

    return moves;
  };

  const selectSquare = (r: number, c: number) => {
    if (winner) return;

    // Online turn guard
    const mustRestrict = isOnline || isAiOpponent;
    const requiredTurn = turn === 'red' ? 'player1' : 'player2';
    if (mustRestrict && mySide && mySide !== 'spectator' && mySide !== requiredTurn) return;

    const currentPiece = board[r][c];

    // Try executing move
    const act = validMoves.find(m => m.r === r && m.c === c);
    if (act && selectedPiece) {
      executeCheckersMove(selectedPiece.r, selectedPiece.c, r, c, act.jumpOver);
      return;
    }

    if (currentPiece && currentPiece.color === turn) {
      triggerSound('tap');
      setSelectedPiece({ r, c });
      setValidMoves(getMoves(r, c, board));
    } else {
      setSelectedPiece(null);
      setValidMoves([]);
    }
  };

  const executeCheckersMove = (fromR: number, fromC: number, toR: number, toC: number, jumpOver?: { r: number; c: number }) => {
    triggerSound('slide');
    const nextBoard = board.map((rowArr: any[]) => [...rowArr]);
    let piece = { ...nextBoard[fromR][fromC] };

    // Set destination
    nextBoard[toR][toC] = piece;
    nextBoard[fromR][fromC] = null;

    // Kill captured checkers
    if (jumpOver) {
      nextBoard[jumpOver.r][jumpOver.c] = null;
    }

    // King promotion
    if (piece.color === 'red' && toR === 0) {
      piece.isKing = true;
    }
    if (piece.color === 'black' && toR === 7) {
      piece.isKing = true;
    }

    // Check Win/Remaining Checkers condition
    let redCount = 0;
    let blackCount = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const item = nextBoard[r][c];
        if (item) {
          if (item.color === 'red') redCount++;
          if (item.color === 'black') blackCount++;
        }
      }
    }

    let nextWinner = null;
    if (redCount === 0) nextWinner = 'black';
    if (blackCount === 0) nextWinner = 'red';

    if (nextWinner) {
      triggerSound('win');
    }

    const nextTurn = turn === 'red' ? 'black' : 'red';
    setSelectedPiece(null);
    setValidMoves([]);

    onGameStateChange({
      ...gameState,
      board: nextBoard,
      turn: nextTurn,
      winner: nextWinner,
    });
  };

  // Checkers AI mechanism
  useEffect(() => {
    if (isAiOpponent && turn === 'black' && !winner) {
      const timer = setTimeout(() => {
        executeAiCheckersMove();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [turn, isAiOpponent, winner]);

  const executeAiCheckersMove = () => {
    const allMoves: { from: { r: number; c: number }; to: { r: number; c: number }; jumpOver?: { r: number; c: number } }[] = [];
    
    // Collect possible moves
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.color === 'black') {
          const possible = getMoves(r, c, board);
          possible.forEach(m => {
            allMoves.push({ from: { r, c }, to: { r: m.r, c: m.c }, jumpOver: m.jumpOver });
          });
        }
      }
    }

    if (allMoves.length > 0) {
      // Prioritize jump captures
      const jumps = allMoves.filter(m => m.jumpOver !== undefined);
      const moveToExecute = jumps.length > 0
        ? jumps[Math.floor(Math.random() * jumps.length)]
        : allMoves[Math.floor(Math.random() * allMoves.length)];

      executeCheckersMove(moveToExecute.from.r, moveToExecute.from.c, moveToExecute.to.r, moveToExecute.to.c, moveToExecute.jumpOver);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-1 w-full max-w-md mx-auto animate-fade-in">
      {/* Game status header */}
      <div className="mb-1.5 text-center">
        <h3 className="text-xs font-black text-indigo-400 tracking-widest uppercase mb-0.5">
          {translations.games.checkers}
        </h3>
        <p className="text-[10px] text-white/60">
          {winner ? (
            <span className="text-emerald-400 font-extrabold uppercase">
              {translations.winner}: {winner === 'red' ? 'Red' : 'Black'} ({translations.gameOver})
            </span>
          ) : (
            <span className="font-mono">
              {translations.turn}: <strong className="text-indigo-400">{turn === 'red' ? 'Red 🔴' : 'Black ⚫'}</strong>
              {mySide && ` (You: ${mySide === 'player1' ? 'Red' : 'Black'})`}
            </span>
          )}
        </p>
      </div>

      {/* Grid container */}
      <div id="checkers-board" className="grid grid-cols-8 gap-0 border-4 border-[#1a1a1f] rounded-2xl overflow-hidden bg-black shadow-2xl w-full aspect-square relative">
        {board.map((rowArr: any[], rIndex: number) => {
          return rowArr.map((cell: any, cIndex: number) => {
            const isPlayable = (rIndex + cIndex) % 2 === 1;
            const isSelected = selectedPiece?.r === rIndex && selectedPiece?.c === cIndex;
            const isValidDestination = validMoves.some(m => m.r === rIndex && m.c === cIndex);

            return (
              <button
                id={`checkers-sq-${rIndex}-${cIndex}`}
                key={`${rIndex}-${cIndex}`}
                onClick={() => isPlayable && selectSquare(rIndex, cIndex)}
                disabled={!isPlayable}
                className={`relative flex items-center justify-center aspect-square transition-all focus:outline-none ${
                  isPlayable ? 'bg-[#15151a] hover:bg-zinc-800' : 'bg-[#212129]'
                } ${isSelected ? 'ring-4 ring-indigo-500/80 z-10 bg-indigo-500/10' : ''}`}
              >
                {/* Checker Piece */}
                {cell && (
                  <div
                    className={`w-4/5 h-4/5 rounded-full flex items-center justify-center border-4 select-none shadow-md transform transition-transform duration-200 active:scale-90 ${
                      cell.color === 'red'
                        ? 'bg-indigo-600 border-indigo-800 shadow-[0_0_10px_rgba(99,102,241,0.5)]'
                        : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    {cell.isKing && (
                      <span className="text-amber-300 font-extrabold text-sm md:text-lg">👑</span>
                    )}
                  </div>
                )}

                {/* Grid move target indicators */}
                {isValidDestination && (
                  <div className="absolute w-3.5 h-3.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)] animate-pulse" />
                )}
              </button>
            );
          });
        })}
      </div>

      {/* Control row */}
      <div className="flex justify-between items-center w-full mt-4">
        <button
          id="btn-reset-checkers"
          onClick={() => onGameStateChange({ board: getInitialCheckersBoard(), turn: 'red', winner: null })}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/5 hover:border-white/10 text-[10px] font-black uppercase rounded-xl shadow transition duration-150 active:scale-95"
        >
          {translations.resetGame}
        </button>
        {mySide === 'spectator' && (
          <span className="text-indigo-400 text-[10px] tracking-wide italic font-bold">
            👁 {translations.spectatingMode}
          </span>
        )}
      </div>
    </div>
  );
}

function getInitialCheckersBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { type: 'checker', color: 'black', isKing: false };
      }
    }
  }
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { type: 'checker', color: 'red', isKing: false };
      }
    }
  }
  return board;
}
