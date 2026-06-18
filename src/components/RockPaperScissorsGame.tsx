import React, { useState, useEffect } from 'react';
import { Trophy, RefreshCw, Hand, ShieldAlert } from 'lucide-react';
import { triggerSound } from '../utils/audio';

interface RpsGameState {
  p1Choice: string;
  p2Choice: string;
  p1Score: number;
  p2Score: number;
  roundWinner: 'player1' | 'player2' | 'draw' | null;
  roundCount: number;
  gamePhase: 'play' | 'result';
}

interface RockPaperScissorsGameProps {
  translations: any;
  gameState: RpsGameState;
  onGameStateChange: (state: RpsGameState) => void;
  mySide: 'player1' | 'player2' | 'spectator';
  isAiOpponent: boolean;
  isOnline: boolean;
}

const CHOICES = [
  { id: 'rock', emoji: '✊', label: { az: 'Daş', tr: 'Taş', en: 'Rock' }, color: 'bg-rose-500 hover:bg-rose-400 border-rose-500/30' },
  { id: 'paper', emoji: '✋', label: { az: 'Kağız', tr: 'Kağıt', en: 'Paper' }, color: 'bg-blue-500 hover:bg-blue-400 border-blue-500/30' },
  { id: 'scissors', emoji: '✌️', label: { az: 'Qayçı', tr: 'Makas', en: 'Scissors' }, color: 'bg-amber-500 hover:bg-amber-400 border-amber-500/30' },
];

