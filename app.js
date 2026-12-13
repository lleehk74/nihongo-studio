const STORAGE_KEY = 'nihongo_studio_state_v1';

let state = {
  activeTab: 'kana',
  kanaGroup: 'basic',
  selectedKana: KANA_BASIC[0],
  learnedKana: [],
  masteredVocab: [],
  xp: 0,
  theme: 'light',
  speechRate: 0.5
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const rawLearned = Array.isArray(parsed.learnedKana) ? parsed.learnedKana : [];
      state.learnedKana = [...new Set(rawLearned.map(k => {
        if (typeof k !== 'string') return null;
        if (k.startsWith('hiragana:')) return `kana:${k.slice('hiragana:'.length)}`;
        if (k.startsWith('katakana:')) return `kana:${k.slice('katakana:'.length)}`;
        return k;
      }).filter(Boolean))];
      state.masteredVocab = Array.isArray(parsed.masteredVocab) ? parsed.masteredVocab : [];
      state.xp = typeof parsed.xp === 'number' ? parsed.xp : 0;
      if (typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.4 && parsed.speechRate <= 1.5) {
        state.speechRate = parsed.speechRate;
      }
      if (parsed.theme === 'dark' || parsed.theme === 'light') {
        state.theme = parsed.theme;
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        state.theme = 'dark';
      }
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      state.theme = 'dark';
    }
  } catch (_) {}
  applyTheme();
  const rateSelect = document.getElementById('select-speech-rate');
  if (rateSelect) rateSelect.value = String(state.speechRate);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      learnedKana: state.learnedKana,
      masteredVocab: state.masteredVocab,
      xp: state.xp,
      theme: state.theme,
      speechRate: state.speechRate
    }));
  } catch (_) {}
  updateHeaderStats();
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) btn.textContent = state.theme === 'dark' ? 'Light Mode (ライト)' : 'Dark Mode (ダーク)';
}

function addXP(amount) {
  state.xp += amount;
  saveState();
}

function updateHeaderStats() {
  const totalKana = KANA_BASIC.filter(Boolean).length + KANA_DAKUTEN.filter(Boolean).length;
  document.getElementById('stat-kana').textContent = `${state.learnedKana.length} / ${totalKana}`;
  document.getElementById('stat-vocab').textContent = `${state.masteredVocab.length} / ${VOCAB.length}`;
  document.getElementById('stat-xp').textContent = `${state.xp}`;
}

let speechHighlightTimers = [];
let speechSessionId = 0;

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSpeakableHTML(text, suffix = '') {
  const chars = Array.from(text || '');
  const spans = chars.map((ch, idx) => {
    const display = ch === ' ' ? '\u00A0' : escapeHTML(ch);
    return `<span class="speak-char" data-char-idx="${idx}">${display}</span>`;
  }).join('');
  const suffixHtml = suffix ? `<span class="speak-suffix">${escapeHTML(suffix)}</span>` : '';
  return `${spans}${suffixHtml}`;
}

function setSpeakableText(el, text, suffix = '') {
  if (!el) return;
  el.innerHTML = buildSpeakableHTML(text, suffix);
}

function clearSpeechHighlights() {
  speechSessionId += 1;
  speechHighlightTimers.forEach(id => clearTimeout(id));
  speechHighlightTimers = [];
  document.querySelectorAll('.speak-char.speaking-active, .speak-char.speaking-past').forEach(el => {
    el.classList.remove('speaking-active', 'speaking-past');
  });
}

function applySpeechHighlightIndex(targets, activeIdx, totalChars) {
  targets.forEach(container => {
    if (!container || !container.isConnected) return;
    const spans = container.querySelectorAll('.speak-char');
    if (!spans.length) return;
    const targetIdx = spans.length === totalChars
      ? activeIdx
      : Math.min(spans.length - 1, Math.floor((activeIdx / Math.max(1, totalChars)) * spans.length));
    spans.forEach((span, idx) => {
      span.classList.toggle('speaking-active', idx === targetIdx);
      span.classList.toggle('speaking-past', idx < targetIdx);
    });
  });
}

