import React, { useState, useEffect } from 'react';
import { Translations } from '../locales';
import { triggerSound } from '../utils/audio';

interface DominoGameProps {
  translations: Translations;
  gameState: any; // { bazar, line, hands, turnIndex, winner, history }
  onGameStateChange: (newState: any) => void;
  mySide: 'player1' | 'player2' | 'spectator' | null;
  isAiOpponent: boolean;
  playerIds: string[]; // room player IDs: [player1Id, player2Id]
  isOnline: boolean;
}

export default function DominoGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
  playerIds,
  isOnline,
}: DominoGameProps) {
  const { bazar, line, hands, turnIndex, winner } = gameState;
  const [selectedTile, setSelectedTile] = useState<[number, number] | null>(null);

  // Active player indicators
  const currentPlayerId = playerIds[turnIndex];
  const isMyTurn = isOnline || isAiOpponent
    ? (mySide && mySide !== 'spectator' && playerIds[mySide === 'player1' ? 0 : 1] === currentPlayerId)
    : true;
  const isLocalBotTurn = isAiOpponent && turnIndex === 1;

  // Domino tile checking helpers
  const canPlayLeft = (tile: [number, number]) => {
    if (line.length === 0) return true;
    const extremeLeftVal = line[0][0];
    return tile[0] === extremeLeftVal || tile[1] === extremeLeftVal;
  };

  const canPlayRight = (tile: [number, number]) => {
    if (line.length === 0) return true;
    const extremeRightVal = line[line.length - 1][1];
    return tile[0] === extremeRightVal || tile[1] === extremeRightVal;
  };

  const handleSelectTile = (tile: [number, number]) => {
    if (winner) return;
    if (!isMyTurn) return;
    setSelectedTile(tile);
  };

  const playTile = (toSide: 'left' | 'right') => {
    if (!selectedTile) return;

    const nextLine = [...line];
    let tileToPlace = [...selectedTile] as [number, number];

    if (nextLine.length === 0) {
      // First tile of the game
      nextLine.push(tileToPlace);
    } else if (toSide === 'left') {
      const targetVal = nextLine[0][0];
      // Flip tile if necessary
      if (tileToPlace[1] !== targetVal) {
        tileToPlace = [tileToPlace[1], tileToPlace[0]];
      }
      nextLine.unshift(tileToPlace);
    } else {
      const targetVal = nextLine[nextLine.length - 1][1];
      // Flip tile if necessary
      if (tileToPlace[0] !== targetVal) {
        tileToPlace = [tileToPlace[1], tileToPlace[0]];
      }
      nextLine.push(tileToPlace);
    }

    // Remove tile from active player hand
    const nextHands = { ...hands };
    nextHands[currentPlayerId] = nextHands[currentPlayerId].filter(
      (t: [number, number]) => !(t[0] === selectedTile[0] && t[1] === selectedTile[1])
    );

    // Turn cycling
    const nextTurnIndex = (turnIndex + 1) % playerIds.length;

    // Check Winner
    let nextWinner = null;
    if (nextHands[currentPlayerId].length === 0) {
      nextWinner = currentPlayerId;
    }

    setSelectedTile(null);
    triggerSound('domino_slap');

    onGameStateChange({
      ...gameState,
      line: nextLine,
      hands: nextHands,
      turnIndex: nextTurnIndex,
      winner: nextWinner,
    });
  };

  // Draw tile from Bazar
  const drawFromBazar = () => {
    if (winner) return;
    if (!isMyTurn) return;
    if (bazar.length === 0) return;

    triggerSound('uno_draw');

    const nextBazar = [...bazar];
    const drawnTile = nextBazar.pop();

    const nextHands = { ...hands };
    nextHands[currentPlayerId] = [...nextHands[currentPlayerId], drawnTile];

    onGameStateChange({
      ...gameState,
      bazar: nextBazar,
      hands: nextHands,
    });
  };

  // Pass Turn
  const passTurn = () => {
    if (winner) return;
    if (!isMyTurn) return;

    // Check if player really can't play any tile in hand
    const playerHand = hands[currentPlayerId] || [];
    const hasAnyPlay = playerHand.some((t: [number, number]) => canPlayLeft(t) || canPlayRight(t));

    if (hasAnyPlay) {
      alert(translations.illegalMove);
      return;
    }

    triggerSound('tap');

    const nextTurnIndex = (turnIndex + 1) % playerIds.length;
    onGameStateChange({
      ...gameState,
      turnIndex: nextTurnIndex,
    });
  };

  // Bot AI Turn Handler
  useEffect(() => {
    if (isLocalBotTurn && !winner) {
      const timer = setTimeout(() => {
        executeAiDominoMove();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [turnIndex, isAiOpponent, winner]);

  const executeAiDominoMove = () => {
    const activeHand = hands[currentPlayerId] || [];
    const nextBazar = [...bazar];
    const nextHands = { ...hands };

    // Find any playable tile in hand
    let foundIndex = activeHand.findIndex((t: [number, number]) => canPlayLeft(t) || canPlayRight(t));

    // Draw from Bazar until a valid tile is found or Bazar is empty
    let finalHand = [...activeHand];
    while (foundIndex === -1 && nextBazar.length > 0) {
      const drawn = nextBazar.pop();
      finalHand.push(drawn);
      if (canPlayLeft(drawn) || canPlayRight(drawn)) {
        foundIndex = finalHand.length - 1;
      }
    }

    if (foundIndex !== -1) {
      const tile = finalHand[foundIndex];
      const nextLine = [...line];
      let tileToPlace = [...tile] as [number, number];

      if (nextLine.length === 0) {
        nextLine.push(tileToPlace);
      } else if (canPlayRight(tileToPlace)) {
        // Play Right
        const targetVal = nextLine[nextLine.length - 1][1];
        if (tileToPlace[0] !== targetVal) {
          tileToPlace = [tileToPlace[1], tileToPlace[0]];
        }
        nextLine.push(tileToPlace);
      } else {
        // Play Left
        const targetVal = nextLine[0][0];
        if (tileToPlace[1] !== targetVal) {
          tileToPlace = [tileToPlace[1], tileToPlace[0]];
        }
        nextLine.unshift(tileToPlace);
      }

      // Remove tile
      finalHand.splice(foundIndex, 1);
      nextHands[currentPlayerId] = finalHand;

      let nextWinner = null;
      if (finalHand.length === 0) {
        nextWinner = currentPlayerId;
      }

      triggerSound('domino_slap');

      onGameStateChange({
        ...gameState,
        bazar: nextBazar,
        hands: nextHands,
        line: nextLine,
        turnIndex: (turnIndex + 1) % playerIds.length,
        winner: nextWinner,
      });
    } else {
      // Pass
      triggerSound('tap');
      onGameStateChange({
        ...gameState,
        bazar: nextBazar,
        hands: { ...hands, [currentPlayerId]: finalHand },
        turnIndex: (turnIndex + 1) % playerIds.length,
      });
    }
  };

  // Render a domino tile body (Creamy Ivory bone style with high-contrast colored pips)
  const renderTileVisual = (tile: [number, number], isSelectable: boolean, index?: number) => {
    const isChosen = selectedTile && selectedTile[0] === tile[0] && selectedTile[1] === tile[1];

    return (
      <button
        id={index !== undefined ? `domino-hand-${index}` : undefined}
        key={index !== undefined ? `tile-${index}` : undefined}
        onClick={() => isSelectable && handleSelectTile(tile)}
        disabled={!isSelectable}
        className={`flex flex-col items-center justify-between w-10 h-20 border border-zinc-300 rounded-xl bg-[#fafafa] hover:bg-zinc-100 select-none shadow-[0_4px_10px_rgba(0,0,0,0.4)] transform transition-all mr-1.5 focus:outline-none shrink-0 ${
          isChosen ? 'ring-4 ring-indigo-500 -translate-y-2.5 shadow-[0_0_20px_rgba(99,102,241,0.7)]' : ''
        }`}
      >
        {/* Top Pip panel */}
        <div className="flex-1 flex items-center justify-center w-full">
          <DominoPips value={tile[0]} />
        </div>
        {/* Divider bar */}
        <div className="w-10/12 h-[1.5px] bg-zinc-300" />
        {/* Bottom Pip panel */}
        <div className="flex-1 flex items-center justify-center w-full">
          <DominoPips value={tile[1]} />
        </div>
      </button>
    );
  };

  // Dynamically scale board dominoes as the line size grows, so they fit perfectly.
  // We use a fixed internal coordinate display area of width 350px.
  const containerWidth = 350;

  // Compute placed pieces
  const getDominoLayout = () => {
    const placed: {
      tile: [number, number];
      x: number;
      y: number;
      width: number;
      height: number;
      isVertical: boolean;
      vStart: number;
      vEnd: number;
    }[] = [];

    let tileLen = 56;
    let tileThick = 28;

    if (line.length > 20) {
      tileLen = 44;
      tileThick = 22;
    } else if (line.length > 12) {
      tileLen = 48;
      tileThick = 24;
    } else if (line.length > 7) {
      tileLen = 52;
      tileThick = 26;
    }

    let x = 15;
    let y = 15;
    let dir: 'right' | 'left' = 'right';

    for (let i = 0; i < line.length; i++) {
      const tile = line[i];
      const isDouble = tile[0] === tile[1];

      if (dir === 'right') {
        const w = isDouble ? tileThick : tileLen;
        const h = isDouble ? tileLen : tileThick;

        // Would it overflow the right boundary?
        if (x + w > containerWidth - 15) {
          // Bending downwards! Use the tile as a corner piece
          const cornerW = isDouble ? tileLen : tileThick;
          const cornerH = isDouble ? tileThick : tileLen;

          const cornerX = containerWidth - 15 - cornerW;
          const cornerY = y;

          // Corner piece flows downwards, so vStart is top (tile[0]), vEnd is bottom (tile[1])
          placed.push({
            tile,
            x: cornerX,
            y: cornerY,
            width: cornerW,
            height: cornerH,
            isVertical: !isDouble,
            vStart: tile[0],
            vEnd: tile[1],
          });

          y += cornerH + 4;
          x = cornerX - 4;
          dir = 'left';
        } else {
          // Normal horizontal row placement going right
          // If double, center it vertically relative to flow
          placed.push({
            tile,
            x,
            y: isDouble ? y - (tileLen - tileThick) / 2 : y,
            width: w,
            height: h,
            isVertical: isDouble,
            vStart: tile[0], // Flow right: left is tile[0], right is tile[1]
            vEnd: tile[1],
          });
          x += w + 4;
        }
      } else { // dir === 'left'
        const w = isDouble ? tileThick : tileLen;
        const h = isDouble ? tileLen : tileThick;

        // Would it overflow the left boundary?
        if (x - w < 15) {
          // Bending downwards! Use the tile as a corner piece
          const cornerW = isDouble ? tileLen : tileThick;
          const cornerH = isDouble ? tileThick : tileLen;

          const cornerX = 15;
          const cornerY = y;

          // Corner piece flows downwards, so vStart is top (tile[0]), vEnd is bottom (tile[1])
          placed.push({
            tile,
            x: cornerX,
            y: cornerY,
            width: cornerW,
            height: cornerH,
            isVertical: !isDouble,
            vStart: tile[0],
            vEnd: tile[1],
          });

          y += cornerH + 4;
          x = cornerX + cornerW + 4;
          dir = 'right';
        } else {
          // Normal horizontal row placement going left
          const placementX = x - w;
          placed.push({
            tile,
            x: placementX,
            y: isDouble ? y - (tileLen - tileThick) / 2 : y,
            width: w,
            height: h,
            isVertical: isDouble,
            vStart: tile[1], // Flow left: left is tile[1], right is tile[0] (starts on right)
            vEnd: tile[0],
          });
          x = placementX - 4;
        }
      }
    }

    return { placed, maxY: y + tileLen + 20, tileThick };
  };

  const layout = getDominoLayout();

  return (
    <div className="flex flex-col items-center p-1 w-full max-w-md mx-auto mini-height-fix justify-between animate-fade-in flex-1">
      {/* Game status */}
      <div className="text-center w-full mb-1">
        <h3 className="text-xs font-black text-indigo-400 tracking-widest uppercase mb-0.5">
          {translations.games.domino}
        </h3>
        <p className="text-[10px] text-white/60">
          {winner ? (
            <span className="text-emerald-400 font-extrabold uppercase animate-pulse">
              {translations.winner}: {winner === playerIds[0] ? 'Player 1' : 'Player 2'} ({translations.gameOver})
            </span>
          ) : (
            <span className="font-mono">
              {translations.turn}:{' '}
              <strong className="text-indigo-400">
                {turnIndex === 0 ? 'Player 1' : 'Player 2'} {isMyTurn ? '(Go!)' : ''}
              </strong>{' '}
              | Bazar: <strong className="text-indigo-400">{bazar.length}</strong>
            </span>
          )}
        </p>
      </div>

      {/* Main Board Line Display with dynamic scale constraints and beautiful white bone dominoes */}
      <div className="w-full border border-white/5 rounded-2xl p-2.5 bg-[#0a0a0d] min-h-[175px] h-[210px] max-h-[210px] flex items-start justify-center overflow-y-auto overflow-x-hidden shadow-inner custom-scrollbar my-1 relative">
        {line.length === 0 ? (
          <span className="text-[9px] text-white/40 italic uppercase tracking-wider block m-auto animate-pulse">Place first Domino!</span>
        ) : (
          <div className="relative w-[350px] shrink-0 transition-all duration-300" style={{ height: `${layout.maxY}px` }}>
            {layout.placed.map((item, rIdx) => {
              const pipSize = Math.floor(layout.tileThick * 0.85);
              return (
                <div 
                  key={rIdx} 
                  style={{
                    position: 'absolute',
                    left: `${item.x}px`,
                    top: `${item.y}px`,
                    width: `${item.width}px`,
                    height: `${item.height}px`,
                  }}
                  className={`flex border border-zinc-400 bg-[#FAF9F6] items-center justify-around shrink-0 shadow-[1px_2px_4px_rgba(0,0,0,0.35)] rounded-[2.5px] transition-all duration-300 ${
                    item.isVertical ? 'flex-col py-1' : 'flex-row px-1'
                  }`}
                >
                  <div className="flex items-center justify-center">
                    <DominoPips value={item.vStart} size={pipSize} />
                  </div>
                  {item.isVertical ? (
                    <div className="w-10/12 h-[1px] bg-zinc-350 shrink-0" />
                  ) : (
                    <div className="w-[1px] h-10/12 bg-zinc-350 shrink-0" />
                  )}
                  <div className="flex items-center justify-center">
                    <DominoPips value={item.vEnd} size={pipSize} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Action triggers */}
      {selectedTile && (
        <div className="flex justify-center gap-2.5 w-full animate-fade-in my-1">
          {canPlayLeft(selectedTile) && (
            <button
              id="btn-domino-left"
              onClick={() => playTile('left')}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-xl shadow transition duration-150 active:scale-95"
            >
              ⬅ Play Left
            </button>
          )}
          {canPlayRight(selectedTile) && (
            <button
              id="btn-domino-right"
              onClick={() => playTile('right')}
              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-xl shadow transition duration-150 active:scale-95"
            >
              Play Right ➡
            </button>
          )}
        </div>
      )}

      {/* Player hand area (Only show my hand if PvP, or Player 1 hand) */}
      <div className="w-full mt-1">
        <div className="flex justify-between items-center px-1 mb-1">
          <span className="text-[9px] text-indigo-400 font-black uppercase tracking-widest">Your Hand:</span>
          {isMyTurn && (
            <div className="flex gap-1.5">
              {bazar.length > 0 && (
                <button
                  id="btn-domino-draw"
                  onClick={drawFromBazar}
                  className="px-2 py-0.5 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/20 font-black text-[9px] uppercase rounded-lg shadow transition"
                >
                  ➕ Draw
                </button>
              )}
              <button
                id="btn-domino-pass"
                onClick={passTurn}
                className="px-2 py-0.5 bg-white/5 hover:bg-white/10 text-white/90 border border-white/5 font-black text-[9px] uppercase rounded-lg shadow transition"
              >
                PASS
              </button>
            </div>
          )}
        </div>

        {/* User Tiles Rack */}
        <div className="flex p-2.5 bg-[#141419] border border-white/5 rounded-2xl overflow-x-auto min-h-[92px] w-full shadow-inner scrollbar-none">
          {(() => {
            const viewerId = mySide === 'player2' ? playerIds[1] : playerIds[0];
            const originalHand = hands[viewerId] || [];
            if (originalHand.length === 0) {
              return <span className="text-xs text-white/40 py-4 mx-auto block italic">Empty hand</span>;
            }
            return originalHand.map((tile: [number, number], index: number) =>
              renderTileVisual(tile, isMyTurn, index)
            );
          })()}
        </div>
      </div>
    </div>
  );
}

// 2D Domino Pips Widget with Color-Coded numbers (Identical to high-end sets)
function DominoPips({ value, size = 24 }: { value: number; size?: number }) {
  if (value === 0) return <div style={{ width: size, height: size }} className="flex items-center justify-center" />; // Blank/Empty domino half

  const dotPatterns: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };

  // Color-coded values that are extremely bright, stylish and readable
  const PIP_COLORS: Record<number, string> = {
    1: '#e11d48', // rose-600
    2: '#059669', // emerald-600
    3: '#2563eb', // blue-600
    4: '#d97706', // amber-600
    5: '#9333ea', // purple-600
    6: '#0d9488', // cyan-600
  };

  const pipColor = PIP_COLORS[value] || '#27272a';
  const dots = dotPatterns[value] || [];

  const gap = size * 0.08;
  const padding = size * 0.08;
  const dotSize = size * 0.22;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: `${gap}px`,
        width: `${size}px`,
        height: `${size}px`,
        padding: `${padding}px`,
      }}
      className="pointer-events-none select-none transition-all duration-300"
    >
      {Array(9)
        .fill(null)
        .map((_, i) => {
          const hasDot = dots.includes(i);
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                width: '100%',
                height: '100%',
              }}
            >
              {hasDot && (
                <div
                  style={{
                    width: `${dotSize}px`,
                    height: `${dotSize}px`,
                    borderRadius: '9999px',
                    backgroundColor: pipColor,
                    boxShadow: `0 1px 2px ${pipColor}55`,
                  }}
                />
              )}
            </div>
          );
        })}
    </div>
  );
}
