const { Topic, Question } = require('../models');
const { generateJoinCode } = require('../utils/joinCode');
const LIVE_GAME_DATA = require('../data/liveGameData.json');

// Canlı oyun (Live Game) oturumları tamamen bellekte tutulur — kısa ömürlü, tek sunucu
// örneği için ayrı bir Mongoose modeli gereksiz karmaşıklık olurdu.
const sessions = new Map();

const QUESTIONS_PER_GAME = 10;
const QUESTION_DURATION_MS = 20000;
const REVEAL_DURATION_MS = 4000;
const MATCH_PAIRS_PER_ROUND = 5;

// Oyun türleri (Oyun Merkezi'ndeki tek kişilik oyunlarla aynı dört tür).
// Her sorunun bir "kind"ı vardır:
//   choice  { title, options, correctAnswer, correctStatement? } — Hızlı Test, Doğru/Yanlış
//   builder { title, tokens, correctAnswer }                    — Cümle Kur (cevap: kelime sırası)
//   match   { title, pairs, left, right }                       — Kelime Eşleştir (cevap: [en, tr] çiftleri)
// category: türün kullandığı bölüm sabitse (Cümle Kur hep dil bilgisi, Eşleştir hep kelime).
const GAME_TYPES = {
  quiz: { durationMs: QUESTION_DURATION_MS, count: QUESTIONS_PER_GAME, title: 'Live Quiz' },
  truefalse: { durationMs: 12000, count: QUESTIONS_PER_GAME, title: 'Live True/False' },
  builder: { durationMs: 30000, count: 8, title: 'Live Sentence Builder', category: 'grammar' },
  match: { durationMs: 40000, count: 5, title: 'Live Word Match', category: 'vocabulary' },
};
const TF_OPTIONS = ['Doğru', 'Yanlış'];
const normalizeGameType = (gameType) => (GAME_TYPES[gameType] ? gameType : 'quiz');
const durationFor = (session) => GAME_TYPES[session.gameType]?.durationMs ?? QUESTION_DURATION_MS;
const titleFor = (session) => GAME_TYPES[session.gameType]?.title ?? GAME_TYPES.quiz.title;
const categoryFor = (gameType, category) => GAME_TYPES[normalizeGameType(gameType)].category ?? category;

const norm = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
const randomId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const shuffle = (items) => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const createUniqueRoomCode = () => {
  let code;
  do {
    code = generateJoinCode();
  } while (sessions.has(code));
  return code;
};

const createSession = ({ classroomId, hostUserId, category, level, gameType }) => {
  const roomCode = createUniqueRoomCode();
  const type = normalizeGameType(gameType);
  const session = {
    roomCode,
    classroomId,
    hostUserId,
    category: categoryFor(type, category),
    level,
    gameType: type,
    phase: 'waiting', // waiting | active | reveal | over
    players: new Map(), // userId -> { id, name, score, online }
    questions: [], // server-only, incl. correct answers
    currentIndex: -1,
    questionStartedAt: null,
    answersThisQuestion: new Map(), // userId -> { optionIndex?, correct, points, matched? }
    answersLog: new Map(), // userId -> [{questionId, answer}]
    activityLog: [],
    timer: null,
  };
  sessions.set(roomCode, session);
  return session;
};

const getSession = (roomCode) => sessions.get(roomCode);

const deleteSession = (roomCode) => sessions.delete(roomCode);

const addPlayer = (session, { id, name }) => {
  if (!session.players.has(id)) {
    session.players.set(id, { id, name, score: 0, online: true });
    session.answersLog.set(id, []);
  } else {
    session.players.get(id).online = true;
  }
};

const setPlayerOnline = (session, userId, online) => {
  const player = session.players.get(userId);
  if (player) player.online = online;
};

// ---------------------------------------------------------------------------
// Soru seçimi
// ---------------------------------------------------------------------------

const topicIdsFor = async (category, level) => {
  const topics = await Topic.find({ category, level }).select('_id').lean();
  return topics.map((t) => t._id);
};

const pickQuestions = async (category, level, count = QUESTIONS_PER_GAME) => {
  const topicIds = await topicIdsFor(category, level);
  if (!topicIds.length) return [];

  const questions = await Question.aggregate([
    {
      $match: {
        topicId: { $in: topicIds },
        type: 'multiple-choice',
        // Exercise 2: yarışma için 4 şıklı sorular burada daha tutarlı (exercise 1'de
        // bazı sorular sadece 2-3 şıklı, bir yarışma sorusu için yetersiz).
        exerciseGroup: 2,
        'options.3': { $exists: true },
        'options.4': { $exists: false },
      },
    },
    { $sample: { size: count } },
  ]);
  return questions.map((q) => ({ kind: 'choice', _id: q._id, title: q.title, options: q.options, correctAnswer: q.correctAnswer }));
};

