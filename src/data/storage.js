// Data storage helpers + model factories
import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Configure marked for safe rendering
marked.setOptions({ breaks: true, gfm: true });

import { getDefaultVocabDecks, getDefaultVocabCollections } from './defaultVocab.js';

const STORAGE_KEY = 'quiz_data';

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    const data = JSON.parse(raw);
    return {
      collections: data.collections || [],
      tests: data.tests || [],
      history: data.history || [],
      settings: data.settings || { shuffleQuestions: true, shuffleOptions: false, practiceMode: 'submit' },
      questionStats: data.questionStats || {},
      vocabCollections: Array.isArray(data.vocabCollections) && data.vocabCollections.length > 0 ? data.vocabCollections : getDefaultVocabCollections(),
      vocabDecks: Array.isArray(data.vocabDecks) && data.vocabDecks.length > 0 ? data.vocabDecks : getDefaultVocabDecks(),
      vocabStats: data.vocabStats || {},
      activityLog: data.activityLog || {},
      mooskCount: typeof data.mooskCount === 'number' ? data.mooskCount : undefined,
      dailyBackups: Array.isArray(data.dailyBackups) ? data.dailyBackups : []
    };
  } catch (_e) { return defaultData(); }
}

function defaultData() {
  return {
    collections: [],
    tests: [],
    history: [],
    settings: { shuffleQuestions: true, shuffleOptions: false, practiceMode: 'submit' },
    questionStats: {},
    vocabCollections: getDefaultVocabCollections(),
    vocabDecks: getDefaultVocabDecks(),
    vocabStats: {},
    activityLog: {},
    mooskCount: 0,
    dailyBackups: []
  };
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function createQuestion() {
  return { id: uid(), prompt: '', options: [{ label: 'A', text: '' }, { label: 'B', text: '' }, { label: 'C', text: '' }, { label: 'D', text: '' }], correctIndices: [], explanation: '' };
}

export function createTest(name, collectionId) {
  const now = new Date().toISOString();
  return { id: uid(), name, collectionId: collectionId || null, questions: [], createdAt: now, updatedAt: now };
}

export function normalizeQuizTerm(term = '') {
  const clean = String(term || '').trim().replace(/\s+/g, ' ');
  if (!clean || clean.toLowerCase() === 'chung') return '';
  const match = clean.match(/^k[yỳ]\s*(\d+)$/i);
  if (match) return `Kỳ ${Number(match[1])}`;
  return clean;
}

export function compareQuizTerms(a = '', b = '') {
  const normA = normalizeQuizTerm(a);
  const normB = normalizeQuizTerm(b);
  if (!normA && !normB) return 0;
  if (!normA) return 1;
  if (!normB) return -1;

  const numA = normA.match(/^Kỳ\s+(\d+)$/i);
  const numB = normB.match(/^Kỳ\s+(\d+)$/i);
  if (numA && numB) return Number(numA[1]) - Number(numB[1]);
  if (numA) return -1;
  if (numB) return 1;
  return normA.localeCompare(normB, 'vi');
}

export function createCollection(name, term = '') {
  return { id: uid(), name, term: normalizeQuizTerm(term), createdAt: new Date().toISOString() };
}

export function getCollectionName(collections, id) {
  const c = collections.find(c => c.id === id);
  return c ? c.name : 'Chưa phân loại';
}

export function createVocabCollection(name) {
  return {
    id: uid(),
    name: name.trim() || 'Bộ sưu tập từ mới',
    createdAt: new Date().toISOString()
  };
}

export function getVocabCollectionName(vocabCollections, id) {
  if (!vocabCollections) return 'Chưa phân loại';
  const c = vocabCollections.find(c => c.id === id);
  return c ? c.name : 'Chưa phân loại';
}

export function createVocabCard(
  term = '',
  meaning = '',
  phonetic = '',
  partOfSpeech = '',
  example = '',
  exampleMeaning = '',
  image = '',
  note = '',
  examples = []
) {
  const exList = Array.isArray(examples) && examples.length > 0
    ? examples
    : (example.trim() ? [example.trim()] : []);

  return {
    id: uid(),
    term: term.trim(),
    phonetic: phonetic.trim(),
    partOfSpeech: partOfSpeech.trim(),
    meaning: meaning.trim(),
    example: exList[0] || example.trim(),
    exampleMeaning: exampleMeaning.trim(),
    examples: exList,
    image: image || '',
    note: note.trim()
  };
}

export function createVocabDeck(name = 'Bộ từ vựng mới', collectionId = null, description = '', targetLanguage = 'en-US') {
  const now = new Date().toISOString();
  return {
    id: uid(),
    name: name.trim() || 'Bộ từ vựng mới',
    collectionId: collectionId || null,
    description: description.trim(),
    targetLanguage: targetLanguage || 'en-US',
    cards: [],
    createdAt: now,
    updatedAt: now
  };
}

// Migrate old tests without collectionId & ensure vocabCollections and vocabDecks exist
export function ensureCollections(data) {
  let changed = false;
  if (!data) data = defaultData();

  // Ensure vocabCollections (distinct from question collections)
  if (!data.vocabCollections || !Array.isArray(data.vocabCollections) || data.vocabCollections.length === 0) {
    data.vocabCollections = getDefaultVocabCollections();
    changed = true;
  }

  // Ensure vocabDecks
  if (!data.vocabDecks || !Array.isArray(data.vocabDecks) || data.vocabDecks.length === 0) {
    data.vocabDecks = getDefaultVocabDecks();
    changed = true;
  }

  // Link any orphaned vocab deck to a vocabCollection
  const defaultVocabColId = data.vocabCollections[0]?.id;
  data.vocabDecks.forEach(deck => {
    if (!deck.collectionId || !data.vocabCollections.some(c => c.id === deck.collectionId)) {
      deck.collectionId = defaultVocabColId;
      changed = true;
    }
  });

  if (!data.vocabStats) {
    data.vocabStats = {};
    changed = true;
  }

  if (!data.activityLog || typeof data.activityLog !== 'object') {
    data.activityLog = {};
    changed = true;
  }

  if (typeof data.mooskCount !== 'number') {
    const masteredDecksCount = (data.vocabDecks || []).filter(
      d => d.cards && d.cards.length > 0 && d.cards.every(c => data.vocabStats?.[c.id]?.mastered)
    ).length;
    data.mooskCount = masteredDecksCount;
    changed = true;
  }

  if (!Array.isArray(data.dailyBackups)) {
    data.dailyBackups = [];
    changed = true;
  }

  // Question tests collection check
  const hasUnclassified = data.tests?.some(t => !t.collectionId);
  if (hasUnclassified) {
    let uncat = data.collections.find(c => c.name === 'Chưa phân loại');
    if (!uncat) {
      uncat = createCollection('Chưa phân loại');
      data.collections.push(uncat);
      changed = true;
    }
    data.tests.forEach(t => { if (!t.collectionId) { t.collectionId = uncat.id; changed = true; } });
  }

  return { data, changed };
}

// Helpers
export function escHtml(s) {
  if (!s) return '';
  return s;
}

// LaTeX command to Unicode symbol mapping
const LATEX_UNICODE = {
  '\\rightarrow': '→',   // →
  '\\leftarrow': '←',    // ←
  '\\Rightarrow': '⇒',   // ⇒
  '\\Leftarrow': '⇐',    // ⇐
  '\\leftrightarrow': '↔', // ↔
  '\\uparrow': '↑',      // ↑
  '\\downarrow': '↓',    // ↓
  '\\nearrow': '↗',      // ↗
  '\\searrow': '↘',      // ↘
  '\\infty': '∞',        // ∞
  '\\pm': '±',           // ±
  '\\times': '×',        // ×
  '\\div': '÷',          // ÷
  '\\cdot': '·',         // ·
  '\\dots': '…',         // …
  '\\geq': '≥',          // ≥
  '\\leq': '≤',          // ≤
  '\\neq': '≠',          // ≠
  '\\approx': '≈',       // ≈
  '\\equiv': '≡',        // ≡
  '\\sim': '∼',          // ∼
  '\\propto': '∝',       // ∝
  '\\alpha': 'α',        // α
  '\\beta': 'β',         // β
  '\\gamma': 'γ',        // γ
  '\\delta': 'δ',        // δ
  '\\epsilon': 'ε',      // ε
  '\\lambda': 'λ',       // λ
  '\\mu': 'μ',           // μ
  '\\pi': 'π',           // π
  '\\sigma': 'σ',        // σ
  '\\theta': 'θ',        // θ
  '\\omega': 'ω',        // ω
  '\\sum': '∑',          // ∑
  '\\prod': '∏',         // ∏
  '\\int': '∫',          // ∫
  '\\angle': '∠',        // ∠
  '\\triangle': '△',     // △
  '\\sqrt': '√',         // √
  '\\forall': '∀',       // ∀
  '\\exists': '∃',       // ∃
  '\\in': '∈',           // ∈
  '\\notin': '∉',        // ∉
  '\\subset': '⊂',       // ⊂
  '\\subseteq': '⊆',     // ⊆
  '\\cup': '∪',          // ∪
  '\\cap': '∩',          // ∩
  '\\land': '∧',         // ∧
  '\\lor': '∨',          // ∨
  '\\neg': '¬',          // ¬
  '\\to': '→',           // →
  '\\implies': '⇒',      // ⇒
  '\\iff': '⇔',          // ⇔
  '\\mapsto': '↦',       // ↦
  '\\circ': '∘',         // ∘
  '\\bullet': '•',       // •
  '\\oplus': '⊕',        // ⊕
  '\\otimes': '⊗',       // ⊗
  '\\perp': '⟂',         // ⟂
  '\\parallel': '∥',     // ∥
  '\\partial': '∂',      // ∂
  '\\nabla': '∇',        // ∇
  '\\aleph': 'ℵ',        // ℵ
  '\\emptyset': '∅',     // ∅
  '\\degree': '°',       // °
};

// Render Markdown text to HTML, with LaTeX $...$ math support
export function renderMd(text) {
  if (!text) return '';
  // Step 1: Escape HTML special chars so <tag> displays as text, not HTML elements
  let processed = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  // Step 2: Replace LaTeX $...$ expressions
  processed = processed.replace(/\$([^$]+)\$/g, (match, inner) => {
    // Try to replace known LaTeX commands with Unicode
    let result = inner;
    // Sort keys by length descending so longer commands match first
    const keys = Object.keys(LATEX_UNICODE).sort((a, b) => b.length - a.length);
    for (const cmd of keys) {
      if (result.includes(cmd)) {
        result = result.replace(new RegExp(cmd.replace(/\\/g, '\\\\'), 'g'), LATEX_UNICODE[cmd]);
      }
    }
    // Remove remaining backslash-prefixed commands we don't know
    result = result.replace(/\\[a-zA-Z]+/g, '');
    // Return the processed content (unwrap $...$ since it's now Unicode or plain text)
    return result || inner;
  });
  // Step 3: Parse Markdown & sanitize with DOMPurify
  const rawHtml = marked.parse(processed);
  if (typeof window !== 'undefined') {
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'hr', 'a', 'span', 'mark'],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'style'],
      ALLOW_DATA_ATTR: false,
    });
  }
  return rawHtml;
}

export function escAttr(s) {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function truncate(s, max) {
  if (!s) return '';
  return s.length > max ? s.slice(0, max) + '...' : s;
}

export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('vi-VN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

/**
 * Split a combined reading-passage + question prompt into separate parts
 * when the prompt starts with a long passage (>= 300 chars) followed by `\n\n` and the question.
 */
export function splitPassageAndQuestion(rawPrompt = '') {
  const normalized = String(rawPrompt).replace(/\r\n/g, '\n');
  const lastBreak = normalized.lastIndexOf('\n\n');
  if (lastBreak >= 300) {
    return {
      passage: normalized.slice(0, lastBreak).trim(),
      questionText: normalized.slice(lastBreak + 2).trim(),
    };
  }
  return {
    passage: '',
    questionText: normalized.trim(),
  };
}

export function getFilteredTests(data, collectionId) {
  if (!collectionId) return data.tests;
  return data.tests.filter(t => t.collectionId === collectionId);
}

// Moosk point system: +1 Moosk when a vocabulary deck is completed
export function recordMooskEarned(data, count = 1) {
  if (!data) return data;
  const current = typeof data.mooskCount === 'number' ? data.mooskCount : 0;
  return {
    ...data,
    mooskCount: Math.max(0, current + count)
  };
}
