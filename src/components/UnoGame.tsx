import React, { useState, useEffect } from 'react';
import { Translations } from '../locales';
import { triggerSound } from '../utils/audio';

interface UnoCard {
  color: string;
  value: string;
  id: string;
}

interface UnoGameProps {
  translations: Translations;
  gameState: any; // { deck, discardPile, hands, turnIndex, direction, winner, currentColor, currentValue, history }
  onGameStateChange: (newState: any) => void;
  mySide: 'player1' | 'player2' | 'player3' | 'spectator' | null;
  isAiOpponent: boolean;
  playerIds: string[]; // [p1, p2, p3]
  isOnline: boolean;
}

export default function UnoGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
  playerIds,
  isOnline,
}: UnoGameProps) {
  const { deck, discardPile, hands, turnIndex, direction, winner, currentColor, currentValue } = gameState;
  const [selectedCard, setSelectedCard] = useState<UnoCard | null>(null);
  const [colorPrompt, setColorPrompt] = useState<boolean>(false);

  // Sound play for matches
  useEffect(() => {
    if (winner) {
      const viewerIndex = getMyPlayerIndex();
      const myId = isOnline ? playerIds[viewerIndex] : playerIds[0];
      if (winner === myId) {
        triggerSound('win');
      } else {
        triggerSound('lose');
      }
    }
  }, [winner]);

  // Computes whose turn it actually is dynamically
  const currentPlayerId = playerIds[turnIndex];

  // Helper index mapper for offline, online, and spectator modes
  const getMyPlayerIndex = () => {
    if (mySide === 'player1') return 0;
    if (mySide === 'player2') return 1;
    if (mySide === 'player3') return 2;
    return 0; // fallback
  };

  // Bot check: Offline AI bots are positioned at index 1 and index 2
  const isLocalBotTurn = isAiOpponent && (turnIndex === 1 || turnIndex === 2);

  // Is My Turn verification
  const isMyTurn = !mySide || mySide === 'spectator'
    ? false
    : (isAiOpponent
        ? (turnIndex === 0)
        : (playerIds.length === 1
            ? true
            : (isOnline
                ? turnIndex === getMyPlayerIndex()
                : true // Pass & Play local mode allows any acting player
              )
          )
      );

  // Calculate whose hand to render on the screen
  const getViewerId = () => {
    if (isOnline) {
      const pIdx = getMyPlayerIndex();
      return playerIds[pIdx] || playerIds[0];
    } else {
      if (isAiOpponent) {
        return playerIds[0]; // Human player card hand in VS AI is always index 0
      } else {
        // Pass & Play: renders the active player's hand dynamically
        return playerIds[turnIndex] || playerIds[0];
      }
    }
  };

  const viewerId = getViewerId();

  // Maps UNO values to ultra-modern, stylish symbols or icons
  const getCardSymbol = (value: string) => {
    const val = value.toLowerCase();
    if (val === 'reverse') return '↺';
    if (val === 'skip') return '⊘';
    if (val === 'draw2') return '+2';
    if (val === 'wild') return '✦';
    if (val === 'wild4') return '+4';
    return value; // standard 0-9
  };

  // Human-friendly naming for hud
  const getPlayerLabel = (idx: number) => {
    if (idx === 0) return translations.games ? 'Player 1' : 'Player 1';
    if (isAiOpponent) {
      return idx === 1 ? 'Bot 1' : 'Bot 2';
    }
    return `Player ${idx + 1}`;
  };

  // Check if a card is legally playable on the current discard pile active card
  const isPlayable = (card: UnoCard) => {
    if (card.color === 'wild' || card.color === 'wild4') return true;
    return card.color === currentColor || card.value === currentValue;
  };

  const handleSelectCard = (card: UnoCard) => {
    if (winner) return;
    if (!isMyTurn) return;
    if (!isPlayable(card)) {
      alert(translations.illegalMove || 'Illegal move!');
      return;
    }
    setSelectedCard(card);

    if (card.color === 'wild' || card.color === 'wild4') {
      setColorPrompt(true);
    } else {
      playUnoCard(card, card.color);
    }
  };

  const playUnoCard = (card: UnoCard, chosenColor: string) => {
    // Play card audio
    if (card.color.startsWith('wild')) {
      triggerSound('uno_wild');
    } else {
      triggerSound('uno_card');
    }

    if (card.value === 'skip' || card.value === 'draw2' || card.value === 'wild4' || card.value === 'reverse') {
      triggerSound('block');
    }

    const nextDiscard = [...discardPile, { ...card, color: card.color.startsWith('wild') ? chosenColor : card.color }];
    const nextCurrentColor = card.color.startsWith('wild') ? chosenColor : card.color;
    const nextCurrentValue = card.value;

    const nextHands = { ...hands };
    nextHands[currentPlayerId] = nextHands[currentPlayerId].filter((c: UnoCard) => c.id !== card.id);

    // Apply special card transition cycles
    let nextTurnIndex = turnIndex;
    let nextDirection = direction;
    const playerNum = playerIds.length;

    if (card.value === 'reverse') {
      nextDirection = direction * -1;
    }

    // Standard cyclic transition count
    nextTurnIndex = (turnIndex + nextDirection + playerNum) % playerNum;

    // Apply Skip / Draw cards
    const victimPlayerId = playerIds[nextTurnIndex];
    const nextDeck = [...deck];

    if (card.value === 'skip') {
      nextTurnIndex = (nextTurnIndex + nextDirection + playerNum) % playerNum;
    } else if (card.value === 'draw2') {
      for (let i = 0; i < 2; i++) {
        if (nextDeck.length > 0) nextHands[victimPlayerId].push(nextDeck.pop()!);
      }
      nextTurnIndex = (nextTurnIndex + nextDirection + playerNum) % playerNum;
    } else if (card.value === 'wild4') {
      for (let i = 0; i < 4; i++) {
        if (nextDeck.length > 0) nextHands[victimPlayerId].push(nextDeck.pop()!);
      }
      nextTurnIndex = (nextTurnIndex + nextDirection + playerNum) % playerNum;
    }

    // Winner verification
    let nextWinner = null;
    if (nextHands[currentPlayerId].length === 0) {
      nextWinner = currentPlayerId;
    }

    setSelectedCard(null);
    setColorPrompt(false);

    onGameStateChange({
      ...gameState,
      deck: nextDeck,
      discardPile: nextDiscard,
      hands: nextHands,
      turnIndex: nextTurnIndex,
      direction: nextDirection,
      winner: nextWinner,
      currentColor: nextCurrentColor,
      currentValue: nextCurrentValue,
    });
  };

  const drawCardFromDeck = () => {
    if (winner) return;
    if (!isMyTurn) return;

    triggerSound('uno_draw');

    const nextDeck = [...deck];
    if (nextDeck.length === 0) return;

    const drawn = nextDeck.pop()!;
    const nextHands = { ...hands };
    nextHands[currentPlayerId] = [...nextHands[currentPlayerId], drawn];

    // Cycles turn automatically if the newly drawn card is still not playable
    const nextTurnIndex = (turnIndex + direction + playerIds.length) % playerIds.length;

    onGameStateChange({
      ...gameState,
      deck: nextDeck,
      hands: nextHands,
      turnIndex: isPlayable(drawn) ? turnIndex : nextTurnIndex,
    });
  };

  // Bot AI behavior trigger loop
  useEffect(() => {
    if (isLocalBotTurn && !winner) {
      const timer = setTimeout(() => {
        executeAiUnoMove();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [turnIndex, isAiOpponent, winner]);

  const executeAiUnoMove = () => {
    const aiHand = hands[currentPlayerId] || [];
    const validCardIndex = aiHand.findIndex((c: UnoCard) => isPlayable(c));

    if (validCardIndex !== -1) {
      const card = aiHand[validCardIndex];
      const colors = ['red', 'green', 'blue', 'yellow'];
      const chosenColor = card.color.startsWith('wild') ? colors[Math.floor(Math.random() * 4)] : card.color;

      playUnoCard(card, chosenColor);
    } else {
      // Draw standard card
      const nextDeck = [...deck];
      if (nextDeck.length > 0) {
        const drawn = nextDeck.pop()!;
        const nextHands = { ...hands };
        const combinedHand = [...aiHand, drawn];
        nextHands[currentPlayerId] = combinedHand;

        let finalTurnIndex = (turnIndex + direction + playerIds.length) % playerIds.length;

        // Auto-play the drawn card if playable
        if (isPlayable(drawn)) {
          const colors = ['red', 'green', 'blue', 'yellow'];
          const chosenColor = drawn.color.startsWith('wild') ? colors[Math.floor(Math.random() * 4)] : drawn.color;
          
          const nextDiscard = [...discardPile, { ...drawn, color: drawn.color.startsWith('wild') ? chosenColor : drawn.color }];
          nextHands[currentPlayerId] = aiHand; // item away from hand

          let nextDirection = direction;
          if (drawn.value === 'reverse') nextDirection = direction * -1;
          finalTurnIndex = (turnIndex + nextDirection + playerIds.length) % playerIds.length;

          if (drawn.value === 'skip' || ['draw2', 'wild4'].includes(drawn.value)) {
            finalTurnIndex = (finalTurnIndex + nextDirection + playerIds.length) % playerIds.length;
          }

          onGameStateChange({
            ...gameState,
            deck: nextDeck,
            discardPile: nextDiscard,
            hands: nextHands,
            turnIndex: finalTurnIndex,
            direction: nextDirection,
            currentColor: drawn.color.startsWith('wild') ? chosenColor : drawn.color,
            currentValue: drawn.value,
          });
        } else {
          onGameStateChange({
            ...gameState,
            deck: nextDeck,
            hands: nextHands,
            turnIndex: finalTurnIndex,
          });
        }
      }
    }
  };

  // Modern stylized glowing card background configuration
  const CARD_BG_CLASSES: Record<string, string> = {
    red: 'bg-gradient-to-br from-rose-500 to-red-800 text-white shadow-[0_4px_12px_rgba(239,68,68,0.25)] border-red-500/20',
    green: 'bg-gradient-to-br from-emerald-500 to-green-800 text-white shadow-[0_4px_12px_rgba(16,185,129,0.25)] border-green-500/20',
    blue: 'bg-gradient-to-br from-indigo-500 to-blue-800 text-white shadow-[0_4px_12px_rgba(37,99,235,0.25)] border-blue-500/20',
    yellow: 'bg-gradient-to-br from-amber-450 to-yellow-600 text-white shadow-[0_4px_12px_rgba(234,179,8,0.25)] border-yellow-500/20',
    wild: 'bg-gradient-to-br from-zinc-800 via-zinc-900 to-black text-indigo-300 border-zinc-700/30 shadow-[0_4px_15px_rgba(99,102,241,0.15)]',
    wild4: 'bg-gradient-to-br from-fuchsia-600 via-indigo-700 to-zinc-950 text-white border-violet-500/30 shadow-[0_4px_20px_rgba(139,92,246,0.25)]',
  };

  // Standard interactive modular card renderer
  const renderCardVisual = (card: UnoCard, onClick?: () => void, playable?: boolean, isHandCard?: boolean) => {
    const symbol = getCardSymbol(card.value);
    const bgClass = CARD_BG_CLASSES[card.color] || 'bg-zinc-800 text-white';

    const textScaleClass = symbol.length > 1 ? 'text-[12px]' : 'text-lg';

    return (
      <button
        id={card.id}
        key={card.id}
        onClick={onClick}
        disabled={!onClick}
        className={`relative w-[56px] h-[88px] md:w-16 md:h-24 border border-white/10 rounded-2xl flex flex-col justify-between p-1.5 shrink-0 transition-all select-none focus:outline-none shadow-xl ${bgClass} ${
          isHandCard
            ? `-mr-5 md:-mr-6 hover:z-20 hover:-translate-y-4 active:scale-95 duration-150 ${
                playable
                  ? 'ring-2 ring-indigo-500 scale-105 z-10 shadow-[0_0_15px_rgba(99,102,241,0.6)]'
                  : 'opacity-50 saturate-50'
              }`
            : ''
        }`}
      >
        {/* Inner Border highlight details details */}
        <div className="absolute inset-1 border border-white/10 rounded-[12px] pointer-events-none" />

        {/* Top-left Index */}
        <div className="flex flex-col items-center self-start z-10">
          <span className="text-[10px] font-black tracking-tighter leading-none select-none">{symbol}</span>
        </div>

        {/* Center Symbol block */}
        <div className="flex-1 flex items-center justify-center w-full z-10">
          <div className="w-9 h-9 md:w-11 md:h-11 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)] border border-white/10">
            <span className={`font-black tracking-tighter filter drop-shadow select-none ${textScaleClass}`}>
              {symbol}
            </span>
          </div>
        </div>

        {/* Bottom-right Index (inverted) */}
        <div className="flex flex-col items-center self-end rotate-180 z-10">
          <span className="text-[10px] font-black tracking-tighter leading-none select-none">{symbol}</span>
        </div>
      </button>
    );
  };

  // Helper index decoder
  const getIndexName = (idx: number) => {
    if (idx === getMyPlayerIndex()) {
      return translations.turn || 'YOUR TURN';
    }
    return getPlayerLabel(idx);
  };

  return (
    <div className="flex flex-col items-center p-1 w-full max-w-md mx-auto flex-1 h-full min-h-[350px] justify-between relative animate-fade-in font-sans gap-1">
      
      {/* 3-Player Status HUD Console Grid */}
      <div className="grid grid-cols-3 gap-1 w-full px-1 mb-1 select-none">
        {playerIds.map((pid, idx) => {
          const isCurrent = turnIndex === idx;
          const cardCount = hands[pid]?.length || 0;
          const label = getPlayerLabel(idx);
          const isViewedHand = pid === viewerId;

          return (
            <div
              key={pid}
              className={`flex flex-col items-center justify-center py-1 px-0.5 border rounded-2xl transition-all duration-150 ${
                isCurrent
                  ? 'bg-indigo-600/15 border-indigo-500/80 shadow-[0_0_12px_rgba(99,102,241,0.3)]'
                  : 'bg-[#15151a] border-white/5'
              }`}
            >
              <div className="flex items-center gap-1">
                {isCurrent && <span className="w-1 h-1 rounded-full bg-indigo-400 animate-ping" />}
                <span className={`text-[8px] uppercase font-black tracking-widest ${isCurrent ? 'text-indigo-400 font-black' : 'text-white/40'}`}>
                  {label} {isViewedHand ? '👁' : ''}
                </span>
              </div>
              <span className="text-[10px] font-mono font-black text-white/90 mt-0.5">
                {cardCount} Cards
              </span>
            </div>
          );
        })}
      </div>

      {/* Primary Play/Discard board loop */}
      <div className="flex justify-center items-center gap-6 w-full my-1.5">
        {/* Draw Deck */}
        <button
          id="btn-uno-draw"
          onClick={drawCardFromDeck}
          disabled={!isMyTurn || winner}
          className="w-[56px] h-[88px] md:w-16 md:h-24 bg-gradient-to-b from-[#15151a] to-black hover:from-[#1b1b22] border border-white/10 rounded-2xl shadow-xl flex flex-col justify-between p-2 select-none active:scale-95 transition-all text-white font-black"
        >
          <div className="text-[7px] self-start text-indigo-400 font-mono font-black">VEXTA</div>
          <div className="text-xs font-black text-center italic tracking-widest text-indigo-100">UNO</div>
          <span className="text-[7px] bg-white/5 border border-white/5 px-1.5 py-0.5 rounded-full self-center text-indigo-400/80">{deck?.length}</span>
        </button>

        {/* Discard Pile */}
        <div className="relative w-14 h-22 flex items-center justify-center">
          {discardPile && discardPile.length > 0 ? (() => {
            const topCard = discardPile[discardPile.length - 1];
            return renderCardVisual(topCard);
          })() : (
            <div className="w-[56px] h-[88px] md:w-16 md:h-24 border border-white/5 bg-[#15151a] rounded-2xl" />
          )}
        </div>
      </div>

      {/* Color picker choice window */}
      {colorPrompt && isMyTurn && selectedCard && (
        <div className="absolute inset-0 bg-[#0c0c0e]/95 z-30 flex flex-col items-center justify-center p-4 rounded-3xl animate-fade-in border border-white/5">
          <p className="text-xs font-black text-white/95 mb-4 uppercase tracking-widest">{translations.colorSelector || 'CHOOSE COLOR'}</p>
          <div className="grid grid-cols-2 gap-3 w-4/5 max-w-xs">
            {['red', 'green', 'blue', 'yellow'].map((color) => (
              <button
                id={`btn-uno-choose-${color}`}
                key={color}
                onClick={() => playUnoCard(selectedCard, color)}
                className={`py-3 rounded-xl font-black text-[10px] uppercase shadow-md transition transform active:scale-95 ${
                  color === 'red' ? 'bg-rose-600 text-white font-black hover:bg-rose-500' :
                  color === 'green' ? 'bg-emerald-600 text-white font-black hover:bg-emerald-500' :
                  color === 'blue' ? 'bg-indigo-600 text-white font-black hover:bg-indigo-500' :
                  'bg-amber-450 text-zinc-950 font-black hover:bg-amber-400'
                }`}
              >
                {color}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Color ribbon indicators */}
      {currentColor && (
        <div className="flex items-center gap-2 mb-2 bg-[#15151a] px-3.5 py-1 border border-white/5 rounded-full select-none shadow-md">
          <span className="text-[8px] text-white/50 uppercase tracking-widest font-black">Active Color:</span>
          <div
            className={`w-3.5 h-3.5 rounded-full border border-white/20 ${
              currentColor === 'red' ? 'bg-rose-650 shadow-[0_0_8px_rgba(244,63,94,0.6)]' :
              currentColor === 'green' ? 'bg-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.6)]' :
              currentColor === 'blue' ? 'bg-indigo-600 shadow-[0_0_8px_rgba(99,102,241,0.6)]' :
              'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
            }`}
          />
        </div>
      )}

      {/* Active cards hand panel display */}
      <div className="w-full mt-1.5 font-sans">
        <div className="flex justify-between items-center mb-1.5 px-1 select-none">
          <span className="text-[9px] text-indigo-400 font-extrabold uppercase tracking-widest block">
            {isOnline
              ? `${(translations as any).yourCards || 'YOUR HAND'} (${mySide ? mySide.toUpperCase() : 'SPECTATOR'})`
              : (isAiOpponent
                  ? 'YOUR HAND'
                  : `PASS & PLAY: ${getIndexName(turnIndex).toUpperCase()}`
                )
            }:
          </span>
          {isMyTurn && (
            <span className="text-[8px] bg-indigo-550/20 px-2 py-0.5 rounded-full border border-indigo-550/30 text-indigo-400 font-black tracking-widest animate-pulse">
              {(translations as any).activeTurn || 'PLAY CARD'}
            </span>
          )}
        </div>

        <div id="uno-hand" className="flex p-2 bg-[#15151a] border border-white/5 rounded-2xl overflow-x-auto min-h-[105px] md:min-h-[120px] w-full shadow-inner scrollbar-none relative justify-start items-center">
          {(() => {
            const myCards = hands[viewerId] || [];

            if (myCards.length === 0) {
              return <span className="text-xs text-white/40 mx-auto italic uppercase tracking-wider font-extrabold">No cards left</span>;
            }

            return myCards.map((card: UnoCard, index: number) => {
              const playable = isPlayable(card) && isMyTurn && !winner;
              return renderCardVisual(card, playable ? () => handleSelectCard(card) : undefined, playable, true);
            });
          })()}
        </div>
      </div>
      
    </div>
  );
}
