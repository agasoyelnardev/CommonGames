import React, { useState, useEffect } from 'react';
import { Translations } from '../locales';
import { triggerSound } from '../utils/audio';

interface ChessGameProps {
  translations: Translations;
  gameState: any; // Chess game state: { board, turn, winner, history }
  onGameStateChange: (newState: any) => void;
  mySide: 'white' | 'black' | 'spectator' | null;
  isAiOpponent: boolean;
  isOnline: boolean;
}

const CHESS_UNICODE: Record<string, string> = {
  'white_king': '♔', 'white_queen': '♕', 'white_rook': '♖', 'white_bishop': '♗', 'white_knight': '♘', 'white_pawn': '♙',
  'black_king': '♚', 'black_queen': '♛', 'black_rook': '♜', 'black_bishop': '♝', 'black_knight': '♞', 'black_pawn': '♟',
};

function getInitialChessBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));
  const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRow[col], color: 'black' };
    board[1][col] = { type: 'pawn', color: 'black' };
    board[6][col] = { type: 'pawn', color: 'white' };
    board[7][col] = { type: backRow[col], color: 'white' };
  }
  return board;
}

export default function ChessGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
  isOnline,
}: ChessGameProps) {
  const { board, turn, winner } = gameState;
  const [selectedPiece, setSelectedPiece] = useState<{ r: number; c: number } | null>(null);
  const [validMoves, setValidMoves] = useState<{ r: number; c: number }[]>([]);

  // Calculate standard valid moves for a piece
  const getMoves = (r: number, c: number, localBoard: any[][]): { r: number; c: number }[] => {
    const piece = localBoard[r][c];
    if (!piece) return [];
    const moves: { r: number; c: number }[] = [];
    const color = piece.color;
    const opponentColor = color === 'white' ? 'black' : 'white';

    // Pawns
    if (piece.type === 'pawn') {
      const dir = color === 'white' ? -1 : 1;
      const startRow = color === 'white' ? 6 : 1;
      // forward 1
      if (r + dir >= 0 && r + dir < 8 && !localBoard[r + dir][c]) {
        moves.push({ r: r + dir, c });
        // forward 2
        if (r === startRow && !localBoard[r + dir * 2][c]) {
          moves.push({ r: r + dir * 2, c });
        }
      }
      // captures diagonal
      [-1, 1].forEach((dc) => {
        const nc = c + dc;
        if (nc >= 0 && nc < 8 && r + dir >= 0 && r + dir < 8) {
          const dest = localBoard[r + dir][nc];
          if (dest && dest.color === opponentColor) {
            moves.push({ r: r + dir, c: nc });
          }
        }
      });
    }

    // Knights
    if (piece.type === 'knight') {
      const jumps = [
        { dr: -2, dc: -1 }, { dr: -2, dc: 1 },
        { dr: -1, dc: -2 }, { dr: -1, dc: 2 },
        { dr: 1, dc: -2 }, { dr: 1, dc: 2 },
        { dr: 2, dc: -1 }, { dr: 2, dc: 1 }
      ];
      jumps.forEach(({ dr, dc }) => {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const dest = localBoard[nr][nc];
          if (!dest || dest.color === opponentColor) {
            moves.push({ r: nr, c: nc });
          }
        }
      });
    }

    // Rooks / Queens (straight directions)
    if (piece.type === 'rook' || piece.type === 'queen') {
      const dirs = [{ dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 }];
      dirs.forEach(({ dr, dc }) => {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const dest = localBoard[nr][nc];
          if (!dest) {
            moves.push({ r: nr, c: nc });
          } else {
            if (dest.color === opponentColor) {
              moves.push({ r: nr, c: nc });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      });
    }

    // Bishops / Queens (diagonal directions)
    if (piece.type === 'bishop' || piece.type === 'queen') {
      const dirs = [{ dr: -1, dc: -1 }, { dr: -1, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 1 }];
      dirs.forEach(({ dr, dc }) => {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const dest = localBoard[nr][nc];
          if (!dest) {
            moves.push({ r: nr, c: nc });
          } else {
            if (dest.color === opponentColor) {
              moves.push({ r: nr, c: nc });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      });
    }

    // King
    if (piece.type === 'king') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const dest = localBoard[nr][nc];
            if (!dest || dest.color === opponentColor) {
              moves.push({ r: nr, c: nc });
            }
          }
        }
      }
    }

    return moves;
  };

  const selectSquare = (r: number, c: number) => {
    if (winner) return;

    // Check if it's the player's turn in online/offline mode
    const mustRestrict = isOnline || isAiOpponent;
    if (mustRestrict && mySide && mySide !== 'spectator' && mySide !== turn) return;

    const currentPiece = board[r][c];

    // Check if clicking a valid destination move
    const isValidDest = validMoves.some(m => m.r === r && m.c === c);
    if (isValidDest && selectedPiece) {
      executeChessMove(selectedPiece.r, selectedPiece.c, r, c);
      return;
    }

    // Try selecting own colored piece
    if (currentPiece && currentPiece.color === turn) {
      triggerSound('tap');
      setSelectedPiece({ r, c });
      setValidMoves(getMoves(r, c, board));
    } else {
      setSelectedPiece(null);
      setValidMoves([]);
    }
  };

  const executeChessMove = (fromR: number, fromC: number, toR: number, toC: number) => {
    triggerSound('slide');
    const nextBoard = board.map((rowArr: any[]) => [...rowArr]);
    const piece = nextBoard[fromR][fromC];

    // Move piece
    nextBoard[toR][toC] = piece;
    nextBoard[fromR][fromC] = null;

    // Pawn Promotion (auto promote to Queen)
    if (piece.type === 'pawn' && (toR === 0 || toR === 7)) {
      nextBoard[toR][toC] = { type: 'queen', color: piece.color };
    }

    const nextTurn = turn === 'white' ? 'black' : 'white';

    // Simple Check win condition (if King captured)
    let bKingExists = false;
    let wKingExists = false;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const item = nextBoard[row][col];
        if (item && item.type === 'king') {
          if (item.color === 'white') wKingExists = true;
          if (item.color === 'black') bKingExists = true;
        }
      }
    }

    let nextWinner = null;
    if (!wKingExists) nextWinner = 'black';
    if (!bKingExists) nextWinner = 'white';

    if (nextWinner) {
      triggerSound('win');
    }

    setSelectedPiece(null);
    setValidMoves([]);

    onGameStateChange({
      ...gameState,
      board: nextBoard,
      turn: nextTurn,
      winner: nextWinner,
    });
  };

  // Run AI move if AI is enabled and it is black's turn
  useEffect(() => {
    if (isAiOpponent && turn === 'black' && !winner) {
      const timer = setTimeout(() => {
        executeAiChessMove();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [turn, isAiOpponent, winner]);

  const executeAiChessMove = () => {
    // Collect all valid moves for black
    const allMoves: { from: { r: number; c: number }; to: { r: number; c: number } }[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.color === 'black') {
          const possible = getMoves(r, c, board);
          possible.forEach(to => {
            allMoves.push({ from: { r, c }, to });
          });
        }
      }
    }

    if (allMoves.length > 0) {
      // Prioritize captures!
      const captures = allMoves.filter(m => board[m.to.r][m.to.c] !== null);
      const moveToExecute = captures.length > 0
        ? captures[Math.floor(Math.random() * captures.length)]
        : allMoves[Math.floor(Math.random() * allMoves.length)];

      executeChessMove(moveToExecute.from.r, moveToExecute.from.c, moveToExecute.to.r, moveToExecute.to.c);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-1 w-full max-w-md mx-auto animate-fade-in">
      {/* Game Header */}
      <div className="mb-1.5 text-center">
        <h3 className="text-xs font-black text-indigo-400 tracking-widest uppercase mb-0.5">
          {translations.games.chess}
        </h3>
        <p className="text-[10px] text-white/60">
          {winner ? (
            <span className="text-emerald-400 font-extrabold uppercase">
              {translations.winner}: {winner === 'white' ? 'White' : 'Black'} ({translations.gameOver})
            </span>
          ) : (
            <span className="font-mono">
              {translations.turn}: <strong className="text-indigo-400">{turn === 'white' ? 'White ♔' : 'Black ♚'}</strong>
              {mySide && ` (You: ${mySide})`}
            </span>
          )}
        </p>
      </div>

      {/* Grid container */}
      <div id="chess-board" className="grid grid-cols-8 gap-0 border-4 border-[#1a1a1f] rounded-2xl overflow-hidden bg-black shadow-2xl w-full aspect-square relative touch-none select-none">
        {board.map((rowArr: any[], rIndex: number) => {
          return rowArr.map((cell: any, cIndex: number) => {
            const isDark = (rIndex + cIndex) % 2 === 1;
            const isSelected = selectedPiece?.r === rIndex && selectedPiece?.c === cIndex;
            const isValidDestination = validMoves.some(m => m.r === rIndex && m.c === cIndex);

            return (
              <button
                id={`chess-sq-${rIndex}-${cIndex}`}
                key={`${rIndex}-${cIndex}`}
                onClick={() => selectSquare(rIndex, cIndex)}
                className={`relative flex items-center justify-center aspect-square transition-colors duration-150 focus:outline-none touch-none select-none overflow-hidden ${
                  isDark ? 'bg-[#15151a] hover:bg-zinc-800' : 'bg-[#212129] hover:bg-zinc-800'
                } ${isSelected ? 'ring-4 ring-indigo-500/80 z-10 bg-indigo-500/10' : ''}`}
                style={{ contentVisibility: 'auto' }}
              >
                {/* Chess piece */}
                {cell && (
                  <span
                    className={`absolute inset-0 flex items-center justify-center text-[7.5vw] xs:text-[6.5vw] sm:text-[32px] md:text-4xl lg:text-5xl font-semibold select-none leading-none transform transition-transform duration-200 active:scale-90 pointer-events-none ${
                      cell.color === 'white' ? 'text-white drop-shadow-[0_2px_4px_rgba(99,102,241,0.6)]' : 'text-zinc-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]'
                    }`}
                  >
                    {CHESS_UNICODE[`${cell.color}_${cell.type}`] || ''}
                  </span>
                )}

                {/* Grid move hints */}
                {isValidDestination && (
                  <div className={`absolute w-3 h-3 rounded-full pointer-events-none ${cell ? 'bg-red-500 animate-ping' : 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]'}`} />
                )}
              </button>
            );
          });
        })}
      </div>

      {/* Controls */}
      <div className="flex justify-between items-center w-full mt-4">
        <button
          id="btn-reset-chess"
          onClick={() => onGameStateChange({ board: getInitialChessBoard(), turn: 'white', winner: null, history: [] })}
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
