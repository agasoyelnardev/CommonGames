import React, { useState, useEffect, useRef } from 'react';
import { Translations } from '../locales';

interface Answers {
  name: string;
  city: string;
  animal: string;
  plant: string;
  object: string;
}

interface GameState {
  currentLetter: string;
  timeLeft: number;
  isActive: boolean;
  roundPhase: 'setup' | 'player1_turn' | 'player2_turn' | 'evaluation' | 'completed';
  player1Answers: Answers;
  player2Answers: Answers;
  aiAnswers: Answers;
  scores: {
    player1: Record<keyof Answers, number>;
    player2: Record<keyof Answers, number>;
    ai: Record<keyof Answers, number>;
  };
  p1Evaluated: Record<keyof Answers, boolean>;
  p2Evaluated: Record<keyof Answers, boolean>;
  aiEvaluated: Record<keyof Answers, boolean>;
}

interface IsimSehirHayvanGameProps {
  translations: Translations;
  gameState: any;
  onGameStateChange: (newState: any) => void;
  lang: 'az' | 'tr' | 'en';
  isAiOpponent: boolean;
}

// Comprehensive vocabulary database to generate valid offline answers for AI and facilitate verification hints.
const VOCABULARY: Record<'az' | 'tr' | 'en', Record<string, Answers>> = {
  az: {
    A: { name: 'Aydın', city: 'Ağdam', animal: 'Aslan', plant: 'Alma', object: 'Açar' },
    B: { name: 'Babək', city: 'Bakı', animal: 'Bəbir', plant: 'Banan', object: 'Bilezik' },
    C: { name: 'Cavid', city: 'Cəlilabad', animal: 'Ceyran', plant: 'Cəfəri', object: 'Cırtdan' },
    D: { name: 'Davud', city: 'Dəvəçi', animal: 'Delfin', plant: 'Draw', object: 'Daraq' }, // Let's simplify plant 'Darı'
    E: { name: 'Elnur', city: 'Evlax', animal: 'Eşşək', plant: 'Ezgil', object: 'Eynək' },
    F: { name: 'Fərid', city: 'Füzuli', animal: 'Fil', plant: 'Fındıq', object: 'Fənər' },
    G: { name: 'Gündüz', city: 'Gəncə', animal: 'Göyərçin', plant: 'Gül', object: 'Güzgü' },
    H: { name: 'Həsən', city: 'Horadiz', animal: 'Hörümçək', plant: 'Hamilə', object: 'Havan' },
    I: { name: 'İlqar', city: 'İsmayıllı', animal: 'İlbiz', plant: 'İydə', object: 'İynə' },
    K: { name: 'Kamil', city: 'Kəlbəcər', animal: 'Kəngər', plant: 'Kələm', object: 'Kürək' },
    L: { name: 'Lalə', city: 'Lənkəran', animal: 'Lama', plant: 'Limon', object: 'Lopa' },
    M: { name: 'Murad', city: 'Mingeçevir', animal: 'Meymun', plant: 'Moruq', object: 'Masa' },
    N: { name: 'Nadir', city: 'Naxçıvan', animal: 'Nərə', plant: 'Nar', object: 'Nərdivan' },
    O: { name: 'Oqtay', city: 'Oğuz', animal: 'Ofis', plant: 'Otsu', object: 'Oyuncaq' },
    P: { name: 'Pərviz', city: 'Pretoriya', animal: 'Pələng', plant: 'Portuqal', object: 'Pult' },
    R: { name: 'Rauf', city: 'Roma', animal: 'Rind', plant: 'Reyhan', object: 'Rendə' },
    S: { name: 'Samir', city: 'Sumqayıt', animal: 'Sərçə', plant: 'Söyüd', object: 'Süpürgə' },
    T: { name: 'Tofiq', city: 'Tovuz', animal: 'Tülkü', plant: 'Turp', object: 'Telefon' },
    U: { name: 'Uğur', city: 'Ucar', animal: 'Ulaq', plant: 'Uşqun', object: 'Ulduz' },
    V: { name: 'Vüsal', city: 'Vatikan', animal: 'Vaşaq', plant: 'Vələs', object: 'Velosiped' },
    Y: { name: 'Yusif', city: 'Yevlax', animal: 'Yenot', plant: 'Yemiş', object: 'Yorğan' },
    Z: { name: 'Zaur', city: 'Zaqatala', animal: 'Zürafə', plant: 'Zəfəran', object: 'Zəncir' },
  },
  tr: {
    A: { name: 'Ahmet', city: 'Ankara', animal: 'Aslan', plant: 'Armut', object: 'Anahtar' },
    B: { name: 'Burak', city: 'Bursa', animal: 'Baykuş', plant: 'Biber', object: 'Bıçak' },
    C: { name: 'Can', city: 'Ceyhan', animal: 'Ceylan', plant: 'Ceviz', object: 'Ceket' },
    D: { name: 'Deniz', city: 'Denizli', animal: 'Deve', plant: 'Dereotu', object: 'Defter' },
    E: { name: 'Emre', city: 'Edirne', animal: 'Eşek', plant: 'Elma', object: 'Eldiven' },
    F: { name: 'Fatih', city: 'Fethiye', animal: 'Fil', plant: 'Fesleğen', object: 'Fener' },
    G: { name: 'Gökhan', city: 'Gaziantep', animal: 'Geyik', plant: 'Gül', object: 'Gözlük' },
    H: { name: 'Hakan', city: 'Hatay', animal: 'Horoz', plant: 'Havuç', object: 'Halı' },
    I: { name: 'Irmak', city: 'Isparta', animal: 'Istakoz', plant: 'Ihlamur', object: 'Isbanya' },
    K: { name: 'Kemal', city: 'Kars', animal: 'Kedi', plant: 'Karpuz', object: 'Kaşık' },
    L: { name: 'Levent', city: 'Lüleburgaz', animal: 'Lama', plant: 'Limon', object: 'Lamba' },
    M: { name: 'Murat', city: 'Mersin', animal: 'Maymun', plant: 'Mandalina', object: 'Masa' },
    N: { name: 'Nuri', city: 'Niğde', animal: 'Narin', plant: 'Nane', object: 'Nevresim' },
    O: { name: 'Onur', city: 'Ordu', animal: 'Oğlak', plant: 'Ot', object: 'Oyuncak' },
    P: { name: 'Pelin', city: 'Paris', animal: 'Panter', plant: 'Portakal', object: 'Paspas' },
    R: { name: 'Recep', city: 'Rize', animal: 'Rıfkı', plant: 'Reyhan', object: 'Rende' },
    S: { name: 'Sinan', city: 'Sivas', animal: 'Sinek', plant: 'Soğan', object: 'Süpürge' },
    T: { name: 'Tolga', city: 'Trabzon', animal: 'Tavşan', plant: 'Turp', object: 'Tarak' },
    U: { name: 'Umut', city: 'Uşak', animal: 'Uskumru', plant: 'Un', object: 'Uçurtma' },
    V: { name: 'Volkan', city: 'Van', animal: 'Vaşaq', plant: 'Vişne', object: 'Vazo' },
    Y: { name: 'Yasin', city: 'Yozgat', animal: 'Yılan', plant: 'Yonca', object: 'Yastık' },
    Z: { name: 'Zeynep', city: 'Zonguldak', animal: 'Zürafa', plant: 'Zencefil', object: 'Zil' },
  },
  en: {
    A: { name: 'Adam', city: 'Amsterdam', animal: 'Ant', plant: 'Apple', object: 'Anchor' },
    B: { name: 'Ben', city: 'Boston', animal: 'Bear', plant: 'Banana', object: 'Book' },
    C: { name: 'Charlie', city: 'Chicago', animal: 'Cat', plant: 'Cherry', object: 'Cup' },
    D: { name: 'Daniel', city: 'Dublin', animal: 'Dog', plant: 'Daffodil', object: 'Desk' },
    E: { name: 'Ethan', city: 'Edinburgh', animal: 'Elephant', plant: 'Elderberry', object: 'Eraser' },
    F: { name: 'Frank', city: 'Florence', animal: 'Fox', plant: 'Fig', object: 'Fork' },
    G: { name: 'George', city: 'Geneva', animal: 'Giraffe', plant: 'Grape', object: 'Glass' },
    H: { name: 'Harry', city: 'Helsinki', animal: 'Horse', plant: 'Hazelnut', object: 'Hammer' },
    I: { name: 'Ian', city: 'Istanbul', animal: 'Iguana', plant: 'Ivy', object: 'Ink' },
    K: { name: 'Kevin', city: 'Kyoto', animal: 'Kangaroo', plant: 'Kiwi', object: 'Key' },
    L: { name: 'Leo', city: 'London', animal: 'Lion', plant: 'Lemon', object: 'Lamp' },
    M: { name: 'Max', city: 'Madrid', animal: 'Monkey', plant: 'Melon', object: 'Mirror' },
    N: { name: 'Noah', city: 'New York', animal: 'Nightingale', plant: 'Nectarine', object: 'Needle' },
    O: { name: 'Oliver', city: 'Oslo', animal: 'Owl', plant: 'Oak', object: 'Oven' },
    P: { name: 'Peter', city: 'Paris', animal: 'Panda', plant: 'Peach', object: 'Pen' },
    R: { name: 'Ryan', city: 'Rome', animal: 'Rabbit', plant: 'Rose', object: 'Ruler' },
    S: { name: 'Sam', city: 'Sydney', animal: 'Snake', plant: 'Strawberry', object: 'Spoon' },
    T: { name: 'Thomas', city: 'Tokyo', animal: 'Tiger', plant: 'Tomato', object: 'Table' },
    U: { name: 'Ulysses', city: 'Utrecht', animal: 'Urchin', plant: 'Umbrella pine', object: 'Umbrella' },
    V: { name: 'Victor', city: 'Venice', animal: 'Viper', plant: 'Vine', object: 'Vase' },
    Y: { name: 'Yosef', city: 'Yokohama', animal: 'Yak', plant: 'Yam', object: 'Yarn' },
    Z: { name: 'Zach', city: 'Zurich', animal: 'Zebra', plant: 'Zucchini', object: 'Zipper' },
  },
};

