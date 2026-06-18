import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Enable CORS for mobile WebViews and APKs
app.use((req, res, next) => {
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,Content-Type,Accept,Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

// In-Memory Database for active rooms
interface Player {
  id: string;
  name: string;
  isReady: boolean;
  side: string;
}

interface Spectator {
  id: string;
  name: string;
}

interface ChatMessage {
  sender: string;
  text: string;
  time: number;
}

interface Room {
  id: string;
  gameType: 'chess' | 'checkers' | 'domino' | 'uno' | 'backgammon' | 'tictactoe' | 'isimsehirhayvan';
  players: Player[];
  spectators: Spectator[];
  gameState: any;
  chat: ChatMessage[];
  lastActive: number;
}

const rooms: Record<string, Room> = {};
const sseListeners: Record<string, Response[]> = {};

// Clean up idle rooms older than 3 hours
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach((id) => {
    if (now - rooms[id].lastActive > 3 * 60 * 60 * 1000) {
      delete rooms[id];
      delete sseListeners[id];
    }
  });
}, 30 * 60 * 1000);

// Helper to broadcast room state change to all listeners
function broadcastState(roomId: string) {
  const room = rooms[roomId];
  if (!room) return;
  room.lastActive = Date.now();

  const listeners = sseListeners[roomId] || [];
  const stateString = JSON.stringify(room);
  
  // Format SSE payload
  listeners.forEach((res) => {
    try {
      res.write(`data: ${stateString}\n\n`);
    } catch (e) {
      // dead connection will be pruned
    }
  });
}

// REST Api Endpoints

// Create a room
app.post('/api/rooms/create', (req: Request, res: Response) => {
  const { gameType, creatorName, playerId } = req.body;
  if (!gameType || !creatorName || !playerId) {
    res.status(400).json({ error: 'Missing parameters' });
    return;
  }

  const roomId = Math.random().toString(36).substring(2, 7).toUpperCase();
  
  // Initialize initial game states depending on the game
  let initialGameState: any = {};
  if (gameType === 'chess') {
    initialGameState = {
      board: getInitialChessBoard(),
      turn: 'white',
      winner: null,
      history: [],
    };
  } else if (gameType === 'checkers') {
    initialGameState = {
      board: getInitialCheckersBoard(),
      turn: 'red',
      winner: null,
      history: [],
    };
  } else if (gameType === 'domino') {
    initialGameState = {
      bazar: drawDominoBazar(),
      line: [] as any[],
      hands: {} as Record<string, any[]>,
      turnIndex: 0,
       winner: null,
      history: [],
    };
  } else if (gameType === 'uno') {
    initialGameState = {
      deck: drawUnoDeck(),
      discardPile: [] as any[],
      hands: {} as Record<string, any[]>,
      turnIndex: 0,
      direction: 1, // 1 for normal, -1 for reverse
      winner: null,
      currentColor: '',
      currentValue: '',
      history: [],
    };
  } else if (gameType === 'backgammon') {
    initialGameState = {
      board: getInitialBackgammonBoard(),
      dice: [] as number[],
      hasRolled: false,
      turn: 'white', // white or black
      winner: null,
      history: [],
    };
  } else if (gameType === 'tictactoe') {
    initialGameState = {
      board: Array(9).fill(null),
      turn: 'X',
      winner: null,
      isDraw: false,
    };
  } else if (gameType === 'isimsehirhayvan') {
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
  } else if (gameType === 'rockpaperscissors') {
    initialGameState = {
      p1Choice: '',
      p2Choice: '',
      p1Score: 0,
      p2Score: 0,
      roundWinner: null,
      roundCount: 1,
      gamePhase: 'play',
    };
  }

  rooms[roomId] = {
    id: roomId,
    gameType,
    players: [{
      id: playerId,
      name: creatorName,
      isReady: true,
      side: gameType === 'chess' || gameType === 'backgammon' ? 'white' : 'player1'
    }],
    spectators: [],
    gameState: initialGameState,
    chat: [],
    lastActive: Date.now(),
  };

  res.json({ roomId, playerSide: rooms[roomId].players[0].side });
});

// Join a room as Player or Spectator
app.post('/api/rooms/join', (req: Request, res: Response) => {
  const { roomId, name, playerId, joinAsSpectator } = req.body;
  const room = rooms[roomId?.toUpperCase()];

  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }

  room.lastActive = Date.now();

  // Check if player already in room
  const existingPlayer = room.players.find(p => p.id === playerId);
  const existingSpec = room.spectators.find(s => s.id === playerId);

  if (existingPlayer) {
    res.json({ success: true, side: existingPlayer.side, role: 'player' });
    return;
  }
  if (existingSpec) {
    res.json({ success: true, side: 'spectator', role: 'spectator' });
    return;
  }

  const maxPlayers = room.gameType === 'uno' ? 3 : 2;

  if (joinAsSpectator || room.players.length >= maxPlayers) {
    // Join as spectator
    room.spectators.push({ id: playerId, name });
    res.json({ success: true, side: 'spectator', role: 'spectator' });
    broadcastState(room.id);
  } else {
    // Join as player
    let side = 'player2';
    if (room.gameType === 'chess' || room.gameType === 'backgammon') {
      const parentSides = room.players.map(p => p.side);
      side = parentSides.includes('white') ? 'black' : 'white';
    } else {
      const parentSides = room.players.map(p => p.side);
      if (parentSides.includes('player1')) {
        if (parentSides.includes('player2')) {
          side = 'player3';
        } else {
          side = 'player2';
        }
      } else {
        side = 'player1';
      }
    }

    room.players.push({ id: playerId, name, isReady: true, side });
    
    // Auto start games setup when required players join
    if (room.gameType === 'domino') {
      setupDominoGame(room);
    } else if (room.gameType === 'uno') {
      if (room.players.length === 3) {
        setupUnoGame(room);
      }
    }

    res.json({ success: true, side, role: 'player' });
    broadcastState(room.id);
  }
});