function speakJP(text, targetElements = []) {
  clearSpeechHighlights();
  const sessionId = speechSessionId;
  const targets = (Array.isArray(targetElements) ? targetElements : [targetElements]).filter(Boolean);
  const chars = Array.from(text || '');
  const totalChars = chars.length;

  let sequenceStarted = false;
  let sequenceFinished = false;
  let currentIdx = -1;

  function scheduleSequenceFrom(startIdx) {
    if (sessionId !== speechSessionId) return;
    speechHighlightTimers.forEach(id => clearTimeout(id));
    speechHighlightTimers = [];
    if (!targets.length || totalChars === 0) return;

    const baseMs = totalChars <= 4 ? 220 : 155;
    const charMs = Math.max(70, Math.round(baseMs / (state.speechRate || 0.5)));

    for (let i = startIdx; i < totalChars; i++) {
      const delay = (i - startIdx) * charMs;
      const tid = setTimeout(() => {
        if (sessionId !== speechSessionId) return;
        currentIdx = i;
        applySpeechHighlightIndex(targets, i, totalChars);
      }, delay);
      speechHighlightTimers.push(tid);
    }

    const endDelay = Math.max(0, totalChars - startIdx) * charMs + 120;
    const endTid = setTimeout(() => {
      if (sessionId !== speechSessionId) return;
      sequenceFinished = true;
      clearSpeechHighlights();
    }, endDelay);
    speechHighlightTimers.push(endTid);
  }

  function startHighlightSequence() {
    if (sequenceStarted || sessionId !== speechSessionId) return;
    sequenceStarted = true;
    scheduleSequenceFrom(0);
  }

  if (!('speechSynthesis' in window)) {
    startHighlightSequence();
    return;
  }

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ja-JP';
  utter.rate = state.speechRate;
  const voices = window.speechSynthesis.getVoices();
  const jpVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ja'));
  if (jpVoice) utter.voice = jpVoice;

  const fallbackTimer = setTimeout(() => {
    startHighlightSequence();
  }, 150);
  speechHighlightTimers.push(fallbackTimer);

  utter.onstart = () => {
    clearTimeout(fallbackTimer);
    startHighlightSequence();
  };

  utter.onboundary = (e) => {
    if (sessionId !== speechSessionId || !targets.length || totalChars === 0) return;
    if (typeof e.charIndex === 'number' && e.charIndex >= 0 && e.charIndex < totalChars) {
      if (!sequenceStarted) {
        clearTimeout(fallbackTimer);
        sequenceStarted = true;
      }
      if (e.charIndex >= currentIdx) {
        currentIdx = e.charIndex;
        applySpeechHighlightIndex(targets, currentIdx, totalChars);
        scheduleSequenceFrom(currentIdx + 1);
      }
    }
  };

  utter.onend = () => {
    if (sessionId !== speechSessionId) return;
    clearTimeout(fallbackTimer);
    if (sequenceFinished || !sequenceStarted || currentIdx >= totalChars - 1) {
      clearSpeechHighlights();
    }
  };

  utter.onerror = () => {
    if (sessionId !== speechSessionId) return;
    clearSpeechHighlights();
  };

  window.speechSynthesis.speak(utter);
}

document.getElementById('select-speech-rate').addEventListener('change', (e) => {
  const val = parseFloat(e.target.value);
  if (!Number.isNaN(val)) {
    state.speechRate = val;
    saveState();
  }
});

// =========================================================================
// TABS
// =========================================================================
function switchTab(tabName) {
  clearSpeechHighlights();
  state.activeTab = tabName;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `panel-${tabName}`);
  });
  if (tabName === 'practice') {
    redrawCanvas();
  }
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('btn-theme-toggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
  redrawCanvas();
});

// =========================================================================
// KANA CHART
// =========================================================================
function getKanaKey(item) {
  return `kana:${item.r}:${item.h}`;
}

function isKanaLearned(item) {
  const key = getKanaKey(item);
  return state.learnedKana.includes(key) ||
    state.learnedKana.includes(`hiragana:${item.r}:${item.h}`) ||
    state.learnedKana.includes(`katakana:${item.r}:${item.h}`);
}

function renderKanaControls() {
  document.getElementById('btn-group-basic').classList.toggle('active', state.kanaGroup === 'basic');
  document.getElementById('btn-group-dakuten').classList.toggle('active', state.kanaGroup === 'dakuten');
}

