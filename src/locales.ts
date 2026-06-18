export interface Translations {
  consoleName: string;
  selectLanguage: string;
  playLocal: string;
  playOnline: string;
  enterName: string;
  yourName: string;
  avatar: string;
  chooseGame: string;
  roomCode: string;
  createRoom: string;
  joinRoom: string;
  spectateRoom: string;
  invalidCode: string;
  players: string;
  spectators: string;
  turn: string;
  winner: string;
  gameOver: string;
  resetGame: string;
  chatPlaceholder: string;
  onlineNotice: string;
  connecting: string;
  roomFull: string;
  vsAI: string;
  passPlay: string;
  difficulty: string;
  easy: string;
  medium: string;
  hard: string;
  bazar: string;
  drawCard: string;
  skipTurn: string;
  illegalMove: string;
  unoSay: string;
  colorSelector: string;
  rollDice: string;
  diceRolled: string;
  bearOff: string;
  noMoves: string;
  games: {
    chess: string;
    checkers: string;
    domino: string;
    uno: string;
    backgammon: string;
    tictactoe: string;
    isimsehirhayvan: string;
    rockpaperscissors: string;
  };
  backToConsole: string;
  logoSubTitle: string;
  spectatingMode: string;
  gameStarted: string;
  waitingForPlayers: string;
}

