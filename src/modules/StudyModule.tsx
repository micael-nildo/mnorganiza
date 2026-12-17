import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  GraduationCap,
  Headphones,
  Image as ImageIcon,
  Languages,
  Layers,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  buildFlashcardFromMistake,
  computeFsrsReview,
  forecastFsrsWorkload,
  formatClozeBack,
  formatClozeFront,
  type FsrsRating,
} from '../utils/fsrs';
import { calcExamScore } from '../utils/engineeringCalc';
import {
  deriveFlashcardDecks,
  exportCardsToCsv,
  exportDecksToJson,
  parseImportedDecksAndCards,
} from '../utils/mnLogic';
import { MathText } from '../components/MathText';
import { MathKeyboard } from '../components/MathKeyboard';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { StudyMetricsPanel } from '../components/StudyMetricsPanel';
import { StudySpaceEvolutionPanel } from '../components/StudySpaceEvolutionPanel';
import { EnemMedicinaHub, createFlashcardsFromEnemLesson } from '../components/EnemMedicinaHub';
import { ConcursosHub } from '../components/ConcursosHub';
import { StudyCategoryView } from '../components/StudyCategoryView';
import { MODULE_ICON_OPTIONS, resolveModuleIcon } from '../utils/moduleIcons';
import { GENERATED_IMAGES } from '../data/seedData';
import type {
  CardType,
  EnglishSkill,
  ExamAttempt,
  ExternalCourse,
  Flashcard,
  FlashcardDeck,
  MediaPlaybackMode,
  MistakeLog,
  MistakeRootCause,
  StudyCategoryDefinition,
  StudyChecklist,
  StudyNote,
  StudySyllabusItem,
  StudyTrack,
  UniCourse,
  WatchedLesson,
} from '../types/platform';

type BuiltinStudyTab =
  | 'espaco'
  | 'enem'
  | 'universidade'
  | 'concursos'
  | 'provas_cursos'
  | 'fsrs'
  | 'resumos'
  | 'erros'
  | 'metricas';
type StudyTab = BuiltinStudyTab | string;

const BUILTIN_STUDY_CATEGORIES: Array<{
  key: BuiltinStudyTab;
  defaultLabel: string;
  defaultDescription: string;
  defaultIcon: string;
  defaultColor: string;
}> = [
  {
    key: 'espaco',
    defaultLabel: 'Espaço & Evolução',
    defaultDescription: 'Timer de foco, metas de preparação e gráficos de evolução',
    defaultIcon: 'Target',
    defaultColor: '#4F46E5',
  },
  {
    key: 'enem',
    defaultLabel: 'ENEM',
    defaultDescription: 'Cronograma completo ENEM, aulas YouTube, resumos visuais, simulados e redação',
    defaultIcon: 'Stethoscope',
    defaultColor: '#10B981',
  },
  {
    key: 'universidade',
    defaultLabel: 'Universidade',
    defaultDescription: 'Períodos letivos, CRA ponderado, disciplinas, checklist e aulas assistidas',
    defaultIcon: 'GraduationCap',
    defaultColor: '#0EA5E9',
  },
  {
    key: 'concursos',
    defaultLabel: 'Concursos',
    defaultDescription: 'Concursos com inscrições abertas, cronograma, aulas, resumos e simulados',
    defaultIcon: 'Briefcase',
    defaultColor: '#D97706',
  },
  {
    key: 'provas_cursos',
    defaultLabel: 'Provas & Cursos',
    defaultDescription: 'Trilha de provas, editais personalizados e cursos livres & técnicos',
    defaultIcon: 'Layers',
    defaultColor: '#7C3AED',
  },
  {
    key: 'fsrs',
    defaultLabel: 'Revisão FSRS',
    defaultDescription: 'Flashcards científicos com repetição espaçada e mídia',
    defaultIcon: 'Brain',
    defaultColor: '#6366F1',
  },
  {
    key: 'resumos',
    defaultLabel: 'Resumos & Grafo',
    defaultDescription: 'Notas Cornell/Feynman em LaTeX com grafo de conexões',
    defaultIcon: 'BookOpen',
    defaultColor: '#8B5CF6',
  },
  {
    key: 'erros',
    defaultLabel: 'Simulados & Erros',
    defaultDescription: 'Cronômetro de provas, histórico de simulados e Caderno de Erros',
    defaultIcon: 'Shield',
    defaultColor: '#F59E0B',
  },
  {
    key: 'metricas',
    defaultLabel: 'Gráficos & Métricas',
    defaultDescription: 'Painel analítico completo de estudos e retenção',
    defaultIcon: 'BarChart3',
    defaultColor: '#06B6D4',
  },
];