function renderKanaGrid() {
  renderKanaControls();
  const list = state.kanaGroup === 'basic' ? KANA_BASIC : KANA_DAKUTEN;
  const grid = document.getElementById('kana-grid');
  grid.innerHTML = '';

  list.forEach(item => {
    if (!item) {
      const empty = document.createElement('div');
      empty.className = 'kana-cell-empty';
      grid.appendChild(empty);
      return;
    }
    const isSelected = state.selectedKana && state.selectedKana.h === item.h;
    const isLearned = isKanaLearned(item);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `kana-cell${isSelected ? ' selected' : ''}`;
    btn.innerHTML = `
      <div class="kana-chars">
        <span class="kana-char" title="Hiragana">${item.h}</span>
        <span class="kana-char-sep" aria-hidden="true">・</span>
        <span class="kana-char kana-char-k" title="Katakana">${item.k}</span>
      </div>
      <span class="kana-romaji">${item.r}</span>
      ${isLearned ? '<span class="kana-dot" title="Learned"></span>' : ''}
    `;

    btn.addEventListener('click', () => {
      state.selectedKana = item;
      renderKanaGrid();
      renderInspector();
      speakJP(item.h);
    });
    grid.appendChild(btn);
  });
}

function getKanaExamples(item) {
  return [
    { ex: item.ex, exR: item.exR, exEn: item.exEn },
    ...(item.moreEx || [])
  ];
}

function renderInspector() {
  const item = state.selectedKana || KANA_BASIC[0];
  const isLearned = isKanaLearned(item);

  document.getElementById('insp-script-label').textContent = 'Hiragana / Katakana (ひらがな / カタカナ)';
  document.getElementById('insp-char').textContent = item.h;
  document.getElementById('insp-char-katakana').textContent = item.k;
  document.getElementById('insp-romaji').textContent = item.r;
  document.getElementById('insp-tip').textContent = item.tip;
  document.getElementById('insp-mnemonic').textContent = item.mn;

  const examplesContainer = document.getElementById('insp-examples');
  examplesContainer.innerHTML = '';
  getKanaExamples(item).forEach((entry) => {
    const box = document.createElement('div');
    box.className = 'example-box';

    const info = document.createElement('div');
    const wordEl = document.createElement('span');
    wordEl.className = 'example-word';
    wordEl.textContent = `${entry.ex} (${entry.exR})`;
    const meaningEl = document.createElement('span');
    meaningEl.className = 'example-meaning';
    meaningEl.textContent = entry.exEn;
    info.appendChild(wordEl);
    info.appendChild(meaningEl);

    const sayBtn = document.createElement('button');
    sayBtn.type = 'button';
    sayBtn.className = 'btn-outline btn-xs';
    sayBtn.textContent = 'Say (発音)';
    sayBtn.addEventListener('click', () => speakJP(entry.ex));

    box.appendChild(info);
    box.appendChild(sayBtn);
    examplesContainer.appendChild(box);
  });

  const toggleBtn = document.getElementById('btn-toggle-learned');
  if (isLearned) {
    toggleBtn.textContent = 'Learned ✓ (習得済み・解除)';
    toggleBtn.className = 'btn-outline btn-learned flex-1';
  } else {
    toggleBtn.textContent = 'Mark as Learned (+5 XP) ・ 習得済みにする';
    toggleBtn.className = 'btn-primary flex-1';
  }

  document.getElementById('btn-practice-this-kana').textContent = `Draw ${item.h} (書く)`;
  document.getElementById('btn-practice-katakana').textContent = `Draw ${item.k} (書く)`;
}

function openDrawPractice(char) {
  const sel = document.getElementById('draw-char-select');
  for (let i = 0; i < sel.options.length; i++) {
    if (sel.options[i].value === char) {
      sel.selectedIndex = i;
      break;
    }
  }
  switchTab('practice');
  clearDrawingCanvas();
}