// Bir ders sorusunu doğru ya da yanlış şıkla tamamlanmış bir ifadeye çevirir.
// Boşluklu soruda (___) boşluk şıkla doldurulur; boşluksuz soruda "soru → önerilen cevap" gösterilir.
const toTrueFalse = (q, makeTrue) => {
  const correct = String(q.correctAnswer);
  const wrongs = q.options.filter((o) => norm(o) !== norm(correct));
  const isTrue = makeTrue || wrongs.length === 0;
  const shown = isTrue ? correct : shuffle(wrongs)[0];
  const hasBlank = q.title.includes('___');
  const fill = (option) => (hasBlank ? q.title.replace('___', option) : `${q.title}\n→ ${option}`);
  return {
    kind: 'choice',
    _id: q._id,
    title: fill(shown),
    options: TF_OPTIONS,
    correctAnswer: isTrue ? TF_OPTIONS[0] : TF_OPTIONS[1],
    // Sonuç ekranında gösterilir: yanlış ifadenin doğru hâli ("Doğrusu:" etiketini istemci ekler).
    correctStatement: isTrue ? null : fill(correct),
  };
};

const pickTrueFalseQuestions = async (category, level, count = QUESTIONS_PER_GAME) => {
  const topicIds = await topicIdsFor(category, level);
  if (!topicIds.length) return [];

  // Çoktan seçmeli her soru kullanılabilir (en az 2 şık); boşluklu olanlar ifadeye daha doğal
  // dönüştüğü için önce onlar seçilir, yetmezse boşluksuzlarla tamamlanır.
  const pool = await Question.aggregate([
    { $match: { topicId: { $in: topicIds }, type: 'multiple-choice', 'options.1': { $exists: true }, correctAnswer: { $ne: null } } },
    { $sample: { size: count * 3 } },
  ]);
  const withBlank = pool.filter((q) => q.title?.includes('___'));
  const withoutBlank = pool.filter((q) => q.title && !q.title.includes('___'));
  const picked = [...withBlank, ...withoutBlank].slice(0, count);
  // Yarısı doğru, yarısı yanlış; sıra karışık.
  return shuffle(picked.map((q, i) => toTrueFalse(q, i % 2 === 0)));
};

// Cümle Kur: ders örnek cümleleri (data/liveGameData.json), kelimeler karışık verilir.
const sentenceTokens = (sentence) => sentence.split(' ').filter(Boolean);
const pickBuilderQuestions = (level, count) =>
  shuffle(LIVE_GAME_DATA.sentences[level] ?? [])
    .slice(0, count)
    .map((sentence) => {
      const tokens = sentenceTokens(sentence);
      let order = shuffle(tokens);
      // Karışık hâli doğru cümleyle aynı çıkmasın.
      for (let t = 0; t < 5 && order.join(' ') === tokens.join(' '); t += 1) order = shuffle(tokens);
      // title yok: yönerge metnini ("Kelimeleri doğru sıraya diz") istemci kendi dilinde yazar.
      return { kind: 'builder', _id: randomId('b'), title: null, tokens: order, correctAnswer: sentence };
    });

// Kelime Eşleştir: her tur 5 çift; aynı Türkçe anlamı olan iki kelime aynı oyunda olmaz.
const pickMatchQuestions = (level, rounds) => {
  const seen = new Set();
  const pairs = shuffle(LIVE_GAME_DATA.vocab[level] ?? [])
    .filter((p) => !seen.has(norm(p.tr)) && !seen.has(`en:${norm(p.en)}`) && seen.add(norm(p.tr)) && seen.add(`en:${norm(p.en)}`))
    .slice(0, rounds * MATCH_PAIRS_PER_ROUND);
  const questions = [];
  for (let i = 0; i + MATCH_PAIRS_PER_ROUND <= pairs.length; i += MATCH_PAIRS_PER_ROUND) {
    const round = pairs.slice(i, i + MATCH_PAIRS_PER_ROUND);
    questions.push({
      kind: 'match',
      _id: randomId('m'),
      title: null, // yönerge metnini istemci yazar
      pairs: round,
      left: shuffle(round.map((p) => p.en)),
      right: shuffle(round.map((p) => p.tr)),
    });
  }
  return questions;
};

const pickQuestionsFor = async (gameType, category, level) => {
  const type = normalizeGameType(gameType);
  const { count } = GAME_TYPES[type];
  if (type === 'truefalse') return pickTrueFalseQuestions(category, level, count);
  if (type === 'builder') return pickBuilderQuestions(level, count);
  if (type === 'match') return pickMatchQuestions(level, count);
  return pickQuestions(category, level, count);
};

// ---------------------------------------------------------------------------
// Oyun akışı
// ---------------------------------------------------------------------------

const buildLeaderboard = (session) =>
  Array.from(session.players.values())
    .sort((a, b) => b.score - a.score)
    .map((p, index) => ({ id: p.id, name: p.name, score: p.score, online: p.online, rank: index + 1 }));

const pushActivity = (session, text) => {
  const entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, ts: Date.now() };
  session.activityLog.push(entry);
  if (session.activityLog.length > 20) session.activityLog.shift();
  return entry;
};

const currentQuestion = (session) => session.questions[session.currentIndex];