const CATEGORIES_LABELS = {
  az: { name: 'Ad (İsim)', city: 'Şəhər / Ölkə', animal: 'Heyvan', plant: 'Bitki / Meyvə', object: 'Əşya' },
  tr: { name: 'İsim (Ad)', city: 'Şehir / Ülke', animal: 'Hayvan', plant: 'Bitki / Meyve', object: 'Eşya' },
  en: { name: 'Name', city: 'City / Country', animal: 'Animal', plant: 'Plant / Fruit', object: 'Object' },
};

const TITLE_LABELS = {
  az: {
    drawLetter: 'Hərf Seç',
    startTimer: 'Növbəni Başlat',
    inputField: 'Cavablarınızı daxil edin',
    timeRemaining: 'Qalan vaxt',
    submitAnswers: 'Cavabları Göndər',
    evalTitle: 'Cavabları Qiymətləndir',
    p1Label: '1. Oyunçu',
    p2Label: '2. Oyunçu',
    aiLabel: 'Süni İntellekt',
    winnerScore: 'Qalib Hesabı',
    timerWarn: 'Tez ol, vaxt gedir!',
    enterForLetter: 'Hərfi ilə başlayan cavablar yazın:',
    correctCheck: 'Düzdür?',
    restart: 'Yeni Raund',
    p1Turn: '1. Oyunçunun Növbəsi',
    p2Turn: '2. Oyunçunun Növbəsi (Cihazı ötürün)',
  },
  tr: {
    drawLetter: 'Harf Seç',
    startTimer: 'Sırayı Başlat',
    inputField: 'Cevaplarınızı girin',
    timeRemaining: 'Kalan Süre',
    submitAnswers: 'Cevapları Gönder',
    evalTitle: 'Cevapları Değerlendir',
    p1Label: '1. Oyuncu',
    p2Label: '2. Oyuncu',
    aiLabel: 'Yapay Zeka',
    winnerScore: 'Kazanan Skoru',
    timerWarn: 'Çabuk ol, süre akıyor!',
    enterForLetter: 'Harfi ile başlayan cevaplar girin:',
    correctCheck: 'Doğru mu?',
    restart: 'Yeni El',
    p1Turn: '1. Oyuncunun Sırası',
    p2Turn: '2. Oyuncunun Sırası (Telefonu verin)',
  },
  en: {
    drawLetter: 'Pick Letter',
    startTimer: 'Start Turn',
    inputField: 'Enter your answers',
    timeRemaining: 'Time Left',
    submitAnswers: 'Submit Answers',
    evalTitle: 'Evaluate Answers',
    p1Label: 'Player 1',
    p2Label: 'Player 2',
    aiLabel: 'AI Component',
    winnerScore: 'Winner Score',
    timerWarn: 'Hark, timer is running!',
    enterForLetter: 'Enter answers starting with:',
    correctCheck: 'Correct?',
    restart: 'New Round',
    p1Turn: "Player 1's Turn",
    p2Turn: "Player 2's Turn (Pass the device)",
  },
};

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'Y', 'Z'];