document.getElementById('btn-group-basic').addEventListener('click', () => {
  clearSpeechHighlights();
  state.kanaGroup = 'basic';
  state.selectedKana = KANA_BASIC[0];
  renderKanaGrid();
  renderInspector();
});
document.getElementById('btn-group-dakuten').addEventListener('click', () => {
  clearSpeechHighlights();
  state.kanaGroup = 'dakuten';
  state.selectedKana = KANA_DAKUTEN[0];
  renderKanaGrid();
  renderInspector();
});
document.getElementById('btn-insp-speak').addEventListener('click', () => {
  speakJP(state.selectedKana.h);
});
document.getElementById('btn-toggle-learned').addEventListener('click', () => {
  const item = state.selectedKana;
  const key = getKanaKey(item);
  const legacyKeys = [`hiragana:${item.r}:${item.h}`, `katakana:${item.r}:${item.h}`];
  if (isKanaLearned(item)) {
    state.learnedKana = state.learnedKana.filter(k => k !== key && !legacyKeys.includes(k));
    saveState();
  } else {
    state.learnedKana.push(key);
    addXP(5);
  }
  renderKanaGrid();
  renderInspector();
});
document.getElementById('btn-practice-this-kana').addEventListener('click', () => {
  openDrawPractice(state.selectedKana.h);
});
document.getElementById('btn-practice-katakana').addEventListener('click', () => {
  openDrawPractice(state.selectedKana.k);
});

// =========================================================================
// FLASHCARDS
// =========================================================================
let fcDeck = [...VOCAB];
let fcIndex = 0;
let fcFlipped = false;

function filterFlashcards() {
  const cat = document.getElementById('fc-category').value;
  fcDeck = cat === 'all' ? [...VOCAB] : VOCAB.filter(v => v.cat === cat);
  fcIndex = 0;
  fcFlipped = false;
  renderFlashcard();
}

const FC_CATEGORY_LABELS = {
  greetings: 'Greetings (挨拶)',
  numbers: 'Numbers & Time (数字・時間)',
  food: 'Food & Drink (飲食)',
  travel: 'Travel & Places (旅行・場所)',
  verbs: 'Daily Verbs (動詞)'
};

function renderFlashcard() {
  clearSpeechHighlights();
  const card = fcDeck[fcIndex];
  if (!card) return;
  document.getElementById('flashcard-inner').classList.toggle('flipped', fcFlipped);

  document.getElementById('fc-badge-cat').textContent = FC_CATEGORY_LABELS[card.cat] || card.cat;
  setSpeakableText(document.getElementById('fc-kanji'), card.jp);
  setSpeakableText(document.getElementById('fc-reading'), card.reading);
  document.getElementById('fc-romaji').textContent = card.romaji;
  document.getElementById('fc-meaning').textContent = card.en;

  const exReading = card.exReading || card.exJp;
  const exRomaji = card.exRomaji || '';
  setSpeakableText(document.getElementById('fc-front-example-jp'), card.exJp);
  setSpeakableText(document.getElementById('fc-front-example-reading'), exReading);
  document.getElementById('fc-front-example-romaji').textContent = exRomaji;
  document.getElementById('fc-front-example-en').textContent = card.exEn;

  setSpeakableText(document.getElementById('fc-example-jp'), card.exJp);
  setSpeakableText(document.getElementById('fc-example-reading'), exReading);
  document.getElementById('fc-example-romaji').textContent = exRomaji;
  document.getElementById('fc-example-en').textContent = card.exEn;

  const showRomaji = document.getElementById('fc-show-romaji').checked;
  const showKana = document.getElementById('fc-show-kana').checked;
  document.getElementById('fc-romaji').classList.toggle('hidden', !showRomaji);
  document.getElementById('fc-front-example-romaji').classList.toggle('hidden', !showRomaji || !exRomaji);
  document.getElementById('fc-example-romaji').classList.toggle('hidden', !showRomaji || !exRomaji);

  document.getElementById('fc-reading').classList.toggle('hidden', !showKana || card.jp === card.reading);
  const hideExReading = !showKana || !card.exReading || card.exJp === card.exReading;
  document.getElementById('fc-front-example-reading').classList.toggle('hidden', hideExReading);
  document.getElementById('fc-example-reading').classList.toggle('hidden', hideExReading);

  document.getElementById('fc-progress').textContent = `Card ${fcIndex + 1} / ${fcDeck.length} (カード ${fcIndex + 1} / ${fcDeck.length})`;
}