type DeckFilter = 'all' | 'english_all' | 'listening' | 'speaking' | 'reading' | 'writing' | 'other';
const TODAY_ISO = '2026-12-15';
const DECK_COLOR_SWATCHES = ['#6366F1', '#0EA5E9', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899'];

const EMPTY_CHECKLIST: StudyChecklist = {
  aula: false,
  resumo: false,
  autoexplicacao: false,
  questoes: false,
  revisao: false,
  simulado: false,
};

const STUDY_CHECKLIST_STEPS: Array<{ key: keyof StudyChecklist; label: string }> = [
  { key: 'aula', label: 'Aula' },
  { key: 'resumo', label: 'Resumo' },
  { key: 'autoexplicacao', label: 'Autoexplicação' },
  { key: 'questoes', label: 'Questões' },
  { key: 'revisao', label: 'Revisão' },
  { key: 'simulado', label: 'Simulado' },
];

function countChecklistDone(cl?: StudyChecklist): number {
  if (!cl) return 0;
  return STUDY_CHECKLIST_STEPS.reduce((acc, step) => acc + (cl[step.key] ? 1 : 0), 0);
}

const ENGLISH_SKILL_META: Record<EnglishSkill, { label: string; badge: string; accent: string }> = {
  listening: { label: 'Escuta (Listening)', badge: 'Escuta', accent: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800' },
  speaking: { label: 'Fala (Speaking)', badge: 'Fala', accent: 'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 border-violet-200 dark:border-violet-800' },
  reading: { label: 'Leitura (Reading)', badge: 'Leitura', accent: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800' },
  writing: { label: 'Escrita (Writing)', badge: 'Escrita', accent: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800' },
};

function computeWordMatchPct(typed: string, expected: string): number {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const expWords = norm(expected);
  const typedWords = norm(typed);
  if (expWords.length === 0) return 0;
  let matched = 0;
  const typedBag = [...typedWords];
  for (const w of expWords) {
    const idx = typedBag.indexOf(w);
    if (idx !== -1) {
      matched += 1;
      typedBag.splice(idx, 1);
    }
  }
  return Math.round((matched / expWords.length) * 100);
}

export const StudyModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate } = usePlatform();
  const [tab, setTab] = useState<StudyTab>('espaco');

  // Study Category Manager (Create / Edit / Hide / Delete)
  const [showCreateCat, setShowCreateCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('BookOpen');
  const [newCatColor, setNewCatColor] = useState('#6366F1');
  const [newCatFolder, setNewCatFolder] = useState('');

  const [showEditCatPanel, setShowEditCatPanel] = useState(false);
  const [editingCatKey, setEditingCatKey] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');
  const [editCatIcon, setEditCatIcon] = useState('BookOpen');
  const [editCatColor, setEditCatColor] = useState('#6366F1');
  const [editCatFolder, setEditCatFolder] = useState('');

  // FSRS Review & Deck Management State
  const [revealed, setRevealed] = useState(false);
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all');
  const [selectedDeckName, setSelectedDeckName] = useState<string>('');
  const [showDeckForm, setShowDeckForm] = useState(false);
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [deckOriginalName, setDeckOriginalName] = useState<string>('');
  const [deckFormName, setDeckFormName] = useState('');
  const [deckFormDesc, setDeckFormDesc] = useState('');
  const [deckFormColor, setDeckFormColor] = useState('#6366F1');
  const [deckFormCategory, setDeckFormCategory] = useState('Geral');
  const [deckFormError, setDeckFormError] = useState('');
  const [deckIoFeedback, setDeckIoFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const deckImportInputRef = useRef<HTMLInputElement | null>(null);

  const [creatingCard, setCreatingCard] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardType, setCardType] = useState<CardType>('basic');
  const [cardDeck, setCardDeck] = useState('ENEM 2027 Medicina · Biologia');
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');
  const [cardEnglishSkill, setCardEnglishSkill] = useState<EnglishSkill | ''>('');
  const [cardExpectedAnswer, setCardExpectedAnswer] = useState('');
  const [cardVocabHint, setCardVocabHint] = useState('');

  // Flashcard Multimedia Form State
  const [frontImageUrl, setFrontImageUrl] = useState('');
  const [backImageUrl, setBackImageUrl] = useState('');
  const [frontVideoUrl, setFrontVideoUrl] = useState('');
  const [backVideoUrl, setBackVideoUrl] = useState('');
  const [frontAudioUrl, setFrontAudioUrl] = useState('');
  const [backAudioUrl, setBackAudioUrl] = useState('');
  const [ttsText, setTtsText] = useState('');
  const [ttsLang, setTtsLang] = useState('en-US');
  const [playbackMode, setPlaybackMode] = useState<MediaPlaybackMode>('manual');

  // Math Keyboard Target State
  const [mathTarget, setMathTarget] = useState<'front' | 'back'>('front');
  const frontTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const backTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Audio / Video / Speech Practice State
  const [isSpeakingTts, setIsSpeakingTts] = useState(false);
  const [recordingFor, setRecordingFor] = useState<'front' | 'back' | 'speak_practice' | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [practiceAudioUrl, setPracticeAudioUrl] = useState<string | null>(null);
  const [writingInput, setWritingInput] = useState('');
  const [writingChecked, setWritingChecked] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [speechListening, setSpeechListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');
  const [showVocabHint, setShowVocabHint] = useState(false);
  const backAudioRef = useRef<HTMLAudioElement | null>(null);
  const backVideoRef = useRef<HTMLVideoElement | null>(null);
  const frontAudioRef = useRef<HTMLAudioElement | null>(null);

  const [occBoxes, setOccBoxes] = useState<Array<{ id: string; x: number; y: number; w: number; h: number; label: string }>>([
    { id: 'b1', x: 20, y: 35, w: 22, h: 20, label: 'Região Oculta 1' },
  ]);

  // Notes State
  const [selectedNoteId, setSelectedNoteId] = useState<string>(activeWorkspace.studyNotes[0]?.id || '');

  // Syllabus & Provas/Cursos sub-view State
  const [provasCursosSub, setProvasCursosSub] = useState<'prova' | 'cursos'>('prova');
  const [newTopicSubj, setNewTopicSubj] = useState('');
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicSubtopic, setNewTopicSubtopic] = useState('');
  const [editingSyllabusId, setEditingSyllabusId] = useState<string | null>(null);
  const [editSylDraft, setEditSylDraft] = useState<{
    subject: string;
    subTrack: string;
    topic: string;
    subtopic: string;
    priority: StudySyllabusItem['priority'];
    incidence: StudySyllabusItem['incidence'];
    status: StudySyllabusItem['status'];
    accuracyPct: number;
    lastReviewDate: string;
  } | null>(null);

  // Universidade State (Periods + Disciplines + Watched Lessons)
  const [selectedUniPeriod, setSelectedUniPeriod] = useState<string>('Todos');
  const [newUniPeriod, setNewUniPeriod] = useState('1º Período');
  const [newUniSemester, setNewUniSemester] = useState('2026.2');
  const [newUniName, setNewUniName] = useState('');
  const [newUniCredits, setNewUniCredits] = useState(4);
  const [newUniGrade, setNewUniGrade] = useState(9.0);
  const [newUniProject, setNewUniProject] = useState('');
  const [editingUniId, setEditingUniId] = useState<string | null>(null);
  const [editUniDraft, setEditUniDraft] = useState<UniCourse | null>(null);
  const [uniLessonDrafts, setUniLessonDrafts] = useState<Record<string, { title: string; date: string; durationMin: string; notes: string }>>({});
  const [editingLessonKey, setEditingLessonKey] = useState<string | null>(null);
  const [editLessonDraft, setEditLessonDraft] = useState<WatchedLesson | null>(null);

  // Cursos State (Separate from Universidade: Studied Content + Files Folder URL + Watched Lessons)
  const [newCourseName, setNewCourseName] = useState('');
  const [newCoursePlatform, setNewCoursePlatform] = useState('Alura / Udemy');
  const [newCourseStatus, setNewCourseStatus] = useState<ExternalCourse['status']>('Em andamento');
  const [newCourseContent, setNewCourseContent] = useState('');
  const [newCourseFolderUrl, setNewCourseFolderUrl] = useState('');
  const [newCourseProject, setNewCourseProject] = useState('');
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseDraft, setEditCourseDraft] = useState<ExternalCourse | null>(null);
  const [courseLessonDrafts, setCourseLessonDrafts] = useState<Record<string, { title: string; date: string; durationMin: string; notes: string }>>({});

  const [reviewExpanded, setReviewExpanded] = useState(false);

  // Exam timer + mistake form (create + edit)
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSec, setTimerSec] = useState(0);
  const [passMode, setPassMode] = useState<'1ª Passada Rápida' | '2ª Passada Complexa'>('1ª Passada Rápida');
  const [examTitle, setExamTitle] = useState('');
  const [examTotal, setExamTotal] = useState(45);
  const [examCorrect, setExamCorrect] = useState(36);
  const [examWrong, setExamWrong] = useState(9);
  const [examCebraspe, setExamCebraspe] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editExamDraft, setEditExamDraft] = useState<ExamAttempt | null>(null);

  const [errOrigin, setErrOrigin] = useState<MistakeLog['origin']>('ENEM');
  const [errSubject, setErrSubject] = useState('Física');
  const [errTopic, setErrTopic] = useState('');
  const [errQuestion, setErrQuestion] = useState('');
  const [errCause, setErrCause] = useState<MistakeRootCause>('Lacuna Conceitual');
  const [errRule, setErrRule] = useState('');
  const [errLatex, setErrLatex] = useState('');
  const [editingMistakeId, setEditingMistakeId] = useState<string | null>(null);
  const [editMistakeDraft, setEditMistakeDraft] = useState<MistakeLog | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const allDecks: FlashcardDeck[] = useMemo(
    () => deriveFlashcardDecks(activeWorkspace.flashcards, activeWorkspace.flashcardDecks),
    [activeWorkspace.flashcards, activeWorkspace.flashcardDecks],
  );

  const openCreateDeck = () => {
    setEditingDeckId(null);
    setDeckOriginalName('');
    setDeckFormName('');
    setDeckFormDesc('');
    setDeckFormColor(DECK_COLOR_SWATCHES[allDecks.length % DECK_COLOR_SWATCHES.length]);
    setDeckFormCategory('Exatas / Editais');
    setDeckFormError('');
    setShowDeckForm(true);
  };

  const openEditDeck = (deck: FlashcardDeck) => {
    setEditingDeckId(deck.id);
    setDeckOriginalName(deck.name);
    setDeckFormName(deck.name);
    setDeckFormDesc(deck.description || '');
    setDeckFormColor(deck.colorHex || '#6366F1');
    setDeckFormCategory(deck.category || 'Geral');
    setDeckFormError('');
    setShowDeckForm(true);
  };

  const handleSaveDeck = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = deckFormName.trim();
    if (!clean) {
      setDeckFormError('Informe o nome do baralho.');
      return;
    }
    const duplicate = allDecks.some(
      (d) => d.name.toLowerCase() === clean.toLowerCase() && d.id !== editingDeckId,
    );
    if (duplicate) {
      setDeckFormError('Já existe um baralho com este nome.');
      return;
    }

    if (editingDeckId) {
      updateWorkspace(
        (ws) => {
          const baseDecks = deriveFlashcardDecks(ws.flashcards, ws.flashcardDecks);
          return {
            ...ws,
            flashcardDecks: baseDecks.map((d) =>
              d.id === editingDeckId
                ? {
                    ...d,
                    name: clean,
                    description: deckFormDesc.trim(),
                    colorHex: deckFormColor,
                    category: deckFormCategory.trim() || 'Geral',
                  }
                : d,
            ),
            flashcards: ws.flashcards.map((c) =>
              c.deckName === deckOriginalName ? { ...c, deckName: clean } : c,
            ),
          };
        },
        `Baralho "${clean}" atualizado.`,
      );
      if (selectedDeckName === deckOriginalName) setSelectedDeckName(clean);
      if (cardDeck === deckOriginalName) setCardDeck(clean);
    } else {
      const created: FlashcardDeck = {
        id: `deck-${Date.now()}`,
        name: clean,
        description: deckFormDesc.trim(),
        colorHex: deckFormColor,
        category: deckFormCategory.trim() || 'Geral',
        createdAt: TODAY_ISO,
      };
      updateWorkspace(
        (ws) => ({
          ...ws,
          flashcardDecks: [...deriveFlashcardDecks(ws.flashcards, ws.flashcardDecks), created],
        }),
        `Baralho "${clean}" criado.`,
      );
      setSelectedDeckName(clean);
      setCardDeck(clean);
    }

    setShowDeckForm(false);
    setEditingDeckId(null);
    setDeckFormError('');
  };

  const handleDeleteDeck = (deck: FlashcardDeck) => {
    const count = activeWorkspace.flashcards.filter((c) => c.deckName === deck.name).length;
    updateWorkspace(
      (ws) => ({
        ...ws,
        flashcardDecks: deriveFlashcardDecks(ws.flashcards, ws.flashcardDecks).filter(
          (d) => d.id !== deck.id,
        ),
        flashcards: ws.flashcards.filter((c) => c.deckName !== deck.name),
      }),
      `Baralho "${deck.name}" excluído (${count} cartões removidos).`,
    );
    if (selectedDeckName === deck.name) setSelectedDeckName('');
  };

  const triggerDownloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDecksJson = () => {
    const json = exportDecksToJson(allDecks, activeWorkspace.flashcards, selectedDeckName || undefined);
    const slug = selectedDeckName ? selectedDeckName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'todos';
    triggerDownloadFile(json, `baralhos-mn-${slug}.json`, 'application/json;charset=utf-8;');
    setDeckIoFeedback({
      type: 'ok',
      text: selectedDeckName
        ? `Baralho "${selectedDeckName}" exportado em JSON.`
        : `Todos os ${allDecks.length} baralhos e ${activeWorkspace.flashcards.length} cartões exportados em JSON.`,
    });
  };

  const handleExportCardsCsv = () => {
    const cards = selectedDeckName
      ? activeWorkspace.flashcards.filter((c) => c.deckName === selectedDeckName)
      : filteredCards;
    const csv = exportCardsToCsv(cards);
    const slug = selectedDeckName ? selectedDeckName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'cartoes';
    triggerDownloadFile(csv, `flashcards-mn-${slug}.csv`, 'text/csv;charset=utf-8;');
    setDeckIoFeedback({ type: 'ok', text: `${cards.length} cartões exportados em CSV.` });
  };

  const handleImportDecksFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseImportedDecksAndCards(text, file.name, TODAY_ISO);
      if (parsed.error) {
        setDeckIoFeedback({ type: 'err', text: parsed.error });
        return;
      }
      updateWorkspace(
        (ws) => {
          const existingDecks = deriveFlashcardDecks(ws.flashcards, ws.flashcardDecks);
          const mergedDecks = deriveFlashcardDecks(
            [...parsed.flashcards, ...ws.flashcards],
            [...existingDecks, ...parsed.decks],
          );
          return {
            ...ws,
            flashcardDecks: mergedDecks,
            flashcards: [...parsed.flashcards, ...ws.flashcards],
          };
        },
        `Importados ${parsed.decks.length} baralho(s) e ${parsed.flashcards.length} cartão(ões).`,
      );
      setDeckIoFeedback({
        type: 'ok',
        text: `Importação concluída: ${parsed.decks.length} baralho(s) e ${parsed.flashcards.length} cartão(ões) adicionados.`,
      });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const filteredCards = useMemo(() => {
    return activeWorkspace.flashcards.filter((c) => {
      if (selectedDeckName && c.deckName !== selectedDeckName) return false;
      if (deckFilter === 'all') return true;
      if (deckFilter === 'english_all') return Boolean(c.englishSkill) || c.deckName.toLowerCase().includes('inglês');
      if (deckFilter === 'other') return !c.englishSkill && !c.deckName.toLowerCase().includes('inglês');
      return c.englishSkill === deckFilter;
    });
  }, [activeWorkspace.flashcards, deckFilter, selectedDeckName]);

  const dueCards = useMemo(
    () => filteredCards.filter((c) => c.nextReviewAt <= TODAY_ISO),
    [filteredCards],
  );
  const totalDueAllDecks = useMemo(
    () => activeWorkspace.flashcards.filter((c) => c.nextReviewAt <= TODAY_ISO).length,
    [activeWorkspace.flashcards],
  );
  const currentCard = dueCards[0] || null;
  const forecastData = useMemo(
    () => forecastFsrsWorkload(activeWorkspace.flashcards, TODAY_ISO, 14),
    [activeWorkspace.flashcards],
  );

  // Stop speech synthesis cleanly
  const stopTts = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingTts(false);
  };

  const speakText = (text: string, lang = 'en-US', rate = 1.0) => {
    if (!text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.onstart = () => setIsSpeakingTts(true);
    utter.onend = () => setIsSpeakingTts(false);
    utter.onerror = () => setIsSpeakingTts(false);
    window.speechSynthesis.speak(utter);
  };

  const playCardAudio = (card: Flashcard, rate = 1.0) => {
    const audioEl = revealed && backAudioRef.current ? backAudioRef.current : frontAudioRef.current || backAudioRef.current;
    if (audioEl) {
      audioEl.currentTime = 0;
      audioEl.playbackRate = rate;
      audioEl.play().catch(() => {});
      return;
    }
    if (card.media?.ttsText) {
      speakText(card.media.ttsText, card.media.ttsLang || 'en-US', rate);
    }
  };

  // Reset per-card interactive state when card changes
  useEffect(() => {
    setWritingInput('');
    setWritingChecked(false);
    setSpokenTranscript('');
    setSpeechNotice('');
    setShowVocabHint(false);
    setPracticeAudioUrl(null);
    stopTts();
  }, [currentCard?.id]);

  // Auto-play audio/video/TTS when revealing answer if playbackMode === 'on_reveal'
  useEffect(() => {
    if (!revealed || !currentCard) return;
    if (currentCard.media?.playbackMode !== 'on_reveal') return;
    const timer = window.setTimeout(() => {
      if (backVideoRef.current) {
        backVideoRef.current.currentTime = 0;
        backVideoRef.current.play().catch(() => {});
      }
      if (backAudioRef.current) {
        backAudioRef.current.currentTime = 0;
        backAudioRef.current.play().catch(() => {});
      } else if (frontAudioRef.current) {
        frontAudioRef.current.currentTime = 0;
        frontAudioRef.current.play().catch(() => {});
      } else if (currentCard.media?.ttsText) {
        speakText(currentCard.media.ttsText, currentCard.media.ttsLang || 'en-US', 1.0);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [revealed, currentCard]);

  // Helper: read uploaded media file as Data URL
  const handleMediaFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxMb = 12,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      setSpeechNotice(`Arquivo excede ${maxMb} MB. Use um arquivo menor ou cole uma URL.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Helper: record microphone audio for flashcard attachment or speaking practice
  const toggleMicRecording = async (target: 'front' | 'back' | 'speak_practice') => {
    if (recordingFor === target && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingFor(null);
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setSpeechNotice('Microfone indisponível neste navegador.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((t) => t.stop());
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (target === 'front') setFrontAudioUrl(dataUrl);
          else if (target === 'back') setBackAudioUrl(dataUrl);
          else setPracticeAudioUrl(dataUrl);
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingFor(target);
      setSpeechNotice('');
    } catch {
      setSpeechNotice('Permissão de microfone negada ou indisponível.');
    }
  };

  // Speaking practice via Web Speech Recognition (en-US)
  const startSpeakingRecognition = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechNotice('Reconhecimento de voz não suportado neste navegador — use o botão "Gravar Voz" ao lado para se ouvir.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = currentCard?.media?.ttsLang || 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setSpeechListening(true);
      setSpeechNotice('Fale a frase em inglês agora...');
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript || '';
        setSpokenTranscript(text);
        setSpeechNotice('');
      };
      rec.onerror = () => {
        setSpeechListening(false);
        setSpeechNotice('Não foi possível captar áudio. Tente falar novamente ou use "Gravar Voz".');
      };
      rec.onend = () => setSpeechListening(false);
      rec.start();
    } catch {
      setSpeechListening(false);
      setSpeechNotice('Erro ao iniciar microfone.');
    }
  };

  // Insert LaTeX snippet at cursor position in flashcard front/back
  const insertMathIntoCard = (snippet: string) => {
    const isFront = mathTarget === 'front';
    const ref = isFront ? frontTextareaRef.current : backTextareaRef.current;
    const current = isFront ? cardFront : cardBack;
    const setter = isFront ? setCardFront : setCardBack;
    if (ref) {
      const start = ref.selectionStart ?? current.length;
      const end = ref.selectionEnd ?? current.length;
      const next = current.slice(0, start) + snippet + current.slice(end);
      setter(next);
      window.requestAnimationFrame(() => {
        ref.focus();
        const cursor = start + snippet.length;
        ref.setSelectionRange(cursor, cursor);
      });
    } else {
      setter(current ? `${current} ${snippet}` : snippet);
    }
  };

  const resetCardForm = () => {
    setEditingCardId(null);
    setCardType('basic');
    setCardDeck('ENEM 2027 Medicina · Biologia');
    setCardFront('');
    setCardBack('');
    setCardEnglishSkill('');
    setCardExpectedAnswer('');
    setCardVocabHint('');
    setFrontImageUrl('');
    setBackImageUrl('');
    setFrontVideoUrl('');
    setBackVideoUrl('');
    setFrontAudioUrl('');
    setBackAudioUrl('');
    setTtsText('');
    setTtsLang('en-US');
    setPlaybackMode('manual');
  };

  const openEditCard = (card: Flashcard) => {
    setEditingCardId(card.id);
    setCardType(card.cardType);
    setCardDeck(card.deckName);
    setCardFront(card.frontText);
    setCardBack(card.backText);
    setCardEnglishSkill(card.englishSkill || '');
    setCardExpectedAnswer(card.expectedAnswer || '');
    setCardVocabHint(card.vocabularyHint || '');
    setFrontImageUrl(card.media?.frontImageUrl || '');
    setBackImageUrl(card.media?.backImageUrl || '');
    setFrontVideoUrl(card.media?.frontVideoUrl || '');
    setBackVideoUrl(card.media?.backVideoUrl || '');
    setFrontAudioUrl(card.media?.frontAudioUrl || '');
    setBackAudioUrl(card.media?.backAudioUrl || '');
    setTtsText(card.media?.ttsText || '');
    setTtsLang(card.media?.ttsLang || 'en-US');
    setPlaybackMode(card.media?.playbackMode || 'manual');
    setCreatingCard(true);
  };

  // Keyboard shortcuts during FSRS review (Space reveals, 1-4 rates, F toggles expanded, Esc collapses)
  useEffect(() => {
    if (tab !== 'fsrs') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && reviewExpanded) {
        e.preventDefault();
        setReviewExpanded(false);
        return;
      }
      if (creatingCard || !currentCard) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed(true);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setReviewExpanded((v) => !v);
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleRateCard(Number(e.key) as FsrsRating);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleRateCard = (rating: FsrsRating) => {
    if (!currentCard) return;
    stopTts();
    const res = computeFsrsReview(currentCard, rating, activeWorkspace.targetRetention, TODAY_ISO);
    updateWorkspace((ws) => ({
      ...ws,
      flashcards: ws.flashcards.map((c) =>
        c.id === currentCard.id
          ? {
              ...c,
              fsrsStability: res.stability,
              fsrsDifficulty: res.difficulty,
              reps: c.reps + 1,
              lapses: rating === 1 ? c.lapses + 1 : c.lapses,
              nextReviewAt: res.nextReviewAt,
              lastReviewAt: TODAY_ISO,
            }
          : c,
      ),
    }));
    setRevealed(false);
  };

  const handleConvertMistakeToFlashcard = (mistake: MistakeLog) => {
    const newCard = buildFlashcardFromMistake(mistake, TODAY_ISO);
    updateWorkspace(
      (ws) => ({
        ...ws,
        flashcards: [newCard, ...ws.flashcards],
        mistakeLogs: ws.mistakeLogs.map((m) =>
          m.id === mistake.id ? { ...m, linkedFlashcardId: newCard.id, status: 'Em Revisão Ativa' } : m,
        ),
      }),
      `Flashcard FSRS criado a partir do erro em ${mistake.topic} e adicionado à fila de hoje!`,
    );
  };

  const activeNote =
    activeWorkspace.studyNotes.find((n) => n.id === selectedNoteId) || activeWorkspace.studyNotes[0] || null;

  // Pareto Chart of Mistake Root Causes
  const paretoData = useMemo(() => {
    const causes: MistakeRootCause[] = [
      'Lacuna Conceitual',
      'Falha Algébrica/Atenção',
      'Interpretação',
      'Gestão de Tempo',
    ];
    return causes
      .map((cause) => ({
        causa: cause.split(' ')[0],
        full: cause,
        qtd: activeWorkspace.mistakeLogs.filter((m) => m.rootCause === cause).length,
      }))
      .sort((a, b) => b.qtd - a.qtd);
  }, [activeWorkspace.mistakeLogs]);

  // Top 5 Critical Topics to study today
  const top5Critical = useMemo(() => {
    return [...activeWorkspace.syllabusItems]
      .sort((a, b) => a.accuracyPct - b.accuracyPct || b.priority - a.priority)
      .slice(0, 5);
  }, [activeWorkspace.syllabusItems]);

  const uniWeightedAvg = useMemo(() => {
    const totalCred = activeWorkspace.uniCourses.reduce((s, c) => s + c.credits, 0);
    if (!totalCred) return 0;
    const sum = activeWorkspace.uniCourses.reduce((s, c) => s + c.credits * c.grade, 0);
    return (sum / totalCred).toFixed(2);
  }, [activeWorkspace.uniCourses]);

  const uniPeriods = useMemo(() => {
    const set = new Set<string>();
    activeWorkspace.uniCourses.forEach((u) => {
      if (u.periodLabel?.trim()) set.add(u.periodLabel.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  }, [activeWorkspace.uniCourses]);

  const filteredUniCourses = useMemo(() => {
    if (selectedUniPeriod === 'Todos') return activeWorkspace.uniCourses;
    return activeWorkspace.uniCourses.filter((u) => (u.periodLabel || '1º Período') === selectedUniPeriod);
  }, [activeWorkspace.uniCourses, selectedUniPeriod]);

  const externalCourses = activeWorkspace.externalCourses || [];

  const renderStudyChecklist = (
    checklist: StudyChecklist | undefined,
    onToggle: (key: keyof StudyChecklist) => void,
    itemLabel: string,
  ) => {
    const cl = checklist || EMPTY_CHECKLIST;
    const doneCount = countChecklistDone(cl);
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {STUDY_CHECKLIST_STEPS.map((step) => {
          const checked = Boolean(cl[step.key]);
          return (
            <button
              key={step.key}
              type="button"
              aria-pressed={checked}
              aria-label={`${step.label} — ${itemLabel}`}
              onClick={() => onToggle(step.key)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                checked
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-sm flex items-center justify-center border ${
                  checked
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {checked && <Check className="w-2.5 h-2.5" />}
              </span>
              {step.label}
            </button>
          );
        })}
        <span className="font-mono text-[10px] font-semibold text-slate-500 ml-1 tabular-nums">
          {doneCount}/6
        </span>
      </div>
    );
  };

  const renderVerticalizedSyllabus = (tracks: StudyTrack[], defaultTrack: StudyTrack) => {
    const items = activeWorkspace.syllabusItems.filter((s) => tracks.includes(s.track));
    return (
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTopicSubj.trim() || !newTopicTitle.trim()) return;
            updateWorkspace(
              (ws) => ({
                ...ws,
                syllabusItems: [
                  {
                    id: `syl-${Date.now()}`,
                    track: defaultTrack,
                    subTrack: 'Personalizado',
                    subject: newTopicSubj.trim(),
                    topic: newTopicTitle.trim(),
                    subtopic: newTopicSubtopic.trim(),
                    priority: 4,
                    incidence: 'Alta',
                    status: 'Teoria',
                    accuracyPct: 0,
                    lastReviewDate: TODAY_ISO,
                    checklist: { ...EMPTY_CHECKLIST },
                  },
                  ...ws.syllabusItems,
                ],
              }),
              'Tópico adicionado ao edital.',
            );
            setNewTopicSubj('');
            setNewTopicTitle('');
            setNewTopicSubtopic('');
          }}
          className="flex flex-wrap gap-2 text-xs"
        >
          <input
            type="text"
            value={newTopicSubj}
            onChange={(e) => setNewTopicSubj(e.target.value)}
            placeholder="Matéria..."
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <input
            type="text"
            value={newTopicTitle}
            onChange={(e) => setNewTopicTitle(e.target.value)}
            placeholder="Novo tópico no edital verticalizado..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <input
            type="text"
            value={newTopicSubtopic}
            onChange={(e) => setNewTopicSubtopic(e.target.value)}
            placeholder="Subtópico (opcional)"
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium cursor-pointer"
          >
            + Adicionar Tópico
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-3 font-medium">Trilha · Matéria</th>
                <th className="py-3 px-3 font-medium">
                  Tópico &amp; Checklist (Aula · Resumo · Autoexplicação · Questões · Revisão · Simulado)
                </th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-3 font-medium text-right">% Acerto</th>
                <th className="py-3 px-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr key={item.id} className="align-top">
                  {editingSyllabusId === item.id && editSylDraft ? (
                    <td colSpan={5} className="p-3 bg-indigo-50/40 dark:bg-indigo-950/20">
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            value={editSylDraft.subject}
                            onChange={(e) => setEditSylDraft({ ...editSylDraft, subject: e.target.value })}
                            placeholder="Matéria"
                            className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="text"
                            value={editSylDraft.subTrack}
                            onChange={(e) => setEditSylDraft({ ...editSylDraft, subTrack: e.target.value })}
                            placeholder="Sub-trilha"
                            className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="text"
                            value={editSylDraft.topic}
                            onChange={(e) => setEditSylDraft({ ...editSylDraft, topic: e.target.value })}
                            placeholder="Tópico"
                            className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                          <input
                            type="text"
                            value={editSylDraft.subtopic}
                            onChange={(e) => setEditSylDraft({ ...editSylDraft, subtopic: e.target.value })}
                            placeholder="Subtópico"
                            className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <select
                            value={editSylDraft.incidence}
                            onChange={(e) =>
                              setEditSylDraft({
                                ...editSylDraft,
                                incidence: e.target.value as StudySyllabusItem['incidence'],
                              })
                            }
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option>Muito Alta</option>
                            <option>Alta</option>
                            <option>Média</option>
                            <option>Baixa</option>
                          </select>
                          <select
                            value={editSylDraft.status}
                            onChange={(e) =>
                              setEditSylDraft({
                                ...editSylDraft,
                                status: e.target.value as StudySyllabusItem['status'],
                              })
                            }
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option>Teoria</option>
                            <option>Resumo</option>
                            <option>Flashcards</option>
                            <option>Questões</option>
                            <option>Dominado</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={editSylDraft.accuracyPct}
                            onChange={(e) =>
                              setEditSylDraft({
                                ...editSylDraft,
                                accuracyPct: Math.min(100, Math.max(0, Number(e.target.value))),
                              })
                            }
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSyllabusId(null);
                                setEditSylDraft(null);
                              }}
                              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateWorkspace(
                                  (ws) => ({
                                    ...ws,
                                    syllabusItems: ws.syllabusItems.map((s) =>
                                      s.id === item.id ? { ...s, ...editSylDraft } : s,
                                    ),
                                  }),
                                  'Tópico atualizado.',
                                );
                                setEditingSyllabusId(null);
                                setEditSylDraft(null);
                              }}
                              className="px-3 py-1 rounded bg-indigo-600 text-white font-medium cursor-pointer"
                            >
                              Salvar
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>
                  ) : (
                    <>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 dark:text-white">{item.subject}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.subTrack} · P{item.priority} · {item.incidence}
                        </div>
                      </td>
                      <td className="py-3 px-3 space-y-2">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{item.topic}</div>
                          {item.subtopic && <div className="text-[11px] text-slate-500">{item.subtopic}</div>}
                        </div>
                        {renderStudyChecklist(
                          item.checklist,
                          (stepKey) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              syllabusItems: ws.syllabusItems.map((s) =>
                                s.id === item.id
                                  ? {
                                      ...s,
                                      lastReviewDate: TODAY_ISO,
                                      checklist: {
                                        ...(s.checklist || EMPTY_CHECKLIST),
                                        [stepKey]: !s.checklist?.[stepKey],
                                      },
                                    }
                                  : s,
                              ),
                            })),
                          item.topic,
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`Status tópico ${item.topic}`}
                          value={item.status}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              syllabusItems: ws.syllabusItems.map((s) =>
                                s.id === item.id ? { ...s, status: e.target.value as StudySyllabusItem['status'] } : s,
                              ),
                            }))
                          }
                          className="bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs"
                        >
                          <option>Teoria</option>
                          <option>Resumo</option>
                          <option>Flashcards</option>
                          <option>Questões</option>
                          <option>Dominado</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Acerto ${item.topic}`}
                          value={item.accuracyPct}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              syllabusItems: ws.syllabusItems.map((s) =>
                                s.id === item.id
                                  ? { ...s, accuracyPct: Math.min(100, Math.max(0, Number(e.target.value))) }
                                  : s,
                              ),
                            }))
                          }
                          className="w-12 text-right bg-transparent border-b border-slate-300 dark:border-slate-700"
                        />
                        %
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSyllabusId(item.id);
                              setEditSylDraft({
                                subject: item.subject,
                                subTrack: item.subTrack,
                                topic: item.topic,
                                subtopic: item.subtopic,
                                priority: item.priority,
                                incidence: item.incidence,
                                status: item.status,
                                accuracyPct: item.accuracyPct,
                                lastReviewDate: item.lastReviewDate,
                              });
                            }}
                            aria-label={`Editar tópico ${item.topic}`}
                            className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWorkspace(
                                (ws) => ({
                                  ...ws,
                                  syllabusItems: ws.syllabusItems.filter((s) => s.id !== item.id),
                                }),
                                'Tópico removido do edital.',
                              )
                            }
                            aria-label={`Excluir tópico ${item.topic}`}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const customCategories = activeWorkspace.studyCategories || [];
  const categoryOverrides = activeWorkspace.studyCategoryOverrides || {};

  const resolvedCategories = useMemo(() => {
    const builtins = BUILTIN_STUDY_CATEGORIES.map((c) => {
      const ov = categoryOverrides[c.key];
      const baseLabel = ov?.label?.trim() || c.defaultLabel;
      const displayLabel = c.key === 'fsrs' ? `${baseLabel} (${totalDueAllDecks})` : baseLabel;
      return {
        key: c.key as string,
        isCustom: false,
        name: baseLabel,
        displayLabel,
        description: ov?.description ?? c.defaultDescription,
        icon: ov?.icon || c.defaultIcon,
        colorHex: ov?.colorHex || c.defaultColor,
        hidden: Boolean(ov?.hidden),
        deleted: Boolean(ov?.deleted),
        folderUrl: '',
      };
    });
    const customs = customCategories.map((c) => {
      const ov = categoryOverrides[c.id];
      const baseLabel = ov?.label?.trim() || c.name;
      return {
        key: c.id,
        isCustom: true,
        name: baseLabel,
        displayLabel: baseLabel,
        description: ov?.description ?? c.description,
        icon: ov?.icon || c.icon,
        colorHex: ov?.colorHex || c.colorHex,
        hidden: Boolean(ov?.hidden),
        deleted: false,
        folderUrl: c.folderUrl || '',
      };
    });
    return [...builtins, ...customs];
  }, [categoryOverrides, customCategories, totalDueAllDecks]);

  const visibleCategories = useMemo(
    () => resolvedCategories.filter((c) => !c.hidden && !c.deleted),
    [resolvedCategories],
  );
  const hiddenOrDeletedCount = resolvedCategories.filter((c) => c.hidden || c.deleted).length;

  const existingFlashcardIdSet = useMemo(
    () => new Set(activeWorkspace.flashcards.map((f) => f.id)),
    [activeWorkspace.flashcards],
  );

  const openCategoryInfoEditor = (catKey: string) => {
    const found = resolvedCategories.find((c) => c.key === catKey);
    if (!found) return;
    setEditingCatKey(catKey);
    setEditCatName(found.name);
    setEditCatDesc(found.description);
    setEditCatIcon(found.icon);
    setEditCatColor(found.colorHex);
    setEditCatFolder(found.folderUrl);
    setShowEditCatPanel(true);
    setShowCreateCat(false);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const cat: StudyCategoryDefinition = {
      id: `scat-${Date.now()}`,
      name: newCatName.trim(),
      description: newCatDesc.trim() || 'Resumos, aulas e grafo de conexões personalizados',
      icon: newCatIcon,
      colorHex: newCatColor,
      folderUrl: newCatFolder.trim() || undefined,
      items: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updateWorkspace(
      (ws) => ({
        ...ws,
        studyCategories: [...(ws.studyCategories || []), cat],
      }),
      `Categoria "${cat.name}" criada em Estudos.`,
    );
    setTab(cat.id);
    setNewCatName('');
    setNewCatDesc('');
    setNewCatFolder('');
    setShowCreateCat(false);
  };

  const handleSaveCategoryEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCatKey || !editCatName.trim()) return;
    const isCustom = customCategories.some((c) => c.id === editingCatKey);
    if (isCustom) {
      updateWorkspace(
        (ws) => ({
          ...ws,
          studyCategories: (ws.studyCategories || []).map((c) =>
            c.id === editingCatKey
              ? {
                  ...c,
                  name: editCatName.trim(),
                  description: editCatDesc.trim(),
                  icon: editCatIcon,
                  colorHex: editCatColor,
                  folderUrl: editCatFolder.trim() || undefined,
                }
              : c,
          ),
        }),
        `Categoria "${editCatName.trim()}" atualizada.`,
      );
    } else {
      updateWorkspace(
        (ws) => ({
          ...ws,
          studyCategoryOverrides: {
            ...(ws.studyCategoryOverrides || {}),
            [editingCatKey]: {
              ...(ws.studyCategoryOverrides?.[editingCatKey] || {}),
              label: editCatName.trim(),
              description: editCatDesc.trim(),
              icon: editCatIcon,
              colorHex: editCatColor,
            },
          },
        }),
        `Categoria "${editCatName.trim()}" atualizada.`,
      );
    }
    setEditingCatKey(null);
  };

  const handleToggleCategoryHidden = (catKey: string, label: string) => {
    const currentlyHidden = Boolean(categoryOverrides[catKey]?.hidden);
    updateWorkspace(
      (ws) => ({
        ...ws,
        studyCategoryOverrides: {
          ...(ws.studyCategoryOverrides || {}),
          [catKey]: {
            ...(ws.studyCategoryOverrides?.[catKey] || {}),
            hidden: !currentlyHidden,
            deleted: false,
          },
        },
      }),
      currentlyHidden ? `Categoria "${label}" exibida.` : `Categoria "${label}" ocultada.`,
    );
    if (!currentlyHidden && tab === catKey) {
      const fallback = visibleCategories.find((c) => c.key !== catKey);
      if (fallback) setTab(fallback.key);
    }
  };

  const handleDeleteCategory = (catKey: string, label: string, isCustom: boolean) => {
    if (isCustom) {
      updateWorkspace(
        (ws) => ({
          ...ws,
          studyCategories: (ws.studyCategories || []).filter((c) => c.id !== catKey),
        }),
        `Categoria "${label}" movida para a Lixeira.`,
      );
    } else {
      updateWorkspace(
        (ws) => ({
          ...ws,
          studyCategoryOverrides: {
            ...(ws.studyCategoryOverrides || {}),
            [catKey]: {
              ...(ws.studyCategoryOverrides?.[catKey] || {}),
              deleted: true,
              hidden: true,
            },
          },
        }),
        `Categoria "${label}" excluída da barra de Estudos.`,
      );
    }
    if (editingCatKey === catKey) setEditingCatKey(null);
    if (tab === catKey) {
      const fallback = visibleCategories.find((c) => c.key !== catKey);
      setTab(fallback ? fallback.key : 'espaco');
    }
  };

  const activeCustomCategory = customCategories.find((c) => c.id === tab) || null;

  if (
    activeWorkspace.syllabusItems.length === 0 &&
    activeWorkspace.flashcards.length === 0 &&
    activeWorkspace.studyNotes.length === 0 &&
    customCategories.length === 0
  ) {
    return (
      <EmptyModuleState
        title="Central de Estudos sem editais ou flashcards"
        description="Crie seu primeiro flashcard FSRS ou importe a preparação ENEM 2027 Medicina, Provas, Concursos, resumos LaTeX e Caderno de Erros."
        primaryLabel="Criar primeiro Flashcard"
        onCreateFirst={() => {
          setTab('fsrs');
          setCreatingCard(true);
        }}
        onImportTemplate={() => importModuleTemplate('estudos')}
        templateLabel="Importar ENEM 2027 Medicina, Provas e FSRS"
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Category Navigation */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Central de Estudos
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Páginas dedicadas de ENEM, Universidade e Concursos, além de Espaço de Foco, FSRS e Resumos
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <button
              type="button"
              data-testid="btn-new-study-category"
              onClick={() => {
                setShowCreateCat((v) => !v);
                setShowEditCatPanel(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Categoria
            </button>
            <button
              type="button"
              data-testid="btn-edit-study-categories"
              onClick={() => {
                setShowEditCatPanel((v) => !v);
                setShowCreateCat(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border font-medium transition-colors ${
                showEditCatPanel
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Editar Categorias
              {hiddenOrDeletedCount > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                  {hiddenOrDeletedCount} oculta(s)
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Category Tabs Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
          {visibleCategories.map((cat) => {
            const CatIcon = resolveModuleIcon(cat.icon);
            const active = tab === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                data-testid={`study-cat-tab-${cat.key}`}
                onClick={() => setTab(cat.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.colorHex }} />
                <CatIcon className="w-3.5 h-3.5 shrink-0" />
                {cat.displayLabel}
              </button>
            );
          })}
        </div>

        {/* Create New Study Category Panel */}
        {showCreateCat && (
          <form
            onSubmit={handleCreateCategory}
            data-testid="form-create-study-category"
            className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-sm text-indigo-700 dark:text-indigo-300">
                Criar Nova Categoria de Estudos (com Resumos, Links & Grafo)
              </div>
              <button type="button" onClick={() => setShowCreateCat(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                data-testid="input-new-study-cat-name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nome da categoria (ex.: Resumo e Grafo · Biologia) *"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Descrição curta da categoria"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="url"
                value={newCatFolder}
                onChange={(e) => setNewCatFolder(e.target.value)}
                placeholder="Link da pasta Drive/Notion (opcional)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 mr-1">Cor:</span>
                {DECK_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setNewCatColor(sw)}
                    className={`w-5 h-5 rounded-full border-2 ${newCatColor === sw ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: sw }}
                    aria-label={`Cor ${sw}`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] text-slate-500 mr-1">Ícone:</span>
                {MODULE_ICON_OPTIONS.slice(0, 12).map((opt) => {
                  const Ico = opt.icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setNewCatIcon(opt.key)}
                      title={opt.label}
                      className={`p-1.5 rounded-lg border ${
                        newCatIcon === opt.key
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Ico className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateCat(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="btn-submit-new-study-category"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> Criar Categoria
              </button>
            </div>
          </form>
        )}

        {/* Edit / Hide / Delete Categories Manager Panel */}
        {showEditCatPanel && (
          <div
            data-testid="panel-edit-study-categories"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Gerenciar Categorias de Estudos (Editar informações, Ocultar ou Excluir)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Categorias personalizadas excluídas vão automaticamente para a Lixeira em Configurações.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {hiddenOrDeletedCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace(
                        (ws) => ({ ...ws, studyCategoryOverrides: {} }),
                        'Todas as categorias padrão de Estudos foram restauradas.',
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-medium"
                  >
                    Restaurar categorias ocultas/padrão
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowEditCatPanel(false);
                    setEditingCatKey(null);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {editingCatKey && (
              <form
                onSubmit={handleSaveCategoryEdit}
                data-testid="form-edit-study-category-info"
                className="rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-3 space-y-2.5"
              >
                <div className="font-semibold text-indigo-700 dark:text-indigo-300">
                  Editando informações da categoria
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    data-testid="input-edit-study-cat-name"
                    value={editCatName}
                    onChange={(e) => setEditCatName(e.target.value)}
                    placeholder="Nome da categoria"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={editCatDesc}
                    onChange={(e) => setEditCatDesc(e.target.value)}
                    placeholder="Descrição"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  {customCategories.some((c) => c.id === editingCatKey) && (
                    <input
                      type="url"
                      value={editCatFolder}
                      onChange={(e) => setEditCatFolder(e.target.value)}
                      placeholder="Link da pasta"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {DECK_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setEditCatColor(sw)}
                        className={`w-4 h-4 rounded-full border-2 ${editCatColor === sw ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: sw }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {MODULE_ICON_OPTIONS.slice(0, 10).map((opt) => {
                      const Ico = opt.icon;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setEditCatIcon(opt.key)}
                          className={`p-1 rounded border ${
                            editCatIcon === opt.key
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Ico className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCatKey(null)}
                    className="px-3 py-1 rounded border border-slate-300 dark:border-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-save-study-category-info"
                    className="px-3.5 py-1 rounded bg-indigo-600 text-white font-semibold"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {resolvedCategories.map((cat) => {
                const CatIcon = resolveModuleIcon(cat.icon);
                return (
                  <div
                    key={cat.key}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                      cat.hidden || cat.deleted
                        ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-65 bg-slate-50 dark:bg-slate-950/50'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: cat.colorHex }}
                      >
                        <CatIcon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                          <span>{cat.name}</span>
                          {cat.isCustom && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                              Personalizada
                            </span>
                          )}
                          {(cat.hidden || cat.deleted) && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                              {cat.deleted ? 'Excluída' : 'Oculta'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{cat.description}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid={`btn-edit-cat-${cat.key}`}
                        onClick={() => openCategoryInfoEditor(cat.key)}
                        title="Mudar informações"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid={`btn-hide-cat-${cat.key}`}
                        onClick={() => handleToggleCategoryHidden(cat.key, cat.name)}
                        title={cat.hidden || cat.deleted ? 'Exibir categoria' : 'Ocultar categoria'}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500 hover:text-amber-600"
                      >
                        {cat.hidden || cat.deleted ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        data-testid={`btn-delete-cat-${cat.key}`}
                        onClick={() => handleDeleteCategory(cat.key, cat.name, cat.isCustom)}
                        title="Excluir categoria"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-red-500 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* SUBTAB 0: ESPAÇO DE ESTUDO, PREPARAÇÃO E EVOLUÇÃO */}
      {tab === 'espaco' && (
        <StudySpaceEvolutionPanel
          workspace={activeWorkspace}
          todayIso={TODAY_ISO}
          onLogSession={(session) =>
            updateWorkspace(
              (ws) => ({
                ...ws,
                studySessionLogs: [{ id: `sess-${Date.now()}`, ...session }, ...(ws.studySessionLogs || [])],
              }),
              `Sessão de ${session.subject} (${session.durationMin} min) registrada.`,
            )
          }
          onDeleteSession={(sessionId) =>
            updateWorkspace(
              (ws) => ({
                ...ws,
                studySessionLogs: (ws.studySessionLogs || []).filter((s) => s.id !== sessionId),
              }),
              'Sessão de estudo removida para a Lixeira.',
            )
          }
          onUpdatePrepConfig={(config) =>
            updateWorkspace((ws) => ({ ...ws, studyPrepConfig: config }), 'Configuração de preparação atualizada.')
          }
          onGoToTab={(target) => {
            setTab(target === 'editais' ? 'enem' : target);
          }}
        />
      )}

      {/* CUSTOM STUDY CATEGORY WORKSPACE */}
      {activeCustomCategory && (
        <StudyCategoryView
          category={activeCustomCategory}
          onUpdateCategory={(updated, undoLabel) =>
            updateWorkspace(
              (ws) => ({
                ...ws,
                studyCategories: (ws.studyCategories || []).map((c) => (c.id === updated.id ? updated : c)),
              }),
              undoLabel,
            )
          }
          onOpenCategoryEditor={() => openCategoryInfoEditor(activeCustomCategory.id)}
        />
      )}

      {/* SUBTAB 1: FSRS & FLASHCARDS */}
      {tab === 'fsrs' && (
        <div className="space-y-4">
          {/* Deck & English 4-Skills Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', 'Todos os Baralhos', activeWorkspace.flashcards.filter((c) => c.nextReviewAt <= TODAY_ISO).length],
                  ['english_all', 'Inglês (4 Habilidades)', activeWorkspace.flashcards.filter((c) => c.englishSkill && c.nextReviewAt <= TODAY_ISO).length],
                  ['listening', 'Escuta', activeWorkspace.flashcards.filter((c) => c.englishSkill === 'listening' && c.nextReviewAt <= TODAY_ISO).length],
                  ['speaking', 'Fala', activeWorkspace.flashcards.filter((c) => c.englishSkill === 'speaking' && c.nextReviewAt <= TODAY_ISO).length],
                  ['reading', 'Leitura', activeWorkspace.flashcards.filter((c) => c.englishSkill === 'reading' && c.nextReviewAt <= TODAY_ISO).length],
                  ['writing', 'Escrita', activeWorkspace.flashcards.filter((c) => c.englishSkill === 'writing' && c.nextReviewAt <= TODAY_ISO).length],
                  ['other', 'ENEM / Provas / Concursos', activeWorkspace.flashcards.filter((c) => !c.englishSkill && c.nextReviewAt <= TODAY_ISO).length],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setDeckFilter(key);
                    setRevealed(false);
                    setCreatingCard(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    deckFilter === key
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {label} <span className="font-mono opacity-80 ml-0.5">({count})</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (creatingCard) {
                  setCreatingCard(false);
                  resetCardForm();
                } else {
                  resetCardForm();
                  if (selectedDeckName) setCardDeck(selectedDeckName);
                  setCreatingCard(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {creatingCard ? 'Voltar à Revisão' : 'Novo Card (Mídia & LaTeX)'}
            </button>
          </div>

          {/* Baralhos Manager + Import/Export Baralhos e Cartões */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Baralhos ({allDecks.length}) · Importar & Exportar
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={openCreateDeck}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Novo Baralho
                </button>
                <button
                  type="button"
                  onClick={handleExportDecksJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Exportar JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportCardsCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Exportar CSV
                </button>
                <button
                  type="button"
                  onClick={() => deckImportInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-950/70 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Importar (JSON/CSV)
                </button>
                <input
                  ref={deckImportInputRef}
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  onChange={handleImportDecksFile}
                  className="hidden"
                  aria-label="Importar arquivo de baralhos e cartões"
                />
              </div>
            </div>

            {deckIoFeedback && (
              <div
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs border ${
                  deckIoFeedback.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                }`}
              >
                <span>{deckIoFeedback.text}</span>
                <button type="button" onClick={() => setDeckIoFeedback(null)} aria-label="Fechar aviso">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {showDeckForm && (
              <form
                onSubmit={handleSaveDeck}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-indigo-200 dark:border-indigo-800 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                    {editingDeckId ? `Editando Baralho "${deckOriginalName}"` : 'Criar Novo Baralho'}
                  </span>
                  {deckFormError && <span className="text-red-600 font-medium">{deckFormError}</span>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium mb-1">Nome do Baralho *</label>
                    <input
                      type="text"
                      value={deckFormName}
                      onChange={(e) => setDeckFormName(e.target.value)}
                      placeholder="Ex.: ENEM Medicina · Biologia"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Categoria</label>
                    <input
                      type="text"
                      value={deckFormCategory}
                      onChange={(e) => setDeckFormCategory(e.target.value)}
                      placeholder="Ex.: ENEM, Prova, Inglês, Concurso"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Cor do Baralho</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        aria-label="Cor do baralho"
                        value={deckFormColor}
                        onChange={(e) => setDeckFormColor(e.target.value)}
                        className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                      />
                      <div className="flex flex-wrap gap-1">
                        {DECK_COLOR_SWATCHES.slice(0, 5).map((sw) => (
                          <button
                            key={sw}
                            type="button"
                            onClick={() => setDeckFormColor(sw)}
                            aria-label={`Cor ${sw}`}
                            className={`w-4 h-4 rounded-full border ${
                              deckFormColor === sw ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: sw }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={deckFormDesc}
                    onChange={(e) => setDeckFormDesc(e.target.value)}
                    placeholder="Descrição ou objetivo deste baralho (opcional)"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeckForm(false);
                        setEditingDeckId(null);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" /> {editingDeckId ? 'Salvar Baralho' : 'Criar Baralho'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Deck Selector Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDeckName('');
                  setRevealed(false);
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  selectedDeckName === ''
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                Todos ({activeWorkspace.flashcards.length})
              </button>
              {allDecks.map((deck) => {
                const cards = activeWorkspace.flashcards.filter((c) => c.deckName === deck.name);
                const due = cards.filter((c) => c.nextReviewAt <= TODAY_ISO).length;
                const active = selectedDeckName === deck.name;
                return (
                  <div
                    key={deck.id}
                    className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg border text-xs transition-colors ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 dark:border-indigo-600 text-indigo-900 dark:text-indigo-100'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDeckName(active ? '' : deck.name);
                        setRevealed(false);
                      }}
                      className="inline-flex items-center gap-1.5 font-medium cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: deck.colorHex }}
                      />
                      <span>{deck.name}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        ({cards.length} · {due} hj)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditDeck(deck)}
                      aria-label={`Editar baralho ${deck.name}`}
                      title="Editar baralho"
                      className="p-1 rounded text-slate-400 hover:text-indigo-600 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDeck(deck)}
                      aria-label={`Excluir baralho ${deck.name}`}
                      title="Excluir baralho"
                      className="p-1 rounded text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div
                className={
                  reviewExpanded
                    ? 'fixed inset-0 z-50 bg-slate-100/95 dark:bg-slate-950/95 backdrop-blur-sm overflow-y-auto p-4 sm:p-8 flex items-start sm:items-center justify-center'
                    : ''
                }
                role={reviewExpanded ? 'dialog' : undefined}
                aria-modal={reviewExpanded ? true : undefined}
                aria-label={reviewExpanded ? 'Sessão de Revisão FSRS Expandida' : undefined}
              >
                <div
                  className={
                    reviewExpanded
                      ? 'w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-5'
                      : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4'
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Brain className="w-4 h-4 text-indigo-600" />
                      <h2 className="font-display font-semibold text-base">
                        {creatingCard
                          ? editingCardId
                            ? 'Editar Flashcard Multimídia & LaTeX'
                            : 'Criar Novo Flashcard Multimídia & LaTeX'
                          : 'Sessão de Revisão FSRS'}
                      </h2>
                    </div>
                    <div className="flex items-center flex-wrap gap-2.5 text-xs">
                      <label className="flex items-center gap-1.5">
                        <span className="text-slate-500">Retenção Alvo:</span>
                        <input
                          type="range"
                          min={80}
                          max={95}
                          value={Math.round(activeWorkspace.targetRetention * 100)}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({ ...ws, targetRetention: Number(e.target.value) / 100 }))
                          }
                          className="w-20 accent-indigo-600"
                        />
                        <span className="font-mono font-semibold tabular-nums">
                          {Math.round(activeWorkspace.targetRetention * 100)}%
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setReviewExpanded((v) => !v)}
                        aria-label={
                          reviewExpanded ? 'Recolher tela da sessão de revisão' : 'Expandir tela da sessão de revisão'
                        }
                        title={reviewExpanded ? 'Recolher tela (Esc ou F)' : 'Expandir tela (Atalho: F)'}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          reviewExpanded
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                            : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {reviewExpanded ? (
                          <>
                            <Minimize2 className="w-3.5 h-3.5" /> Recolher Tela
                          </>
                        ) : (
                          <>
                            <Maximize2 className="w-3.5 h-3.5" /> Expandir Tela
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  {reviewExpanded && !creatingCard && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span>Modo Foco Expandido ativo</span>
                      <span className="font-mono">Atalhos: Espaço (revelar) · 1–4 (avaliar) · F / Esc (recolher)</span>
                    </div>
                  )}

                {creatingCard ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!cardFront.trim()) return;
                      const mediaObj =
                        frontImageUrl ||
                        backImageUrl ||
                        frontVideoUrl ||
                        backVideoUrl ||
                        frontAudioUrl ||
                        backAudioUrl ||
                        ttsText.trim()
                          ? {
                              frontImageUrl: frontImageUrl.trim() || undefined,
                              backImageUrl: backImageUrl.trim() || undefined,
                              frontVideoUrl: frontVideoUrl.trim() || undefined,
                              backVideoUrl: backVideoUrl.trim() || undefined,
                              frontAudioUrl: frontAudioUrl.trim() || undefined,
                              backAudioUrl: backAudioUrl.trim() || undefined,
                              ttsText: ttsText.trim() || undefined,
                              ttsLang,
                              playbackMode,
                            }
                          : undefined;

                      if (editingCardId) {
                        updateWorkspace(
                          (ws) => ({
                            ...ws,
                            flashcards: ws.flashcards.map((c) =>
                              c.id === editingCardId
                                ? {
                                    ...c,
                                    deckName: cardDeck,
                                    cardType,
                                    frontText: cardFront.trim(),
                                    backText: cardBack.trim() || formatClozeBack(cardFront.trim()),
                                    englishSkill: cardEnglishSkill || undefined,
                                    expectedAnswer: cardExpectedAnswer.trim() || undefined,
                                    vocabularyHint: cardVocabHint.trim() || undefined,
                                    media: mediaObj,
                                    occlusion:
                                      cardType === 'occlusion'
                                        ? { imageUrl: frontImageUrl || GENERATED_IMAGES.foguete, boxes: occBoxes }
                                        : null,
                                  }
                                : c,
                            ),
                          }),
                          'Flashcard atualizado.',
                        );
                      } else {
                        const created: Flashcard = {
                          id: `fc-${Date.now()}`,
                          deckName: cardDeck,
                          cardType,
                          frontText: cardFront.trim(),
                          backText: cardBack.trim() || formatClozeBack(cardFront.trim()),
                          englishSkill: cardEnglishSkill || undefined,
                          expectedAnswer: cardExpectedAnswer.trim() || undefined,
                          vocabularyHint: cardVocabHint.trim() || undefined,
                          media: mediaObj,
                          occlusion:
                            cardType === 'occlusion'
                              ? { imageUrl: frontImageUrl || GENERATED_IMAGES.foguete, boxes: occBoxes }
                              : null,
                          fsrsStability: 0.5,
                          fsrsDifficulty: 5.0,
                          reps: 0,
                          lapses: 0,
                          nextReviewAt: TODAY_ISO,
                          lastReviewAt: '',
                        };
                        updateWorkspace((ws) => ({ ...ws, flashcards: [created, ...ws.flashcards] }), 'Flashcard criado!');
                      }
                      resetCardForm();
                      setCreatingCard(false);
                    }}
                    className="space-y-4 text-xs pt-2 border-t border-slate-100 dark:border-slate-800"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-medium mb-1">Tipo de Cartão</label>
                        <select
                          value={cardType}
                          onChange={(e) => setCardType(e.target.value as CardType)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="basic">Básico / Multimídia</option>
                          <option value="latex">Fórmula LaTeX ($...$ / $$...$$)</option>
                          <option value="cloze">Cloze Deletion ({"{{c1::resposta}}"})</option>
                          <option value="occlusion">Image Occlusion (Retângulos)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Baralho</label>
                        <input
                          type="text"
                          list="study-decks-datalist"
                          value={cardDeck}
                          onChange={(e) => setCardDeck(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <datalist id="study-decks-datalist">
                          {allDecks.map((d) => (
                            <option key={d.id} value={d.name} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Habilidade de Inglês (Opcional)</label>
                        <select
                          value={cardEnglishSkill}
                          onChange={(e) => {
                            const val = e.target.value as EnglishSkill | '';
                            setCardEnglishSkill(val);
                            if (val) setCardDeck(`Inglês · ${ENGLISH_SKILL_META[val].label}`);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="">Geral / Exatas / Concursos</option>
                          <option value="listening">Escuta (Listening)</option>
                          <option value="speaking">Fala (Speaking)</option>
                          <option value="reading">Leitura (Reading)</option>
                          <option value="writing">Escrita (Writing)</option>
                        </select>
                      </div>
                    </div>

                    {/* Frente & Verso with Target Switch for Math Keyboard */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-medium">Frente *</label>
                          <button
                            type="button"
                            onClick={() => setMathTarget('front')}
                            className={`text-[10px] px-2 py-0.5 rounded font-semibold cursor-pointer ${
                              mathTarget === 'front'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            Alvo do Teclado
                          </button>
                        </div>
                        <textarea
                          ref={frontTextareaRef}
                          rows={3}
                          value={cardFront}
                          onFocus={() => setMathTarget('front')}
                          onChange={(e) => setCardFront(e.target.value)}
                          placeholder={
                            cardType === 'cloze'
                              ? 'Ex.: A energia cinética vale {{c1::mv²/2}}.'
                              : 'Pergunta, frase em inglês ou equação LaTeX...'
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                        {cardFront.trim() && (
                          <div className="mt-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="text-[10px] text-slate-400 mb-0.5">Prévia Frente:</div>
                            <MathText text={cardFront} className="text-xs text-slate-800 dark:text-slate-100" />
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-medium">Verso (Resposta)</label>
                          <button
                            type="button"
                            onClick={() => setMathTarget('back')}
                            className={`text-[10px] px-2 py-0.5 rounded font-semibold cursor-pointer ${
                              mathTarget === 'back'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            Alvo do Teclado
                          </button>
                        </div>
                        <textarea
                          ref={backTextareaRef}
                          rows={3}
                          value={cardBack}
                          onFocus={() => setMathTarget('back')}
                          onChange={(e) => setCardBack(e.target.value)}
                          placeholder="Resposta com suporte a LaTeX $$...$$ ou tradução"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                        {cardBack.trim() && (
                          <div className="mt-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="text-[10px] text-slate-400 mb-0.5">Prévia Verso:</div>
                            <MathText text={cardBack} className="text-xs text-slate-800 dark:text-slate-100" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Interactive Math Formula Keyboard */}
                    <MathKeyboard
                      onInsert={insertMathIntoCard}
                      targetLabel={mathTarget === 'front' ? 'Frente' : 'Verso'}
                      compact
                      defaultOpen
                    />

                    {/* Optional English Practice Expected Answer */}
                    {cardEnglishSkill && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/50">
                        <div>
                          <label className="block font-medium mb-1 text-sky-900 dark:text-sky-200">
                            Frase Esperada em Inglês (para correção de Escrita/Fala)
                          </label>
                          <input
                            type="text"
                            value={cardExpectedAnswer}
                            onChange={(e) => setCardExpectedAnswer(e.target.value)}
                            placeholder="Ex.: I have worked on this project for three years."
                            className="w-full px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-950"
                          />
                        </div>
                        <div>
                          <label className="block font-medium mb-1 text-sky-900 dark:text-sky-200">
                            Dica de Vocabulário / Expressão
                          </label>
                          <input
                            type="text"
                            value={cardVocabHint}
                            onChange={(e) => setCardVocabHint(e.target.value)}
                            placeholder="Ex.: walk through = explicar passo a passo"
                            className="w-full px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-950"
                          />
                        </div>
                      </div>
                    )}

                    {/* Multimedia Attachments: Image, Video, Audio + Playback Mode */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-indigo-600" />
                          Anexos Multimídia (Imagem, Vídeo & Áudio)
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500">Reprodução de Áudio/Vídeo:</span>
                          <select
                            value={playbackMode}
                            onChange={(e) => setPlaybackMode(e.target.value as MediaPlaybackMode)}
                            className="px-2.5 py-1 rounded-lg border border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300"
                          >
                            <option value="manual">Clicando no botão</option>
                            <option value="on_reveal">Automaticamente ao abrir a resposta</option>
                          </select>
                        </div>
                      </div>

                      {/* Image Attachments */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                            <ImageIcon className="w-3.5 h-3.5 text-emerald-600" /> Imagem (Frente)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={frontImageUrl}
                              onChange={(e) => setFrontImageUrl(e.target.value)}
                              placeholder="URL da imagem ou envie arquivo..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <label className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 font-medium">
                              Enviar
                              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleMediaFileUpload(e, setFrontImageUrl, 8)} />
                            </label>
                          </div>
                          {frontImageUrl && (
                            <div className="relative inline-block">
                              <img src={frontImageUrl} alt="Prévia frente" className="h-20 rounded-lg border border-slate-200 object-cover" />
                              <button type="button" onClick={() => setFrontImageUrl('')} className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full w-4 h-4 text-[10px]">×</button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                            <ImageIcon className="w-3.5 h-3.5 text-emerald-600" /> Imagem (Verso / Resposta)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={backImageUrl}
                              onChange={(e) => setBackImageUrl(e.target.value)}
                              placeholder="URL da imagem ou envie arquivo..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <label className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 font-medium">
                              Enviar
                              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleMediaFileUpload(e, setBackImageUrl, 8)} />
                            </label>
                          </div>
                          {backImageUrl && (
                            <div className="relative inline-block">
                              <img src={backImageUrl} alt="Prévia verso" className="h-20 rounded-lg border border-slate-200 object-cover" />
                              <button type="button" onClick={() => setBackImageUrl('')} className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full w-4 h-4 text-[10px]">×</button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Video Attachments */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                            <Film className="w-3.5 h-3.5 text-violet-600" /> Vídeo (Frente)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={frontVideoUrl}
                              onChange={(e) => setFrontVideoUrl(e.target.value)}
                              placeholder="URL .mp4/.webm ou arquivo..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <label className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 font-medium">
                              Enviar
                              <input type="file" accept="video/*" className="hidden" onChange={(e) => handleMediaFileUpload(e, setFrontVideoUrl, 15)} />
                            </label>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                            <Film className="w-3.5 h-3.5 text-violet-600" /> Vídeo (Verso / Resposta)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={backVideoUrl}
                              onChange={(e) => setBackVideoUrl(e.target.value)}
                              placeholder="URL .mp4/.webm ou arquivo..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <label className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 font-medium">
                              Enviar
                              <input type="file" accept="video/*" className="hidden" onChange={(e) => handleMediaFileUpload(e, setBackVideoUrl, 15)} />
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Audio Attachments (Upload + Live Mic Recording + TTS) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                            <Volume2 className="w-3.5 h-3.5 text-sky-600" /> Áudio (Frente)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={frontAudioUrl}
                              onChange={(e) => setFrontAudioUrl(e.target.value)}
                              placeholder="URL .mp3/.wav ou grave..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <label className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 cursor-pointer shrink-0">
                              Arquivo
                              <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleMediaFileUpload(e, setFrontAudioUrl, 10)} />
                            </label>
                            <button
                              type="button"
                              onClick={() => toggleMicRecording('front')}
                              className={`px-2 py-1.5 rounded-lg border shrink-0 cursor-pointer ${
                                recordingFor === 'front'
                                  ? 'bg-red-600 text-white border-red-600'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                              }`}
                              title="Gravar áudio pelo microfone"
                            >
                              {recordingFor === 'front' ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          {frontAudioUrl && <audio controls src={frontAudioUrl} className="w-full h-8" />}
                        </div>

                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                            <Volume2 className="w-3.5 h-3.5 text-sky-600" /> Áudio (Verso / Resposta)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={backAudioUrl}
                              onChange={(e) => setBackAudioUrl(e.target.value)}
                              placeholder="URL .mp3/.wav ou grave..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <label className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 cursor-pointer shrink-0">
                              Arquivo
                              <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleMediaFileUpload(e, setBackAudioUrl, 10)} />
                            </label>
                            <button
                              type="button"
                              onClick={() => toggleMicRecording('back')}
                              className={`px-2 py-1.5 rounded-lg border shrink-0 cursor-pointer ${
                                recordingFor === 'back'
                                  ? 'bg-red-600 text-white border-red-600'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                              }`}
                              title="Gravar áudio pelo microfone"
                            >
                              {recordingFor === 'back' ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          {backAudioUrl && <audio controls src={backAudioUrl} className="w-full h-8" />}
                        </div>
                      </div>

                      {/* Text-to-Speech Pronunciation Option */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                        <div className="sm:col-span-9">
                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Áudio por Pronúncia Sintetizada (TTS — ideal para Inglês)
                          </label>
                          <input
                            type="text"
                            value={ttsText}
                            onChange={(e) => setTtsText(e.target.value)}
                            placeholder="Texto para o navegador narrar em voz alta..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">Idioma TTS</label>
                          <select
                            value={ttsLang}
                            onChange={(e) => setTtsLang(e.target.value)}
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="en-US">Inglês (US)</option>
                            <option value="en-GB">Inglês (UK)</option>
                            <option value="pt-BR">Português (BR)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {cardType === 'occlusion' && (
                      <div className="space-y-2">
                        <div className="text-[11px] text-slate-500">Clique na imagem abaixo para adicionar um retângulo de oclusão:</div>
                        <div
                          className="relative h-44 rounded-lg overflow-hidden border border-slate-300 cursor-crosshair"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                            const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                            setOccBoxes((b) => [
                              ...b,
                              { id: `occ-${Date.now()}`, x: Math.max(0, x - 10), y: Math.max(0, y - 10), w: 20, h: 18, label: `Oclusão ${b.length + 1}` },
                            ]);
                          }}
                        >
                          <img src={frontImageUrl || GENERATED_IMAGES.foguete} alt="Base Image Occlusion" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          {occBoxes.map((b) => (
                            <div
                              key={b.id}
                              className="absolute bg-indigo-600/85 border-2 border-white text-[10px] text-white font-mono flex items-center justify-center"
                              style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
                            >
                              {b.label}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          resetCardForm();
                          setCreatingCard(false);
                        }}
                        className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer">
                        {editingCardId ? 'Salvar Alterações' : 'Salvar Flashcard'}
                      </button>
                    </div>
                  </form>
                ) : currentCard ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-sans font-semibold text-slate-700 dark:text-slate-200">{currentCard.deckName}</span>
                        {currentCard.englishSkill && (
                          <span className={`font-sans text-[11px] font-semibold px-2 py-0.5 rounded-md border ${ENGLISH_SKILL_META[currentCard.englishSkill].accent}`}>
                            Inglês · {ENGLISH_SKILL_META[currentCard.englishSkill].badge}
                          </span>
                        )}
                      </div>
                      <span>S = {currentCard.fsrsStability}d · D = {currentCard.fsrsDifficulty} · Restam {dueCards.length}</span>
                    </div>

                    {/* Audio / Video Playback Mode Quick Toggle */}
                    {(currentCard.media?.frontAudioUrl ||
                      currentCard.media?.backAudioUrl ||
                      currentCard.media?.frontVideoUrl ||
                      currentCard.media?.backVideoUrl ||
                      currentCard.media?.ttsText) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => (isSpeakingTts ? stopTts() : playCardAudio(currentCard, 1.0))}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer"
                          >
                            {isSpeakingTts ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            {isSpeakingTts ? 'Parar Áudio' : 'Reproduzir Áudio (1.0x)'}
                          </button>
                          {currentCard.media?.ttsText && (
                            <button
                              type="button"
                              onClick={() => playCardAudio(currentCard, 0.75)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-medium hover:bg-indigo-50 cursor-pointer"
                            >
                              <Headphones className="w-3.5 h-3.5" /> Devagar (0.75x)
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextMode: MediaPlaybackMode =
                              currentCard.media?.playbackMode === 'on_reveal' ? 'manual' : 'on_reveal';
                            updateWorkspace((ws) => ({
                              ...ws,
                              flashcards: ws.flashcards.map((c) =>
                                c.id === currentCard.id
                                  ? { ...c, media: { ...c.media, playbackMode: nextMode } }
                                  : c,
                              ),
                            }));
                          }}
                          className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 underline-offset-2 hover:underline cursor-pointer"
                        >
                          Modo:{' '}
                          <strong>
                            {currentCard.media?.playbackMode === 'on_reveal'
                              ? 'Auto-reproduzir ao abrir resposta'
                              : 'Somente ao clicar no botão'}
                          </strong>
                        </button>
                      </div>
                    )}

                    {/* Main Review Card Body */}
                    <div className="min-h-[220px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-6 flex flex-col justify-center space-y-4">
                      <MathText
                        text={
                          currentCard.cardType === 'cloze' && !revealed
                            ? formatClozeFront(currentCard.frontText)
                            : currentCard.cardType === 'cloze'
                              ? formatClozeBack(currentCard.frontText)
                              : currentCard.frontText
                        }
                        className="text-base font-medium text-slate-900 dark:text-white whitespace-pre-line"
                      />

                      {/* Front Media Attachments */}
                      {currentCard.media?.frontImageUrl && (
                        <img
                          src={currentCard.media.frontImageUrl}
                          alt="Imagem da frente do flashcard"
                          referrerPolicy="no-referrer"
                          className="max-h-56 w-auto rounded-lg border border-slate-200 dark:border-slate-800 object-contain"
                        />
                      )}
                      {currentCard.media?.frontVideoUrl && (
                        <video
                          controls
                          src={currentCard.media.frontVideoUrl}
                          className="w-full max-h-60 rounded-lg border border-slate-200 dark:border-slate-800 bg-black"
                        />
                      )}
                      {currentCard.media?.frontAudioUrl && (
                        <audio ref={frontAudioRef} controls src={currentCard.media.frontAudioUrl} className="w-full" />
                      )}

                      {/* Occlusion Diagram */}
                      {currentCard.cardType === 'occlusion' && currentCard.occlusion && (
                        <div className="relative h-48 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700">
                          <img src={currentCard.occlusion.imageUrl} alt="Diagrama Image Occlusion" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          {currentCard.occlusion.boxes.map((box) => (
                            <div
                              key={box.id}
                              className={`absolute flex items-center justify-center text-[11px] font-mono font-semibold border transition-all ${
                                revealed
                                  ? 'bg-emerald-600/20 border-emerald-400 text-white shadow-inner'
                                  : 'bg-indigo-700 border-white text-white'
                              }`}
                              style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}
                            >
                              {revealed ? box.label : '?'}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Interactive English Skill Practice Tools */}
                      {currentCard.englishSkill === 'writing' && (
                        <div className="space-y-2 pt-1">
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                            <PenTool className="w-3.5 h-3.5" /> Sua resposta em inglês (Escrita):
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={writingInput}
                              onChange={(e) => {
                                setWritingInput(e.target.value);
                                setWritingChecked(false);
                              }}
                              placeholder="Digite a frase em inglês aqui..."
                              className="flex-1 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setWritingChecked(true)}
                              className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer shrink-0"
                            >
                              Conferir
                            </button>
                          </div>
                          {writingChecked && currentCard.expectedAnswer && (
                            <div className="text-xs font-medium text-amber-800 dark:text-amber-200">
                              Precisão léxica:{' '}
                              <span className="font-mono font-bold">
                                {computeWordMatchPct(writingInput, currentCard.expectedAnswer)}%
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {currentCard.englishSkill === 'speaking' && (
                        <div className="space-y-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={startSpeakingRecognition}
                              disabled={speechListening}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                speechListening
                                  ? 'bg-red-600 text-white animate-pulse'
                                  : 'bg-violet-600 text-white hover:bg-violet-700'
                              }`}
                            >
                              {speechListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                              {speechListening ? 'Ouvindo sua pronúncia...' : 'Falar e Avaliar (Microfone)'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleMicRecording('speak_practice')}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                                recordingFor === 'speak_practice'
                                  ? 'bg-red-600 text-white border-red-600'
                                  : 'bg-white dark:bg-slate-900 border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300'
                              }`}
                            >
                              {recordingFor === 'speak_practice' ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              {recordingFor === 'speak_practice' ? 'Parar Gravação' : 'Gravar minha voz'}
                            </button>
                          </div>
                          {speechNotice && <div className="text-[11px] text-slate-500">{speechNotice}</div>}
                          {spokenTranscript && (
                            <div className="p-2.5 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-xs">
                              <div className="text-violet-700 dark:text-violet-300 font-semibold">Você disse:</div>
                              <div className="italic text-slate-800 dark:text-slate-100 mt-0.5">"{spokenTranscript}"</div>
                              {currentCard.expectedAnswer && (
                                <div className="mt-1 font-mono text-[11px] text-violet-700 dark:text-violet-300">
                                  Similaridade com o modelo: {computeWordMatchPct(spokenTranscript, currentCard.expectedAnswer)}%
                                </div>
                              )}
                            </div>
                          )}
                          {practiceAudioUrl && <audio controls src={practiceAudioUrl} className="w-full h-8" />}
                        </div>
                      )}

                      {currentCard.vocabularyHint && !revealed && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setShowVocabHint((v) => !v)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            {showVocabHint ? 'Ocultar dica de vocabulário' : 'Ver dica de vocabulário'}
                          </button>
                          {showVocabHint && (
                            <div className="mt-1.5 text-xs text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 rounded-lg">
                              {currentCard.vocabularyHint}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Revealed Back Content + Back Media */}
                      {revealed && (
                        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">Resposta</div>
                            {currentCard.phonetic && (
                              <div className="text-[11px] font-mono text-slate-500">{currentCard.phonetic}</div>
                            )}
                          </div>
                          <MathText text={currentCard.backText} className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line" />

                          {currentCard.media?.backImageUrl && (
                            <img
                              src={currentCard.media.backImageUrl}
                              alt="Imagem da resposta do flashcard"
                              referrerPolicy="no-referrer"
                              className="max-h-56 w-auto rounded-lg border border-slate-200 dark:border-slate-800 object-contain"
                            />
                          )}
                          {currentCard.media?.backVideoUrl && (
                            <video
                              ref={backVideoRef}
                              controls
                              src={currentCard.media.backVideoUrl}
                              className="w-full max-h-60 rounded-lg border border-slate-200 dark:border-slate-800 bg-black"
                            />
                          )}
                          {currentCard.media?.backAudioUrl && (
                            <audio ref={backAudioRef} controls src={currentCard.media.backAudioUrl} className="w-full" />
                          )}
                        </div>
                      )}
                    </div>

                    {!revealed ? (
                      <button
                        type="button"
                        onClick={() => setRevealed(true)}
                        className="w-full py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 cursor-pointer"
                      >
                        Mostrar Resposta (Atalho: Espaço)
                      </button>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {(
                          [
                            [1, '1 · Errei', 'bg-red-600 hover:bg-red-700 text-white'],
                            [2, '2 · Difícil', 'bg-amber-600 hover:bg-amber-700 text-white'],
                            [3, '3 · Bom', 'bg-emerald-600 hover:bg-emerald-700 text-white'],
                            [4, '4 · Fácil', 'bg-indigo-600 hover:bg-indigo-700 text-white'],
                          ] as const
                        ).map(([rating, lbl, cls]) => {
                          const preview = computeFsrsReview(currentCard, rating, activeWorkspace.targetRetention, TODAY_ISO);
                          return (
                            <button
                              key={rating}
                              type="button"
                              onClick={() => handleRateCard(rating)}
                              className={`py-2.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${cls}`}
                            >
                              <div>{lbl}</div>
                              <div className="text-[10px] font-mono opacity-90">{preview.intervalDays}d</div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-10 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <h3 className="font-display font-semibold text-base">Fila FSRS de hoje zerada neste filtro!</h3>
                    <p className="text-xs text-slate-500">
                      Todos os cartões selecionados foram agendados conforme sua curva de retenção de{' '}
                      {Math.round(activeWorkspace.targetRetention * 100)}%.
                    </p>
                  </div>
                )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              {/* English 4-Skills Progress Summary Card */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-display font-semibold text-sm">Trilha de Inglês — 4 Habilidades</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeckFilter('english_all');
                      setCreatingCard(false);
                      setRevealed(false);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Estudar Inglês →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['listening', 'speaking', 'reading', 'writing'] as EnglishSkill[]).map((sk) => {
                    const count = activeWorkspace.flashcards.filter((c) => c.englishSkill === sk).length;
                    const due = activeWorkspace.flashcards.filter((c) => c.englishSkill === sk && c.nextReviewAt <= TODAY_ISO).length;
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => {
                          setDeckFilter(sk);
                          setCreatingCard(false);
                          setRevealed(false);
                        }}
                        className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          deckFilter === sk
                            ? ENGLISH_SKILL_META[sk].accent
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="text-xs font-semibold">{ENGLISH_SKILL_META[sk].label}</div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                          {count} cards · {due} pendentes
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="font-display font-semibold text-sm mb-1">Previsão de Carga FSRS (Próximos 14 dias)</h3>
                <p className="text-xs text-slate-500 mb-3">Total de {activeWorkspace.flashcards.length} cartões ativos</p>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={forecastData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#64748b" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} stroke="#64748b" />
                      <Tooltip />
                      <Bar dataKey="dueCount" name="Revisões" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 max-h-72 overflow-y-auto">
                <h3 className="font-display font-semibold text-sm">
                  Cartões ({filteredCards.length})
                </h3>
                {filteredCards.map((c) => {
                  const hasMedia = Boolean(
                    c.media?.frontImageUrl ||
                      c.media?.backImageUrl ||
                      c.media?.frontVideoUrl ||
                      c.media?.backVideoUrl ||
                      c.media?.frontAudioUrl ||
                      c.media?.backAudioUrl ||
                      c.media?.ttsText,
                  );
                  return (
                    <div key={c.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 text-xs">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{c.frontText}</div>
                        <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span>{c.deckName}</span>
                          <span>· Próx: {c.nextReviewAt}</span>
                          {hasMedia && (
                            <span className="text-indigo-600 dark:text-indigo-400 font-sans font-semibold">
                              · Mídia ({c.media?.playbackMode === 'on_reveal' ? 'Auto' : 'Botão'})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCard(c)}
                          aria-label={`Editar flashcard ${c.frontText.slice(0, 20)}`}
                          className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          title="Editar mídia, texto ou modo de reprodução"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateWorkspace(
                              (ws) => ({ ...ws, flashcards: ws.flashcards.filter((x) => x.id !== c.id) }),
                              'Flashcard excluído.',
                            )
                          }
                          aria-label={`Excluir flashcard ${c.frontText.slice(0, 20)}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: RESUMOS OBSIDIAN + CORNELL + LATEX + GRAFO */}
      {tab === 'resumos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-sm">Notas & Tags Hierárquicas</h2>
                <button
                  type="button"
                  onClick={() => {
                    const n: StudyNote = {
                      id: `note-${Date.now()}`,
                      title: 'Nova Nota Cornell / Feynman',
                      tagPath: 'Estudo::ENEM::Geral',
                      cuesMd: '- Conceito central?',
                      contentMd: 'Escreva suas equações em LaTeX: $$E = mc^2$$ e conecte com [[Equação de Nernst e Pilhas]].',
                      summaryMd: 'Resumo em 2 linhas.',
                      backlinks: [],
                    };
                    updateWorkspace((ws) => ({ ...ws, studyNotes: [n, ...ws.studyNotes] }));
                    setSelectedNoteId(n.id);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
                >
                  <Plus className="w-3 h-3" /> Nota
                </button>
              </div>
              <div className="space-y-1.5">
                {activeWorkspace.studyNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNoteId(n.id)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                      activeNote?.id === n.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                    <div className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400 mt-0.5">{n.tagPath}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Knowledge Graph SVG */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <h3 className="font-display font-semibold text-xs text-slate-500 mb-2">Grafo de Conexões [[wikilinks]]</h3>
              <svg viewBox="0 0 320 170" className="w-full h-40">
                {activeWorkspace.studyNotes.map((n, idx) => {
                  const angle = (idx / Math.max(1, activeWorkspace.studyNotes.length)) * Math.PI * 2;
                  const x1 = 160 + Math.cos(angle) * 95;
                  const y1 = 85 + Math.sin(angle) * 52;
                  return (
                    <g key={n.id}>
                      {n.backlinks.map((linkTitle) => {
                        const tIdx = activeWorkspace.studyNotes.findIndex((x) => x.title.toLowerCase().includes(linkTitle.toLowerCase().slice(0, 12)));
                        if (tIdx < 0 || tIdx === idx) return null;
                        const a2 = (tIdx / Math.max(1, activeWorkspace.studyNotes.length)) * Math.PI * 2;
                        const x2 = 160 + Math.cos(a2) * 95;
                        const y2 = 85 + Math.sin(a2) * 52;
                        return <line key={linkTitle} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#6366f1" strokeOpacity={0.45} strokeWidth={1.5} />;
                      })}
                      <circle cx={x1} cy={y1} r={activeNote?.id === n.id ? 9 : 6} fill={activeNote?.id === n.id ? '#4F46E5' : '#94a3b8'} className="cursor-pointer" onClick={() => setSelectedNoteId(n.id)} />
                      <text x={x1} y={y1 + 18} textAnchor="middle" fontSize="9" fill="currentColor" className="fill-slate-600 dark:fill-slate-300">
                        {n.title.slice(0, 18)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {activeNote && (
            <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      studyNotes: ws.studyNotes.map((n) => (n.id === activeNote.id ? { ...n, title: e.target.value } : n)),
                    }))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-display font-semibold text-sm"
                />
                <input
                  type="text"
                  value={activeNote.tagPath}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      studyNotes: ws.studyNotes.map((n) => (n.id === activeNote.id ? { ...n, tagPath: e.target.value } : n)),
                    }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                <div className="md:col-span-4 space-y-1.5">
                  <label className="font-semibold text-slate-600 dark:text-slate-400">Perguntas-Chave (Cornell)</label>
                  <textarea
                    rows={8}
                    value={activeNote.cuesMd}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        studyNotes: ws.studyNotes.map((n) => (n.id === activeNote.id ? { ...n, cuesMd: e.target.value } : n)),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div className="md:col-span-8 space-y-1.5">
                  <label className="font-semibold text-slate-600 dark:text-slate-400">Editor Markdown + LaTeX + [[wikilinks]]</label>
                  <textarea
                    ref={noteTextareaRef}
                    rows={8}
                    value={activeNote.contentMd}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        studyNotes: ws.studyNotes.map((n) => (n.id === activeNote.id ? { ...n, contentMd: e.target.value } : n)),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <MathKeyboard
                targetLabel="Resumo LaTeX"
                compact
                defaultOpen={false}
                onInsert={(snippet) => {
                  const ref = noteTextareaRef.current;
                  const cur = activeNote.contentMd;
                  const start = ref?.selectionStart ?? cur.length;
                  const end = ref?.selectionEnd ?? cur.length;
                  const next = cur.slice(0, start) + snippet + cur.slice(end);
                  updateWorkspace((ws) => ({
                    ...ws,
                    studyNotes: ws.studyNotes.map((n) => (n.id === activeNote.id ? { ...n, contentMd: next } : n)),
                  }));
                }}
              />

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">Pré-visualização Renderizada (KaTeX)</div>
                <MathText
                  text={activeNote.contentMd}
                  className="text-sm text-slate-800 dark:text-slate-200"
                  onWikiLinkClick={(title) => {
                    const found = activeWorkspace.studyNotes.find((x) => x.title.toLowerCase().includes(title.toLowerCase()));
                    if (found) setSelectedNoteId(found.id);
                  }}
                />
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  <strong>Síntese Feynman: </strong>
                  <MathText text={activeNote.summaryMd} className="inline" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PÁGINA DEDICADA: ENEM */}
      {tab === 'enem' && (
        <div className="space-y-5" data-testid="study-page-enem">
          <EnemMedicinaHub
            progress={
              activeWorkspace.enemMedicinaProgress || {
                watchedLessonIds: [],
                answeredQuestions: {},
                completedPhaseIds: [],
                completedScheduleIds: [],
              }
            }
            existingFlashcardIds={existingFlashcardIdSet}
            essaySubmissions={activeWorkspace.essaySubmissions || []}
            onUpdateProgress={(nextProg) =>
              updateWorkspace((ws) => ({ ...ws, enemMedicinaProgress: nextProg }))
            }
            onSyncLessonFlashcards={(lesson) => {
              const newCards = createFlashcardsFromEnemLesson(lesson, TODAY_ISO).filter(
                (c) => !existingFlashcardIdSet.has(c.id),
              );
              if (newCards.length === 0) return;
              updateWorkspace(
                (ws) => ({ ...ws, flashcards: [...newCards, ...ws.flashcards] }),
                `${newCards.length} flashcard(s) de ${lesson.area} adicionados ao FSRS.`,
              );
            }}
            onOpenFsrsDeck={(deckName) => {
              setSelectedDeckName(deckName);
              setDeckFilter('all');
              setRevealed(false);
              setTab('fsrs');
            }}
            onSendMistakeToLog={(mistake) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  mistakeLogs: [{ id: `err-${Date.now()}`, ...mistake }, ...ws.mistakeLogs],
                }),
                `Questão de ${mistake.subject} enviada para o Caderno de Erros.`,
              )
            }
            onSaveSimuladoAttempt={(attempt) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  examAttempts: [{ id: `exam-${Date.now()}`, ...attempt }, ...ws.examAttempts],
                }),
                `Simulado "${attempt.title}" registrado no histórico.`,
              )
            }
            onSaveEssaySubmission={(submission) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  essaySubmissions: [submission, ...(ws.essaySubmissions || [])],
                }),
                `Redação corrigida (${submission.correction?.totalScore ?? 0}/1000) salva.`,
              )
            }
            onDeleteEssaySubmission={(id) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  essaySubmissions: (ws.essaySubmissions || []).filter((s) => s.id !== id),
                }),
                'Redação removida do histórico.',
              )
            }
          />

          <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <summary className="cursor-pointer font-display font-bold text-sm text-slate-900 dark:text-white select-none">
              Edital Verticalizado ENEM · Checklist de 6 Etapas ({activeWorkspace.syllabusItems.filter((s) => s.track === 'enem').length} tópicos)
            </summary>
            <div className="pt-4">{renderVerticalizedSyllabus(['enem'], 'enem')}</div>
          </details>
        </div>
      )}

      {/* PÁGINA DEDICADA: CONCURSOS */}
      {tab === 'concursos' && (
        <div className="space-y-5" data-testid="study-page-concursos">
          <ConcursosHub
            concursosInscritos={activeWorkspace.concursosInscritos}
            progress={
              activeWorkspace.concursoProgress || {
                targetConcursoId: 'open-pmsp-2027',
                watchedModuleIds: [],
                completedScheduleIds: [],
                answeredQuestions: {},
              }
            }
            onUpdateProgress={(nextProg) =>
              updateWorkspace((ws) => ({ ...ws, concursoProgress: nextProg }))
            }
            onAddConcursoInscrito={(item) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  concursosInscritos: [{ id: `conc-${Date.now()}`, ...item }, ...ws.concursosInscritos],
                }),
                `Concurso "${item.orgao}" adicionado ao acompanhamento.`,
              )
            }
            onUpdateConcursoInscrito={(updated) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  concursosInscritos: ws.concursosInscritos.map((c) => (c.id === updated.id ? updated : c)),
                }),
                'Concurso atualizado.',
              )
            }
            onDeleteConcursoInscrito={(id) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  concursosInscritos: ws.concursosInscritos.filter((c) => c.id !== id),
                }),
                'Concurso removido.',
              )
            }
            onSaveSimuladoAttempt={(attempt) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  examAttempts: [{ id: `exam-${Date.now()}`, ...attempt }, ...ws.examAttempts],
                }),
                `Simulado "${attempt.title}" registrado no histórico.`,
              )
            }
            onSendMistakeToLog={(mistake) =>
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  mistakeLogs: [{ id: `err-${Date.now()}`, ...mistake }, ...ws.mistakeLogs],
                }),
                `Questão de ${mistake.subject} enviada para o Caderno de Erros.`,
              )
            }
          />

          <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <summary className="cursor-pointer font-display font-bold text-sm text-slate-900 dark:text-white select-none">
              Edital Verticalizado de Concursos · Checklist de 6 Etapas ({activeWorkspace.syllabusItems.filter((s) => s.track === 'concurso_medio' || s.track === 'concurso_superior').length} tópicos)
            </summary>
            <div className="pt-4">
              {renderVerticalizedSyllabus(['concurso_medio', 'concurso_superior'], 'concurso_superior')}
            </div>
          </details>
        </div>
      )}

      {/* PÁGINA DEDICADA: UNIVERSIDADE */}
      {tab === 'universidade' && (
        <div className="space-y-4" data-testid="study-page-universidade">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                      Página Dedicada · Graduação &amp; Vida Acadêmica
                    </div>
                    <h2 className="font-display font-bold text-lg flex items-center gap-2 mt-0.5 text-slate-900 dark:text-white">
                      <GraduationCap className="w-5 h-5 text-sky-600" />
                      Universidade — Períodos, Disciplinas &amp; Registro de Aulas Assistidas
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Organize por período letivo, acompanhe seu CRA ponderado, marque o checklist de 6 etapas e registre cada aula assistida
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {activeWorkspace.uniCourses.reduce((acc, u) => acc + (u.lessons || []).filter((l) => l.watched).length, 0)} aulas assistidas
                    </span>
                    <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      CRA Ponderado: {uniWeightedAvg}
                    </span>
                  </div>
                </div>

                {/* Period Filter Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedUniPeriod('Todos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      selectedUniPeriod === 'Todos'
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Todos os Períodos ({activeWorkspace.uniCourses.length})
                  </button>
                  {uniPeriods.map((per) => (
                    <button
                      key={per}
                      type="button"
                      onClick={() => setSelectedUniPeriod(per)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        selectedUniPeriod === per
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                      }`}
                    >
                      {per} ({activeWorkspace.uniCourses.filter((u) => (u.periodLabel || '1º Período') === per).length})
                    </button>
                  ))}
                </div>

                {/* Form to Add Discipline / Period */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newUniName.trim()) return;
                    const created: UniCourse = {
                      id: `uni-${Date.now()}`,
                      periodLabel: newUniPeriod.trim() || '1º Período',
                      semester: newUniSemester.trim() || '2026.2',
                      name: newUniName.trim(),
                      credits: Math.max(1, Number(newUniCredits) || 4),
                      grade: Math.min(10, Math.max(0, Number(newUniGrade) || 0)),
                      deliverableProject: newUniProject.trim() || 'Projeto prático da disciplina',
                      checklist: { ...EMPTY_CHECKLIST },
                      lessons: [],
                    };
                    updateWorkspace((ws) => ({ ...ws, uniCourses: [created, ...ws.uniCourses] }), 'Disciplina registrada na Universidade.');
                    setNewUniName('');
                    setNewUniProject('');
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs"
                >
                  <input
                    type="text"
                    value={newUniPeriod}
                    onChange={(e) => setNewUniPeriod(e.target.value)}
                    placeholder="Período (ex.: 4º Período)"
                    className="lg:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={newUniSemester}
                    onChange={(e) => setNewUniSemester(e.target.value)}
                    placeholder="Semestre (2027.1)"
                    className="lg:col-span-1 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="text"
                    value={newUniName}
                    onChange={(e) => setNewUniName(e.target.value)}
                    placeholder="Nome da disciplina *"
                    className="lg:col-span-3 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={newUniCredits}
                    onChange={(e) => setNewUniCredits(Number(e.target.value))}
                    placeholder="Créd."
                    title="Créditos"
                    className="lg:col-span-1 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={newUniGrade}
                    onChange={(e) => setNewUniGrade(Number(e.target.value))}
                    placeholder="Nota"
                    title="Nota"
                    className="lg:col-span-1 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="text"
                    value={newUniProject}
                    onChange={(e) => setNewUniProject(e.target.value)}
                    placeholder="Projeto / Entregável da disciplina..."
                    className="lg:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button type="submit" className="lg:col-span-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium whitespace-nowrap">
                    + Disciplina
                  </button>
                </form>
              </div>

              {/* Discipline Cards with Editing, 6-Step Checklist & Watched Lessons */}
              <div className="space-y-4">
                {filteredUniCourses.map((u) => {
                  const lessons = u.lessons || [];
                  const watchedCount = lessons.filter((l) => l.watched).length;
                  const lessonDraft = uniLessonDrafts[u.id] || { title: '', date: TODAY_ISO, durationMin: '60', notes: '' };
                  return (
                    <div key={u.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs">
                      {editingUniId === u.id && editUniDraft ? (
                        <div className="space-y-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-indigo-200 dark:border-indigo-900">
                          <div className="font-semibold text-indigo-700 dark:text-indigo-400">Editar Disciplina</div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editUniDraft.periodLabel || ''}
                              onChange={(e) => setEditUniDraft({ ...editUniDraft, periodLabel: e.target.value })}
                              placeholder="Período (ex.: 2º Período)"
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <input
                              type="text"
                              value={editUniDraft.semester}
                              onChange={(e) => setEditUniDraft({ ...editUniDraft, semester: e.target.value })}
                              placeholder="Semestre"
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                            />
                            <input
                              type="text"
                              value={editUniDraft.name}
                              onChange={(e) => setEditUniDraft({ ...editUniDraft, name: e.target.value })}
                              placeholder="Nome da disciplina"
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                            <input
                              type="number"
                              value={editUniDraft.credits}
                              onChange={(e) => setEditUniDraft({ ...editUniDraft, credits: Number(e.target.value) })}
                              placeholder="Créditos"
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                            />
                            <input
                              type="number"
                              step="0.1"
                              value={editUniDraft.grade}
                              onChange={(e) => setEditUniDraft({ ...editUniDraft, grade: Number(e.target.value) })}
                              placeholder="Nota"
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                            />
                            <input
                              type="text"
                              value={editUniDraft.deliverableProject}
                              onChange={(e) => setEditUniDraft({ ...editUniDraft, deliverableProject: e.target.value })}
                              placeholder="Projeto entregável"
                              className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => { setEditingUniId(null); setEditUniDraft(null); }} className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700">
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateWorkspace((ws) => ({
                                  ...ws,
                                  uniCourses: ws.uniCourses.map((x) => (x.id === u.id ? editUniDraft : x)),
                                }), 'Disciplina atualizada.');
                                setEditingUniId(null);
                                setEditUniDraft(null);
                              }}
                              className="px-3 py-1.5 rounded bg-indigo-600 text-white font-medium"
                            >
                              Salvar Alterações
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold font-mono text-[11px]">
                                {u.periodLabel || '1º Período'}
                              </span>
                              <span className="font-mono text-slate-500">{u.semester}</span>
                              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">{u.name}</h3>
                            </div>
                            <div className="text-slate-500">Projeto Entregável: {u.deliverableProject}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold tabular-nums px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800">
                              {u.credits} créd. · Nota {u.grade.toFixed(1)}
                            </span>
                            <button
                              type="button"
                              onClick={() => { setEditingUniId(u.id); setEditUniDraft({ ...u }); }}
                              aria-label={`Editar disciplina ${u.name}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:text-indigo-600"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => updateWorkspace((ws) => ({ ...ws, uniCourses: ws.uniCourses.filter((x) => x.id !== u.id) }), 'Disciplina removida.')}
                              aria-label={`Excluir disciplina ${u.name}`}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 6-Step Checklist */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Checklist da Disciplina</div>
                        {renderStudyChecklist(
                          u.checklist,
                          (stepKey) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              uniCourses: ws.uniCourses.map((x) =>
                                x.id === u.id
                                  ? {
                                      ...x,
                                      checklist: { ...(x.checklist || EMPTY_CHECKLIST), [stepKey]: !(x.checklist?.[stepKey]) },
                                    }
                                  : x,
                              ),
                            })),
                          u.name,
                        )}
                      </div>

                      {/* Watched Lessons Log */}
                      <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-indigo-500" />
                            Aulas Assistidas ({watchedCount}/{lessons.length})
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {lessons.map((lesson) => {
                            const lKey = `uni:${u.id}:${lesson.id}`;
                            const isEditingLesson = editingLessonKey === lKey && editLessonDraft;
                            return (
                              <div key={lesson.id} className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                                {isEditingLesson ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                    <input
                                      type="text"
                                      value={editLessonDraft.title}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, title: e.target.value })}
                                      className="sm:col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                    />
                                    <input
                                      type="date"
                                      value={editLessonDraft.date}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, date: e.target.value })}
                                      className="sm:col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                    />
                                    <input
                                      type="number"
                                      value={editLessonDraft.durationMin || 60}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, durationMin: Number(e.target.value) })}
                                      className="sm:col-span-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                    />
                                    <input
                                      type="text"
                                      value={editLessonDraft.notes || ''}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, notes: e.target.value })}
                                      placeholder="Anotações..."
                                      className="sm:col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                    />
                                    <div className="sm:col-span-2 flex justify-end gap-1">
                                      <button type="button" onClick={() => { setEditingLessonKey(null); setEditLessonDraft(null); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700">
                                        <X className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          updateWorkspace((ws) => ({
                                            ...ws,
                                            uniCourses: ws.uniCourses.map((x) =>
                                              x.id === u.id
                                                ? { ...x, lessons: (x.lessons || []).map((ll) => (ll.id === lesson.id ? editLessonDraft : ll)) }
                                                : x,
                                            ),
                                          }), 'Aula atualizada.');
                                          setEditingLessonKey(null);
                                          setEditLessonDraft(null);
                                        }}
                                        className="px-2.5 py-1 rounded bg-indigo-600 text-white font-medium"
                                      >
                                        Salvar
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={lesson.watched}
                                        onChange={() =>
                                          updateWorkspace((ws) => ({
                                            ...ws,
                                            uniCourses: ws.uniCourses.map((x) =>
                                              x.id === u.id
                                                ? {
                                                    ...x,
                                                    lessons: (x.lessons || []).map((ll) =>
                                                      ll.id === lesson.id ? { ...ll, watched: !ll.watched } : ll,
                                                    ),
                                                  }
                                                : x,
                                            ),
                                          }))
                                        }
                                        className="mt-0.5 rounded"
                                      />
                                      <div className="min-w-0">
                                        <div className={`font-medium ${lesson.watched ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500'}`}>
                                          {lesson.title}
                                        </div>
                                        {lesson.notes && <div className="text-[11px] text-slate-500">{lesson.notes}</div>}
                                      </div>
                                    </label>
                                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-slate-500">
                                      <span>{lesson.date}</span>
                                      {lesson.durationMin ? <span>· {lesson.durationMin}m</span> : null}
                                      <button
                                        type="button"
                                        onClick={() => { setEditingLessonKey(lKey); setEditLessonDraft({ ...lesson }); }}
                                        aria-label={`Editar aula ${lesson.title}`}
                                        className="text-slate-400 hover:text-indigo-600"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateWorkspace((ws) => ({
                                            ...ws,
                                            uniCourses: ws.uniCourses.map((x) =>
                                              x.id === u.id
                                                ? { ...x, lessons: (x.lessons || []).filter((ll) => ll.id !== lesson.id) }
                                                : x,
                                            ),
                                          }))
                                        }
                                        aria-label={`Remover aula ${lesson.title}`}
                                        className="text-slate-400 hover:text-red-600"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Add Watched Lesson to Uni Discipline */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!lessonDraft.title.trim()) return;
                            const newL: WatchedLesson = {
                              id: `ul-${Date.now()}`,
                              title: lessonDraft.title.trim(),
                              date: lessonDraft.date || TODAY_ISO,
                              durationMin: Number(lessonDraft.durationMin) || 60,
                              watched: true,
                              notes: lessonDraft.notes.trim(),
                            };
                            updateWorkspace((ws) => ({
                              ...ws,
                              uniCourses: ws.uniCourses.map((x) =>
                                x.id === u.id ? { ...x, lessons: [...(x.lessons || []), newL] } : x,
                              ),
                            }), 'Aula assistida registrada.');
                            setUniLessonDrafts((prev) => ({
                              ...prev,
                              [u.id]: { title: '', date: TODAY_ISO, durationMin: '60', notes: '' },
                            }));
                          }}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2"
                        >
                          <input
                            type="text"
                            value={lessonDraft.title}
                            onChange={(e) => setUniLessonDrafts((prev) => ({ ...prev, [u.id]: { ...lessonDraft, title: e.target.value } }))}
                            placeholder="Registrar nova aula assistida..."
                            className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="date"
                            value={lessonDraft.date}
                            onChange={(e) => setUniLessonDrafts((prev) => ({ ...prev, [u.id]: { ...lessonDraft, date: e.target.value } }))}
                            className="sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="number"
                            value={lessonDraft.durationMin}
                            onChange={(e) => setUniLessonDrafts((prev) => ({ ...prev, [u.id]: { ...lessonDraft, durationMin: e.target.value } }))}
                            placeholder="Min"
                            className="sm:col-span-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="text"
                            value={lessonDraft.notes}
                            onChange={(e) => setUniLessonDrafts((prev) => ({ ...prev, [u.id]: { ...lessonDraft, notes: e.target.value } }))}
                            placeholder="Resumo / observação..."
                            className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <button type="submit" className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-medium whitespace-nowrap">
                            + Aula Assistida
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
      )}

      {/* PÁGINA: PROVAS & CURSOS LIVRES */}
      {tab === 'provas_cursos' && (
        <div className="space-y-5" data-testid="study-page-provas-cursos">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['prova', 'Provas & Avaliações'],
                ['cursos', 'Cursos Livres & Técnicos'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setProvasCursosSub(k)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  provasCursosSub === k
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-violet-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {provasCursosSub === 'cursos' ? (
            /* CURSOS (SEPARADO DA UNIVERSIDADE: CONTEÚDO ESTUDADO, LINK DA PASTA DE ARQUIVOS, CHECKLIST E AULAS ASSISTIDAS) */
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-semibold text-base flex items-center gap-2">
                      <Layers className="w-4 h-4 text-violet-600" />
                      Cursos Livres & Técnicos — Conteúdo Estudado e Pasta de Arquivos Produzidos
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Área dedicada e separada da Universidade para registrar o conteúdo estudado, anexar o link da pasta com arquivos produzidos e controlar aulas assistidas
                    </p>
                  </div>
                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 font-semibold">
                    {externalCourses.length} cursos registrados
                  </span>
                </div>

                {/* Create New Course Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCourseName.trim()) return;
                    const created: ExternalCourse = {
                      id: `extc-${Date.now()}`,
                      name: newCourseName.trim(),
                      platform: newCoursePlatform.trim() || 'Curso Online',
                      status: newCourseStatus,
                      studiedContent: newCourseContent.trim() || 'Anotações e módulos estudados do curso.',
                      filesFolderUrl: newCourseFolderUrl.trim(),
                      deliverableProject: newCourseProject.trim(),
                      checklist: { ...EMPTY_CHECKLIST },
                      lessons: [],
                    };
                    updateWorkspace(
                      (ws) => ({ ...ws, externalCourses: [created, ...(ws.externalCourses || [])] }),
                      'Curso registrado com sucesso.',
                    );
                    setNewCourseName('');
                    setNewCourseContent('');
                    setNewCourseFolderUrl('');
                    setNewCourseProject('');
                  }}
                  className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={newCourseName}
                      onChange={(e) => setNewCourseName(e.target.value)}
                      placeholder="Nome do curso *"
                      className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={newCoursePlatform}
                      onChange={(e) => setNewCoursePlatform(e.target.value)}
                      placeholder="Plataforma (Udemy, Alura, etc.)"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <select
                      value={newCourseStatus}
                      onChange={(e) => setNewCourseStatus(e.target.value as ExternalCourse['status'])}
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option>Em andamento</option>
                      <option>Concluído</option>
                      <option>Planejado</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="url"
                      value={newCourseFolderUrl}
                      onChange={(e) => setNewCourseFolderUrl(e.target.value)}
                      placeholder="Link da pasta dos arquivos produzidos (Google Drive, OneDrive, GitHub...)"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                    <input
                      type="text"
                      value={newCourseProject}
                      onChange={(e) => setNewCourseProject(e.target.value)}
                      placeholder="Projeto prático / entregável do curso (opcional)"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={newCourseContent}
                      onChange={(e) => setNewCourseContent(e.target.value)}
                      placeholder="Conteúdo estudado no curso (módulos, tópicos dominados, técnicas aprendidas)..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium self-end whitespace-nowrap">
                      + Cadastrar Curso
                    </button>
                  </div>
                </form>
              </div>

              {/* Course Cards */}
              <div className="space-y-4">
                {externalCourses.map((course) => {
                  const lessons = course.lessons || [];
                  const watchedCount = lessons.filter((l) => l.watched).length;
                  const cDraft = courseLessonDrafts[course.id] || { title: '', date: TODAY_ISO, durationMin: '45', notes: '' };
                  return (
                    <div key={course.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs">
                      {editingCourseId === course.id && editCourseDraft ? (
                        <div className="space-y-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-violet-200 dark:border-violet-900">
                          <div className="font-semibold text-violet-700 dark:text-violet-400">Editar Curso</div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                            <input
                              type="text"
                              value={editCourseDraft.name}
                              onChange={(e) => setEditCourseDraft({ ...editCourseDraft, name: e.target.value })}
                              placeholder="Nome do curso"
                              className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <input
                              type="text"
                              value={editCourseDraft.platform}
                              onChange={(e) => setEditCourseDraft({ ...editCourseDraft, platform: e.target.value })}
                              placeholder="Plataforma"
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                            <select
                              value={editCourseDraft.status}
                              onChange={(e) => setEditCourseDraft({ ...editCourseDraft, status: e.target.value as ExternalCourse['status'] })}
                              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option>Em andamento</option>
                              <option>Concluído</option>
                              <option>Planejado</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Conteúdo Estudado do Curso</label>
                            <textarea
                              rows={3}
                              value={editCourseDraft.studiedContent}
                              onChange={(e) => setEditCourseDraft({ ...editCourseDraft, studiedContent: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Link da Pasta dos Arquivos Produzidos</label>
                              <input
                                type="url"
                                value={editCourseDraft.filesFolderUrl}
                                onChange={(e) => setEditCourseDraft({ ...editCourseDraft, filesFolderUrl: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Projeto Entregável</label>
                              <input
                                type="text"
                                value={editCourseDraft.deliverableProject || ''}
                                onChange={(e) => setEditCourseDraft({ ...editCourseDraft, deliverableProject: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => { setEditingCourseId(null); setEditCourseDraft(null); }} className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700">
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateWorkspace((ws) => ({
                                  ...ws,
                                  externalCourses: (ws.externalCourses || []).map((x) => (x.id === course.id ? editCourseDraft : x)),
                                }), 'Curso atualizado.');
                                setEditingCourseId(null);
                                setEditCourseDraft(null);
                              }}
                              className="px-3 py-1.5 rounded bg-violet-600 text-white font-medium"
                            >
                              Salvar Curso
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                                  course.status === 'Concluído'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                    : course.status === 'Em andamento'
                                      ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}>
                                  {course.status}
                                </span>
                                <span className="font-mono text-slate-500">{course.platform}</span>
                                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">{course.name}</h3>
                              </div>
                              {course.deliverableProject && (
                                <div className="text-slate-500">Entregável prático: {course.deliverableProject}</div>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => { setEditingCourseId(course.id); setEditCourseDraft({ ...course }); }}
                                aria-label={`Editar curso ${course.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:text-indigo-600"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateWorkspace(
                                    (ws) => ({ ...ws, externalCourses: (ws.externalCourses || []).filter((x) => x.id !== course.id) }),
                                    'Curso removido.',
                                  )
                                }
                                aria-label={`Excluir curso ${course.name}`}
                                className="p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Studied Content + Files Folder Link Grid */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                            <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-1">
                              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                Conteúdo Estudado do Curso
                              </div>
                              <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                                {course.studiedContent}
                              </p>
                            </div>
                            <div className="lg:col-span-5 rounded-lg border border-violet-200/70 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20 p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-violet-800 dark:text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
                                  <FolderOpen className="w-3.5 h-3.5" />
                                  Pasta de Arquivos Produzidos
                                </span>
                                {course.filesFolderUrl && <FolderLinkButton url={course.filesFolderUrl} label="Abrir Pasta" compact />}
                              </div>
                              <input
                                type="url"
                                aria-label={`Link da pasta de arquivos de ${course.name}`}
                                value={course.filesFolderUrl}
                                onChange={(e) =>
                                  updateWorkspace((ws) => ({
                                    ...ws,
                                    externalCourses: (ws.externalCourses || []).map((x) =>
                                      x.id === course.id ? { ...x, filesFolderUrl: e.target.value } : x,
                                    ),
                                  }))
                                }
                                placeholder="Cole o link da pasta (Drive, OneDrive, GitHub)..."
                                className="w-full px-2.5 py-1.5 rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-950 font-mono text-[11px]"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {/* 6-Step Checklist */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Checklist do Curso</div>
                        {renderStudyChecklist(
                          course.checklist,
                          (stepKey) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              externalCourses: (ws.externalCourses || []).map((x) =>
                                x.id === course.id
                                  ? {
                                      ...x,
                                      checklist: { ...(x.checklist || EMPTY_CHECKLIST), [stepKey]: !(x.checklist?.[stepKey]) },
                                    }
                                  : x,
                              ),
                            })),
                          course.name,
                        )}
                      </div>

                      {/* Watched Lessons Log for Course */}
                      <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-violet-500" />
                          Aulas Assistidas ({watchedCount}/{lessons.length})
                        </div>

                        <div className="space-y-1.5">
                          {lessons.map((lesson) => {
                            const lKey = `course:${course.id}:${lesson.id}`;
                            const isEditingLesson = editingLessonKey === lKey && editLessonDraft;
                            return (
                              <div key={lesson.id} className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                                {isEditingLesson ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                    <input
                                      type="text"
                                      value={editLessonDraft.title}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, title: e.target.value })}
                                      className="sm:col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                    />
                                    <input
                                      type="date"
                                      value={editLessonDraft.date}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, date: e.target.value })}
                                      className="sm:col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                    />
                                    <input
                                      type="number"
                                      value={editLessonDraft.durationMin || 45}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, durationMin: Number(e.target.value) })}
                                      className="sm:col-span-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                    />
                                    <input
                                      type="text"
                                      value={editLessonDraft.notes || ''}
                                      onChange={(e) => setEditLessonDraft({ ...editLessonDraft, notes: e.target.value })}
                                      placeholder="Anotações..."
                                      className="sm:col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                    />
                                    <div className="sm:col-span-2 flex justify-end gap-1">
                                      <button type="button" onClick={() => { setEditingLessonKey(null); setEditLessonDraft(null); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700">
                                        <X className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          updateWorkspace((ws) => ({
                                            ...ws,
                                            externalCourses: (ws.externalCourses || []).map((x) =>
                                              x.id === course.id
                                                ? { ...x, lessons: (x.lessons || []).map((ll) => (ll.id === lesson.id ? editLessonDraft : ll)) }
                                                : x,
                                            ),
                                          }), 'Aula do curso atualizada.');
                                          setEditingLessonKey(null);
                                          setEditLessonDraft(null);
                                        }}
                                        className="px-2.5 py-1 rounded bg-violet-600 text-white font-medium"
                                      >
                                        Salvar
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={lesson.watched}
                                        onChange={() =>
                                          updateWorkspace((ws) => ({
                                            ...ws,
                                            externalCourses: (ws.externalCourses || []).map((x) =>
                                              x.id === course.id
                                                ? {
                                                    ...x,
                                                    lessons: (x.lessons || []).map((ll) =>
                                                      ll.id === lesson.id ? { ...ll, watched: !ll.watched } : ll,
                                                    ),
                                                  }
                                                : x,
                                            ),
                                          }))
                                        }
                                        className="mt-0.5 rounded"
                                      />
                                      <div className="min-w-0">
                                        <div className={`font-medium ${lesson.watched ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500'}`}>
                                          {lesson.title}
                                        </div>
                                        {lesson.notes && <div className="text-[11px] text-slate-500">{lesson.notes}</div>}
                                      </div>
                                    </label>
                                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-slate-500">
                                      <span>{lesson.date}</span>
                                      {lesson.durationMin ? <span>· {lesson.durationMin}m</span> : null}
                                      <button
                                        type="button"
                                        onClick={() => { setEditingLessonKey(lKey); setEditLessonDraft({ ...lesson }); }}
                                        aria-label={`Editar aula ${lesson.title}`}
                                        className="text-slate-400 hover:text-indigo-600"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateWorkspace((ws) => ({
                                            ...ws,
                                            externalCourses: (ws.externalCourses || []).map((x) =>
                                              x.id === course.id
                                                ? { ...x, lessons: (x.lessons || []).filter((ll) => ll.id !== lesson.id) }
                                                : x,
                                            ),
                                          }))
                                        }
                                        aria-label={`Remover aula ${lesson.title}`}
                                        className="text-slate-400 hover:text-red-600"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Add Watched Lesson to Course */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!cDraft.title.trim()) return;
                            const newL: WatchedLesson = {
                              id: `cl-${Date.now()}`,
                              title: cDraft.title.trim(),
                              date: cDraft.date || TODAY_ISO,
                              durationMin: Number(cDraft.durationMin) || 45,
                              watched: true,
                              notes: cDraft.notes.trim(),
                            };
                            updateWorkspace((ws) => ({
                              ...ws,
                              externalCourses: (ws.externalCourses || []).map((x) =>
                                x.id === course.id ? { ...x, lessons: [...(x.lessons || []), newL] } : x,
                              ),
                            }), 'Aula do curso registrada.');
                            setCourseLessonDrafts((prev) => ({
                              ...prev,
                              [course.id]: { title: '', date: TODAY_ISO, durationMin: '45', notes: '' },
                            }));
                          }}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2"
                        >
                          <input
                            type="text"
                            value={cDraft.title}
                            onChange={(e) => setCourseLessonDrafts((prev) => ({ ...prev, [course.id]: { ...cDraft, title: e.target.value } }))}
                            placeholder="Registrar aula assistida do curso..."
                            className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="date"
                            value={cDraft.date}
                            onChange={(e) => setCourseLessonDrafts((prev) => ({ ...prev, [course.id]: { ...cDraft, date: e.target.value } }))}
                            className="sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="number"
                            value={cDraft.durationMin}
                            onChange={(e) => setCourseLessonDrafts((prev) => ({ ...prev, [course.id]: { ...cDraft, durationMin: e.target.value } }))}
                            placeholder="Min"
                            className="sm:col-span-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="text"
                            value={cDraft.notes}
                            onChange={(e) => setCourseLessonDrafts((prev) => ({ ...prev, [course.id]: { ...cDraft, notes: e.target.value } }))}
                            placeholder="Resumo / arquivos..."
                            className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <button type="submit" className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-violet-600 text-white font-medium whitespace-nowrap">
                            + Aula Assistida
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Trilha de Provas &amp; Avaliações
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Organize os conteúdos de provas, vestibulares e avaliações discursivas com checklist de 6 etapas e controle de taxa de acerto.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('erros')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Abrir Simulados &amp; Caderno de Erros
                </button>
              </div>
              {renderVerticalizedSyllabus(['prova'], 'prova')}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: SIMULADOS, CADERNO DE ERROS (1-CLICK -> FSRS) & PARETO */}
      {tab === 'erros' && (
        <div className="space-y-6">
          {/* Exam Timer + Attempt Logger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-base">Cronômetro de Simulado</h2>
                <select
                  value={passMode}
                  onChange={(e) => setPassMode(e.target.value as typeof passMode)}
                  className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option>1ª Passada Rápida</option>
                  <option>2ª Passada Complexa</option>
                </select>
              </div>
              <div className="font-mono text-3xl font-bold tracking-tight tabular-nums text-center py-2">
                {String(Math.floor(timerSec / 3600)).padStart(2, '0')}:{String(Math.floor((timerSec % 3600) / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
              </div>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
                >
                  {timerRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {timerRunning ? 'Pausar' : 'Iniciar'}
                </button>
                <button type="button" onClick={() => { setTimerRunning(false); setTimerSec(0); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
                  <RotateCcw className="w-3.5 h-3.5" /> Zerar
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!examTitle.trim()) return;
                  updateWorkspace((ws) => ({
                    ...ws,
                    examAttempts: [
                      {
                        id: `ex-${Date.now()}`,
                        track: errOrigin,
                        title: examTitle.trim(),
                        date: TODAY_ISO,
                        totalQuestions: examTotal,
                        correctCount: examCorrect,
                        wrongCount: examWrong,
                        blankCount: Math.max(0, examTotal - examCorrect - examWrong),
                        durationMin: Math.max(1, Math.round(timerSec / 60)) || 90,
                        cebraspePenalty: examCebraspe,
                      },
                      ...ws.examAttempts,
                    ],
                  }), 'Simulado registrado.');
                  setExamTitle('');
                }}
                className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs"
              >
                <input type="text" value={examTitle} onChange={(e) => setExamTitle(e.target.value)} placeholder="Nome da bateria / simulado..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <div className="grid grid-cols-3 gap-2 font-mono">
                  <input type="number" value={examTotal} onChange={(e) => setExamTotal(Number(e.target.value))} placeholder="Total" className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  <input type="number" value={examCorrect} onChange={(e) => setExamCorrect(Number(e.target.value))} placeholder="Acertos" className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  <input type="number" value={examWrong} onChange={(e) => setExamWrong(Number(e.target.value))} placeholder="Erros" className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={examCebraspe} onChange={(e) => setExamCebraspe(e.target.checked)} />
                  Penalidade Cebraspe (1 errada anula 1 certa)
                </label>
                <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white font-medium">Registrar Simulado</button>
              </form>
            </div>

            {/* Pareto Chart + Top 5 Critical Topics */}
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="font-display font-semibold text-sm mb-1">Pareto das Causas de Erro</h3>
                <p className="text-xs text-slate-500 mb-3">Onde você mais perde pontos</p>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={paretoData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="causa" tick={{ fontSize: 10 }} stroke="#64748b" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} stroke="#64748b" />
                      <Tooltip />
                      <Bar dataKey="qtd" name="Ocorrências" fill="#DC2626" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <h3 className="font-display font-semibold text-sm">Top 5 Tópicos Críticos Hoje</h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {top5Critical.map((t) => (
                    <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{t.topic}</div>
                        <div className="text-[11px] text-slate-500">{t.subject}</div>
                      </div>
                      <span className="font-mono font-bold text-red-600 dark:text-red-400 tabular-nums">{t.accuracyPct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Mistake Log Table with 1-Click -> FSRS Flashcard + Inline Edit */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Caderno de Erros Inteligente (Ciclo Erro → Flashcard FSRS)</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!errTopic.trim() || !errQuestion.trim()) return;
                const entry: MistakeLog = {
                  id: `err-${Date.now()}`,
                  date: TODAY_ISO,
                  origin: errOrigin,
                  subject: errSubject,
                  topic: errTopic.trim(),
                  questionText: errQuestion.trim(),
                  myAnswer: '',
                  correctAnswer: 'Ver resolução',
                  rootCause: errCause,
                  resolutionLatex: errLatex,
                  correctionRule: errRule.trim() || 'Revisar conceito e refazer questão.',
                  linkedFlashcardId: null,
                  status: 'Aberto',
                };
                updateWorkspace((ws) => ({ ...ws, mistakeLogs: [entry, ...ws.mistakeLogs] }), 'Erro registrado no caderno.');
                setErrTopic('');
                setErrQuestion('');
                setErrRule('');
                setErrLatex('');
              }}
              className="grid grid-cols-1 md:grid-cols-6 gap-2 text-xs"
            >
              <select value={errOrigin} onChange={(e) => setErrOrigin(e.target.value as MistakeLog['origin'])} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option>ENEM</option><option>Prova</option><option>Concurso</option><option>Universidade</option>
              </select>
              <input type="text" value={errSubject} onChange={(e) => setErrSubject(e.target.value)} placeholder="Matéria" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="text" value={errTopic} onChange={(e) => setErrTopic(e.target.value)} placeholder="Tópico *" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select value={errCause} onChange={(e) => setErrCause(e.target.value as MistakeRootCause)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option>Lacuna Conceitual</option><option>Falha Algébrica/Atenção</option><option>Interpretação</option><option>Gestão de Tempo</option>
              </select>
              <input type="text" value={errQuestion} onChange={(e) => setErrQuestion(e.target.value)} placeholder="Enunciado resumido *" className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="text" value={errLatex} onChange={(e) => setErrLatex(e.target.value)} placeholder="Resolução LaTeX (opcional)" className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              <input type="text" value={errRule} onChange={(e) => setErrRule(e.target.value)} placeholder="Regra corretiva..." className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">+ Registrar Erro</button>
            </form>

            <div className="space-y-3">
              {activeWorkspace.mistakeLogs.map((m) => (
                <div key={m.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  {editingMistakeId === m.id && editMistakeDraft ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                          value={editMistakeDraft.origin}
                          onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, origin: e.target.value as MistakeLog['origin'] })}
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option>ENEM</option><option>Prova</option><option>Concurso</option><option>Universidade</option>
                        </select>
                        <input
                          type="text"
                          value={editMistakeDraft.subject}
                          onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, subject: e.target.value })}
                          placeholder="Matéria"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          type="text"
                          value={editMistakeDraft.topic}
                          onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, topic: e.target.value })}
                          placeholder="Tópico"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <select
                          value={editMistakeDraft.rootCause}
                          onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, rootCause: e.target.value as MistakeRootCause })}
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option>Lacuna Conceitual</option><option>Falha Algébrica/Atenção</option><option>Interpretação</option><option>Gestão de Tempo</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        value={editMistakeDraft.questionText}
                        onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, questionText: e.target.value })}
                        placeholder="Enunciado"
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editMistakeDraft.resolutionLatex}
                          onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, resolutionLatex: e.target.value })}
                          placeholder="Resolução LaTeX"
                          className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                        <input
                          type="text"
                          value={editMistakeDraft.correctionRule}
                          onChange={(e) => setEditMistakeDraft({ ...editMistakeDraft, correctionRule: e.target.value })}
                          placeholder="Regra corretiva"
                          className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => { setEditingMistakeId(null); setEditMistakeDraft(null); }} className="px-3 py-1 rounded border border-slate-300 dark:border-slate-700">
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateWorkspace((ws) => ({
                              ...ws,
                              mistakeLogs: ws.mistakeLogs.map((x) => (x.id === m.id ? editMistakeDraft : x)),
                            }), 'Registro do Caderno de Erros atualizado.');
                            setEditingMistakeId(null);
                            setEditMistakeDraft(null);
                          }}
                          className="px-3 py-1 rounded bg-indigo-600 text-white font-medium"
                        >
                          Salvar Erro
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[11px] text-slate-500">
                          <span className="font-semibold text-indigo-700 dark:text-indigo-400">{m.origin}</span> · {m.subject} · {m.topic} · {m.date} · Causa: <strong>{m.rootCause}</strong>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`font-semibold ${m.status === 'Em Revisão Ativa' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}`}>
                            {m.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleConvertMistakeToFlashcard(m)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium whitespace-nowrap"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Criar Flashcard FSRS a partir deste Erro
                          </button>
                          <button
                            type="button"
                            onClick={() => { setEditingMistakeId(m.id); setEditMistakeDraft({ ...m }); }}
                            aria-label={`Editar erro ${m.topic}`}
                            className="p-1 text-slate-400 hover:text-indigo-600"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateWorkspace((ws) => ({ ...ws, mistakeLogs: ws.mistakeLogs.filter((x) => x.id !== m.id) }), 'Erro removido.')}
                            aria-label={`Excluir erro ${m.topic}`}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200">{m.questionText}</p>
                      {m.resolutionLatex && (
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                          <MathText text={`$$${m.resolutionLatex.replace(/^\$+|\$+$/g, '')}$$`} />
                        </div>
                      )}
                      <div className="text-slate-600 dark:text-slate-400">
                        <strong>Regra Corretiva:</strong> {m.correctionRule}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recorded Exam Attempts (with Edit & Delete) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm">Histórico de Baterias e Simulados</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {activeWorkspace.examAttempts.map((ex) => {
                const sc = calcExamScore(ex);
                return (
                  <div key={ex.id} className="py-2.5">
                    {editingExamId === ex.id && editExamDraft ? (
                      <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-indigo-200 dark:border-indigo-900">
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                          <input
                            type="text"
                            value={editExamDraft.title}
                            onChange={(e) => setEditExamDraft({ ...editExamDraft, title: e.target.value })}
                            placeholder="Título do simulado"
                            className="sm:col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                          <input
                            type="number"
                            value={editExamDraft.totalQuestions}
                            onChange={(e) => setEditExamDraft({ ...editExamDraft, totalQuestions: Number(e.target.value) })}
                            placeholder="Total"
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                          <input
                            type="number"
                            value={editExamDraft.correctCount}
                            onChange={(e) => setEditExamDraft({ ...editExamDraft, correctCount: Number(e.target.value) })}
                            placeholder="Acertos"
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                          <input
                            type="number"
                            value={editExamDraft.wrongCount}
                            onChange={(e) => setEditExamDraft({ ...editExamDraft, wrongCount: Number(e.target.value) })}
                            placeholder="Erros"
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={editExamDraft.cebraspePenalty}
                              onChange={(e) => setEditExamDraft({ ...editExamDraft, cebraspePenalty: e.target.checked })}
                            />
                            Regra Cebraspe (-1)
                          </label>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => { setEditingExamId(null); setEditExamDraft(null); }} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700">
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateWorkspace((ws) => ({
                                  ...ws,
                                  examAttempts: ws.examAttempts.map((x) => (x.id === ex.id ? editExamDraft : x)),
                                }), 'Simulado atualizado.');
                                setEditingExamId(null);
                                setEditExamDraft(null);
                              }}
                              className="px-2.5 py-1 rounded bg-indigo-600 text-white font-medium"
                            >
                              Salvar
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold">{ex.title}</div>
                          <div className="text-slate-500 font-mono">
                            {ex.track} · {ex.date} · {ex.durationMin} min {ex.cebraspePenalty ? '· Regra Cebraspe (-1)' : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-400">
                            {ex.correctCount}✓ / {ex.wrongCount}✗ → Líquido: {sc.netScore}/{ex.totalQuestions} ({sc.pct}%)
                          </div>
                          <button
                            type="button"
                            onClick={() => { setEditingExamId(ex.id); setEditExamDraft({ ...ex }); }}
                            aria-label={`Editar simulado ${ex.title}`}
                            className="text-slate-400 hover:text-indigo-600"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateWorkspace((ws) => ({ ...ws, examAttempts: ws.examAttempts.filter((x) => x.id !== ex.id) }), 'Simulado removido.')}
                            aria-label={`Excluir simulado ${ex.title}`}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: GRÁFICOS & MÉTRICAS */}
      {tab === 'metricas' && <StudyMetricsPanel workspace={activeWorkspace} todayIso={TODAY_ISO} />}
    </div>
  );
};
