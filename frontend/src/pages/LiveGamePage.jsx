import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Gamepad2, Users, Trophy, Copy, Check, X, Zap, Link2, Blocks, CircleCheckBig, RotateCcw } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useGetClassroomQuery } from '@/services/classroomApi';
import { getSocket, disconnectSocket } from '@/lib/socket';
import { CATEGORIES, LEVELS } from '@/lib/constants';
import { useTranslation } from 'react-i18next';
import usePageTitle from '@/hooks/usePageTitle';
import i18n from '@/i18n';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const GAME_CATEGORIES = CATEGORIES.filter((c) => c.slug === 'grammar' || c.slug === 'vocabulary');

// Oyun türleri (mobildeki Oyun Merkezi ile aynı dört tür). category: türün bölümü sabitse (backend'le aynı kural).
const LIVE_TYPES = [
  { key: 'quiz', label: 'Quick Quiz', desc: 'Multiple-choice questions', Icon: Zap, color: '#f59e0b' },
  { key: 'truefalse', label: 'True or False', desc: 'Is the statement true or false?', Icon: CircleCheckBig, color: '#8b5cf6' },
  { key: 'builder', label: 'Sentence Builder', desc: 'Build the sentence from mixed-up words', Icon: Blocks, color: '#3b82f6', category: 'grammar' },
  { key: 'match', label: 'Word Match', desc: 'Match each word with its Turkish meaning', Icon: Link2, color: '#ec4899', category: 'vocabulary' },
];
const PAIR_COLORS = ['#1a8ec1', '#f7741d', '#a84d98', '#43962a', '#ed1c24'];
const norm = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

function RoomCodeBadge({ roomCode }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(roomCode);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard not available — badge still shows the code visually
        }
      }}
      className="inline-flex max-w-full items-center gap-2 sm:gap-3 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50 px-5 sm:px-8 py-3 sm:py-4 hover:bg-indigo-100 transition-colors"
      title={t('Copy room code')}
    >
      <span className="text-2xl sm:text-3xl font-extrabold tracking-[0.2em] sm:tracking-[0.3em] text-indigo-700 break-all">{roomCode}</span>
      {copied ? <Check className="h-5 w-5 shrink-0 text-emerald-600" /> : <Copy className="h-5 w-5 shrink-0 text-indigo-400" />}
    </button>
  );
}