document.getElementById('flashcard-inner').addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  fcFlipped = !fcFlipped;
  renderFlashcard();
});
document.getElementById('btn-fc-speak-front').addEventListener('click', (e) => {
  e.stopPropagation();
  speakJP(fcDeck[fcIndex].reading, [
    document.getElementById('fc-kanji'),
    document.getElementById('fc-reading')
  ]);
});
document.getElementById('btn-fc-speak-example-front').addEventListener('click', (e) => {
  e.stopPropagation();
  speakJP(fcDeck[fcIndex].exJp, [
    document.getElementById('fc-front-example-jp'),
    document.getElementById('fc-front-example-reading')
  ]);
});
document.getElementById('btn-fc-speak-back').addEventListener('click', (e) => {
  e.stopPropagation();
  speakJP(fcDeck[fcIndex].exJp, [
    document.getElementById('fc-example-jp'),
    document.getElementById('fc-example-reading')
  ]);
});
document.getElementById('fc-category').addEventListener('change', filterFlashcards);
document.getElementById('fc-show-romaji').addEventListener('change', renderFlashcard);
document.getElementById('fc-show-kana').addEventListener('change', renderFlashcard);

function advanceFlashcard(action) {
  const current = fcDeck[fcIndex];
  if (action === 'again') {
    if (fcDeck.length > 2) {
      fcDeck.splice(fcIndex, 1);
      const target = Math.min(fcIndex + 2, fcDeck.length);
      fcDeck.splice(target, 0, current);
      if (fcIndex >= fcDeck.length) fcIndex = 0;
    } else {
      fcIndex = (fcIndex + 1) % fcDeck.length;
    }
  } else {
    if (action === 'good') addXP(5);
    if (action === 'easy') {
      if (!state.masteredVocab.includes(current.id)) {
        state.masteredVocab.push(current.id);
      }
      addXP(10);
    }
    fcIndex = (fcIndex + 1) % fcDeck.length;
  }
  fcFlipped = false;
  renderFlashcard();
}

document.getElementById('btn-fc-again').addEventListener('click', () => advanceFlashcard('again'));
document.getElementById('btn-fc-good').addEventListener('click', () => advanceFlashcard('good'));
document.getElementById('btn-fc-easy').addEventListener('click', () => advanceFlashcard('easy'));

// =========================================================================
// QUIZ
// =========================================================================
let quizQuestions = [];
let quizIdx = 0;
let quizScore = 0;
let quizAnswered = false;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuiz() {
  const mode = document.getElementById('quiz-mode').value;
  quizQuestions = [];
  quizIdx = 0;
  quizScore = 0;
  quizAnswered = false;

  if (mode === 'hiragana' || mode === 'katakana') {
    const pool = KANA_BASIC.filter(Boolean);
    const picks = shuffle(pool).slice(0, 10);
    picks.forEach(item => {
      const prompt = mode === 'hiragana' ? item.h : item.k;
      const distractors = shuffle(pool.filter(p => p.r !== item.r)).slice(0, 3).map(p => p.r);
      quizQuestions.push({
        label: `What is the reading of this ${mode === 'hiragana' ? 'Hiragana' : 'Katakana'}? (${mode === 'hiragana' ? 'このひらがなの読み方は？' : 'このカタカナの読み方は？'})`,
        prompt,
        speak: prompt,
        answer: item.r,
        options: shuffle([item.r, ...distractors]),
        note: `${prompt} = "${item.r}" (e.g. ${item.ex} — ${item.exEn})`
      });
    });
  } else if (mode === 'vocab') {
    const picks = shuffle(VOCAB).slice(0, 10);
    picks.forEach(item => {
      const distractors = shuffle(VOCAB.filter(v => v.id !== item.id)).slice(0, 3).map(v => v.en);
      quizQuestions.push({
        label: 'What does this Japanese word mean? (この日本語の意味は？)',
        prompt: item.jp,
        speak: item.reading,
        answer: item.en,
        options: shuffle([item.en, ...distractors]),
        note: `${item.jp} (${item.romaji}) = ${item.en}`
      });
    });
  } else {
    const picks = shuffle(VOCAB).slice(0, 10);
    picks.forEach(item => {
      const distractors = shuffle(VOCAB.filter(v => v.id !== item.id)).slice(0, 3).map(v => v.jp);
      quizQuestions.push({
        label: 'Select the Japanese word for: (次の意味に合う日本語を選択)',
        prompt: item.en,
        speak: item.reading,
        answer: item.jp,
        options: shuffle([item.jp, ...distractors]),
        note: `"${item.en}" = ${item.jp} (${item.romaji})`
      });
    });
  }

  document.getElementById('quiz-active-view').classList.remove('hidden');
  document.getElementById('quiz-summary-view').classList.add('hidden');
  renderQuizQuestion();
}