export const translations: Record<'az' | 'tr' | 'en', Translations> = {
  az: {
    consoleName: "Konsol",
    selectLanguage: "Dili Seçin",
    playLocal: "Cihazda lokal oyna (AI / P2P)",
    playOnline: "Dostlarla otaq yaradıb oyna",
    enterName: "Oyunçunun Adı",
    yourName: "Adınız",
    avatar: "Profil Şəkli",
    chooseGame: "Konsol Oyunları",
    roomCode: "Otaq Kodu",
    createRoom: "Yeni Otaq Aç",
    joinRoom: "Otağa Qoşul",
    spectateRoom: "Dostu İzlə (Spectate)",
    invalidCode: "Yanlış otaq kodu daxil edilib!",
    players: "Oyunçular",
    spectators: "İzləyicilər",
    turn: "Növbə",
    winner: "Qalib",
    gameOver: "Oyun bitdi",
    resetGame: "Yenidən Başla",
    chatPlaceholder: "Mesajınızı bura yazın...",
    onlineNotice: "Onlayn rejimdə hərəkətlər real-vaxtda sinxronlaşır.",
    connecting: "Bağlantı qurulur...",
    roomFull: "Bu otaq artıq doludur!",
    vsAI: "Süni İntellektə Qarşı",
    passPlay: "Pass & Play (Eyni telefonda oyna)",
    difficulty: "Çətinlik",
    easy: "Asan",
    medium: "Orta",
    hard: "Çətin",
    bazar: "Bazar (Daş Çək)",
    drawCard: "Kart Çək",
    skipTurn: "Növbəni Keç",
    illegalMove: "Qeyri-qanuni gediş!",
    unoSay: "UNO de!",
    colorSelector: "Rəng Seçin",
    rollDice: "Zər At",
    diceRolled: "Zərlər",
    bearOff: "Daşları Çıxar",
    noMoves: "Gediş Yoxdur (Pas)",
    games: {
      chess: "Şahmat (Chess)",
      checkers: "Dama (Checkers)",
      domino: "Domino (Telefon)",
      uno: "Uno Kart Oyunu",
      backgammon: "Nərd (Backgammon)",
      tictactoe: "X-O Oyunu (Tic-Tac-Toe)",
      isimsehirhayvan: "Ad Şəhər Heyvan",
      rockpaperscissors: "Daş Kağız Qayçı",
    },
    backToConsole: "Menyuya Qayıt",
    logoSubTitle: "Retro Avadanlıq Portativ Oyun Konsolu",
    spectatingMode: "İzləmə rejimindəsiniz",
    gameStarted: "Oyun başladı!",
    waitingForPlayers: "Digər oyunçunun qoşulması gözlənilir...",
  },
  tr: {
    consoleName: "Konsol",
    selectLanguage: "Dil Seçiniz",
    playLocal: "Cihazda lokal oyna (AI / P2P)",
    playOnline: "Dostlarla oda kurup oyna",
    enterName: "Oyuncu Adı",
    yourName: "Adınız",
    avatar: "Profil Resmi",
    chooseGame: "Konsol Oyunları",
    roomCode: "Oda Kodu",
    createRoom: "Yeni Oda Oluştur",
    joinRoom: "Odaya Katıl",
    spectateRoom: "Dostu İzle (Spectating)",
    invalidCode: "Geçersiz oda kodu girildi!",
    players: "Oyuncular",
    spectators: "İzleyiciler",
    turn: "Sıra",
    winner: "Kazanan",
    gameOver: "Oyun Bitti",
    resetGame: "Yeniden Başlat",
    chatPlaceholder: "Sohbete yazın...",
    onlineNotice: "Çevrimiçi modda hareketler gerçek zamanlı senkronize olur.",
    connecting: "Bağlantı kuruluyor...",
    roomFull: "Oda zaten dolu!",
    vsAI: "Yapay Zekaya Karşı",
    passPlay: "Pass & Play (Aynı telefonda oyna)",
    difficulty: "Zorluk",
    easy: "Kolay",
    medium: "Orta",
    hard: "Zor",
    bazar: "Bazar (Taş Çek)",
    drawCard: "Kart Çek",
    skipTurn: "Sırayı Geç",
    illegalMove: "Geçersiz Hamle!",
    unoSay: "UNO de!",
    colorSelector: "Renk Seçin",
    rollDice: "Zar At",
    diceRolled: "Zarlar",
    bearOff: "Pulları Topla",
    noMoves: "Hamle Yok",
    games: {
      chess: "Satranç (Chess)",
      checkers: "Dama (Checkers)",
      domino: "Domino Oyunu",
      uno: "Uno Kart Oyunu",
      backgammon: "Tavla (Backgammon)",
      tictactoe: "XO Oyunu (Tic-Tac-Toe)",
      isimsehirhayvan: "İsim Şehir Hayvan",
      rockpaperscissors: "Taş Kağıt Makas",
    },
    backToConsole: "Menüye Dön",
    logoSubTitle: "Retro Taşınabilir Oyun Konsolu",
    spectatingMode: "Yalnızca İzliyorsunuz",
    gameStarted: "Oyun başladı!",
    waitingForPlayers: "Diğer oyuncunun katılması bekleniyor...",
  },
  en: {
    consoleName: "Konsol",
    selectLanguage: "Select Language",
    playLocal: "Play offline (Local vs AI / P2P)",
    playOnline: "Play with friends (Online PvP)",
    enterName: "Gamer Tag",
    yourName: "Your Name",
    avatar: "Avatar Icon",
    chooseGame: "Console Games",
    roomCode: "Room Code",
    createRoom: "Create Game Room",
    joinRoom: "Join Room",
    spectateRoom: "Spectate Friend",
    invalidCode: "Invalid room code entered!",
    players: "Gamers",
    spectators: "Spectators",
    turn: "Turn",
    winner: "Winner",
    gameOver: "Game Over",
    resetGame: "Restart Match",
    chatPlaceholder: "Send a message...",
    onlineNotice: "Moves are synchronized instantly.",
    connecting: "Connecting...",
    roomFull: "This room is full!",
    vsAI: "Against AI Bot",
    passPlay: "Pass & Play (Same phone)",
    difficulty: "Difficulty",
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
    bazar: "Bazar (Draw domino)",
    drawCard: "Draw Card",
    skipTurn: "Skip Turn",
    illegalMove: "Illegal Move!",
    unoSay: "Call UNO!",
    colorSelector: "Choose Color",
    rollDice: "Roll Dice",
    diceRolled: "Dice",
    bearOff: "Bear Off Checkers",
    noMoves: "No Moves (Pass)",
    games: {
      chess: "Chess Classic",
      checkers: "Checkers Classic",
      domino: "Domino phone rules",
      uno: "Uno Party Game",
      backgammon: "Backgammon (Nard)",
      tictactoe: "Tic-Tac-Toe Game",
      isimsehirhayvan: "Name Place Animal",
      rockpaperscissors: "Rock Paper Scissors",
    },
    backToConsole: "Back to Home",
    logoSubTitle: "Retro Handheld Gaming Console",
    spectatingMode: "You are spectating",
    gameStarted: "Battle started!",
    waitingForPlayers: "Waiting for player 2 to join...",
  }
};
