import React, { useState, useEffect } from 'react';
import { Translations } from '../locales';
import { triggerSound } from '../utils/audio';

interface BackgammonGameProps {
  translations: Translations;
  gameState: any; // { board: { points, bar, borneOff }, dice, hasRolled, turn, winner }
  onGameStateChange: (newState: any) => void;
  mySide: 'white' | 'black' | 'spectator' | null;
  isAiOpponent: boolean;
  isOnline: boolean;
}

export default function BackgammonGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
  isOnline,
}: BackgammonGameProps) {
  const { board, dice, hasRolled, turn, winner } = gameState;
  const { points, bar, borneOff } = board;

  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const [validPointMoves, setValidPointMoves] = useState<number[]>([]);

  const isMyTurn = isOnline || isAiOpponent
    ? (mySide && mySide !== 'spectator' && mySide === turn)
    : true;
  const isLocalBotTurn = isAiOpponent && turn === 'black';

  // Dice icon mappings
  const DICE_UNICODE: Record<number, string> = {
    1: '⚀', 2: '⚁', 3: '⚂', 4: '⚃', 5: '⚄', 6: '⚅'
  };

  // Roll dice
  const rollDice = () => {
    if (winner) return;
    if (hasRolled) return;
    if (!isMyTurn) return;

    triggerSound('dice_roll');

    // Roll 2 dice
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const rollerDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2]; // doubles get 4 moves

    onGameStateChange({
      ...gameState,
      dice: rollerDice,
      hasRolled: true,
    });
  };

  // Skip turn if no possible moves remain
  const passTurn = () => {
    if (winner) return;
    if (!hasRolled) return;
    if (!isMyTurn) return;

    triggerSound('tap');

    onGameStateChange({
      ...gameState,
      dice: [],
      hasRolled: false,
      turn: turn === 'white' ? 'black' : 'white',
    });
  };

  // Filter valid moves
  const getMoves = (ptsIndex: number, currentDice: number[], team: 'white' | 'black'): number[] => {
    if (currentDice.length === 0) return [];
    const moves: number[] = [];
    const dir = team === 'white' ? 1 : -1;

    // Standard points range
    const point = points[ptsIndex];
    if (point.count === 0 || point.color !== team) return [];

    // Distinct values in dice
    const uniqueDice = Array.from(new Set(currentDice));

    uniqueDice.forEach((dVal) => {
      const destIndex = ptsIndex + dVal * dir;
      
      // Moving inside board bounds (1 to 24)
      if (destIndex >= 1 && destIndex <= 24) {
        const destPoint = points[destIndex];
        // Valid if: destination is empty, belongs to self, or contains exactly 1 enemy (blot capture)
        if (destPoint.count === 0 || destPoint.color === team || destPoint.count === 1) {
          moves.push(destIndex);
        }
      } else {
        // Bearing off moves
        // Only valid if all checkers of this team are in the home board (White: 19-24, Black: 1-6)
        const isWhiteHome = ptsIndex >= 19 && ptsIndex <= 24 && team === 'white';
        const isBlackHome = ptsIndex >= 1 && ptsIndex <= 6 && team === 'black';

        if (isWhiteHome || isBlackHome) {
          let hasAllHome = true;
          for (let i = 1; i <= 24; i++) {
            const p = points[i];
            if (p.count > 0 && p.color === team) {
              if (team === 'white' && i < 19) hasAllHome = false;
              if (team === 'black' && i > 6) hasAllHome = false;
            }
          }
          if (hasAllHome) {
            moves.push(team === 'white' ? 25 : 0); // 25 represents white bearOff, 0 represents black bearOff
          }
        }
      }
    });

    return moves;
  };

  const handlePointClick = (index: number) => {
    if (winner) return;
    if (!hasRolled) return;
    if (!isMyTurn) return;

    // Check if clicked point is valid move target
    if (validPointMoves.includes(index) && selectedPointIndex !== null) {
      triggerSound('slide');
      executePointMove(selectedPointIndex, index);
      return;
    }

    const item = points[index];
    if (item && item.color === turn) {
      triggerSound('tap');
      setSelectedPointIndex(index);
      setValidPointMoves(getMoves(index, dice, turn));
    } else {
      setSelectedPointIndex(null);
      setValidPointMoves([]);
    }
  };

  // Bearing off point clicking triggers
  const executeBearOff = () => {
    if (selectedPointIndex === null) return;
    const targetBearOffIndex = turn === 'white' ? 25 : 0;
    if (validPointMoves.includes(targetBearOffIndex)) {
      executePointMove(selectedPointIndex, targetBearOffIndex);
    }
  };

  const executePointMove = (fromIndex: number, toIndex: number) => {
    const nextPoints = points.map((p: any) => ({ ...p }));
    const nextBar = { ...bar };
    const nextBorneOff = { ...borneOff };

    const team = turn;
    const opponent = team === 'white' ? 'black' : 'white';

    // Calculate move magnitude
    const diff = Math.abs(toIndex - fromIndex);
    
    // Find closest match or exact match in dice list
    const diceIndex = dice.indexOf(diff);
    let finalDiceIndex = diceIndex !== -1 ? diceIndex : 0;

    // Subtract checkers from source point
    nextPoints[fromIndex].count--;
    if (nextPoints[fromIndex].count === 0) {
      nextPoints[fromIndex].color = '';
    }

    // Process destination point
    if (toIndex === 25) {
      // White bear off
      nextBorneOff.white++;
    } else if (toIndex === 0) {
      // Black bear off
      nextBorneOff.black++;
    } else {
      const destPoint = nextPoints[toIndex];
      if (destPoint.count === 1 && destPoint.color === opponent) {
        // Blot hit! Move opponent to bar
        nextBar[opponent]++;
        destPoint.count = 1;
        destPoint.color = team;
      } else {
        destPoint.count++;
        destPoint.color = team;
      }
    }

    // Spend dice
    const nextDice = [...dice];
    nextDice.splice(finalDiceIndex, 1);

    setSelectedPointIndex(null);
    setValidPointMoves([]);

    // Check for win conditions
    let nextWinner = null;
    if (nextBorneOff.white === 15) nextWinner = 'white';
    if (nextBorneOff.black === 15) nextWinner = 'black';

    // Auto pass turn if dice list empty
    let nextTurn = turn;
    let nextHasRolled = hasRolled;
    if (nextDice.length === 0) {
      nextTurn = turn === 'white' ? 'black' : 'white';
      nextHasRolled = false;
    }

    onGameStateChange({
      ...gameState,
      board: {
        points: nextPoints,
        bar: nextBar,
        borneOff: nextBorneOff,
      },
      dice: nextDice,
      hasRolled: nextHasRolled,
      turn: nextTurn,
      winner: nextWinner,
    });
  };

  // Simple Backgammon AI Loop
  useEffect(() => {
    if (isLocalBotTurn && !winner) {
      const timer = setTimeout(() => {
        executeAiBackgammonMove();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [turn, hasRolled, isAiOpponent, winner, dice]);

  const executeAiBackgammonMove = () => {
    if (!hasRolled) {
      // Roll dice first
      triggerSound('dice_roll');
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const rollerDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];

      onGameStateChange({
        ...gameState,
        dice: rollerDice,
        hasRolled: true,
      });
      return;
    }

    // Collect all valid moves for black checkers
    const allMoves: { from: number; to: number }[] = [];
    for (let i = 1; i <= 24; i++) {
      const pt = points[i];
      if (pt.count > 0 && pt.color === 'black') {
        const moves = getMoves(i, dice, 'black');
        moves.forEach(to => {
          allMoves.push({ from: i, to });
        });
      }
    }

    if (allMoves.length > 0) {
      // Prioritize blot hits
      const hits = allMoves.filter(m => m.to >= 1 && m.to <= 24 && points[m.to].color === 'white' && points[m.to].count === 1);
      const chosen = hits.length > 0
        ? hits[Math.floor(Math.random() * hits.length)]
        : allMoves[Math.floor(Math.random() * allMoves.length)];

      triggerSound('slide');
      executePointMove(chosen.from, chosen.to);
    } else {
      // Pass turn
      triggerSound('tap');
      onGameStateChange({
        ...gameState,
        dice: [],
        hasRolled: false,
        turn: 'white',
      });
    }
  };

  return (
    <div className="flex flex-col items-center p-1 w-full max-w-md mx-auto justify-between flex-1 h-full min-h-[340px] gap-2 animate-fade-in font-sans">
      {/* Turn Header */}
      <div className="text-center w-full mb-1">
        <h3 className="text-xs font-black text-indigo-400 tracking-widest uppercase mb-0.5">
          {translations.games.backgammon}
        </h3>
        <p className="text-[10px] text-white/60">
          {winner ? (
            <span className="text-emerald-400 font-extrabold uppercase animate-pulse">
              {translations.winner}: {winner.toUpperCase()} ({translations.gameOver})
            </span>
          ) : (
            <span className="font-mono">
              {translations.turn}: <strong className="text-indigo-400">{turn === 'white' ? 'White ⚪' : 'Black ⚫'}</strong>
              {mySide && ` (You: ${mySide.toUpperCase()})`}
            </span>
          )}
        </p>
      </div>

      {/* Backgammon Board Rendering */}
      <div id="backgammon-board" className="grid grid-rows-2 grid-cols-12 gap-1 border-4 border-[#1a1a1f] p-1.5 rounded-2xl bg-black shadow-2xl w-full min-h-[210px]">
        {/* Top points line (Points 13 to 24, but render sequentially left to right) */}
        {Array(12).fill(null).map((_, i) => {
          const pointIdx = 13 + i;
          const pt = points[pointIdx];
          const isOdd = i % 2 === 1;
          const isSelected = selectedPointIndex === pointIdx;
          const isValidDest = validPointMoves.includes(pointIdx);

          return (
            <button
              id={`bg-top-pt-${pointIdx}`}
              key={pointIdx}
              onClick={() => handlePointClick(pointIdx)}
              className={`flex flex-col items-center justify-start rounded-lg p-1 transition-all min-h-[90px] select-none ${
                isOdd ? 'bg-indigo-550/10' : 'bg-zinc-900/40'
              } ${isSelected ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : ''} ${isValidDest ? 'ring-2 ring-purple-500 bg-purple-500/10' : ''}`}
            >
              {pt && pt.count > 0 && (
                <div className="flex flex-col gap-0.5 justify-start items-center">
                  {Array(Math.min(pt.count, 5)).fill(null).map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-3.5 h-3.5 rounded-full border shadow-sm ${
                        pt.color === 'white' 
                          ? 'bg-zinc-100 border-white shadow-[0_0_8px_rgba(255,255,255,0.4)]' 
                          : 'bg-zinc-800 border-2 border-zinc-400 shadow-[0_0_6px_rgba(255,255,255,0.25)]'
                      }`}
                    />
                  ))}
                  {pt.count > 5 && (
                    <span className="text-[8px] font-black text-indigo-400">+{pt.count - 5}</span>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* Bottom points line */}
        {Array(12).fill(null).map((_, i) => {
          const pointIdx = 12 - i;
          const pt = points[pointIdx];
          const isOdd = i % 2 === 0;
          const isSelected = selectedPointIndex === pointIdx;
          const isValidDest = validPointMoves.includes(pointIdx);

          return (
            <button
              id={`bg-bot-pt-${pointIdx}`}
              key={pointIdx}
              onClick={() => handlePointClick(pointIdx)}
              className={`flex flex-col items-center justify-end rounded-lg p-1 transition-all min-h-[90px] select-none ${
                isOdd ? 'bg-indigo-550/10' : 'bg-zinc-900/40'
              } ${isSelected ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : ''} ${isValidDest ? 'ring-2 ring-purple-500 bg-purple-500/10' : ''}`}
            >
              {pt && pt.count > 0 && (
                <div className="flex flex-col-reverse gap-0.5 justify-start items-center">
                  {Array(Math.min(pt.count, 5)).fill(null).map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-3.5 h-3.5 rounded-full border shadow-sm ${
                        pt.color === 'white' 
                          ? 'bg-zinc-100 border-white shadow-[0_0_8px_rgba(255,255,255,0.4)]' 
                          : 'bg-zinc-800 border-2 border-zinc-400 shadow-[0_0_6px_rgba(255,255,255,0.25)]'
                      }`}
                    />
                  ))}
                  {pt.count > 5 && (
                    <span className="text-[8px] font-black text-indigo-400">+{pt.count - 5}</span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Hit / Borne off Status Tray */}
      <div className="flex justify-between items-center w-full px-3 py-2.5 bg-[#15151a] border border-white/5 rounded-2xl shadow-md select-none mt-2">
        <div className="flex flex-col gap-0.5 text-[9px] text-white/50 font-black uppercase tracking-wider">
          <div>Bar W: <span className="font-bold text-white/90">{bar.white}</span></div>
          <div>Bar B: <span className="font-bold text-indigo-400">{bar.black}</span></div>
        </div>

        {/* Dice roll / control action panel */}
        <div className="flex flex-col items-center gap-1">
          {dice && dice.length > 0 && (
            <div className="flex gap-2 text-2xl text-indigo-400 select-none animate-pulse">
              {dice.map((d: number, idx: number) => (
                <span key={idx}>{DICE_UNICODE[d] || d}</span>
              ))}
            </div>
          )}
          <div className="flex gap-1.5 mt-0.5">
            <button
              id="btn-bg-roll"
              onClick={rollDice}
              disabled={hasRolled || !isMyTurn || winner}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition duration-150 active:scale-95 ${
                hasRolled ? 'bg-[#212129] text-white/40 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg'
              }`}
            >
              🎲 {translations.rollDice}
            </button>
            <button
              id="btn-bg-pass"
              onClick={passTurn}
              disabled={!isMyTurn || winner}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/90 border border-white/5 rounded-lg text-[9px] font-black uppercase tracking-wider transition duration-150 active:scale-95"
            >
              Pass
            </button>
          </div>
        </div>

        {/* Bear-Off trigger buttons */}
        <div className="flex flex-col gap-0.5 text-[9px] text-white/50 font-black items-end uppercase tracking-wider">
          <div>Off W: <span className="font-bold text-white/90">{borneOff.white}</span></div>
          <div>Off B: <span className="font-bold text-indigo-400">{borneOff.black}</span></div>
          {selectedPointIndex !== null && validPointMoves.some(to => to === 0 || to === 25) && (
            <button
              id="btn-bg-bearoff"
              onClick={executeBearOff}
              className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase rounded-lg text-[8px] animate-bounce tracking-widest mt-0.5"
            >
              {translations.bearOff}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