function renderQuizQuestion() {
  clearSpeechHighlights();
  const q = quizQuestions[quizIdx];
  quizAnswered = false;
  document.getElementById('quiz-counter').textContent = `Question ${quizIdx + 1} / ${quizQuestions.length} (第 ${quizIdx + 1} / ${quizQuestions.length} 問)`;
  document.getElementById('quiz-score').textContent = `Score (スコア): ${quizScore}`;
  document.getElementById('quiz-prompt-label').textContent = q.label;
  document.getElementById('quiz-question').textContent = q.prompt;
  document.getElementById('quiz-feedback').classList.add('hidden');

  const optsEl = document.getElementById('quiz-options');
  optsEl.innerHTML = '';
  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-opt-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleQuizAnswer(btn, opt, q));
    optsEl.appendChild(btn);
  });
}

function handleQuizAnswer(clickedBtn, chosen, q) {
  if (quizAnswered) return;
  quizAnswered = true;
  const isCorrect = chosen === q.answer;
  if (isCorrect) {
    quizScore += 1;
    addXP(10);
  }

  document.querySelectorAll('.quiz-opt-btn').forEach(btn => {
    btn.disabled = true;
    if (btn.textContent === q.answer) {
      btn.classList.add('correct');
    } else if (btn === clickedBtn && !isCorrect) {
      btn.classList.add('wrong');
    } else {
      btn.classList.add('dimmed');
    }
  });

  const fb = document.getElementById('quiz-feedback');
  const fbText = document.getElementById('quiz-feedback-text');
  fb.className = `quiz-feedback ${isCorrect ? 'correct' : 'wrong'}`;
  fbText.textContent = isCorrect ? `Correct! (正解！) ${q.note}` : `Not quite (不正解) — ${q.note}`;

  document.getElementById('quiz-score').textContent = `Score (スコア): ${quizScore}`;
  document.getElementById('btn-quiz-next').textContent = quizIdx === quizQuestions.length - 1 ? 'Finish (結果を見る)' : 'Next (次へ)';
}

document.getElementById('btn-quiz-speak').addEventListener('click', () => {
  if (quizQuestions[quizIdx]) {
    speakJP(quizQuestions[quizIdx].speak);
  }
});
document.getElementById('btn-quiz-next').addEventListener('click', () => {
  if (quizIdx < quizQuestions.length - 1) {
    quizIdx += 1;
    renderQuizQuestion();
  } else {
    document.getElementById('quiz-active-view').classList.add('hidden');
    document.getElementById('quiz-summary-view').classList.remove('hidden');
    document.getElementById('quiz-final-score').textContent = `${quizScore} / ${quizQuestions.length}`;
    const msg = quizScore >= 8
      ? 'Excellent work! Your Japanese recall is getting sharp. (素晴らしい！記憶力がぐんぐん伸びています)'
      : quizScore >= 5
        ? 'Solid effort! Review the Kana or Flashcards tab and try again. (いい調子です！仮名や単語カードで復習して再挑戦しましょう)'
        : 'Good warm-up! Spend a few minutes on the Kana chart and try another round. (よいウォームアップです！仮名表を見てから再挑戦しましょう)';
    document.getElementById('quiz-final-msg').textContent = msg;
  }
});
document.getElementById('quiz-mode').addEventListener('change', buildQuiz);
document.getElementById('btn-quiz-restart').addEventListener('click', buildQuiz);
document.getElementById('btn-quiz-play-again').addEventListener('click', buildQuiz);

// =========================================================================
// WRITING PAD & GRAMMAR
// =========================================================================
const canvas = document.getElementById('draw-canvas');
const ctx = canvas.getContext('2d');
let isDrawing = false;
let strokes = [];
let currentStroke = [];

