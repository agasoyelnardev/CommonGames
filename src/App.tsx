import React, { useState, useEffect, useRef } from 'react';
import { Gamepad2, Volume2, Languages, Users, User, Plus, LogIn, Power, ChevronLeft, Send, RefreshCw, Trophy, Eye, VolumeX, ShieldAlert } from 'lucide-react';
import { translations, Translations } from './locales';
import ConsoleWrapper from './components/ConsoleWrapper';
import ChessGame from './components/ChessGame';
import CheckersGame from './components/CheckersGame';
import DominoGame from './components/DominoGame';
import UnoGame from './components/UnoGame';
import BackgammonGame from './components/BackgammonGame';
import TicTacToeGame from './components/TicTacToeGame';
import IsimSehirHayvanGame from './components/IsimSehirHayvanGame';
import RockPaperScissorsGame from './components/RockPaperScissorsGame';

const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const isLocalFile = window.location.protocol === 'file:';
    const isHostless = !window.location.hostname || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isNotCloudRun = !window.location.hostname.includes('.run.app') && !window.location.hostname.includes('.google.com');
    const isCustomScheme = window.location.protocol.includes('capacitor') || window.location.protocol.includes('tauri') || window.location.protocol.includes('webview');
    
    if (isLocalFile || isCustomScheme || (isHostless && isNotCloudRun)) {
      return 'https://ais-pre-c2qcwhlrwnxcd33tgfio6r-964498129727.europe-west2.run.app';
    }
  }
  return '';
};