function PlayerList({ players }) {
  const { t } = useTranslation();
  if (!players.length) {
    return <p className="text-sm text-gray-400 text-center py-6">{t('Waiting for players to join…')}</p>;
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {players.map((p) => (
        <div
          key={p.id}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium truncate ${
            p.online === false ? 'border-gray-100 bg-gray-50 text-gray-400' : 'border-indigo-100 bg-indigo-50 text-indigo-700'
          }`}
        >
          <span className="w-2 h-2 rounded-full shrink-0 bg-current opacity-60" />
          <span className="truncate">{p.name}</span>
        </div>
      ))}
    </div>
  );
}

function GameSetupPicker({ isHost, onCreate, creating, error }) {
  const { t } = useTranslation();
  const [gameType, setGameType] = useState('quiz');
  const [category, setCategory] = useState('grammar');
  const [level, setLevel] = useState('A1');
  const typeInfo = LIVE_TYPES.find((x) => x.key === gameType);
  const fixedCategory = typeInfo?.category;

  if (!isHost) {
    return <p className="text-center text-gray-400 text-sm py-16">{t('Only the teacher can start a new game.')}</p>;
  }

  return (
    <div className="max-w-lg mx-auto rounded-2xl border border-indigo-100 bg-white shadow-sm p-6 space-y-6">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-white">
          <Gamepad2 className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-gray-900">{t('Set up your live game')}</h2>
          <p className="text-xs text-gray-500">{t('Questions are pulled from existing topics')}</p>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">{t('Game type')}</p>
        <div className="grid grid-cols-2 gap-3">
          {LIVE_TYPES.map(({ key, label, Icon, color }) => {
            const active = gameType === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setGameType(key)}
                className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-3 text-left text-sm font-semibold transition-all ${
                  active ? 'text-gray-900 shadow-sm' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
                style={active ? { borderColor: color, backgroundColor: `${color}14` } : undefined}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: active ? color : `${color}1f`, color: active ? '#fff' : color }}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{t(label)}</span>
              </button>
            );
          })}
        </div>
        {typeInfo && <p className="mt-2 text-xs text-gray-500">{t(typeInfo.desc)}</p>}
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">{t('Category')}</p>
        <div className="grid grid-cols-2 gap-3">
          {GAME_CATEGORIES.map(({ slug, label, icon }) => (
            <button
              key={slug}
              type="button"
              disabled={Boolean(fixedCategory)}
              onClick={() => setCategory(slug)}
              className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-4 transition-all disabled:cursor-not-allowed ${
                (fixedCategory ?? category) === slug
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm'
                  : `border-gray-200 text-gray-500 hover:border-indigo-200 hover:bg-indigo-50/40 ${fixedCategory ? 'opacity-40' : ''}`
              }`}
            >
              <span className="text-lg">{icon}</span>
              <span className="text-sm font-medium">{t(label)}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">{t('Level')}</p>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map(({ code }) => (
            <button
              key={code}
              type="button"
              onClick={() => setLevel(code)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                level === code
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                  : 'border-gray-200 text-gray-500 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <button
        type="button"
        disabled={creating}
        onClick={() => onCreate({ category: fixedCategory ?? category, level, gameType })}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-sm px-5 py-3 transition-colors"
      >
        <Gamepad2 className="h-4 w-4" />
        {creating ? t('Creating room…') : t('Create game')}
      </button>
    </div>
  );
}

// Bekleme odasındaki oyun etiketi: "Sentence Builder · Grammar · A2".
function GameLabel({ game }) {
  const { t } = useTranslation();
  const type = LIVE_TYPES.find((x) => x.key === game?.gameType);
  if (!type) return null;
  const category = GAME_CATEGORIES.find((c) => c.slug === game.category)?.label;
  const { Icon } = type;
  return (
    <span
      className="inline-flex max-w-full items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-sm font-semibold text-gray-900"
      style={{ backgroundColor: `${type.color}14`, borderColor: `${type.color}55` }}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white" style={{ backgroundColor: type.color }}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="truncate">{[t(type.label), category && t(category), game.level].filter(Boolean).join(' · ')}</span>
    </span>
  );
}

function WaitingRoom({ isHost, roomCode, players, onStart, starting, joinError, game }) {
  const { t } = useTranslation();
  return (
    <div className="max-w-2xl mx-auto text-center space-y-8">
      <GameLabel game={game} />
      <div>
        <p className="text-sm text-gray-500 mb-3">{isHost ? t('Share this code with your students') : t('Waiting room')}</p>
        <RoomCodeBadge roomCode={roomCode} />
      </div>

      {joinError && <p className="text-sm text-rose-600">{joinError}</p>}

      <div className="rounded-2xl border border-gray-100 p-6 text-left">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          Players ({players.length})
        </p>
        <PlayerList players={players} />
      </div>

      {isHost ? (
        <button
          type="button"
          disabled={!players.length || starting}
          onClick={onStart}
          className="rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm px-8 py-3 transition-colors"
        >
          {starting ? t('Starting…') : t('Start game')}
        </button>
      ) : (
        <p className="text-sm text-gray-400">{t('Waiting for the host to start the game…')}</p>
      )}
    </div>
  );
}

function TimerBar({ timeLeftMs, durationMs }) {
  const percent = durationMs ? Math.max(0, Math.min(100, (timeLeftMs / durationMs) * 100)) : 0;
  return (
    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-200 ${percent < 25 ? 'bg-rose-500' : 'bg-indigo-500'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

// Seçmeli sorular: Hızlı Test (A–D) ve Doğru/Yanlış (sunucu "Doğru"/"Yanlış" gönderir; burada dile göre yazılır).
function ChoiceAnswers({ question, locked, picked, onPick, reveal }) {
  const { t } = useTranslation();
  const isTF = question.gameType === 'truefalse';
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {question.options.map((opt, i) => {
        const isCorrect = reveal && reveal.correctIndex === i;
        const isWrongPick = reveal && picked === i && !isCorrect;
        const isPicked = picked === i;
        const label = isTF ? (i === 0 ? t('True') : t('False')) : opt;
        return (
          <button
            key={i}
            type="button"
            disabled={locked}
            onClick={() => onPick({ optionIndex: i })}
            className={`flex items-center gap-3 rounded-xl border-2 px-4 text-left font-medium transition-all disabled:cursor-not-allowed ${
              isTF ? 'py-6 text-base justify-center' : 'py-3.5 text-sm'
            } ${
              isCorrect
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : isWrongPick
                ? 'border-rose-400 bg-rose-50 text-rose-700'
                : isPicked
                ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                : 'border-gray-200 text-gray-700 hover:border-indigo-300 hover:bg-indigo-50/40'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white/70 border border-current flex items-center justify-center text-xs font-bold shrink-0">
              {isTF ? i === 0 ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" /> : OPTION_LETTERS[i]}
            </span>
            <span className="truncate">{label}</span>
            {reveal && <span className="ml-auto text-xs text-gray-400">{reveal.tally?.[i] ?? 0}</span>}
          </button>
        );
      })}
    </div>
  );
}

// Cümle Kur: kelimelere tıklayarak cümleyi kur, "Gönder" ile kilitle.
function BuilderAnswer({ question, locked, submitted, onSubmit, reveal }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState([]); // question.tokens indeksleri
  const canEdit = !locked && !submitted;
  const shown = submitted ? submitted.answer.map((tok, i) => ({ tok, i })) : chosen.map((i) => ({ tok: question.tokens[i], i }));
  const myCorrect = reveal && submitted && norm(submitted.answer.join(' ')) === norm(reveal.correctAnswer);
  return (
    <div className="space-y-4">
      <div
        className={`min-h-16 flex flex-wrap items-center gap-2 rounded-xl border-2 p-3 ${
          reveal && submitted ? (myCorrect ? 'border-emerald-500 bg-emerald-50' : 'border-rose-400 bg-rose-50') : 'border-dashed border-indigo-200'
        }`}
      >
        {shown.length === 0 ? (
          <span className="text-sm text-gray-400">{locked ? t('Students are building the sentence…') : t('Click the words to build the sentence')}</span>
        ) : (
          shown.map(({ tok, i }) => (
            <button
              key={`${i}-${tok}`}
              type="button"
              disabled={!canEdit}
              onClick={() => setChosen((c) => c.filter((x) => x !== i))}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-gray-900"
            >
              {tok}
            </button>
          ))
        )}
      </div>
      {!submitted && (
        <div className="flex flex-wrap justify-center gap-2">
          {question.tokens.map((tok, i) => {
            const used = chosen.includes(i);
            return (
              <button
                key={i}
                type="button"
                disabled={used || !canEdit}
                onClick={() => setChosen((c) => [...c, i])}
                className={`rounded-lg border border-b-[3px] px-3 py-1.5 text-sm font-semibold transition-colors ${
                  used ? 'border-gray-100 bg-gray-100 text-transparent' : 'border-gray-200 bg-white text-gray-900 hover:bg-gray-50'
                } disabled:cursor-not-allowed`}
              >
                {tok}
              </button>
            );
          })}
        </div>
      )}
      {canEdit && (
        <div className="flex gap-3">
          <button
            type="button"
            disabled={!chosen.length}
            onClick={() => setChosen([])}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" />
            {t('Clear')}
          </button>
          <button
            type="button"
            disabled={chosen.length !== question.tokens.length}
            onClick={() => onSubmit({ answer: chosen.map((i) => question.tokens[i]) })}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {t('Submit')}
          </button>
        </div>
      )}
      {reveal && (
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Correct sentence')}</p>
          <p className="mt-1 font-semibold text-gray-900">{reveal.correctAnswer}</p>
        </div>
      )}
    </div>
  );
}

// Kelime Eşleştir (canlı): sonuç anında söylenmez; soldan bir kelime ve sağdan bir anlam seçerek çift bağla
// (her çift kendi renginde), bağlı bir kutuya tıklayınca çift çözülür. Tüm çiftler bağlanınca "Gönder".
function MatchAnswer({ question, locked, submitted, onSubmit, reveal }) {
  const { t } = useTranslation();
  const [links, setLinks] = useState([]); // [[en, tr]]
  const [selLeft, setSelLeft] = useState(null);
  const [selRight, setSelRight] = useState(null);
  const current = submitted ? submitted.answer : links;
  const canEdit = !locked && !submitted;
  const truth = reveal ? new Map(reveal.pairs.map((p) => [norm(p.en), norm(p.tr)])) : null;

  const linkIndex = (side, text) => current.findIndex((l) => (side === 'l' ? l[0] : l[1]) === text);
  const connect = (en, tr) => {
    setLinks((prev) => [...prev.filter((l) => l[0] !== en && l[1] !== tr), [en, tr]]);
    setSelLeft(null);
    setSelRight(null);
  };
  const press = (side, text) => {
    const idx = linkIndex(side, text);
    if (idx >= 0) return setLinks((prev) => prev.filter((_, i) => i !== idx));
    if (side === 'l') {
      if (selRight !== null) connect(text, selRight);
      else setSelLeft(text === selLeft ? null : text);
    } else if (selLeft !== null) connect(selLeft, text);
    else setSelRight(text === selRight ? null : text);
    return undefined;
  };

  const tile = (text, side) => {
    const idx = linkIndex(side, text);
    const color = idx >= 0 ? PAIR_COLORS[idx % PAIR_COLORS.length] : null;
    const isSel = side === 'l' ? selLeft === text : selRight === text;
    let verdict = null;
    if (truth && idx >= 0) verdict = truth.get(norm(current[idx][0])) === norm(current[idx][1]) ? 'right' : 'wrong';
    return (
      <button
        key={text}
        type="button"
        disabled={!canEdit}
        onClick={() => press(side, text)}
        className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold text-gray-900 transition-colors disabled:cursor-not-allowed ${
          verdict === 'right' ? '!border-emerald-500' : verdict === 'wrong' ? '!border-rose-400' : ''
        } ${isSel ? 'border-indigo-500 bg-indigo-50' : color ? '' : 'border-gray-200 hover:bg-gray-50'}`}
        style={color && !verdict ? { borderColor: color, backgroundColor: `${color}14` } : color ? { backgroundColor: `${color}14` } : undefined}
      >
        {color && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />}
        <span>{text}</span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          <p className="text-center text-xs font-semibold text-gray-400">English</p>
          {question.left.map((x) => tile(x, 'l'))}
        </div>
        <div className="space-y-2.5">
          <p className="text-center text-xs font-semibold text-gray-400">Türkçe</p>
          {question.right.map((x) => tile(x, 'r'))}
        </div>
      </div>
      {canEdit && (
        <button
          type="button"
          disabled={links.length !== question.left.length}
          onClick={() => onSubmit({ answer: links })}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          {t('Submit')} ({links.length}/{question.left.length})
        </button>
      )}
      {reveal && (
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Correct matches')}</p>
          {reveal.pairs.map((p) => (
            <p key={p.en} className="text-sm text-gray-700">
              <span className="font-semibold">{p.en}</span> = {p.tr}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

const PROMPTS = { builder: 'Put the words in the right order', match: 'Match the words with their meanings' };

function QuestionView({ isHost, question, timeLeftMs, myAnswer, myResult, onAnswer, reveal }) {
  const { t } = useTranslation();
  const kind = question.kind ?? 'choice';
  const isTF = question.gameType === 'truefalse';
  const locked = isHost || myAnswer !== null || Boolean(reveal) || timeLeftMs <= 0;
  const answerProps = { question, locked, submitted: myAnswer, onSubmit: onAnswer, reveal };

  let mine = null;
  if (!isHost && myResult?.ok) {
    if (kind === 'match') mine = t('{{matched}}/{{total}} matches · +{{points}}', myResult);
    else mine = myResult.correct ? t('Correct! +{{points}}', myResult) : t('Wrong answer');
  }

  return (
    <div className="rounded-2xl border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-3 text-xs text-gray-400 font-medium">
        <span>
          {kind === 'match'
            ? t('Round {{n}} / {{total}}', { n: question.index + 1, total: question.total })
            : t('Question {{n}} / {{total}}', { n: question.index + 1, total: question.total })}
        </span>
        <span>{Math.ceil(timeLeftMs / 1000)}s</span>
      </div>
      <TimerBar timeLeftMs={timeLeftMs} durationMs={question.durationMs} />

      {isTF && <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Is this statement true?')}</p>}
      <h2 className={`font-bold text-gray-900 mb-6 whitespace-pre-line ${isTF ? 'mt-2 text-xl sm:text-2xl' : 'mt-6 text-lg sm:text-xl'}`}>
        {question.title ?? t(PROMPTS[kind])}
      </h2>

      {kind === 'builder' ? (
        <BuilderAnswer key={question.questionId} {...answerProps} />
      ) : kind === 'match' ? (
        <MatchAnswer key={question.questionId} {...answerProps} />
      ) : (
        <ChoiceAnswers question={question} locked={locked} picked={myAnswer?.optionIndex ?? null} onPick={onAnswer} reveal={reveal} />
      )}

      {reveal?.correctStatement && (
        <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Correct version')}</p>
          <p className="mt-1 font-semibold text-gray-900 whitespace-pre-line">{reveal.correctStatement}</p>
        </div>
      )}

      {isHost && !reveal && <p className="text-xs text-gray-400 mt-4">{t('Live — students are answering…')}</p>}
      {!isHost && myAnswer !== null && !reveal && <p className="text-xs text-gray-400 mt-4">{t('Answer locked! Waiting for the others…')}</p>}
      {reveal && mine && <p className="mt-4 text-base font-bold text-indigo-700">{mine}</p>}
      {reveal && (
        <p className="text-sm text-gray-500 mt-2">
          {kind === 'match'
            ? t('{{count}} players matched everything correctly. Next round coming up…', { count: reveal.correctCount })
            : t('{{count}} players answered correctly. Next question coming up…', { count: reveal.correctCount })}
        </p>
      )}
    </div>
  );
}

function Leaderboard({ players }) {
  const { t } = useTranslation();
  const top = players.slice(0, 8);
  const max = Math.max(1, ...top.map((p) => p.score));
  return (
    <div className="rounded-2xl border border-gray-100 p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 flex items-center gap-1.5">
        <Trophy className="h-3.5 w-3.5" />
        {t('Leaderboard')}
      </p>
      {!top.length && <p className="text-sm text-gray-400">{t('No scores yet.')}</p>}
      <div className="space-y-2.5">
        {top.map((p) => (
          <div key={p.id}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-gray-700 truncate">
                #{p.rank} {p.name}
              </span>
              <span className="font-semibold text-indigo-700">{p.score}</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full rounded-full bg-indigo-500" style={{ width: `${(p.score / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };
const MEDAL_ROW_CLASS = {
  1: 'border-amber-200 bg-amber-50/60',
  2: 'border-gray-200 bg-gray-50',
  3: 'border-orange-200 bg-orange-50/60',
};

function GameOverScreen({ finalLeaderboard, classroomId, isHost }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="max-w-xl mx-auto text-center space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">{t('Game over!')}</h2>
      <div className="rounded-2xl border border-gray-100 p-5 text-left">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-4">{t('Final leaderboard')}</p>
        <div className="space-y-2">
          {finalLeaderboard.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 ${
                MEDAL_ROW_CLASS[p.rank] ?? 'border-gray-100'
              }`}
            >
              <span className="text-sm font-medium text-gray-800 flex items-center gap-2.5 min-w-0">
                <span className="w-6 shrink-0 text-center text-base">{MEDALS[p.rank] ?? p.rank}</span>
                <span className="truncate">{p.name}</span>
              </span>
              <span className="text-sm font-bold text-indigo-700 shrink-0">{p.score} pts</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center gap-3">
        <Link
          to={`/classroom/${classroomId}`}
          className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 transition-colors"
        >
          {t('Back to classroom')}
        </Link>
        {isHost && (
          <button
            type="button"
            onClick={() => navigate(`/classroom/${classroomId}/game/new`, { replace: true })}
            className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 transition-colors"
          >
            {t('Start another game')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function LiveGamePage() {
  const { t } = useTranslation();
  const { id: classroomId, roomCode } = useParams();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const currentUserId = useSelector((state) => state.auth.user?.id);

  const { data } = useGetClassroomQuery(classroomId);
  const classroom = data?.data?.classroom;
  usePageTitle(t('Live game'));
  const isHost = Boolean(classroom && classroom.teacherId?._id === currentUserId);

  const [phase, setPhase] = useState(roomCode === 'new' ? 'setup' : 'connecting');
  const [creating, setCreating] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [joinError, setJoinError] = useState('');
  const [starting, setStarting] = useState(false);

  const [players, setPlayers] = useState([]);
  const [question, setQuestion] = useState(null);
  const [reveal, setReveal] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [finalLeaderboard, setFinalLeaderboard] = useState([]);
  // Bu sorudaki cevabım ({ optionIndex } | { answer }) ve sunucunun onayı ({ ok, correct, points, matched, total }).
  const [myAnswer, setMyAnswer] = useState(null);
  const [myResult, setMyResult] = useState(null);
  const [timeLeftMs, setTimeLeftMs] = useState(0);
  const [game, setGame] = useState(null); // { gameType, category, level } — bekleme odası etiketi

  const justCreatedRef = useRef(false);
  const questionIdRef = useRef(null);

  useEffect(() => {
    if (!token) return undefined;
    const socket = getSocket(token);

    const onPlayersUpdate = (payload) => setPlayers(payload.players);
    const onQuestion = (payload) => {
      questionIdRef.current = payload?.questionId ?? null;
      setQuestion(payload);
      setMyAnswer(null);
      setMyResult(null);
      setReveal(null);
      setPhase('active');
    };
    const onReveal = (payload) => {
      setReveal(payload);
      setPhase('reveal');
    };
    const onLeaderboard = (payload) => setLeaderboard(payload.players);
    const onOver = (payload) => {
      setFinalLeaderboard(payload.finalLeaderboard);
      setPhase('over');
    };

    socket.on('game:playersUpdate', onPlayersUpdate);
    socket.on('game:question', onQuestion);
    socket.on('game:reveal', onReveal);
    socket.on('game:leaderboard', onLeaderboard);
    socket.on('game:over', onOver);

    socket.connect();

    return () => {
      socket.off('game:playersUpdate', onPlayersUpdate);
      socket.off('game:question', onQuestion);
      socket.off('game:reveal', onReveal);
      socket.off('game:leaderboard', onLeaderboard);
      socket.off('game:over', onOver);
      disconnectSocket();
    };
  }, [token]);

  // Var olan bir oda koduna girildiğinde (öğrenci, veya oyunu az önce oluşturmamış herhangi biri)
  // otomatik katılım isteği gönderilir. Oyunu az önce oluşturan öğretmen zaten sunucu tarafında
  // odaya eklendiği için burada tekrar katılmaya çalışmaz.
  useEffect(() => {
    if (roomCode === 'new' || justCreatedRef.current) return;
    setJoinError('');
    const socket = getSocket(token);
    const attemptJoin = () => {
      socket.emit('game:join', { roomCode, classroomId }, (ack) => {
        if (ack?.ok) {
          if (ack.game) setGame(ack.game);
          setPhase((prev) => (prev === 'connecting' ? 'waiting' : prev));
        } else {
          setJoinError(ack?.message || i18n.t("Couldn't join this game."));
          setPhase('error');
        }
      });
    };
    if (socket.connected) attemptJoin();
    else socket.once('connect', attemptJoin);
    return () => socket.off('connect', attemptJoin);
  }, [roomCode, classroomId, token]);

  useEffect(() => {
    if (phase !== 'active' || !question) return undefined;
    const tick = () => {
      const remaining = question.startedAt + question.durationMs - Date.now();
      setTimeLeftMs(Math.max(0, remaining));
    };
    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [phase, question]);

  const handleCreate = ({ category, level, gameType }) => {
    setCreating(true);
    setSetupError('');
    const socket = getSocket(token);
    const submit = () => {
      socket.emit('game:create', { classroomId, category, level, gameType }, (ack) => {
        setCreating(false);
        if (ack?.ok) {
          justCreatedRef.current = true;
          setPlayers([]);
          setGame(ack.game ?? { gameType, category, level });
          setPhase('waiting');
          navigate(`/classroom/${classroomId}/game/${ack.roomCode}`, { replace: true });
        } else {
          setSetupError(ack?.message || t("Couldn't create the game."));
        }
      });
    };
    if (socket.connected) submit();
    else socket.once('connect', submit);
  };

  const handleStart = () => {
    setStarting(true);
    getSocket(token).emit('game:start', { roomCode }, (ack) => {
      setStarting(false);
      if (!ack?.ok) setJoinError(ack?.message || t("Couldn't start the game."));
    });
  };

  // payload: { optionIndex } (seçmeli) | { answer } (Cümle Kur: kelime dizisi, Eşleştir: [en, tr] çiftleri)
  const handleAnswer = (payload) => {
    if (isHost || myAnswer !== null || !question) return;
    const questionId = question.questionId;
    setMyAnswer(payload);
    getSocket(token).emit('game:answer', { roomCode, questionId, ...payload }, (ack) => {
      // Geç gelen onay bir sonraki sorunun sonucunu ezmesin.
      if (questionIdRef.current === questionId) setMyResult(ack ?? null);
    });
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />

      <div className="bg-indigo-600">
        <h1 className="max-w-6xl mx-auto px-6 py-4 text-center text-white font-bold tracking-wide uppercase text-sm sm:text-base flex items-center justify-center gap-2">
          <Gamepad2 className="h-4 w-4" />
          {classroom?.name ? `${classroom.name} — ${t('Live game')}` : t('Live game')}
        </h1>
      </div>

      <div className="max-w-6xl mx-auto px-6 pb-20 pt-6 flex-1 w-full">
        <Link to={`/classroom/${classroomId}`} className="inline-block text-sm text-gray-500 hover:text-indigo-600 mb-6">
          ← {t('Back to room')}
        </Link>

        {phase === 'setup' && (
          <GameSetupPicker isHost={isHost} onCreate={handleCreate} creating={creating} error={setupError} />
        )}

        {phase === 'error' && (
          <p className="text-center text-rose-500 text-sm py-16">{joinError || t('Something went wrong. Please try again.')}</p>
        )}

        {phase === 'waiting' && (
          <WaitingRoom
            isHost={isHost}
            roomCode={roomCode}
            players={players}
            onStart={handleStart}
            starting={starting}
            joinError={joinError}
            game={game}
          />
        )}

        {(phase === 'active' || phase === 'reveal') && question && (
          <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
            <QuestionView
              isHost={isHost}
              question={question}
              timeLeftMs={timeLeftMs}
              myAnswer={myAnswer}
              myResult={myResult}
              onAnswer={handleAnswer}
              reveal={reveal}
            />
            <div className="space-y-6">
              <Leaderboard players={leaderboard} />
            </div>
          </div>
        )}

        {phase === 'over' && (
          <GameOverScreen finalLeaderboard={finalLeaderboard} classroomId={classroomId} isHost={isHost} />
        )}
      </div>

      <Footer />
    </div>
  );
}