export default function RockPaperScissorsGame({
  translations,
  gameState,
  onGameStateChange,
  mySide,
  isAiOpponent,
  isOnline,
}: RockPaperScissorsGameProps) {
  const [shaking, setShaking] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const p1Choice = gameState.p1Choice || '';
  const p2Choice = gameState.p2Choice || '';
  const p1Score = gameState.p1Score || 0;
  const p2Score = gameState.p2Score || 0;
  const roundWinner = gameState.roundWinner || null;
  const gamePhase = gameState.gamePhase || 'play';
  const roundCount = gameState.roundCount || 1;

  const isPlayer1 = mySide === 'player1';
  const isPlayer2 = mySide === 'player2';
  const isSpectator = mySide === 'spectator';

  // Determine actual choices and statuses
  const myChoice = isPlayer1 ? p1Choice : isPlayer2 ? p2Choice : '';
  const opponentChoice = isPlayer1 ? p2Choice : isPlayer2 ? p1Choice : '';

  const hasMadeChoice = !!myChoice;
  const opponentHasMadeChoice = isAiOpponent ? false : !!opponentChoice;

  // AI response helper (Local VS AI setup only)
  useEffect(() => {
    if (isAiOpponent && gamePhase === 'play' && p1Choice && !p2Choice) {
      // Trigger short sweet dramatic shaking sequence for computer choice
      setShaking(true);
      triggerSound('dice_roll'); // play nice rattling sounds
      
      const timer = setTimeout(() => {
        setShaking(false);
        const choices = ['rock', 'paper', 'scissors'];
        const randomChoice = choices[Math.floor(Math.random() * choices.length)];
        
        // Evaluate winner
        const p1 = p1Choice;
        const p2 = randomChoice;
        let winner: 'player1' | 'player2' | 'draw' = 'draw';
        
        if (p1 === p2) {
          winner = 'draw';
        } else if (
          (p1 === 'rock' && p2 === 'scissors') ||
          (p1 === 'paper' && p2 === 'rock') ||
          (p1 === 'scissors' && p2 === 'paper')
        ) {
          winner = 'player1';
        } else {
          winner = 'player2';
        }

        const newP1Score = winner === 'player1' ? p1Score + 1 : p1Score;
        const newP2Score = winner === 'player2' ? p2Score + 1 : p2Score;

        if (winner === 'player1') triggerSound('win');
        else if (winner === 'player2') triggerSound('lose');
        else triggerSound('tap');

        onGameStateChange({
          p1Choice: p1,
          p2Choice: p2,
          p1Score: newP1Score,
          p2Score: newP2Score,
          roundWinner: winner,
          roundCount: roundCount,
          gamePhase: 'result',
        });
      }, 800);

      return () => clearTimeout(timer);
    }
  }, [p1Choice, isAiOpponent, gamePhase]);

  // Online double choice evaluation helper
  useEffect(() => {
    if (isOnline && gamePhase === 'play' && p1Choice && p2Choice) {
      // Both choices present! Evaluate immediately
      let winner: 'player1' | 'player2' | 'draw' = 'draw';
      if (p1Choice === p2Choice) {
        winner = 'draw';
      } else if (
        (p1Choice === 'rock' && p2Choice === 'scissors') ||
        (p1Choice === 'paper' && p2Choice === 'rock') ||
        (p1Choice === 'scissors' && p2Choice === 'paper')
      ) {
        winner = 'player1';
      } else {
        winner = 'player2';
      }

      const newP1Score = winner === 'player1' ? p1Score + 1 : p1Score;
      const newP2Score = winner === 'player2' ? p2Score + 1 : p2Score;

      const triggerResult = setTimeout(() => {
        const isMyVictory = (winner === 'player1' && isPlayer1) || (winner === 'player2' && isPlayer2);
        if (winner === 'draw') {
          triggerSound('tap');
        } else if (isMyVictory) {
          triggerSound('win');
        } else {
          triggerSound('lose');
        }
        onGameStateChange({
          p1Choice,
          p2Choice,
          p1Score: newP1Score,
          p2Score: newP2Score,
          roundWinner: winner,
          roundCount: roundCount,
          gamePhase: 'result',
        });
      }, 500);

      return () => clearTimeout(triggerResult);
    }
  }, [p1Choice, p2Choice, isOnline, gamePhase]);

  const makeChoice = (choice: string) => {
    if (gamePhase !== 'play') return;
    if (isSpectator) return;
    if (isPlayer1 && p1Choice) return;
    if (isPlayer2 && p2Choice) return;

    triggerSound('tap');

    if (isPlayer1) {
      onGameStateChange({
        ...gameState,
        p1Choice: choice,
      });
    } else if (isPlayer2) {
      onGameStateChange({
        ...gameState,
        p2Choice: choice,
      });
    } else {
      // Default to Player 1 if playing local pass & play or vs AI single player
      onGameStateChange({
        ...gameState,
        p1Choice: choice,
      });
    }
  };

  const nextRound = () => {
    triggerSound('tap');
    onGameStateChange({
      ...gameState,
      p1Choice: '',
      p2Choice: '',
      roundWinner: null,
      roundCount: roundCount + 1,
      gamePhase: 'play',
    });
  };

  const resetGame = () => {
    triggerSound('tap');
    onGameStateChange({
      p1Choice: '',
      p2Choice: '',
      p1Score: 0,
      p2Score: 0,
      roundWinner: null,
      roundCount: 1,
      gamePhase: 'play',
    });
  };

  const getWinnerMessage = () => {
    if (roundWinner === 'draw') {
      return translations.lang === 'az' ? 'Bərabərə! 🤝' : translations.lang === 'tr' ? 'Berabere! 🤝' : "It's a Draw! 🤝";
    }
    
    if (roundWinner === 'player1') {
      if (isPlayer1) return (translations.lang === 'az' ? 'Siz Qalib Gəldiniz! 🎉' : translations.lang === 'tr' ? 'Siz Kazandınız! 🎉' : 'You Won! 🎉');
      return (translations.lang === 'az' ? 'Məğlub Oldunuz! 😢' : translations.lang === 'tr' ? 'Kaybettiniz! 😢' : 'Opponent Won! 😢');
    }

    if (roundWinner === 'player2') {
      if (isPlayer2) return (translations.lang === 'az' ? 'Siz Qalib Gəldiniz! 🎉' : translations.lang === 'tr' ? 'Siz Kazandınız! 🎉' : 'You Won! 🎉');
      if (isAiOpponent) return (translations.lang === 'az' ? 'Süni İntellekt Qalib Gəldi! 🤖' : translations.lang === 'tr' ? 'Yapay Zeka Kazandı! 🤖' : 'AI Bot Won! 🤖');
      return (translations.lang === 'az' ? 'Məğlub Oldunuz! 😢' : translations.lang === 'tr' ? 'Kaybettiniz! 😢' : 'Opponent Won! 😢');
    }

    return '';
  };

  return (
    <div className="flex flex-col items-center justify-between flex-1 h-full min-h-[340px] gap-2 select-none font-sans animate-fade-in text-white">
      {/* Header Info */}
      <div className="text-center w-full mb-1">
        <h3 className="text-xs font-black text-indigo-400 tracking-widest uppercase mb-0.5">
          {translations.games.rockpaperscissors}
        </h3>
        <p className="text-[10px] text-white/50 uppercase tracking-widest">
          {translations.lang === 'az' ? `Raund ${roundCount}` : translations.lang === 'tr' ? `Raund ${roundCount}` : `Round ${roundCount}`}
        </p>
      </div>

      {/* Score Dashboard Header */}
      <div className="flex justify-between items-center bg-[#15151a] border border-white/5 rounded-2xl w-full px-5 py-2 mb-2">
        <div className="text-left">
          <span className="text-[8px] uppercase font-black text-white/40 block">
            {isPlayer1 ? 'Siz' : 'Player 1'}
          </span>
          <span className="text-xl font-bold font-mono text-white leading-none">{p1Score}</span>
        </div>

        <div className="bg-white/5 border border-white/5 px-3 py-1 rounded-full text-[9px] font-mono font-black text-indigo-400 uppercase tracking-wider">
          {translations.lang === 'az' ? 'Hesab' : translations.lang === 'tr' ? 'Skor' : 'Score'}
        </div>

        <div className="text-right">
          <span className="text-[8px] uppercase font-black text-white/40 block">
            {isAiOpponent ? 'Süni İntellekt' : isPlayer2 ? 'Siz' : 'Player 2'}
          </span>
          <span className="text-xl font-bold font-mono text-white leading-none">{p2Score}</span>
        </div>
      </div>

      {/* Arena Screen Panel representing choices */}
      <div className="w-full flex-1 border border-white/5 rounded-2xl bg-[#0a0a0d] py-4 px-2 flex flex-col justify-center items-center relative overflow-hidden min-h-[140px] shadow-inner mb-2">
        {gamePhase === 'play' ? (
          <div className="flex flex-col items-center justify-center space-y-3">
            {shaking ? (
              <div className="flex space-x-6 items-center justify-center animate-bounce">
                <span className="text-5xl animate-pulse">✊</span>
                <span className="text-5xl scale-x-[-1] animate-pulse">✊</span>
              </div>
            ) : (
              <div className="text-center space-y-2">
                <div className="flex space-x-2 justify-center items-center">
                  <span className="text-3xl">⚔️</span>
                </div>
                <p className="text-[9px] text-white/40 italic uppercase tracking-wider">
                  {hasMadeChoice
                    ? (translations.lang === 'az' ? 'Seçiminiz gözlənilir...' : 'Opponent is choosing...')
                    : (translations.lang === 'az' ? 'Bir hərəkət seçin' : 'Make your absolute move')}
                </p>

                {isOnline && (
                  <div className="flex flex-col gap-1 mt-1 text-[8px] tracking-wide text-zinc-500 uppercase">
                    <div>Sizin Seçiminiz: {hasMadeChoice ? '✅ Hazır' : '❌ Seçilməyib'}</div>
                    <div>Rəqib Seçimi: {opponentHasMadeChoice ? '✅ Hazır' : '⏳ Seçir...'}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center w-full space-y-3 animate-fade-in">
            {/* Visual cards grid */}
            <div className="flex justify-around items-center w-full px-4 gap-4">
              {/* Player 1 Card */}
              <div className="flex flex-col items-center">
                <span className="text-[8px] text-white/40 uppercase mb-1">{isPlayer1 ? 'Siz' : 'Player 1'}</span>
                <div className="w-16 h-16 bg-[#15151a] border border-white/10 rounded-2xl flex items-center justify-center text-4xl shadow-inner shadow-black/80">
                  {CHOICES.find(c => c.id === p1Choice)?.emoji || '❔'}
                </div>
                <span className="text-[9px] font-bold text-zinc-400 mt-1 uppercase">
                  {CHOICES.find(c => c.id === p1Choice)?.label[translations.lang === 'az' ? 'az' : translations.lang === 'tr' ? 'tr' : 'en'] || ''}
                </span>
              </div>

              <div className="text-zinc-600 text-xs font-black">VS</div>

              {/* Player 2 Card */}
              <div className="flex flex-col items-center">
                <span className="text-[8px] text-white/40 uppercase mb-1">{isAiOpponent ? 'Süni İntellekt' : isPlayer2 ? 'Siz' : 'Player 2'}</span>
                <div className="w-16 h-16 bg-[#15151a] border border-white/10 rounded-2xl flex items-center justify-center text-4xl shadow-inner shadow-black/80">
                  {CHOICES.find(c => c.id === p2Choice)?.emoji || '❔'}
                </div>
                <span className="text-[9px] font-bold text-zinc-400 mt-1 uppercase">
                  {CHOICES.find(c => c.id === p2Choice)?.label[translations.lang === 'az' ? 'az' : translations.lang === 'tr' ? 'tr' : 'en'] || ''}
                </span>
              </div>
            </div>

            {/* Winner Badge Announcement */}
            <div className="text-center pt-1.5">
              <p className="text-sm font-black text-amber-400 uppercase tracking-widest drop-shadow-md">
                {getWinnerMessage()}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Controller Buttons Panel */}
      {gamePhase === 'play' ? (
        <div className="w-full flex justify-center gap-2 px-1 mb-1">
          {CHOICES.map((choice) => {
            const isSelected = myChoice === choice.id;
            return (
              <button
                key={choice.id}
                onClick={() => makeChoice(choice.id)}
                disabled={isSpectator || hasMadeChoice || shaking}
                className={`flex-1 py-3 px-1 rounded-2xl flex flex-col items-center justify-center border transition-all duration-150 active:scale-95 ${choice.color} ${
                  isSelected ? 'ring-2 ring-white scale-105 shadow-xl' : 'opacity-90 hover:opacity-100'
                } disabled:opacity-50 disabled:active:scale-100 disabled:pointer-events-none`}
              >
                <span className="text-3xl mb-1">{choice.emoji}</span>
                <span className="text-[10px] font-black uppercase tracking-wider text-white">
                  {choice.label[translations.lang === 'az' ? 'az' : translations.lang === 'tr' ? 'tr' : 'en']}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="w-full flex gap-2 justify-center px-1 mb-1">
          <button
            onClick={nextRound}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[10px] uppercase tracking-widest py-3 px-2 rounded-2xl transition active:scale-95 flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {translations.lang === 'az' ? 'Növbəti Raund' : translations.lang === 'tr' ? 'Sıradaki Raund' : 'Next Round'}
            </span>
          </button>

          <button
            onClick={resetGame}
            className="bg-[#15151a] hover:bg-[#1b1b22] text-white/60 hover:text-white border border-white/5 font-black text-[10px] uppercase tracking-widest py-3 px-4 rounded-2xl transition active:scale-95"
          >
            {translations.lang === 'az' ? 'Sıfırla' : translations.lang === 'tr' ? 'Sıfırla' : 'Reset'}
          </button>
        </div>
      )}
    </div>
  );
}