// İstemciye giden soru: doğru cevap asla gönderilmez.
const sanitizeQuestion = (session) => {
  const q = currentQuestion(session);
  if (!q) return null;
  const base = {
    index: session.currentIndex,
    total: session.questions.length,
    questionId: q._id.toString(),
    kind: q.kind,
    title: q.title,
    gameType: session.gameType,
    durationMs: durationFor(session),
    startedAt: session.questionStartedAt,
  };
  if (q.kind === 'builder') return { ...base, tokens: q.tokens };
  if (q.kind === 'match') return { ...base, left: q.left, right: q.right };
  return { ...base, options: q.options };
};

const computeScore = (correct, elapsedMs, durationMs = QUESTION_DURATION_MS) => {
  if (!correct) return 0;
  const clamped = Math.min(Math.max(elapsedMs, 0), durationMs);
  return Math.round(500 + 500 * (1 - clamped / durationMs));
};

// Sorunun türüne göre cevabı değerlendirir. answer: builder'da kelime dizisi, match'te [en, tr] çiftleri.
const gradeAnswer = (q, { optionIndex, answer }) => {
  if (q.kind === 'builder') {
    if (!Array.isArray(answer) || answer.length > 40) return null;
    const given = answer.map((t) => String(t)).join(' ');
    return { correct: norm(given) === norm(q.correctAnswer), fraction: null, logged: given };
  }
  if (q.kind === 'match') {
    if (!Array.isArray(answer) || answer.length > MATCH_PAIRS_PER_ROUND * 2) return null;
    const truth = new Map(q.pairs.map((p) => [norm(p.en), norm(p.tr)]));
    const counted = new Set();
    let matched = 0;
    answer.forEach((pair) => {
      if (!Array.isArray(pair) || pair.length !== 2) return;
      const en = norm(pair[0]);
      if (counted.has(en)) return;
      counted.add(en);
      if (truth.get(en) === norm(pair[1])) matched += 1;
    });
    return { correct: matched === q.pairs.length, fraction: matched / q.pairs.length, matched, logged: answer };
  }
  const chosen = q.options?.[optionIndex];
  return { correct: chosen !== undefined && chosen === q.correctAnswer, fraction: null, logged: chosen, optionIndex };
};

const recordAnswer = (session, userId, questionId, payload) => {
  const q = currentQuestion(session);
  if (!q || q._id.toString() !== questionId) return null;
  if (session.answersThisQuestion.has(userId)) return null;

  const graded = gradeAnswer(q, payload ?? {});
  if (!graded) return null;

  const elapsedMs = Date.now() - session.questionStartedAt;
  const duration = durationFor(session);
  // Eşleştirmede kısmi puan: doğru eşleşme oranı kadar (hız bonusu dahil).
  const points =
    graded.fraction !== null
      ? Math.round(computeScore(graded.fraction > 0, elapsedMs, duration) * graded.fraction)
      : computeScore(graded.correct, elapsedMs, duration);

  session.answersThisQuestion.set(userId, {
    optionIndex: graded.optionIndex,
    correct: graded.correct,
    points,
    matched: graded.matched,
  });
  const player = session.players.get(userId);
  if (player) player.score += points;
  session.answersLog.get(userId)?.push({ questionId: q._id, answer: graded.logged });

  return { correct: graded.correct, points, matched: graded.matched, total: q.kind === 'match' ? q.pairs.length : undefined };
};

const allPlayersAnswered = (session) => {
  const onlinePlayers = Array.from(session.players.values()).filter((p) => p.online);
  if (!onlinePlayers.length) return false;
  return onlinePlayers.every((p) => session.answersThisQuestion.has(p.id));
};

const buildReveal = (session) => {
  const q = currentQuestion(session);
  const answers = Array.from(session.answersThisQuestion.values());
  const base = {
    questionId: q._id.toString(),
    kind: q.kind,
    correctCount: answers.filter((a) => a.correct).length,
    answeredCount: answers.length,
  };
  if (q.kind === 'builder') return { ...base, correctAnswer: q.correctAnswer };
  if (q.kind === 'match') return { ...base, pairs: q.pairs };
  const correctIndex = q.options.findIndex((opt) => opt === q.correctAnswer);
  const tally = q.options.map((_, i) => answers.filter((a) => a.optionIndex === i).length);
  return { ...base, correctIndex, tally, correctStatement: q.correctStatement ?? null };
};

const advanceQuestion = (session) => {
  session.currentIndex += 1;
  session.questionStartedAt = Date.now();
  session.answersThisQuestion = new Map();
  return session.currentIndex < session.questions.length;
};

const finalResults = (session) =>
  Array.from(session.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    score: p.score,
    normalizedScore: Math.round((p.score / (session.questions.length * 1000)) * 100),
  }));

module.exports = {
  QUESTIONS_PER_GAME,
  QUESTION_DURATION_MS,
  REVEAL_DURATION_MS,
  durationFor,
  titleFor,
  pickQuestionsFor,
  createSession,
  getSession,
  deleteSession,
  addPlayer,
  setPlayerOnline,
  pickQuestions,
  buildLeaderboard,
  pushActivity,
  sanitizeQuestion,
  recordAnswer,
  allPlayersAnswered,
  buildReveal,
  advanceQuestion,
  finalResults,
};