export default function App() {
  // Locale State
  const [lang, setLang] = useState<'az' | 'tr' | 'en'>('az');
  const activeT = translations[lang];

  // User Profile States
  const [playerId, setPlayerId] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('');
  const [avatar, setAvatar] = useState<string>('🎮');

  // Screen View state: 'launcher' | 'profile' | 'matchmaker' | 'game'
  const [screen, setScreen] = useState<'launcher' | 'profile' | 'matchmaker' | 'game'>('launcher');

  // Active Game State
  const [selectedGame, setSelectedGame] = useState<'chess' | 'checkers' | 'domino' | 'uno' | 'backgammon' | 'tictactoe' | 'isimsehirhayvan' | 'rockpaperscissors' | null>(null);
  
  // Game Play states
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [isAiOpponent, setIsAiOpponent] = useState<boolean>(true);
  const [roomCodeInput, setRoomCodeInput] = useState<string>('');
  
  // Active Synced Room Data
  const [roomId, setRoomId] = useState<string>('');
  const [mySide, setMySide] = useState<any>(null); // 'white'/'black'/'player1'/'player2'/'spectator'
  const [roomData, setRoomData] = useState<any>(null); // Real-time updated state of the room from SSE

  // Friend search and tracking states
  const [friendSearchQuery, setFriendSearchQuery] = useState<string>('');
  const [friendSearchResult, setFriendSearchResult] = useState<any>(null);
  const [friendSearchError, setFriendSearchError] = useState<string>('');
  const [isSearchingFriend, setIsSearchingFriend] = useState<boolean>(false);

  // Audio mute/unmute
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  useEffect(() => {
    import('./utils/audio').then(({ setGlobalSoundEnabled }) => {
      setGlobalSoundEnabled(soundEnabled);
    });
  }, [soundEnabled]);

  // Chat/Spectating messages state
  const [chatMessage, setChatMessage] = useState<string>('');
  const sseRef = useRef<EventSource | null>(null);

  // Initialize profile & identifier
  useEffect(() => {
    let storedId = localStorage.getItem('konsol_player_id');
    if (!storedId) {
      storedId = 'gamer_' + Math.random().toString(36).substring(2, 8);
      localStorage.setItem('konsol_player_id', storedId);
    }
    setPlayerId(storedId);

    const storedName = localStorage.getItem('konsol_player_name');
    if (storedName) {
      setPlayerName(storedName);
    } else {
      // Set a generic random gamer name
      const randomNames = ['Bozqurd', 'Qarabağ', 'Xəzər', 'GamerX', 'Aslan', 'Champion', 'Fırtına'];
      const defaultName = randomNames[Math.floor(Math.random() * randomNames.length)] + '_' + Math.floor(Math.random() * 90 + 10);
      setPlayerName(defaultName);
      localStorage.setItem('konsol_player_name', defaultName);
    }

    const storedAvatar = localStorage.getItem('konsol_player_avatar');
    if (storedAvatar) {
      setAvatar(storedAvatar);
    } else {
      const avatars = ['🎮', '🚀', '👑', '🔥', '🦁', '🌟', '👾', '⚡', '🦉'];
      const defaultAvatar = avatars[Math.floor(Math.random() * avatars.length)];
      setAvatar(defaultAvatar);
      localStorage.setItem('konsol_player_avatar', defaultAvatar);
    }
  }, []);

  // Sync real-time multiplayer state via SSE events
  useEffect(() => {
    if (!isOnline || !roomId) {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      return;
    }

    // Connect to room SSE route
    const eventsUrl = `/api/rooms/${roomId}/events`;
    const sse = new EventSource(getApiBaseUrl() + eventsUrl);
    sseRef.current = sse;

    sse.onmessage = (event) => {
      try {
        const updatedRoom = JSON.parse(event.data);
        setRoomData(updatedRoom);
      } catch (err) {
        console.error('Error parsing SSE payload', err);
      }
    };

    sse.onerror = () => {
      console.warn('SSE disconnected, holding retry sequence or closing');
    };

    return () => {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    };
  }, [isOnline, roomId]);

  const saveProfileChanges = (nameStr: string, avaStr: string) => {
    setPlayerName(nameStr);
    setAvatar(avaStr);
    localStorage.setItem('konsol_player_name', nameStr);
    localStorage.setItem('konsol_player_avatar', avaStr);
    setScreen('launcher');
  };

  // 0. SEARCH friend's online gaming room
  const handleSearchFriend = async () => {
    if (!friendSearchQuery.trim()) return;
    setIsSearchingFriend(true);
    setFriendSearchError('');
    setFriendSearchResult(null);
    try {
      const res = await fetch(getApiBaseUrl() + '/api/players/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: friendSearchQuery }),
      });
      if (res.status === 404) {
        setFriendSearchError(lang === 'az' ? 'Dostunuz tapılmadı və ya aktiv oyunda deyil.' : lang === 'tr' ? 'Arkadaşınız bulunamadı veya aktif oyunda değil.' : 'Friend not found or not in active room.');
        return;
      }
      const data = await res.json();
      if (data.success) {
        setFriendSearchResult(data);
      }
    } catch (err) {
      setFriendSearchError(lang === 'az' ? 'Axtarış xətası.' : lang === 'tr' ? 'Arama hatası.' : 'Search error.');
    } finally {
      setIsSearchingFriend(false);
    }
  };

  // 1. CREATE Online Lobby Room
  const handleCreateRoom = async (gameType: 'chess' | 'checkers' | 'domino' | 'uno' | 'backgammon') => {
    try {
      const res = await fetch(getApiBaseUrl() + '/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameType,
          creatorName: playerName,
          playerId,
        }),
      });
      const data = await res.json();
      if (data.roomId) {
        setRoomId(data.roomId);
        setMySide(data.playerSide);
        setIsOnline(true);
        setIsAiOpponent(false);
        setSelectedGame(gameType);
        setScreen('game');
      }
    } catch (err) {
      console.error('Could not create online room: ', err);
    }
  };

  // 2. JOIN existing Online room
  const handleJoinRoom = async (code: string, spectate: boolean = false) => {
    if (!code) return;
    try {
      const res = await fetch(getApiBaseUrl() + '/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: code.toUpperCase(),
          name: playerName,
          playerId,
          joinAsSpectator: spectate,
        }),
      });

      if (res.status === 404) {
        alert(activeT.invalidCode);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setRoomId(code.toUpperCase());
        setMySide(data.side);
        setIsOnline(true);
        setIsAiOpponent(false);
        
        // Wait briefly for initial SSE hook to extract game details
        setScreen('game');
      }
    } catch (err) {
      console.error('Join error: ', err);
    }
  };

  // Synchronize state action back to server
  const sendRoomAction = async (actionType: string, payload: any) => {
    if (!isOnline || !roomId) return;
    try {
      await fetch(getApiBaseUrl() + '/api/rooms/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          playerId,
          actionType,
          payload,
        }),
      });
    } catch (err) {
      console.error('Action syncing error: ', err);
    }
  };

  // Local game state modifier (works locally and relays to server if online)
  const syncGameState = (newGameState: any) => {
    if (isOnline) {
      sendRoomAction('updateState', newGameState);
    } else {
      // Local mockup state sync
      setRoomData({
        ...roomData,
        gameState: newGameState,
      });
    }
  };

  // Chat message submit
  const sendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    sendRoomAction('chat', { sender: playerName, text: chatMessage });
    setChatMessage('');
  };

  // Game startup setup (For offline Local play vs computer)
  const bootLocalGame = (game: 'chess' | 'checkers' | 'domino' | 'uno' | 'backgammon' | 'tictactoe' | 'isimsehirhayvan' | 'rockpaperscissors', playVsAi: boolean) => {
    setIsOnline(false);
    setIsAiOpponent(playVsAi);
    setSelectedGame(game);
    setMySide('player1'); // Offline player tag

    let initialGameState: any = {};
    if (game === 'chess') {
      const initB = Array(8).fill(null).map(() => Array(8).fill(null));
      const rSetup = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
      for (let c = 0; c < 8; c++) {
        initB[0][c] = { type: rSetup[c], color: 'black' };
        initB[1][c] = { type: 'pawn', color: 'black' };
        initB[6][c] = { type: 'pawn', color: 'white' };
        initB[7][c] = { type: rSetup[c], color: 'white' };
      }
      initialGameState = { board: initB, turn: 'white', winner: null };
      setMySide('white');
    } else if (game === 'checkers') {
      const initB = Array(8).fill(null).map(() => Array(8).fill(null));
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 8; c++) {
          if ((r + c) % 2 === 1) initB[r][c] = { type: 'checker', color: 'black', isKing: false };
        }
      }
      for (let r = 5; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if ((r + c) % 2 === 1) initB[r][c] = { type: 'checker', color: 'red', isKing: false };
        }
      }
      initialGameState = { board: initB, turn: 'red', winner: null };
    } else if (game === 'domino') {
      const tiles: [number, number][] = [];
      for (let i = 0; i <= 6; i++) {
        for (let j = i; j <= 6; j++) tiles.push([i, j]);
      }
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
      }
      const hand1 = tiles.splice(0, 7);
      const hand2 = tiles.splice(0, 7);
      initialGameState = {
        bazar: tiles,
        line: [],
        hands: { [playerId]: hand1, 'computer': hand2 },
        turnIndex: 0,
        winner: null,
      };
    } else if (game === 'uno') {
      const colors = ['red', 'green', 'blue', 'yellow'];
      const deck: any[] = [];
      let cid = 0;
      colors.forEach((c) => {
        deck.push({ color: c, value: '0', id: `u_${cid++}` });
        for (let i = 1; i <= 9; i++) {
          deck.push({ color: c, value: i.toString(), id: `u_${cid++}` });
          deck.push({ color: c, value: i.toString(), id: `u_${cid++}` });
        }
        for (let i = 0; i < 2; i++) {
          deck.push({ color: c, value: 'skip', id: `u_${cid++}` });
          deck.push({ color: c, value: 'reverse', id: `u_${cid++}` });
          deck.push({ color: c, value: 'draw2', id: `u_${cid++}` });
        }
      });
      for (let i = 0; i < 4; i++) {
        deck.push({ color: 'wild', value: 'wild', id: `u_${cid++}` });
        deck.push({ color: 'wild', value: 'wild4', id: `u_${cid++}` });
      }
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const h1 = deck.splice(0, 7);
      const h2 = deck.splice(0, 7);
      const h3 = deck.splice(0, 7);
      const initCard = deck.pop();
      initialGameState = {
        deck,
        discardPile: [initCard],
        hands: {
          [playerId]: h1,
          [playVsAi ? 'bot1' : 'player2']: h2,
          [playVsAi ? 'bot2' : 'player3']: h3,
        },
        turnIndex: 0,
        direction: 1,
        winner: null,
        currentColor: initCard.color === 'wild' || initCard.color === 'wild4' ? 'red' : initCard.color,
        currentValue: initCard.value,
      };
    } else if (game === 'backgammon') {
      const points = Array(25).fill(null).map(() => ({ count: 0, color: '' }));
      points[1] = { count: 2, color: 'white' };
      points[12] = { count: 5, color: 'white' };
      points[17] = { count: 3, color: 'white' };
      points[19] = { count: 5, color: 'white' };
      points[24] = { count: 2, color: 'black' };
      points[13] = { count: 5, color: 'black' };
      points[8] = { count: 3, color: 'black' };
      points[6] = { count: 5, color: 'black' };

      initialGameState = {
        board: {
          points,
          bar: { white: 0, black: 0 },
          borneOff: { white: 0, black: 0 },
        },
        dice: [],
        hasRolled: false,
        turn: 'white',
        winner: null,
      };
      setMySide('white');
    } else if (game === 'tictactoe') {
      initialGameState = {
        board: Array(9).fill(null),
        turn: 'X',
        winner: null,
        isDraw: false,
      };
      setMySide('player1');
    } else if (game === 'isimsehirhayvan') {
      initialGameState = {
        currentLetter: '',
        timeLeft: 60,
        isActive: false,
        roundPhase: 'setup',
        player1Answers: { name: '', city: '', animal: '', plant: '', object: '' },
        player2Answers: { name: '', city: '', animal: '', plant: '', object: '' },
        aiAnswers: { name: '', city: '', animal: '', plant: '', object: '' },
        scores: {
          player1: { name: 0, city: 0, animal: 0, plant: 0, object: 0 },
          player2: { name: 0, city: 0, animal: 0, plant: 0, object: 0 },
          ai: { name: 0, city: 0, animal: 0, plant: 0, object: 0 },
        },
        p1Evaluated: { name: false, city: false, animal: false, plant: false, object: false },
        p2Evaluated: { name: false, city: false, animal: false, plant: false, object: false },
        aiEvaluated: { name: false, city: false, animal: false, plant: false, object: false },
      };
      setMySide('player1');
    } else if (game === 'rockpaperscissors') {
      initialGameState = {
        p1Choice: '',
        p2Choice: '',
        p1Score: 0,
        p2Score: 0,
        roundWinner: null,
        roundCount: 1,
        gamePhase: 'play',
      };
      setMySide('player1');
    }

    setRoomData({
      id: 'local',
      gameType: game,
      players: game === 'uno' ? [
        { id: playerId, name: playerName, side: 'player1' },
        { id: playVsAi ? 'bot1' : 'player2', name: playVsAi ? 'GamerBot 1' : 'Player 2', side: 'player2' },
        { id: playVsAi ? 'bot2' : 'player3', name: playVsAi ? 'GamerBot 2' : 'Player 3', side: 'player3' },
      ] : [
        { id: playerId, name: playerName, side: game === 'chess' || game === 'backgammon' ? 'white' : 'player1' },
        { id: 'computer', name: 'GamerBot', side: game === 'chess' || game === 'backgammon' ? 'black' : 'player2' },
      ],
      spectators: [],
      gameState: initialGameState,
      chat: [],
    });
    setScreen('game');
  };

  // Extrapolate game definition if online data updates
  const gameTypeToDisplay = isOnline ? (roomData?.gameType || selectedGame) : selectedGame;

  return (
    <ConsoleWrapper>
      <div className={`flex-1 flex flex-col h-full bg-[#0c0c0e] text-white font-sans p-3 md:p-3.5 relative overflow-x-hidden scrollbar-none ${
        screen === 'game' ? 'overflow-hidden' : 'overflow-y-auto'
      }`}>
        
        {/* BRAND HEADER DISPLAY (Inspired by VEXTA Game Hub) */}
        <div className="flex justify-between items-center mb-4 px-1 select-none">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.4)]">
              <span className="text-white font-black text-lg">V</span>
            </div>
            <div>
              <h1 className="text-white font-black text-sm leading-none tracking-tight">VEXTA</h1>
              <p className="text-indigo-400 text-[9px] uppercase tracking-widest font-black">Game Hub</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="btn-toggle-sound"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="text-white/60 hover:text-white transition p-1.5 bg-white/5 border border-white/5 rounded"
              title="Toggle Sound"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-indigo-400" /> : <VolumeX className="w-3.5 h-3.5 text-red-400" />}
            </button>
            <button
              id="btn-goto-profile"
              onClick={() => setScreen('profile')}
              className="flex items-center gap-1.5 bg-white/5 hover:bg-white/15 border border-white/5 px-2 py-1 rounded-full text-[10px] text-white/90 transition shadow-inner"
            >
              <span>{avatar}</span>
              <span className="max-w-[70px] truncate font-bold">{playerName}</span>
            </button>
            <button
              id="btn-sys-reset"
              onClick={() => {
                setScreen('launcher');
                setRoomId('');
                setIsOnline(false);
                setRoomData(null);
              }}
              className="text-red-400 hover:text-red-300 transition p-1.5 bg-red-950/20 border border-red-900/40 rounded flex items-center justify-center animate-pulse"
              title="Power/Home"
            >
              <Power className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* SCREEN 1: PORTABLE OS LAUNCHER SCREEN */}
        {screen === 'launcher' && (
          <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in space-y-4">
            {/* HERO BANNER SECTION (Inspired by Domino Master Trending card) */}
            <div className="relative w-full h-40 bg-[#15151a] rounded-2xl overflow-hidden border border-white/5 shadow-md">
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0e] via-transparent to-transparent z-10"></div>
              {/* Glowing indigo/purple radial shine */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.25),transparent_65%)]"></div>
              
              <div className="absolute bottom-3 left-3.5 z-20">
                <span className="bg-indigo-500 text-white text-[8px] font-black px-2 py-0.5 rounded tracking-wide mb-1 inline-block uppercase">TRENDING</span>
                <h2 className="text-white text-lg font-black uppercase italic tracking-wide">Domino Master</h2>
                <div className="flex items-center space-x-3 mt-1.5">
                  <button
                    onClick={() => bootLocalGame('domino', true)}
                    className="bg-white hover:bg-indigo-500 hover:text-white text-black text-[10px] font-black px-3.5 py-1 rounded-lg shadow-md transition-all active:scale-95 duration-150"
                  >
                    {lang === 'az' ? 'Oyna' : lang === 'tr' ? 'Oyna' : 'Play'}
                  </button>
                  <span className="text-white/50 text-[9px] font-bold italic">1,240 Online</span>
                </div>
              </div>
              <div className="absolute top-3 right-3 z-20">
                <div className="w-6 h-6 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/10">
                  <span className="text-[10px]">⚔️</span>
                </div>
              </div>
            </div>

            {/* Play modes decision grid */}
            <div className="flex flex-col gap-2.5 w-full">
              <div className="flex justify-between items-center px-1">
                <h3 className="text-white/85 text-xs font-black uppercase tracking-wider">
                  {lang === 'az' ? 'Mod Seçimi' : lang === 'tr' ? 'Mod Seçimi' : 'Console Modes'}
                </h3>
                <span className="text-indigo-400 text-[8px] font-bold tracking-widest uppercase">Select Mode</span>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="btn-launcher-local"
                  onClick={() => {
                    setIsOnline(false);
                    setScreen('matchmaker');
                  }}
                  className="relative group overflow-hidden p-3.5 bg-[#15151a] border border-white/5 hover:border-indigo-500/30 rounded-2xl text-left transition-all active:scale-[0.98] shadow-md flex flex-col justify-between h-20"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/0 via-indigo-500/0 to-indigo-500/5 group-hover:to-indigo-500/10 transition-all"></div>
                  <div className="w-7 h-7 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center text-indigo-400">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black block text-white/90">{activeT.playLocal}</span>
                    <span className="text-[8px] text-white/40 block mt-0.5 uppercase tracking-wider">vs AI & P2P</span>
                  </div>
                </button>
                
                <button
                  id="btn-launcher-online"
                  onClick={() => {
                    setIsOnline(true);
                    setScreen('matchmaker');
                  }}
                  className="relative group overflow-hidden p-3.5 bg-[#15151a] border border-white/5 hover:border-purple-500/30 rounded-2xl text-left transition-all active:scale-[0.98] shadow-md flex flex-col justify-between h-20"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 via-purple-500/0 to-purple-500/5 group-hover:to-purple-500/10 transition-all"></div>
                  <div className="w-7 h-7 bg-purple-500/10 border border-purple-500/20 rounded-lg flex items-center justify-center text-purple-400">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black block text-white/90">{activeT.playOnline}</span>
                    <span className="text-[8px] text-white/40 block mt-0.5 uppercase tracking-wider">Multiplayer</span>
                  </div>
                </button>
              </div>
            </div>

            {/* QUICK GRID of Games */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center px-1">
                <h3 className="text-white/80 text-xs font-black uppercase tracking-wider">
                  {lang === 'az' ? 'Oyunlar' : lang === 'tr' ? 'Oyunlar' : 'Catalog'}
                </h3>
                <span className="text-indigo-400 text-[8px] font-black uppercase tracking-widest">
                  {lang === 'az' ? 'Hamısı' : lang === 'tr' ? 'Tümü' : 'All Games'}
                </span>
              </div>
              
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { key: 'chess', icon: '♟️', label: lang === 'az' ? 'Şahmat' : lang === 'tr' ? 'Satranç' : 'Chess' },
                  { key: 'checkers', icon: '🔴', label: lang === 'az' ? 'Dama' : lang === 'tr' ? 'Dama' : 'Checkers' },
                  { key: 'domino', icon: '🀰', label: lang === 'az' ? 'Domino' : lang === 'tr' ? 'Domino' : 'Domino' },
                  { key: 'uno', icon: '🃏', label: 'Uno' },
                  { key: 'backgammon', icon: '🎲', label: lang === 'az' ? 'Nərd' : lang === 'tr' ? 'Tavla' : 'Tavla' },
                  { key: 'tictactoe', icon: '❌', label: 'X-O' },
                  { key: 'isimsehirhayvan', icon: '📝', label: lang === 'az' ? 'Ad Şəhər' : lang === 'tr' ? 'İsim Şehir' : 'İsim Şehir' },
                  { key: 'rockpaperscissors', icon: '✊', label: lang === 'az' ? 'Daş Kağız' : lang === 'tr' ? 'Taş Kağıt' : 'R-P-S' },
                ].map((gm) => (
                  <button
                    key={gm.key}
                    onClick={() => bootLocalGame(gm.key as any, true)}
                    className="aspect-square bg-[#15151a] border border-white/5 rounded-xl flex flex-col items-center justify-center space-y-1 transition-all hover:border-indigo-500/30 hover:scale-105 active:scale-95 duration-150"
                  >
                    <span className="text-xl leading-none">{gm.icon}</span>
                    <span className="text-white/80 text-[8px] font-black tracking-tight uppercase truncate max-w-full px-0.5">{gm.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Language Selection / Region footer */}
            <div className="mt-auto pt-4 flex flex-col items-center space-y-2 select-none">
              <div className="flex bg-white/5 p-1 rounded-full border border-white/10 shadow-inner">
                {(['az', 'tr', 'en'] as const).map((lcode) => (
                  <button
                    key={lcode}
                    onClick={() => setLang(lcode)}
                    className={`px-3 py-1 text-[9px] font-black tracking-wide rounded-full transition-all ${
                      lang === lcode ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' : 'text-white/40 hover:text-white/80'
                    }`}
                  >
                    {lcode.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: PROFILE PROFILE SETTING SCREEN */}
        {screen === 'profile' && (
          <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in space-y-4">
            <div>
              <div className="flex items-center gap-1.5 mb-5 px-1">
                <ChevronLeft className="w-4 h-4 text-indigo-400 cursor-pointer" onClick={() => setScreen('launcher')} />
                <h2 className="text-xs font-black uppercase tracking-wider text-white/90">{activeT.enterName}</h2>
              </div>

              {/* Input details form */}
              <div className="flex flex-col gap-4 max-w-xs mx-auto">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] text-indigo-400 uppercase tracking-widest font-black">{activeT.yourName}</label>
                  <input
                    id="input-profile-name"
                    type="text"
                    maxLength={15}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2 border border-white/10 rounded-xl bg-[#15151a] text-white text-xs font-bold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Avatar item selectors */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] text-indigo-400 uppercase tracking-widest font-black">{activeT.avatar}</label>
                  <div className="grid grid-cols-5 gap-2 bg-[#15151a] p-2.5 border border-white/5 rounded-xl">
                    {['🎮', '🚀', '👑', '🔥', '🦁', '🌟', '👾', '⚡', '🦉', '🐻'].map((ava) => (
                      <button
                        id={`btn-ava-${ava}`}
                        key={ava}
                        onClick={() => setAvatar(ava)}
                        className={`text-xl p-1.5 rounded-lg border transition ${
                          avatar === ava ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent hover:bg-white/5'
                        }`}
                      >
                        {ava}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <button
              id="btn-profile-save"
              onClick={() => saveProfileChanges(playerName, avatar)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs uppercase rounded-xl shadow-lg transition-all active:scale-95 border border-indigo-500/20 max-w-xs mx-auto"
            >
              Apply Settings
            </button>
          </div>
        )}

        {/* SCREEN 3: MATCHMAKER (ROOM CONNECTOR / LOCAL CHOICE) */}
        {screen === 'matchmaker' && (
          <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in space-y-4">
            <div>
              <div className="flex items-center gap-1.5 mb-4 px-1">
                <ChevronLeft className="w-5 h-5 text-indigo-400 cursor-pointer" onClick={() => setScreen('launcher')} />
                <h2 className="text-xs font-black uppercase tracking-wider text-white/90">
                  {isOnline ? activeT.playOnline : activeT.playLocal}
                </h2>
              </div>

              {/* ONLINE CONFIGURATION (Search / Create Room Panel) */}
              {isOnline ? (
                <div className="flex flex-col gap-4 mt-2 max-w-xs mx-auto">
                  {/* Join section code */}
                  <div className="flex flex-col gap-2 bg-[#15151a] p-3.5 rounded-2xl border border-white/5 shadow-md">
                    <label className="text-[9px] text-indigo-400 uppercase tracking-widest font-black leading-none">{activeT.roomCode}</label>
                    <div className="flex gap-2.5 mt-1">
                      <input
                        id="input-room-code"
                        type="text"
                        maxLength={5}
                        placeholder="ABCDE"
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                        className="flex-1 px-3 py-2 border border-white/10 rounded-xl bg-black text-white font-mono text-center tracking-widest text-xs uppercase focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <button
                        id="btn-room-join"
                        onClick={() => handleJoinRoom(roomCodeInput, false)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[11px] uppercase rounded-xl shadow shadow-indigo-600/20 transition-all active:scale-95"
                      >
                        Join
                      </button>
                    </div>
                    {/* Spectating Join Button */}
                    <button
                      id="btn-room-spectate"
                      onClick={() => handleJoinRoom(roomCodeInput, true)}
                      className="w-full py-2 bg-white/5 hover:bg-white/10 text-white/90 font-bold text-[10px] uppercase rounded-xl border border-white/5 mt-1 flex items-center justify-center gap-1.5 transition-all animate-pulse"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      {activeT.spectateRoom}
                    </button>
                  </div>

                  {/* SEARCH & FOLLOW FRIEND BY NAME */}
                  <div className="flex flex-col gap-2 bg-[#15151a] p-3.5 rounded-2xl border border-white/5 shadow-md">
                    <label className="text-[9px] text-indigo-400 uppercase tracking-widest font-black leading-none">
                      {lang === 'az' ? 'Dostunu İzlə və ya Tap (Axtar)' : lang === 'tr' ? 'Arkadaşını İzle veya Bul (Arama)' : 'Search & Follow/Spectate Friend'}
                    </label>
                    <div className="flex gap-2 mt-1.5">
                      <input
                        id="input-friend-search"
                        type="text"
                        placeholder={lang === 'az' ? 'Dostunun adı...' : lang === 'tr' ? 'Arkadaşının adı...' : "Friend's name..."}
                        value={friendSearchQuery}
                        onChange={(e) => setFriendSearchQuery(e.target.value)}
                        className="flex-1 px-3 py-1.5 border border-white/10 rounded-xl bg-black text-white text-[11px] focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        id="btn-friend-search-submit"
                        onClick={handleSearchFriend}
                        disabled={isSearchingFriend}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900/30 text-white font-extrabold text-[10px] uppercase rounded-xl transition shadow active:scale-95"
                      >
                        {isSearchingFriend ? '...' : (lang === 'az' ? 'Ara' : lang === 'tr' ? 'Ara' : 'Search')}
                      </button>
                    </div>

                    {friendSearchError && (
                      <p className="text-[9px] text-red-400 font-extrabold mt-1">{friendSearchError}</p>
                    )}

                    {friendSearchResult && (
                      <div className="mt-2.5 p-2 bg-indigo-950/30 rounded-xl border border-indigo-500/15 flex flex-col gap-2">
                        <div className="flex justify-between items-center text-left">
                          <div>
                            <span className="text-[10px] font-black block text-white">{friendSearchResult.playerName}</span>
                            <span className="text-[8px] uppercase tracking-wider text-indigo-400 font-bold">
                              {activeT.games[friendSearchResult.gameType] || friendSearchResult.gameType}
                            </span>
                          </div>
                          <span className="text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded leading-none">
                            {friendSearchResult.roomId}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            id="btn-friend-search-join"
                            onClick={() => {
                              setRoomCodeInput(friendSearchResult.roomId);
                              handleJoinRoom(friendSearchResult.roomId, false);
                            }}
                            className="py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase transition-all"
                          >
                            {lang === 'az' ? 'Qoşul' : lang === 'tr' ? 'Katıl' : 'Join'}
                          </button>
                          <button
                            id="btn-friend-search-spectate"
                            onClick={() => {
                              setRoomCodeInput(friendSearchResult.roomId);
                              handleJoinRoom(friendSearchResult.roomId, true);
                            }}
                            className="py-1 bg-white/5 hover:bg-white/10 text-white/90 rounded-lg text-[9px] font-black uppercase border border-white/5 flex items-center justify-center gap-1 transition-all"
                          >
                            <Eye className="w-3 h-3 text-indigo-400" />
                            {lang === 'az' ? 'İzlə' : lang === 'tr' ? 'İzle' : 'Spectate'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Create Room game catalogs */}
                  <div className="flex flex-col gap-1.5 mt-2">
                    <span className="text-[9px] text-indigo-400 uppercase tracking-widest px-1 font-black">Create Lobby Room:</span>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.keys(activeT.games).map((g) => {
                        const gameKey = g as any;
                        return (
                          <button
                            id={`btn-create-catalog-${gameKey}`}
                            key={gameKey}
                            onClick={() => handleCreateRoom(gameKey)}
                            className="p-3 bg-[#15151a] hover:bg-white/5 rounded-xl text-left border border-white/5 hover:border-indigo-500/20 shadow-md transition-all active:scale-[0.98]"
                          >
                            <span className="text-xs font-black block truncate text-white/90">{activeT.games[gameKey]}</span>
                            <span className="text-[8px] text-indigo-400 font-bold uppercase mt-0.5 block tracking-wider">{activeT.createRoom}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* OFFLINE CONFIGURATION (Local Selectors) */
                <div className="flex flex-col gap-3 mt-1.5 max-w-xs mx-auto">
                  {Object.keys(activeT.games).map((g) => {
                    const gameKey = g as any;
                    return (
                      <div key={gameKey} className="flex flex-col gap-1.5 bg-[#15151a] p-3 rounded-2xl border border-white/5 shadow-inner">
                        <span className="text-[11px] font-black text-white/90 px-1">{activeT.games[gameKey]}</span>
                        <div className="grid grid-cols-2 gap-2 mt-0.5">
                          <button
                            id={`btn-local-ai-${gameKey}`}
                            onClick={() => bootLocalGame(gameKey, true)}
                            className="py-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white rounded-lg text-[9px] font-black uppercase transition-all border border-indigo-500/20"
                          >
                            🤖 {activeT.vsAI}
                          </button>
                          <button
                            id={`btn-local-p2p-${gameKey}`}
                            onClick={() => bootLocalGame(gameKey, false)}
                            className="py-1.5 bg-white/5 hover:bg-white/10 text-white/90 rounded-lg text-[9px] font-black uppercase transition-all border border-white/5"
                          >
                            👥 Pass & Play
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            <div className="text-center px-4 mt-4 select-none">
              <span className="text-[8px] text-white/30 font-mono tracking-widest block uppercase">VEXTA PORTS SYSTEM INLINE</span>
            </div>
          </div>
        )}

        {/* SCREEN 4: INTENSIVE ACTIVE GAME DISPLAY BOARD */}
        {screen === 'game' && roomData && (
          <div className="flex-1 flex flex-col justify-between h-full animate-fade-in relative">
            
            {/* Top Back Header navigation bar */}
            <div className="flex justify-between items-center px-1 py-1 border-b border-white/5 mb-3">
              <button
                id="btn-game-back"
                onClick={() => {
                  setScreen('launcher');
                  setRoomId('');
                  setIsOnline(false);
                  setRoomData(null);
                }}
                className="flex items-center gap-1 text-white/60 hover:text-white transition text-[10px] font-black uppercase tracking-wider"
              >
                <ChevronLeft className="w-4 h-4 text-indigo-400" />
                <span>{activeT.backToConsole}</span>
              </button>
              {isOnline && (
                <div className="flex items-center gap-1.5 bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-500/20 text-[9px] text-indigo-400 font-mono select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                  <span>ODA: {roomId}</span>
                </div>
              )}
            </div>


            {/* Core Game Body Injectors depending on type */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-1 custom-scrollbar">
              {gameTypeToDisplay === 'chess' && (
                <ChessGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                  isOnline={isOnline}
                />
              )}
              {gameTypeToDisplay === 'checkers' && (
                <CheckersGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                  isOnline={isOnline}
                />
              )}
              {gameTypeToDisplay === 'domino' && (
                <DominoGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                  playerIds={roomData.players.map((p: any) => p.id)}
                  isOnline={isOnline}
                />
              )}
              {gameTypeToDisplay === 'uno' && (
                <UnoGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                  playerIds={roomData.players.map((p: any) => p.id)}
                  isOnline={isOnline}
                />
              )}
              {gameTypeToDisplay === 'backgammon' && (
                <BackgammonGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                  isOnline={isOnline}
                />
              )}
              {gameTypeToDisplay === 'tictactoe' && (
                <TicTacToeGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                />
              )}
              {gameTypeToDisplay === 'isimsehirhayvan' && (
                <IsimSehirHayvanGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  lang={lang}
                  isAiOpponent={isAiOpponent}
                />
              )}
              {gameTypeToDisplay === 'rockpaperscissors' && (
                <RockPaperScissorsGame
                  translations={activeT}
                  gameState={roomData.gameState}
                  onGameStateChange={syncGameState}
                  mySide={mySide}
                  isAiOpponent={isAiOpponent}
                  isOnline={isOnline}
                />
              )}
            </div>

            {/* Connected Users Status and Chat integration for PvP matches */}
            {isOnline && (
              <div className="mt-3 border-t border-slate-800 pt-2 pb-1">
                {/* Players & Spectators lists toggle panels */}
                <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 select-none">
                  <div>
                    {activeT.players}:{' '}
                    <span className="text-yellow-400 font-bold">
                      {roomData.players.map((p: any) => p.name).join(' vs ')}
                    </span>
                  </div>
                  {roomData.spectators.length > 0 && (
                    <div>
                      👁 {activeT.spectators}:{' '}
                      <span className="text-sky-400 font-bold">{roomData.spectators.length}</span>
                    </div>
                  )}
                </div>

                {/* Built-in live Chat panel component */}
                <div className="mt-1.5 bg-slate-950/80 p-1 rounded-lg border border-slate-850">
                  <div className="h-[50px] overflow-y-auto space-y-0.5 p-1 text-[10px] custom-scrollbar selection:bg-yellow-500/20 shadow-inner">
                    {roomData.chat && roomData.chat.length > 0 ? (
                      roomData.chat.map((msg: any, mIdx: number) => (
                        <div key={mIdx} className="leading-relaxed">
                          <strong className="text-yellow-500 mr-1">{msg.sender}:</strong>
                          <span className="text-slate-200">{msg.text}</span>
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-600 block italic text-center pt-1">No chat messages yet</span>
                    )}
                  </div>
                  <form onSubmit={sendChatMessage} className="flex gap-1 mt-1 pt-1 border-t border-slate-900">
                    <input
                      id="input-game-chat"
                      type="text"
                      placeholder={activeT.chatPlaceholder}
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none"
                    />
                    <button
                      id="btn-game-chat-send"
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-2.5 rounded text-[10px] flex items-center justify-center transition"
                    >
                      <Send className="w-3 h-3" />
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </ConsoleWrapper>
  );
}