// Post action / move
app.post('/api/rooms/action', (req: Request, res: Response) => {
  const { roomId, playerId, actionType, payload } = req.body;
  const room = rooms[roomId?.toUpperCase()];

  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }

  room.lastActive = Date.now();

  // Process game state updates based on action
  if (actionType === 'chat') {
    room.chat.push({
      sender: payload.sender,
      text: payload.text,
      time: Date.now(),
    });
    // Limit chat size
    if (room.chat.length > 50) room.chat.shift();
  } else if (actionType === 'updateState') {
    // Direct board updates for real-time moves
    room.gameState = {
      ...room.gameState,
      ...payload,
    };
  } else if (actionType === 'reset') {
    // Reset room state
    if (room.gameType === 'chess') {
      room.gameState = { board: getInitialChessBoard(), turn: 'white', winner: null, history: [] };
    } else if (room.gameType === 'checkers') {
      room.gameState = { board: getInitialCheckersBoard(), turn: 'red', winner: null, history: [] };
    } else if (room.gameType === 'domino') {
      room.gameState = { bazar: drawDominoBazar(), line: [], hands: {}, turnIndex: 0, winner: null, history: [] };
      setupDominoGame(room);
    } else if (room.gameType === 'uno') {
      room.gameState = { deck: drawUnoDeck(), discardPile: [], hands: {}, turnIndex: 0, direction: 1, winner: null, currentColor: '', currentValue: '', history: [] };
      setupUnoGame(room);
    } else if (room.gameType === 'backgammon') {
      room.gameState = { board: getInitialBackgammonBoard(), dice: [], hasRolled: false, turn: 'white', winner: null, history: [] };
    } else if (room.gameType === 'tictactoe') {
      room.gameState = { board: Array(9).fill(null), turn: 'X', winner: null, isDraw: false };
    } else if (room.gameType === 'isimsehirhayvan') {
      room.gameState = {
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
    } else if (room.gameType === 'rockpaperscissors') {
      room.gameState = {
        p1Choice: '',
        p2Choice: '',
        p1Score: 0,
        p2Score: 0,
        roundWinner: null,
        roundCount: 1,
        gamePhase: 'play',
      };
    }
  }

  broadcastState(room.id);
  res.json({ success: true });
});

// Search active player by name to find their room ID
app.post('/api/players/search', (req: Request, res: Response) => {
  const { query } = req.body;
  if (!query) {
    res.status(400).json({ error: 'Query is required' });
    return;
  }
  const cleanQuery = query.toLowerCase().trim();
  
  // Look through all active rooms
  const matchedRoom = Object.values(rooms).find((room) => {
    return room.players.some((p) => p.name.toLowerCase().includes(cleanQuery));
  });

  if (matchedRoom) {
    res.json({
      success: true,
      roomId: matchedRoom.id,
      gameType: matchedRoom.gameType,
      playerName: matchedRoom.players.find((p) => p.name.toLowerCase().includes(cleanQuery))?.name,
    });
  } else {
    res.status(404).json({ error: 'Player not found in active room' });
  }
});

// SSE Events Endpoint for Real-time Streaming
app.get('/api/rooms/:roomId/events', (req: Request, res: Response) => {
  const roomId = req.params.roomId?.toUpperCase();
  const room = rooms[roomId];

  if (!room) {
    res.status(404).send('Room not found');
    return;
  }

  // Set necessary SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no', // Disable buffering on reverse proxies like Nginx
  });

  res.write('\n');

  if (!sseListeners[roomId]) {
    sseListeners[roomId] = [];
  }
  sseListeners[roomId].push(res);

  // Send initial room state immediately
  res.write(`data: ${JSON.stringify(room)}\n\n`);

  // Remove listener on disconnect
  req.on('close', () => {
    sseListeners[roomId] = sseListeners[roomId].filter(r => r !== res);
    if (sseListeners[roomId].length === 0) {
      delete sseListeners[roomId];
    }
  });
});

// Serve frontend via appropriate channels (Vite middleware in dev, static files in production)
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req: Request, res: Response) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Port Configuration: Port 3000 is default and REQUIRED by AI Studio
const port = 3000;
app.listen(port, '0.0.0.0', () => {
  console.log(`Express Hub Server running on port ${port}`);
});