function initDrawSelect() {
  const sel = document.getElementById('draw-char-select');
  const pool = KANA_BASIC.filter(Boolean);
  pool.forEach(item => {
    const optH = document.createElement('option');
    optH.value = item.h;
    optH.textContent = `${item.h} (${item.r}) — Hiragana (ひらがな)`;
    sel.appendChild(optH);
  });
  pool.forEach(item => {
    const optK = document.createElement('option');
    optK.value = item.k;
    optK.textContent = `${item.k} (${item.r}) — Katakana (カタカナ)`;
    sel.appendChild(optK);
  });
}

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    fg: styles.getPropertyValue('--text').trim() || '#0f172a',
    muted: styles.getPropertyValue('--muted').trim() || '#64748b',
    border: styles.getPropertyValue('--border').trim() || '#e2e8f0'
  };
}

function redrawCanvas() {
  const { fg, muted, border } = getThemeColors();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.moveTo(0, canvas.height / 2);
  ctx.lineTo(canvas.width, canvas.height / 2);
  ctx.stroke();
  ctx.restore();

  if (document.getElementById('draw-show-guide').checked) {
    const ch = document.getElementById('draw-char-select').value || 'あ';
    ctx.save();
    ctx.fillStyle = muted;
    ctx.globalAlpha = 0.22;
    ctx.font = '200px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, canvas.width / 2, canvas.height / 2 + 8);
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const allStrokes = currentStroke.length ? [...strokes, currentStroke] : strokes;
  allStrokes.forEach(stroke => {
    if (stroke.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(stroke[0].x, stroke[0].y);
    for (let i = 1; i < stroke.length; i++) {
      ctx.lineTo(stroke[i].x, stroke[i].y);
    }
    ctx.stroke();
  });
  ctx.restore();
}

function clearDrawingCanvas() {
  strokes = [];
  currentStroke = [];
  redrawCanvas();
}

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height
  };
}

function startDraw(e) {
  isDrawing = true;
  currentStroke = [getCanvasPoint(e)];
  redrawCanvas();
}
function moveDraw(e) {
  if (!isDrawing) return;
  if (e.cancelable) e.preventDefault();
  currentStroke.push(getCanvasPoint(e));
  redrawCanvas();
}
function endDraw() {
  if (!isDrawing) return;
  isDrawing = false;
  if (currentStroke.length > 1) {
    strokes.push(currentStroke);
  }
  currentStroke = [];
  redrawCanvas();
}

canvas.addEventListener('mousedown', startDraw);
canvas.addEventListener('mousemove', moveDraw);
window.addEventListener('mouseup', endDraw);
canvas.addEventListener('touchstart', startDraw, { passive: true });
canvas.addEventListener('touchmove', moveDraw, { passive: false });
window.addEventListener('touchend', endDraw);

document.getElementById('draw-char-select').addEventListener('change', clearDrawingCanvas);
document.getElementById('draw-show-guide').addEventListener('change', redrawCanvas);
document.getElementById('btn-draw-clear').addEventListener('click', clearDrawingCanvas);
document.getElementById('btn-draw-say').addEventListener('click', () => {
  speakJP(document.getElementById('draw-char-select').value);
});
document.getElementById('btn-draw-next').addEventListener('click', () => {
  const sel = document.getElementById('draw-char-select');
  sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
  clearDrawingCanvas();
});

function renderGrammar() {
  const container = document.getElementById('grammar-list');
  container.innerHTML = '';
  GRAMMAR.forEach(item => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'grammar-item';
    card.innerHTML = `
      <div class="grammar-top">
        <span class="grammar-pat">${escapeHTML(item.pat)}</span>
        <span class="grammar-title">${escapeHTML(item.title)}</span>
      </div>
      <p class="grammar-desc">${escapeHTML(item.desc)}</p>
      <div class="grammar-ex">
        <span class="grammar-ex-jp">${escapeHTML(item.exJp)}</span>
        <span class="grammar-ex-en">— ${escapeHTML(item.exEn)}</span>
      </div>
    `;
    card.addEventListener('click', () => speakJP(item.exJp));
    container.appendChild(card);
  });
}

// =========================================================================
// INIT
// =========================================================================
loadState();
updateHeaderStats();
switchTab('kana');
renderKanaGrid();
renderInspector();
filterFlashcards();
buildQuiz();
initDrawSelect();
redrawCanvas();
renderGrammar();