export default function IsimSehirHayvanGame({
  translations,
  gameState,
  onGameStateChange,
  lang,
  isAiOpponent,
}: IsimSehirHayvanGameProps) {
  
  const state: GameState = gameState || {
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

  const [localAnswers, setLocalAnswers] = useState<Answers>({
    name: '',
    city: '',
    animal: '',
    plant: '',
    object: '',
  });

  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const labels = TITLE_LABELS[lang] || TITLE_LABELS.en;
  const categories = CATEGORIES_LABELS[lang] || CATEGORIES_LABELS.en;

  // Sync to outer wrapper helper
  const updateState = (newFields: Partial<GameState>) => {
    onGameStateChange({
      ...state,
      ...newFields,
    });
  };

  // Timer logic loop
  useEffect(() => {
    if (state.isActive && state.timeLeft > 0) {
      timerRef.current = setInterval(() => {
        onGameStateChange({
          ...state,
          timeLeft: state.timeLeft - 1,
        });
      }, 1000);
    } else if (state.timeLeft === 0 && state.isActive) {
      handleTimeExpired();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.isActive, state.timeLeft]);

  const handleTimeExpired = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    submitAnswers();
  };

  const drawRandomLetter = () => {
    if (isSpinning) return;
    setIsSpinning(true);

    let count = 0;
    const interval = setInterval(() => {
      const tempLetter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
      updateState({ currentLetter: tempLetter });
      count++;
      if (count > 12) {
        clearInterval(interval);
        const finalLetter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
        setIsSpinning(false);
        onGameStateChange({
          ...state,
          currentLetter: finalLetter,
          timeLeft: 60,
          isActive: true,
          roundPhase: 'player1_turn',
          player1Answers: { name: '', city: '', animal: '', plant: '', object: '' },
          player2Answers: { name: '', city: '', animal: '', plant: '', object: '' },
        });
        setLocalAnswers({ name: '', city: '', animal: '', plant: '', object: '' });
      }
    }, 100);
  };

  const handleInputChange = (field: keyof Answers, val: string) => {
    setLocalAnswers((prev) => ({
      ...prev,
      [field]: val,
    }));
  };

  const submitAnswers = () => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (state.roundPhase === 'player1_turn') {
      if (isAiOpponent) {
        // AI directly writes its response offline using VOCABULARY
        const aiVocab = VOCABULARY[lang][state.currentLetter] || {
          name: state.currentLetter + '...',
          city: state.currentLetter + '...',
          animal: state.currentLetter + '...',
          plant: state.currentLetter + '...',
          object: state.currentLetter + '...',
        };

        // Determine correct initial-letter validation scores
        const validateAnswer = (ans: string): boolean => {
          if (!ans.trim()) return false;
          return ans.trim().toUpperCase().startsWith(state.currentLetter.toUpperCase());
        };

        const p1Eval = {
          name: validateAnswer(localAnswers.name),
          city: validateAnswer(localAnswers.city),
          animal: validateAnswer(localAnswers.animal),
          plant: validateAnswer(localAnswers.plant),
          object: validateAnswer(localAnswers.object),
        };

        const aiEval = {
          name: true,
          city: true,
          animal: true,
          plant: true,
          object: true,
        };

        onGameStateChange({
          ...state,
          player1Answers: localAnswers,
          aiAnswers: aiVocab,
          isActive: false,
          roundPhase: 'evaluation',
          p1Evaluated: p1Eval,
          aiEvaluated: aiEval,
        });
      } else {
        // Prepare local 2-Player turn transition swap
        onGameStateChange({
          ...state,
          player1Answers: localAnswers,
          timeLeft: 60,
          isActive: true,
          roundPhase: 'player2_turn',
        });
        setLocalAnswers({ name: '', city: '', animal: '', plant: '', object: '' });
      }
    } else if (state.roundPhase === 'player2_turn') {
      const validateAnswer = (ans: string): boolean => {
        if (!ans.trim()) return false;
        return ans.trim().toUpperCase().startsWith(state.currentLetter.toUpperCase());
      };

      const p1Eval = {
        name: validateAnswer(state.player1Answers.name),
        city: validateAnswer(state.player1Answers.city),
        animal: validateAnswer(state.player1Answers.animal),
        plant: validateAnswer(state.player1Answers.plant),
        object: validateAnswer(state.player1Answers.object),
      };

      const p2Eval = {
        name: validateAnswer(localAnswers.name),
        city: validateAnswer(localAnswers.city),
        animal: validateAnswer(localAnswers.animal),
        plant: validateAnswer(localAnswers.plant),
        object: validateAnswer(localAnswers.object),
      };

      onGameStateChange({
        ...state,
        player2Answers: localAnswers,
        isActive: false,
        roundPhase: 'evaluation',
        p1Evaluated: p1Eval,
        p2Evaluated: p2Eval,
      });
    }
  };

  const calculateAutoScores = () => {
    const keys: (keyof Answers)[] = ['name', 'city', 'animal', 'plant', 'object'];
    const newScores = {
      player1: { name: 0, city: 0, animal: 0, plant: 0, object: 0 },
      player2: { name: 0, city: 0, animal: 0, plant: 0, object: 0 },
      ai: { name: 0, city: 0, animal: 0, plant: 0, object: 0 },
    };

    keys.forEach((key) => {
      const p1Correct = state.p1Evaluated[key];

      if (isAiOpponent) {
        const aiCorrect = state.aiEvaluated[key];
        const p1Ans = state.player1Answers[key].trim().toLowerCase();
        const aiAns = state.aiAnswers[key].trim().toLowerCase();

        if (p1Correct && aiCorrect) {
          if (p1Ans === aiAns) {
            newScores.player1[key] = 5;
            newScores.ai[key] = 5;
          } else {
            newScores.player1[key] = 10;
            newScores.ai[key] = 10;
          }
        } else {
          if (p1Correct) newScores.player1[key] = 10;
          if (aiCorrect) newScores.ai[key] = 10;
        }
      } else {
        const p2Correct = state.p2Evaluated[key];
        const p1Ans = state.player1Answers[key].trim().toLowerCase();
        const p2Ans = state.player2Answers[key].trim().toLowerCase();

        if (p1Correct && p2Correct) {
          if (p1Ans === p2Ans) {
            newScores.player1[key] = 5;
            newScores.player2[key] = 5;
          } else {
            newScores.player1[key] = 10;
            newScores.player2[key] = 10;
          }
        } else {
          if (p1Correct) newScores.player1[key] = 10;
          if (p2Correct) newScores.player2[key] = 10;
        }
      }
    });

    onGameStateChange({
      ...state,
      scores: newScores,
      roundPhase: 'completed',
    });
  };

  const toggleEvaluated = (player: 'p1' | 'p2' | 'ai', field: keyof Answers) => {
    if (player === 'p1') {
      onGameStateChange({
        ...state,
        p1Evaluated: { ...state.p1Evaluated, [field]: !state.p1Evaluated[field] },
      });
    } else if (player === 'p2') {
      onGameStateChange({
        ...state,
        p2Evaluated: { ...state.p2Evaluated, [field]: !state.p2Evaluated[field] },
      });
    } else if (player === 'ai') {
      onGameStateChange({
        ...state,
        aiEvaluated: { ...state.aiEvaluated, [field]: !state.aiEvaluated[field] },
      });
    }
  };

  const getSumScore = (player: 'p1' | 'p2' | 'ai') => {
    const list = state.scores[player === 'p1' ? 'player1' : player === 'p2' ? 'player2' : 'ai'];
    return Object.values(list).reduce((a, b) => a + b, 0);
  };

  const restartRound = () => {
    onGameStateChange({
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
    });
    setLocalAnswers({ name: '', city: '', animal: '', plant: '', object: '' });
  };

  return (
    <div className="flex flex-col items-center p-1 w-full max-w-md mx-auto justify-between flex-1 h-full min-h-[400px] gap-2 font-sans animate-fade-in relative text-white">

      {/* PHASE 1: Setup - Pick random letter */}
      {state.roundPhase === 'setup' && (
        <div className="flex-1 flex flex-col justify-center items-center text-center space-y-6 select-none w-full">
          <div className="mb-2">
            <h3 className="text-sm font-black text-indigo-400 tracking-widest uppercase mb-1">
              {translations.games.isimsehirhayvan}
            </h3>
            <p className="text-[10px] text-white/50 uppercase tracking-widest leading-none">
              {isAiOpponent ? labels.aiLabel : 'Pass & Play'}
            </p>
          </div>

          <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-[#121216] to-[#151522] border-2 border-indigo-500/20 shadow-[0_0_30px_rgba(99,102,241,0.2)] flex items-center justify-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
            <span className={`text-6xl font-black italic text-indigo-100 ${isSpinning ? 'animate-bounce' : ''}`}>
              {state.currentLetter || '?'}
            </span>
          </div>

          <button
            id="btn-drawn-letter"
            onClick={drawRandomLetter}
            disabled={isSpinning}
            className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl active:scale-95 duration-150 transition-all shadow-lg border border-indigo-500/30"
          >
            🎲 {isSpinning ? 'SPINNING...' : labels.drawLetter}
          </button>
        </div>
      )}

      {/* PHASE 2: ACTIVE WORD FILL-IN PANEL */}
      {(state.roundPhase === 'player1_turn' || state.roundPhase === 'player2_turn') && (
        <div className="flex-1 flex flex-col w-full justify-between py-1 px-1">
          
          {/* Header Indicators */}
          <div className="flex justify-between items-center select-none w-full border-b border-white/5 pb-2 mb-2">
            <div>
              <span className="text-[9px] text-indigo-400 font-black uppercase tracking-widest block">
                {state.roundPhase === 'player1_turn' ? labels.p1Turn : labels.p2Turn}
              </span>
              <span className="text-white text-xs font-bold font-mono">
                {labels.enterForLetter} <strong className="text-xl text-yellow-400 font-extrabold ml-1">{state.currentLetter}</strong>
              </span>
            </div>
            
            {/* Real-time responsive circular timer block */}
            <div className={`flex flex-col items-center px-3 py-1 bg-black/40 border rounded-xl shadow-inner ${state.timeLeft < 15 ? 'border-red-500/60 text-red-400 animate-pulse' : 'border-indigo-500/20'}`}>
              <span className="text-[8px] font-black uppercase tracking-widest">{labels.timeRemaining}</span>
              <span className="text-base font-mono font-black">{state.timeLeft}s</span>
            </div>
          </div>

          {/* Form input fields */}
          <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
            {(Object.keys(categories) as Array<keyof Answers>).map((key) => {
              const placeholderText = `${state.currentLetter}...`;
              return (
                <div key={key} className="flex flex-col gap-1 bg-[#121216] p-2 rounded-xl border border-white/5">
                  <span className="text-[9px] text-indigo-400 font-black uppercase tracking-wider">{categories[key]}</span>
                  <input
                    id={`input-cat-${key}`}
                    type="text"
                    value={localAnswers[key]}
                    onChange={(e) => handleInputChange(key, e.target.value)}
                    placeholder={placeholderText}
                    className="w-full bg-black/40 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-white/95 font-bold focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          <button
            id="btn-submit-answers"
            onClick={submitAnswers}
            className="w-full mt-3 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg border border-indigo-500/20 transition duration-150 active:scale-95"
          >
            ✅ {labels.submitAnswers}
          </button>
        </div>
      )}

      {/* PHASE 3: MANUAL REVIEW / SELF-EVALUATION */}
      {state.roundPhase === 'evaluation' && (
        <div className="flex-1 flex flex-col w-full justify-between py-1 px-1">
          <div className="text-center select-none border-b border-white/5 pb-2 mb-2">
            <h4 className="text-xs font-black text-indigo-300 tracking-wider uppercase mb-0.5">{labels.evalTitle}</h4>
            <p className="text-[9px] text-white/40 uppercase tracking-widest">Verify initial letter matches "{state.currentLetter}"</p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {(Object.keys(categories) as Array<keyof Answers>).map((key) => {
              const p1Ans = state.player1Answers[key] || '-';
              const p2Ans = state.player2Answers[key] || '-';
              const aiAns = state.aiAnswers[key] || '-';

              return (
                <div key={key} className="bg-[#121216] border border-white/5 p-2.5 rounded-2xl space-y-2.5">
                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider block border-b border-white/5 pb-1">
                    {categories[key]}
                  </span>

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    {/* Player 1 Row check */}
                    <div className="flex items-center justify-between bg-black/40 p-1.5 rounded-lg border border-white/5">
                      <div className="truncate max-w-[100px]">
                        <span className="text-[8px] text-white/40 uppercase font-black block">{labels.p1Label}</span>
                        <strong className="text-white/95 truncate font-mono">{p1Ans}</strong>
                      </div>
                      <button
                        id={`btn-eval-p1-${key}`}
                        onClick={() => toggleEvaluated('p1', key)}
                        className={`px-2 py-1 rounded font-black text-[8px] uppercase ${state.p1Evaluated[key] ? 'bg-emerald-600 text-white' : 'bg-red-900/40 text-red-400'}`}
                      >
                        {state.p1Evaluated[key] ? 'OK' : 'ERR'}
                      </button>
                    </div>

                    {/* Opposition Check Column */}
                    {isAiOpponent ? (
                      <div className="flex items-center justify-between bg-black/40 p-1.5 rounded-lg border border-white/5">
                        <div className="truncate max-w-[100px]">
                          <span className="text-[8px] text-indigo-400 uppercase font-black block">{labels.aiLabel}</span>
                          <strong className="text-indigo-200 truncate font-mono">{aiAns}</strong>
                        </div>
                        <button
                          id={`btn-eval-ai-${key}`}
                          onClick={() => toggleEvaluated('ai', key)}
                          className={`px-2 py-1 rounded font-black text-[8px] uppercase ${state.aiEvaluated[key] ? 'bg-emerald-600 text-white' : 'bg-red-900/40 text-red-400'}`}
                        >
                          {state.aiEvaluated[key] ? 'OK' : 'ERR'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between bg-black/40 p-1.5 rounded-lg border border-white/5">
                        <div className="truncate max-w-[100px]">
                          <span className="text-[8px] text-purple-400 uppercase font-black block">{labels.p2Label}</span>
                          <strong className="text-white/95 truncate font-mono">{p2Ans}</strong>
                        </div>
                        <button
                          id={`btn-eval-p2-${key}`}
                          onClick={() => toggleEvaluated('p2', key)}
                          className={`px-2 py-1 rounded font-black text-[8px] uppercase ${state.p2Evaluated[key] ? 'bg-emerald-600 text-white' : 'bg-red-900/40 text-red-400'}`}
                        >
                          {state.p2Evaluated[key] ? 'OK' : 'ERR'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            id="btn-eval-calculate"
            onClick={calculateAutoScores}
            className="w-full mt-3 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg border border-indigo-500/20 active:scale-95 transition-all text-center"
          >
            🗳️ SCORES & COMPLETE ROUND
          </button>
        </div>
      )}

      {/* PHASE 4: COMPLETED SUMMARY / ROUND HIGHLIGHTS */}
      {state.roundPhase === 'completed' && (
        <div className="flex-1 flex flex-col w-full justify-between py-1 px-1 select-none">
          <div className="text-center border-b border-white/5 pb-2 mb-2">
            <h3 className="text-sm font-black text-emerald-450 tracking-wider uppercase mb-0.5 block">Round Completed</h3>
            <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Letter: {state.currentLetter}</span>
          </div>

          {/* Scores Overview Column Layout */}
          <div className="flex-1 flex flex-col justify-center space-y-4">
            
            {/* Player 1 summary */}
            <div className="bg-[#121216] border border-[#1b1b26] p-4 rounded-2xl flex justify-between items-center shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600/10 border border-indigo-500/20 rounded-xl flex items-center justify-center text-xl text-indigo-400">
                  👤
                </div>
                <div>
                  <h4 className="font-black text-xs text-white/95 uppercase tracking-wide leading-none">{labels.p1Label}</h4>
                  <span className="text-[9px] text-white/40 block mt-1 uppercase tracking-wider">Unique Match Score Rules</span>
                </div>
              </div>
              <span className="text-2xl font-mono font-black text-indigo-300">{getSumScore('p1')} PTS</span>
            </div>

            {/* AI or Player 2 Opposition Summary */}
            {isAiOpponent ? (
              <div className="bg-[#121216] border border-[#1b1b26] p-4 rounded-2xl flex justify-between items-center shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-600/10 border border-purple-500/20 rounded-xl flex items-center justify-center text-xl text-purple-400">
                    🤖
                  </div>
                  <div>
                    <h4 className="font-black text-xs text-indigo-300 uppercase tracking-wide leading-none">{labels.aiLabel}</h4>
                    <span className="text-[9px] text-white/40 block mt-1 uppercase tracking-wider">Vocabulary match rating</span>
                  </div>
                </div>
                <span className="text-2xl font-mono font-black text-indigo-400">{getSumScore('ai')} PTS</span>
              </div>
            ) : (
              <div className="bg-[#121216] border border-[#1b1b26] p-4 rounded-2xl flex justify-between items-center shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-600/10 border border-purple-500/20 rounded-xl flex items-center justify-center text-xl text-purple-400">
                    👥
                  </div>
                  <div>
                    <h4 className="font-black text-xs text-purple-300 uppercase tracking-wide leading-none">{labels.p2Label}</h4>
                    <span className="text-[9px] text-white/40 block mt-1 uppercase tracking-wider">Pass & play scores sync</span>
                  </div>
                </div>
                <span className="text-2xl font-mono font-black text-purple-400">{getSumScore('p2')} PTS</span>
              </div>
            )}
            
          </div>

          <button
            id="btn-restart-round"
            onClick={restartRound}
            className="w-full mt-3 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg border border-indigo-500/20 active:scale-95 transition duration-150"
          >
            🔄 {labels.restart}
          </button>
        </div>
      )}

    </div>
  );
}