// --- GAME LOGICS HELPER FUNCTIONS ---

// 1. CHESS HELPERS
function getInitialChessBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));
  
  const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
  
  // Black pieces
  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRow[col], color: 'black' };
    board[1][col] = { type: 'pawn', color: 'black' };
  }
  // White pieces
  for (let col = 0; col < 8; col++) {
    board[6][col] = { type: 'pawn', color: 'white' };
    board[7][col] = { type: backRow[col], color: 'white' };
  }
  
  return board;
}

// 2. CHECKERS HELPERS
function getInitialCheckersBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));
  
  // Place Black checkers (rows 0, 1, 2 on dark squares)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { type: 'checker', color: 'black', isKing: false };
      }
    }
  }
  
  // Place Red checkers (rows 5, 6, 7 on dark squares)
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { type: 'checker', color: 'red', isKing: false };
      }
    }
  }
  
  return board;
}

// 3. DOMINO HELPERS
function drawDominoBazar() {
  const tiles: [number, number][] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      tiles.push([i, j]);
    }
  }
  // Shuffle Domino Tiles
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

function setupDominoGame(room: Room) {
  const state = room.gameState;
  const playerIds = room.players.map(p => p.id);
  
  // Deal 7 tiles to each player
  state.hands = {};
  playerIds.forEach((id) => {
    state.hands[id] = [];
    for (let i = 0; i < 7; i++) {
      if (state.bazar.length > 0) {
        state.hands[id].push(state.bazar.pop());
      }
    }
  });
  state.line = [];
  state.turnIndex = 0;
  state.winner = null;
}

// 4. UNO HELPERS
function drawUnoDeck() {
  const colors = ['red', 'green', 'blue', 'yellow'];
  const deck: { color: string; value: string; id: string }[] = [];
  let idCounter = 0;

  colors.forEach((color) => {
    // 0 card
    deck.push({ color, value: '0', id: `uno_${idCounter++}` });
    // 1-9 cards, two of each
    for (let i = 1; i <= 9; i++) {
      deck.push({ color, value: i.toString(), id: `uno_${idCounter++}` });
      deck.push({ color, value: i.toString(), id: `uno_${idCounter++}` });
    }
    // Action cards (Skip, Reverse, Draw Two)
    for (let i = 0; i < 2; i++) {
      deck.push({ color, value: 'skip', id: `uno_${idCounter++}` });
      deck.push({ color, value: 'reverse', id: `uno_${idCounter++}` });
      deck.push({ color, value: 'draw2', id: `uno_${idCounter++}` });
    }
  });

  // Wild and Wild Draw Four cards (4 of each)
  for (let i = 0; i < 4; i++) {
    deck.push({ color: 'wild', value: 'wild', id: `uno_${idCounter++}` });
    deck.push({ color: 'wild', value: 'wild4', id: `uno_${idCounter++}` });
  }

  // Shuffle Deck
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

function setupUnoGame(room: Room) {
  const state = room.gameState;
  const playerIds = room.players.map(p => p.id);

  // Deal 7 cards to players
  state.hands = {};
  playerIds.forEach((id) => {
    state.hands[id] = [];
    for (let i = 0; i < 7; i++) {
      if (state.deck.length > 0) {
        state.hands[id].push(state.deck.pop());
      }
    }
  });

  // Starting card from list that isn't a special Action/Wild card
  let startingCardIndex = state.deck.findIndex((card: any) => card.color !== 'wild' && !['skip', 'reverse', 'draw2'].includes(card.value));
  if (startingCardIndex === -1) startingCardIndex = 0;
  
  const initialCard = state.deck.splice(startingCardIndex, 1)[0];
  state.discardPile = [initialCard];
  state.currentColor = initialCard.color;
  state.currentValue = initialCard.value;
  state.turnIndex = 0;
  state.direction = 1;
  state.winner = null;
}

// 5. BACKGAMMON HELPERS
function getInitialBackgammonBoard() {
  // Backgammon standard 24 points layout:
  // Points are represented from 1 to 24
  // We specify count and color of checkers at each point
  // Empty array representing 25 indices (index 0 is unused, 1-24 are points)
  const points = Array(25).fill(null).map(() => ({ count: 0, color: '' as 'white' | 'black' | '' }));

  // White is moving: Point 1 -> 24. Black matches opposite point direction.
  // Standard initial placement:
  // Point 1: 2 White
  points[1] = { count: 2, color: 'white' };
  // Point 12: 5 White
  points[12] = { count: 5, color: 'white' };
  // Point 17: 3 White
  points[17] = { count: 3, color: 'white' };
  // Point 19: 5 White
  points[19] = { count: 5, color: 'white' };

  // Point 24: 2 Black
  points[24] = { count: 2, color: 'black' };
  // Point 13: 5 Black
  points[13] = { count: 5, color: 'black' };
  // Point 8: 3 Black
  points[8] = { count: 3, color: 'black' };
  // Point 6: 5 Black
  points[6] = { count: 5, color: 'black' };

  return {
    points,
    bar: { white: 0, black: 0 },
    borneOff: { white: 0, black: 0 },
  };
}
