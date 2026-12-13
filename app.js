const STORAGE_KEY = 'nihongo_studio_state_v1';

let state = {
  activeTab: 'kana',
  kanaScript: 'both',
  kanaGroup: 'basic',
  kanaRowFilter: { basic: [], dakuten: [] },
  selectedKana: KANA_BASIC[0],
  learnedKana: [],
  masteredVocab: [],
  kanaStats: {},
  vocabSRS: {},
  xp: 0,
  theme: 'light',
  speechRate: 0.5
};

function sanitizeKanaRowFilter(raw) {
  const out = { basic: [], dakuten: [] };
  if (!raw || typeof raw !== 'object') return out;
  ['basic', 'dakuten'].forEach(group => {
    const defs = KANA_CHART_ROWS[group] || [];
    const validIds = new Set(defs.map(d => d.id));
    const list = Array.isArray(raw[group]) ? raw[group] : [];
    const filtered = [...new Set(list.filter(id => typeof id === 'string' && validIds.has(id)))];
    out[group] = filtered.length >= defs.length ? [] : filtered;
  });
  return out;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.kanaScript === 'hiragana' || parsed.kanaScript === 'katakana' || parsed.kanaScript === 'both') {
        state.kanaScript = parsed.kanaScript;
      }
      state.kanaRowFilter = sanitizeKanaRowFilter(parsed.kanaRowFilter);
      const rawLearned = Array.isArray(parsed.learnedKana) ? parsed.learnedKana : [];
      state.learnedKana = [...new Set(rawLearned.map(k => {
        if (typeof k !== 'string') return null;
        if (k.startsWith('hiragana:')) return `kana:${k.slice('hiragana:'.length)}`;
        if (k.startsWith('katakana:')) return `kana:${k.slice('katakana:'.length)}`;
        return k;
      }).filter(Boolean))];
      state.masteredVocab = Array.isArray(parsed.masteredVocab) ? parsed.masteredVocab : [];
      state.kanaStats = parsed.kanaStats && typeof parsed.kanaStats === 'object' ? parsed.kanaStats : {};
      state.vocabSRS = parsed.vocabSRS && typeof parsed.vocabSRS === 'object' ? parsed.vocabSRS : {};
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
      kanaScript: state.kanaScript,
      kanaRowFilter: state.kanaRowFilter,
      learnedKana: state.learnedKana,
      masteredVocab: state.masteredVocab,
      kanaStats: state.kanaStats,
      vocabSRS: state.vocabSRS,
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
  } else if (tabName === 'quiz') {
    const q = typeof quizQuestions !== 'undefined' ? quizQuestions[quizIdx] : null;
    if (q && q.isListening && !quizAnswered) {
      setTimeout(() => {
        if (state.activeTab === 'quiz' && quizQuestions[quizIdx] === q && !quizAnswered) {
          speakJP(q.speak);
        }
      }, 150);
    }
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
// KANA CHART & SHARED HELPERS
// =========================================================================
function getKanaKey(item) {
  return `kana:${item.r}:${item.h}`;
}

function getAllKana() {
  return [...KANA_BASIC.filter(Boolean), ...KANA_DAKUTEN];
}

function findKanaByChar(ch) {
  return getAllKana().find(item => item.h === ch || item.k === ch) || null;
}

function isKanaLearned(item) {
  const key = getKanaKey(item);
  return state.learnedKana.includes(key) ||
    state.learnedKana.includes(`hiragana:${item.r}:${item.h}`) ||
    state.learnedKana.includes(`katakana:${item.r}:${item.h}`);
}

function getKanaAccuracy(item) {
  const s = state.kanaStats[getKanaKey(item)];
  if (!s) return { correct: 0, wrong: 0, total: 0, pct: 0, weak: false };
  const correct = s.correct || 0;
  const wrong = s.wrong || 0;
  const streak = s.streak || 0;
  const total = correct + wrong;
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const weak = wrong > 0 && (streak < 2 || wrong >= correct);
  return { correct, wrong, total, pct, weak };
}

function isKanaWeak(item) {
  return getKanaAccuracy(item).weak;
}

function getKanaPoolByScope(scopeId) {
  const def = KANA_ROW_DEFS.find(d => d.id === scopeId) || KANA_ROW_DEFS[0];
  let pool = [];
  let fallbackMsg = '';

  if (def.mode === 'basic') {
    pool = KANA_BASIC.filter(Boolean);
  } else if (def.mode === 'dakuten') {
    pool = [...KANA_DAKUTEN];
  } else if (def.mode === 'all71') {
    pool = getAllKana();
  } else if (def.mode === 'unlearned') {
    pool = getAllKana().filter(item => !isKanaLearned(item));
    if (!pool.length) {
      pool = KANA_BASIC.filter(Boolean);
      fallbackMsg = 'All 71 kana are marked learned! Practicing All Basic instead. (全71文字が習得済みのため基本46文字から出題します)';
    }
  } else if (def.mode === 'weak') {
    pool = getAllKana().filter(isKanaWeak);
    if (!pool.length) {
      pool = KANA_BASIC.filter(Boolean);
      fallbackMsg = 'No weak kana flagged yet! Practicing All Basic instead. (苦手な仮名はまだありません。基本46文字から出題します)';
    }
  } else if (Array.isArray(def.h)) {
    const hSet = new Set(def.h);
    pool = KANA_BASIC.filter(item => item && hSet.has(item.h));
  } else {
    pool = KANA_BASIC.filter(Boolean);
  }

  return { pool, fallbackMsg };
}

function populateScopeSelect(selectEl) {
  if (!selectEl) return;
  selectEl.innerHTML = '';
  KANA_ROW_DEFS.forEach(def => {
    const opt = document.createElement('option');
    opt.value = def.id;
    opt.textContent = def.label;
    selectEl.appendChild(opt);
  });
}

function appendHighlightedWord(parentEl, word, item) {
  const targets = [item.h, item.k].filter(Boolean);
  const chars = Array.from(word || '');
  chars.forEach(ch => {
    if (targets.includes(ch)) {
      const mark = document.createElement('mark');
      mark.className = 'kana-hit';
      mark.textContent = ch;
      parentEl.appendChild(mark);
    } else {
      parentEl.appendChild(document.createTextNode(ch));
    }
  });
}

function getKanaGroupList(group = state.kanaGroup) {
  return group === 'dakuten' ? KANA_DAKUTEN : KANA_BASIC;
}

function getActiveChartRows(group = state.kanaGroup) {
  const defs = KANA_CHART_ROWS[group] || [];
  const selectedIds = state.kanaRowFilter[group] || [];
  if (!selectedIds.length) return defs;
  const selectedSet = new Set(selectedIds);
  const matching = defs.filter(row => selectedSet.has(row.id));
  return matching.length ? matching : defs;
}

function getVisibleKanaSlots(group = state.kanaGroup) {
  const source = getKanaGroupList(group);
  const rows = getActiveChartRows(group);
  const slots = [];
  rows.forEach(row => {
    slots.push(...source.slice(row.start, row.start + 5));
  });
  return slots;
}

function findChartRowForKana(item, group = state.kanaGroup) {
  if (!item) return null;
  const source = getKanaGroupList(group);
  const defs = KANA_CHART_ROWS[group] || [];
  return defs.find(row => source.slice(row.start, row.start + 5).some(cell => cell && cell.h === item.h)) || null;
}

function ensureSelectedKanaVisible() {
  const visibleItems = getVisibleKanaSlots(state.kanaGroup).filter(Boolean);
  if (!visibleItems.length) return;
  const current = state.selectedKana;
  if (!current || !visibleItems.some(item => item.h === current.h)) {
    state.selectedKana = visibleItems[0];
  }
}

function toggleKanaChartRow(rowId) {
  clearSpeechHighlights();
  const group = state.kanaGroup;
  const defs = KANA_CHART_ROWS[group] || [];
  if (rowId === 'all') {
    state.kanaRowFilter[group] = [];
  } else {
    const current = state.kanaRowFilter[group] || [];
    const next = current.includes(rowId)
      ? current.filter(id => id !== rowId)
      : [...current, rowId];
    state.kanaRowFilter[group] = (next.length === 0 || next.length >= defs.length) ? [] : next;
  }
  saveState();
  ensureSelectedKanaVisible();
  renderKanaGrid();
  renderInspector();
}

function renderKanaRowChips() {
  const group = state.kanaGroup;
  const defs = KANA_CHART_ROWS[group] || [];
  const selectedIds = state.kanaRowFilter[group] || [];
  const isAll = selectedIds.length === 0;
  const activeRows = getActiveChartRows(group);
  const visibleCount = getVisibleKanaSlots(group).filter(Boolean).length;

  const summaryEl = document.getElementById('kana-row-summary');
  if (summaryEl) {
    summaryEl.textContent = isAll
      ? `All ${defs.length} rows · ${visibleCount} kana (全${defs.length}行・${visibleCount}文字)`
      : `${activeRows.length} / ${defs.length} rows · ${visibleCount} kana (${activeRows.length} / ${defs.length}行・${visibleCount}文字)`;
  }

  const chipsEl = document.getElementById('kana-row-chips');
  if (!chipsEl) return;
  chipsEl.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `kana-row-chip${isAll ? ' active' : ''}`;
  allBtn.dataset.rowId = 'all';
  allBtn.setAttribute('aria-pressed', String(isAll));
  allBtn.textContent = 'All (全行)';
  allBtn.addEventListener('click', () => toggleKanaChartRow('all'));
  chipsEl.appendChild(allBtn);

  defs.forEach(row => {
    const isActive = !isAll && selectedIds.includes(row.id);
    const chipKana = state.kanaScript === 'katakana' ? (row.katakana || row.kana) : row.kana;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `kana-row-chip${isActive ? ' active' : ''}`;
    btn.dataset.rowId = row.id;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.title = state.kanaScript === 'katakana' ? (row.labelK || row.label) : row.label;
    btn.innerHTML = `<span class="kana-row-chip-kana">${escapeHTML(chipKana)}</span><span class="kana-row-chip-romaji">${escapeHTML(row.romaji)}</span>`;
    btn.addEventListener('click', () => toggleKanaChartRow(row.id));
    chipsEl.appendChild(btn);
  });
}

function renderKanaControls() {
  const showHira = state.kanaScript !== 'katakana';
  const showKata = state.kanaScript !== 'hiragana';
  const hiraBtn = document.getElementById('btn-script-hiragana');
  const kataBtn = document.getElementById('btn-script-katakana');
  if (hiraBtn) {
    hiraBtn.classList.toggle('active', showHira);
    hiraBtn.setAttribute('aria-pressed', String(showHira));
    hiraBtn.title = showHira
      ? (showKata
        ? 'Click to hide Hiragana (クリックしてひらがなを非表示)'
        : 'At least one script must stay visible (少なくとも1つは表示されます)')
      : 'Click to show Hiragana (クリックしてひらがなを表示)';
  }
  if (kataBtn) {
    kataBtn.classList.toggle('active', showKata);
    kataBtn.setAttribute('aria-pressed', String(showKata));
    kataBtn.title = showKata
      ? (showHira
        ? 'Click to hide Katakana (クリックしてカタカナを非表示)'
        : 'At least one script must stay visible (少なくとも1つは表示されます)')
      : 'Click to show Katakana (クリックしてカタカナを表示)';
  }

  const basicBtn = document.getElementById('btn-group-basic');
  const dakutenBtn = document.getElementById('btn-group-dakuten');
  const isBasic = state.kanaGroup === 'basic';
  basicBtn.classList.toggle('active', isBasic);
  basicBtn.setAttribute('aria-pressed', String(isBasic));
  dakutenBtn.classList.toggle('active', !isBasic);
  dakutenBtn.setAttribute('aria-pressed', String(!isBasic));
  renderKanaRowChips();
}

function renderKanaGrid() {
  ensureSelectedKanaVisible();
  renderKanaControls();
  const list = getVisibleKanaSlots(state.kanaGroup);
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
    const isWeak = isKanaWeak(item);

    const charsHtml = state.kanaScript === 'hiragana'
      ? `<span class="kana-char kana-char-single" title="Hiragana">${item.h}</span>`
      : state.kanaScript === 'katakana'
        ? `<span class="kana-char kana-char-single" title="Katakana">${item.k}</span>`
        : `<span class="kana-char" title="Hiragana">${item.h}</span>
        <span class="kana-char-sep" aria-hidden="true">・</span>
        <span class="kana-char kana-char-k" title="Katakana">${item.k}</span>`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `kana-cell${isSelected ? ' selected' : ''}${isWeak ? ' needs-review' : ''}`;
    btn.innerHTML = `
      <div class="kana-chars">
        ${charsHtml}
      </div>
      <span class="kana-romaji">${item.r}</span>
      ${isWeak ? '<span class="kana-weak-dot" title="Needs Review / 要復習"></span>' : ''}
      ${isLearned ? '<span class="kana-dot" title="Learned / 習得済み"></span>' : ''}
    `;

    btn.addEventListener('click', () => {
      state.selectedKana = item;
      renderKanaGrid();
      renderInspector();
      speakJP(state.kanaScript === 'katakana' ? item.k : item.h);
    });
    grid.appendChild(btn);
  });

  const weakCount = getAllKana().filter(isKanaWeak).length;
  const weakBanner = document.getElementById('kana-weak-banner');
  weakBanner.classList.toggle('hidden', weakCount === 0);
  if (weakCount > 0) {
    document.getElementById('kana-weak-count').textContent = `Needs Review (要復習): ${weakCount} kana`;
  }
}

function getKanaExamples(item) {
  return [
    { ex: item.ex, exK: item.exK, exR: item.exR, exEn: item.exEn },
    ...(item.moreEx || [])
  ];
}

function renderInspector() {
  const item = state.selectedKana || KANA_BASIC[0];
  const isLearned = isKanaLearned(item);
  const acc = getKanaAccuracy(item);

  document.getElementById('insp-script-label').textContent = state.kanaScript === 'hiragana'
    ? 'Hiragana (ひらがな)'
    : state.kanaScript === 'katakana'
      ? 'Katakana (カタカナ)'
      : 'Hiragana / Katakana (ひらがな / カタカナ)';

  const hiraEl = document.getElementById('insp-char');
  const sepEl = document.getElementById('insp-char-sep');
  const kataEl = document.getElementById('insp-char-katakana');
  hiraEl.textContent = item.h;
  kataEl.textContent = item.k;
  hiraEl.classList.toggle('hidden', state.kanaScript === 'katakana');
  if (sepEl) sepEl.classList.toggle('hidden', state.kanaScript !== 'both');
  kataEl.classList.toggle('hidden', state.kanaScript === 'hiragana');
  document.getElementById('insp-romaji').textContent = item.r;

  const accEl = document.getElementById('insp-accuracy');
  if (acc.total > 0) {
    accEl.classList.remove('hidden');
    accEl.classList.toggle('weak', acc.weak);
    accEl.textContent = acc.weak
      ? `Needs Review (要復習) ・ Accuracy ${acc.pct}% (${acc.correct}/${acc.total})`
      : `Accuracy (正答率): ${acc.pct}% (${acc.correct}/${acc.total})`;
  } else {
    accEl.classList.add('hidden');
    accEl.classList.remove('weak');
    accEl.textContent = '';
  }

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
    appendHighlightedWord(wordEl, entry.ex, item);
    if (entry.exK) {
      const kanjiEl = document.createElement('span');
      kanjiEl.className = 'example-kanji';
      kanjiEl.title = 'Kanji (漢字)';
      kanjiEl.textContent = entry.exK;
      wordEl.appendChild(kanjiEl);
    }
    wordEl.appendChild(document.createTextNode(` (${entry.exR})`));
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

  const matchingGroups = CONFUSABLE_GROUPS.filter(g => {
    if (state.kanaScript === 'hiragana') return g.script === 'hiragana' && g.chars.includes(item.h);
    if (state.kanaScript === 'katakana') return g.script === 'katakana' && g.chars.includes(item.k);
    return g.chars.includes(item.h) || g.chars.includes(item.k);
  });
  const confWrap = document.getElementById('insp-confusables-wrap');
  const confList = document.getElementById('insp-confusables');
  confList.innerHTML = '';
  if (matchingGroups.length) {
    confWrap.classList.remove('hidden');
    matchingGroups.forEach(group => {
      const card = document.createElement('div');
      card.className = 'confusable-card';

      const chips = document.createElement('div');
      chips.className = 'confusable-chips';
      group.chars.forEach(ch => {
        const match = findKanaByChar(ch);
        if (!match) return;
        const isCurrent = ch === item.h || ch === item.k;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `confusable-chip${isCurrent ? ' current' : ''}`;
        chip.textContent = `${ch} (${match.r})`;
        chip.addEventListener('click', () => {
          const targetGroup = KANA_DAKUTEN.includes(match) ? 'dakuten' : 'basic';
          state.kanaGroup = targetGroup;
          const activeFilter = state.kanaRowFilter[targetGroup] || [];
          if (activeFilter.length > 0) {
            const targetRow = findChartRowForKana(match, targetGroup);
            if (targetRow && !activeFilter.includes(targetRow.id)) {
              const defs = KANA_CHART_ROWS[targetGroup] || [];
              const next = [...activeFilter, targetRow.id];
              state.kanaRowFilter[targetGroup] = next.length >= defs.length ? [] : next;
              saveState();
            }
          }
          state.selectedKana = match;
          renderKanaGrid();
          renderInspector();
          speakJP(ch);
        });
        chips.appendChild(chip);
      });

      const tipEl = document.createElement('p');
      tipEl.className = 'confusable-tip';
      tipEl.textContent = group.tip;

      card.appendChild(chips);
      card.appendChild(tipEl);
      confList.appendChild(card);
    });
  } else {
    confWrap.classList.add('hidden');
  }

  const toggleBtn = document.getElementById('btn-toggle-learned');
  if (isLearned) {
    toggleBtn.textContent = 'Learned ✓ (習得済み・解除)';
    toggleBtn.className = 'btn-outline btn-learned flex-1';
  } else {
    toggleBtn.textContent = 'Mark as Learned (+5 XP) ・ 習得済みにする';
    toggleBtn.className = 'btn-primary flex-1';
  }

  const drawHiraBtn = document.getElementById('btn-practice-this-kana');
  const drawKataBtn = document.getElementById('btn-practice-katakana');
  drawHiraBtn.textContent = `Draw ${item.h} (書く)`;
  drawKataBtn.textContent = `Draw ${item.k} (書く)`;
  drawHiraBtn.classList.toggle('hidden', state.kanaScript === 'katakana');
  drawKataBtn.classList.toggle('hidden', state.kanaScript === 'hiragana');
}

function openDrawPractice(char) {
  const sel = document.getElementById('draw-char-select');
  const filterSel = document.getElementById('draw-row-filter');
  let found = Array.from(sel.options).some(opt => opt.value === char);
  if (!found && filterSel) {
    filterSel.value = 'all-71';
    populateDrawCharSelect(char);
  }
  for (let i = 0; i < sel.options.length; i++) {
    if (sel.options[i].value === char) {
      sel.selectedIndex = i;
      break;
    }
  }
  switchTab('practice');
  clearDrawingCanvas();
}

function toggleKanaScript(script) {
  if (script !== 'hiragana' && script !== 'katakana') return;
  let next = state.kanaScript;
  if (state.kanaScript === 'both') {
    next = script === 'hiragana' ? 'katakana' : 'hiragana';
  } else if (state.kanaScript !== script) {
    next = 'both';
  } else {
    return;
  }
  clearSpeechHighlights();
  state.kanaScript = next;
  saveState();
  renderKanaGrid();
  renderInspector();
}

document.getElementById('btn-script-hiragana').addEventListener('click', () => toggleKanaScript('hiragana'));
document.getElementById('btn-script-katakana').addEventListener('click', () => toggleKanaScript('katakana'));
document.getElementById('btn-group-basic').addEventListener('click', () => {
  clearSpeechHighlights();
  state.kanaGroup = 'basic';
  state.selectedKana = getVisibleKanaSlots('basic').filter(Boolean)[0] || KANA_BASIC[0];
  renderKanaGrid();
  renderInspector();
});
document.getElementById('btn-group-dakuten').addEventListener('click', () => {
  clearSpeechHighlights();
  state.kanaGroup = 'dakuten';
  state.selectedKana = getVisibleKanaSlots('dakuten').filter(Boolean)[0] || KANA_DAKUTEN[0];
  renderKanaGrid();
  renderInspector();
});
document.getElementById('btn-insp-speak').addEventListener('click', () => {
  speakJP(state.kanaScript === 'katakana' ? state.selectedKana.k : state.selectedKana.h);
});
document.getElementById('btn-drill-weak-kana').addEventListener('click', () => {
  const modeSel = document.getElementById('quiz-mode');
  if (modeSel.value === 'vocab' || modeSel.value === 'reverse-vocab' || modeSel.value === 'confusable') {
    modeSel.value = state.kanaScript === 'katakana' ? 'katakana' : 'hiragana';
  }
  document.getElementById('quiz-scope').value = 'weak';
  buildQuiz();
  switchTab('quiz');
});
document.getElementById('btn-insp-drill-confusable').addEventListener('click', () => {
  document.getElementById('quiz-mode').value = 'confusable';
  buildQuiz();
  switchTab('quiz');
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
// FLASHCARDS (WITH SPACED REPETITION SCHEDULING)
// =========================================================================
let fcDeck = [...VOCAB];
let fcIndex = 0;
let fcFlipped = false;

function getVocabSRSEntry(cardId) {
  return state.vocabSRS[cardId] || null;
}

function isVocabDue(cardId, now = Date.now()) {
  const entry = getVocabSRSEntry(cardId);
  return !entry || !entry.dueAt || entry.dueAt <= now;
}

function updateVocabSRS(cardId, action) {
  const now = Date.now();
  const prev = state.vocabSRS[cardId] || { reps: 0, lapses: 0, intervalDays: 0, dueAt: 0 };
  let next;
  if (action === 'again') {
    next = {
      reps: 0,
      lapses: (prev.lapses || 0) + 1,
      intervalDays: 0,
      dueAt: now + 60000
    };
  } else if (action === 'good') {
    const reps = (prev.reps || 0) + 1;
    const intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(4, Math.round((prev.intervalDays || 1) * 2));
    next = {
      reps,
      lapses: prev.lapses || 0,
      intervalDays,
      dueAt: now + intervalDays * 86400000
    };
  } else {
    const reps = (prev.reps || 0) + 1;
    const intervalDays = Math.max(4, Math.round((prev.intervalDays || 2) * 2.5));
    next = {
      reps,
      lapses: prev.lapses || 0,
      intervalDays,
      dueAt: now + intervalDays * 86400000
    };
  }
  state.vocabSRS[cardId] = next;
}

function filterFlashcards() {
  const cat = document.getElementById('fc-category').value;
  const now = Date.now();
  const rawDeck = cat === 'all' ? [...VOCAB] : VOCAB.filter(v => v.cat === cat);
  fcDeck = rawDeck.sort((a, b) => {
    const aDue = isVocabDue(a.id, now) ? 0 : 1;
    const bDue = isVocabDue(b.id, now) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    const aInfo = getVocabSRSEntry(a.id);
    const bInfo = getVocabSRSEntry(b.id);
    if (aDue === 0) {
      const aLapse = aInfo ? aInfo.lapses || 0 : 0;
      const bLapse = bInfo ? bInfo.lapses || 0 : 0;
      if (aLapse !== bLapse) return bLapse - aLapse;
    }
    const aAt = aInfo && aInfo.dueAt ? aInfo.dueAt : 0;
    const bAt = bInfo && bInfo.dueAt ? bInfo.dueAt : 0;
    return aAt - bAt;
  });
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

  const now = Date.now();
  const dueCount = fcDeck.filter(c => isVocabDue(c.id, now)).length;
  document.getElementById('fc-due-badge').textContent = `Due (復習): ${dueCount}`;
  const srs = getVocabSRSEntry(card.id);
  const srsBadge = document.getElementById('fc-srs-badge');
  if (!srs) {
    srsBadge.textContent = 'New (新規)';
    srsBadge.classList.add('due');
  } else if (isVocabDue(card.id, now)) {
    srsBadge.textContent = 'Due Now (要復習)';
    srsBadge.classList.add('due');
  } else {
    const days = Math.max(1, Math.round(srs.intervalDays || 1));
    srsBadge.textContent = `Next: ${days}d (次回: ${days}日後)`;
    srsBadge.classList.remove('due');
  }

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
  updateVocabSRS(current.id, action);
  if (action === 'again') {
    saveState();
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
// QUIZ (ROW SCOPE, LISTENING, LOOK-ALIKES, WEAK SPOT PRIORITIZATION)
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

function pickPrioritizedKana(pool, count = 10) {
  if (!pool.length) return [];
  const weak = shuffle(pool.filter(isKanaWeak));
  const unseen = shuffle(pool.filter(item => !isKanaWeak(item) && (!isKanaLearned(item) || !state.kanaStats[getKanaKey(item)])));
  const rest = shuffle(pool.filter(item => !weak.includes(item) && !unseen.includes(item)));
  const ordered = [...weak, ...unseen, ...rest];
  if (ordered.length === 1) return ordered;

  const picked = [];
  while (picked.length < count) {
    const pass = picked.length === 0 ? ordered : shuffle(pool);
    for (const item of pass) {
      if (picked.length >= count) break;
      if (picked.length > 0 && picked[picked.length - 1].h === item.h && pool.length > 1) continue;
      picked.push(item);
    }
  }
  return picked;
}

function pickUniqueDistractors(primaryPool, targetItem, getValue, count = 3) {
  const targetVal = getValue(targetItem);
  const usedValues = new Set([targetVal]);
  const usedRomaji = new Set([targetItem.r]);
  const out = [];

  const candidates = [...shuffle(primaryPool), ...shuffle(getAllKana())];
  for (const p of candidates) {
    if (out.length >= count) break;
    const val = getValue(p);
    if (usedValues.has(val) || usedRomaji.has(p.r)) continue;
    usedValues.add(val);
    usedRomaji.add(p.r);
    out.push(val);
  }
  return out;
}

function buildQuiz() {
  const mode = document.getElementById('quiz-mode').value;
  const scopeSelect = document.getElementById('quiz-scope');
  const scopeWrap = document.getElementById('quiz-scope-wrap');
  const scopeNoteEl = document.getElementById('quiz-scope-note');

  const isKanaScoped = mode === 'hiragana' || mode === 'katakana' || mode === 'listen-hiragana' || mode === 'listen-katakana';
  scopeWrap.classList.toggle('hidden', !isKanaScoped);

  quizQuestions = [];
  quizIdx = 0;
  quizScore = 0;
  quizAnswered = false;
  let noteMsg = '';

  if (mode === 'hiragana' || mode === 'katakana') {
    const { pool, fallbackMsg } = getKanaPoolByScope(scopeSelect.value || 'all');
    const isHira = mode === 'hiragana';
    const picks = pickPrioritizedKana(pool, 10);
    picks.forEach(item => {
      const prompt = isHira ? item.h : item.k;
      const distractors = pickUniqueDistractors(pool, item, p => p.r, 3);
      const exLabel = item.exK ? `${item.ex}【${item.exK}】` : item.ex;
      quizQuestions.push({
        label: `What is the reading of this ${isHira ? 'Hiragana' : 'Katakana'}? (${isHira ? 'このひらがなの読み方は？' : 'このカタカナの読み方は？'})`,
        prompt,
        speak: prompt,
        answer: item.r,
        kanaKey: getKanaKey(item),
        options: shuffle([item.r, ...distractors]),
        note: `${prompt} = "${item.r}" (e.g. ${exLabel} — ${item.exEn})`
      });
    });
    const weakInPool = pool.filter(isKanaWeak).length;
    noteMsg = fallbackMsg || (weakInPool > 0 ? `Prioritizing ${weakInPool} Needs Review kana in this scope. (苦手な仮名 ${weakInPool}文字を優先出題中)` : '');
  } else if (mode === 'listen-hiragana' || mode === 'listen-katakana') {
    const { pool, fallbackMsg } = getKanaPoolByScope(scopeSelect.value || 'all');
    const isHira = mode === 'listen-hiragana';
    const picks = pickPrioritizedKana(pool, 10);
    picks.forEach(item => {
      const answer = isHira ? item.h : item.k;
      const distractors = pickUniqueDistractors(pool, item, p => (isHira ? p.h : p.k), 3);
      const exLabel = item.exK ? `${item.ex}【${item.exK}】` : item.ex;
      quizQuestions.push({
        label: `Listen and pick the matching ${isHira ? 'Hiragana' : 'Katakana'} (音声を聞いて文字を選択)`,
        prompt: '🔊',
        speak: answer,
        answer,
        romaji: item.r,
        isListening: true,
        largeOptions: true,
        kanaKey: getKanaKey(item),
        options: shuffle([answer, ...distractors]),
        note: `${answer} (${item.r}) — e.g. ${exLabel} (${item.exEn})`
      });
    });
    const weakInPool = pool.filter(isKanaWeak).length;
    noteMsg = fallbackMsg || (weakInPool > 0 ? `Prioritizing ${weakInPool} Needs Review kana in this scope. (苦手な仮名 ${weakInPool}文字を優先出題中)` : '');
  } else if (mode === 'confusable') {
    const weakGroups = shuffle(CONFUSABLE_GROUPS.filter(g => g.chars.some(ch => {
      const m = findKanaByChar(ch);
      return m && isKanaWeak(m);
    })));
    const otherGroups = shuffle(CONFUSABLE_GROUPS.filter(g => !weakGroups.includes(g)));
    const orderedGroups = [...weakGroups, ...otherGroups];

    const pairs = [];
    let guard = 0;
    while (pairs.length < 10 && guard < 40) {
      guard += 1;
      for (const group of orderedGroups) {
        if (pairs.length >= 10) break;
        const ch = group.chars[Math.floor(Math.random() * group.chars.length)];
        const prev = pairs[pairs.length - 1];
        if (prev && prev.ch === ch) continue;
        pairs.push({ group, ch });
      }
    }

    pairs.forEach(({ group, ch }) => {
      const item = findKanaByChar(ch);
      if (!item) return;
      const optChars = [ch];
      const usedRomaji = new Set([item.r]);
      const addCandidate = (c) => {
        if (optChars.length >= 4 || optChars.includes(c)) return;
        const m = findKanaByChar(c);
        if (!m || usedRomaji.has(m.r)) return;
        usedRomaji.add(m.r);
        optChars.push(c);
      };
      shuffle(group.chars).forEach(addCandidate);
      shuffle(group.pad || []).forEach(addCandidate);
      if (optChars.length < 4) {
        shuffle(getAllKana()).forEach(m => {
          addCandidate(group.script === 'katakana' ? m.k : m.h);
        });
      }

      quizQuestions.push({
        label: `Pick the kana for "${item.r}" (「${item.r}」の文字を選択)`,
        prompt: item.r,
        speak: ch,
        answer: ch,
        largeOptions: true,
        kanaKey: getKanaKey(item),
        options: shuffle(optChars),
        note: `${ch} = "${item.r}" — ${group.tip}`
      });
    });
    noteMsg = 'Drilling look-alike kana pairs (ぬ/め/ね, シ/ツ, ソ/ン, etc.). (似ている文字の見分け方を特訓中)';
  } else if (mode === 'vocab') {
    const picks = shuffle(VOCAB).slice(0, 10);
    picks.forEach(item => {
      const distractors = shuffle(VOCAB.filter(v => v.id !== item.id)).slice(0, 3).map(v => v.en);
      const readingPart = item.jp !== item.reading ? `${item.reading} / ${item.romaji}` : item.romaji;
      quizQuestions.push({
        label: 'What does this Japanese word mean? (この日本語の意味は？)',
        prompt: item.jp,
        speak: item.reading,
        answer: item.en,
        options: shuffle([item.en, ...distractors]),
        note: `${item.jp} (${readingPart}) = ${item.en}`
      });
    });
  } else {
    const picks = shuffle(VOCAB).slice(0, 10);
    picks.forEach(item => {
      const distractors = shuffle(VOCAB.filter(v => v.id !== item.id)).slice(0, 3).map(v => v.jp);
      const readingPart = item.jp !== item.reading ? `${item.reading} / ${item.romaji}` : item.romaji;
      quizQuestions.push({
        label: 'Select the Japanese word for: (次の意味に合う日本語を選択)',
        prompt: item.en,
        speak: item.reading,
        answer: item.jp,
        options: shuffle([item.jp, ...distractors]),
        note: `"${item.en}" = ${item.jp} (${readingPart})`
      });
    });
  }

  scopeNoteEl.classList.toggle('hidden', !noteMsg);
  scopeNoteEl.textContent = noteMsg;

  document.getElementById('quiz-active-view').classList.remove('hidden');
  document.getElementById('quiz-summary-view').classList.add('hidden');
  renderQuizQuestion();
}

function renderQuizQuestion() {
  clearSpeechHighlights();
  const q = quizQuestions[quizIdx];
  if (!q) return;
  quizAnswered = false;
  document.getElementById('quiz-counter').textContent = `Question ${quizIdx + 1} / ${quizQuestions.length} (第 ${quizIdx + 1} / ${quizQuestions.length} 問)`;
  document.getElementById('quiz-score').textContent = `Score (スコア): ${quizScore}`;
  document.getElementById('quiz-prompt-label').textContent = q.label;

  const qEl = document.getElementById('quiz-question');
  qEl.textContent = q.prompt;
  qEl.classList.toggle('listening', Boolean(q.isListening));
  document.getElementById('btn-quiz-speak').textContent = q.isListening
    ? 'Replay Audio (もう一度聞く)'
    : 'Play Audio (音声を再生)';
  document.getElementById('quiz-feedback').classList.add('hidden');

  const optsEl = document.getElementById('quiz-options');
  optsEl.innerHTML = '';
  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `quiz-opt-btn${q.largeOptions ? ' kana-opt' : ''}`;
    btn.textContent = opt;
    btn.addEventListener('click', () => handleQuizAnswer(btn, opt, q));
    optsEl.appendChild(btn);
  });

  if (q.isListening && state.activeTab === 'quiz') {
    setTimeout(() => {
      if (state.activeTab === 'quiz' && quizQuestions[quizIdx] === q && !quizAnswered) {
        speakJP(q.speak);
      }
    }, 150);
  }
}

function handleQuizAnswer(clickedBtn, chosen, q) {
  if (quizAnswered) return;
  quizAnswered = true;
  const isCorrect = chosen === q.answer;
  if (isCorrect) {
    quizScore += 1;
    addXP(10);
  }

  if (q.kanaKey) {
    const prev = state.kanaStats[q.kanaKey] || { correct: 0, wrong: 0, streak: 0, lastSeen: 0 };
    state.kanaStats[q.kanaKey] = {
      correct: prev.correct + (isCorrect ? 1 : 0),
      wrong: prev.wrong + (isCorrect ? 0 : 1),
      streak: isCorrect ? prev.streak + 1 : 0,
      lastSeen: Date.now()
    };
    saveState();
    renderKanaGrid();
    renderInspector();
  }

  if (q.isListening) {
    const qEl = document.getElementById('quiz-question');
    qEl.textContent = `${q.answer} (${q.romaji})`;
    qEl.classList.remove('listening');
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
document.getElementById('quiz-scope').addEventListener('change', buildQuiz);
document.getElementById('btn-quiz-restart').addEventListener('click', buildQuiz);
document.getElementById('btn-quiz-play-again').addEventListener('click', buildQuiz);

// =========================================================================
// WRITING PAD (ROW FILTER, STROKE ORDER HINTS, 1s MEMORY MODE) & GRAMMAR
// =========================================================================
const canvas = document.getElementById('draw-canvas');
const ctx = canvas.getContext('2d');
let isDrawing = false;
let strokes = [];
let currentStroke = [];
let memoryGuideVisible = true;
let memoryGuideTimer = null;

const DAKUTEN_BASE_MAP = {
  'が': ['か', '゛'], 'ぎ': ['き', '゛'], 'ぐ': ['く', '゛'], 'げ': ['け', '゛'], 'ご': ['こ', '゛'],
  'ざ': ['さ', '゛'], 'じ': ['し', '゛'], 'ず': ['す', '゛'], 'ぜ': ['せ', '゛'], 'ぞ': ['そ', '゛'],
  'だ': ['た', '゛'], 'ぢ': ['ち', '゛'], 'づ': ['つ', '゛'], 'で': ['て', '゛'], 'ど': ['と', '゛'],
  'ば': ['は', '゛'], 'び': ['ひ', '゛'], 'ぶ': ['ふ', '゛'], 'べ': ['へ', '゛'], 'ぼ': ['ほ', '゛'],
  'ぱ': ['は', '゜'], 'ぴ': ['ひ', '゜'], 'ぷ': ['ふ', '゜'], 'ぺ': ['へ', '゜'], 'ぽ': ['ほ', '゜'],
  'ガ': ['カ', '゛'], 'ギ': ['キ', '゛'], 'グ': ['ク', '゛'], 'ゲ': ['ケ', '゛'], 'ゴ': ['コ', '゛'],
  'ザ': ['サ', '゛'], 'ジ': ['シ', '゛'], 'ズ': ['ス', '゛'], 'ゼ': ['セ', '゛'], 'ゾ': ['ソ', '゛'],
  'ダ': ['タ', '゛'], 'ヂ': ['チ', '゛'], 'ヅ': ['ツ', '゛'], 'デ': ['テ', '゛'], 'ド': ['ト', '゛'],
  'バ': ['ハ', '゛'], 'ビ': ['ヒ', '゛'], 'ブ': ['フ', '゛'], 'ベ': ['ヘ', '゛'], 'ボ': ['ホ', '゛'],
  'パ': ['ハ', '゜'], 'ピ': ['ヒ', '゜'], 'プ': ['フ', '゜'], 'ペ': ['ヘ', '゜'], 'ポ': ['ホ', '゜']
};

function getStrokeSpec(ch) {
  if (KANA_STROKES[ch]) return KANA_STROKES[ch];
  const dak = DAKUTEN_BASE_MAP[ch];
  if (dak && KANA_STROKES[dak[0]]) {
    const base = KANA_STROKES[dak[0]];
    const mark = dak[1];
    if (mark === '゛') {
      return {
        s: [...base.s, [76, 18, 0.5, 0.8], [86, 16, 0.5, 0.8]],
        hint: `${base.hint} + 2 dakuten (゛) dots / ＋濁点2画`
      };
    }
    return {
      s: [...base.s, [82, 18, 0.7, 0.7]],
      hint: `${base.hint} + handakuten (゜) circle / ＋半濁点1画`
    };
  }
  return { s: [[50, 25, 0, 1]], hint: 'Follow standard top-to-bottom strokes / 上から下・左から右へ' };
}

function populateDrawCharSelect(preserveChar) {
  const filterSel = document.getElementById('draw-row-filter');
  const sel = document.getElementById('draw-char-select');
  const prev = preserveChar || sel.value;
  const { pool } = getKanaPoolByScope(filterSel ? filterSel.value : 'all');
  sel.innerHTML = '';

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

  if (prev && Array.from(sel.options).some(o => o.value === prev)) {
    sel.value = prev;
  }
}

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    fg: styles.getPropertyValue('--text').trim() || '#0f172a',
    muted: styles.getPropertyValue('--muted').trim() || '#64748b',
    border: styles.getPropertyValue('--border').trim() || '#e2e8f0',
    primary: styles.getPropertyValue('--primary').trim() || '#2563eb',
    success: styles.getPropertyValue('--success').trim() || '#16a34a'
  };
}

function drawStrokeOrderHints(spec, completedCount, colors) {
  spec.s.forEach(([px, py, dx, dy], idx) => {
    const x = (px / 100) * canvas.width;
    const y = (py / 100) * canvas.height;
    const isCurrent = idx === completedCount;
    const isDone = idx < completedCount;
    const color = isCurrent ? colors.primary : isDone ? colors.success : colors.muted;
    const alpha = isCurrent ? 0.95 : isDone ? 0.55 : 0.72;

    const mag = Math.hypot(dx, dy) || 1;
    const ux = dx / mag;
    const uy = dy / mag;
    const len = 22;
    const startOffset = 12;
    const sx = x + ux * startOffset;
    const sy = y + uy * startOffset;
    const ex = sx + ux * len;
    const ey = sy + uy * len;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isCurrent ? 2.5 : 1.75;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    const angle = Math.atan2(ey - sy, ex - sx);
    const headLen = 6;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - headLen * Math.cos(angle - Math.PI / 6), ey - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(ex - headLen * Math.cos(angle + Math.PI / 6), ey - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, isCurrent ? 10 : 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), x, y + 0.5);
    ctx.restore();
  });
}

function redrawCanvas() {
  const colors = getThemeColors();
  const { fg, muted, border } = colors;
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

  const ch = document.getElementById('draw-char-select').value || 'あ';
  const spec = getStrokeSpec(ch);
  const memoryMode = document.getElementById('draw-memory-mode').checked;
  const showGuide = memoryMode ? memoryGuideVisible : document.getElementById('draw-show-guide').checked;
  const showStrokes = document.getElementById('draw-show-strokes').checked && (!memoryMode || memoryGuideVisible);

  if (showGuide) {
    ctx.save();
    ctx.fillStyle = muted;
    ctx.globalAlpha = 0.22;
    ctx.font = '200px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, canvas.width / 2, canvas.height / 2 + 8);
    ctx.restore();
  }

  if (showStrokes) {
    drawStrokeOrderHints(spec, strokes.length, colors);
  }

  const infoEl = document.getElementById('draw-stroke-info');
  if (infoEl) {
    infoEl.textContent = `Strokes (画数): ${strokes.length} / ${spec.s.length} — ${spec.hint}`;
    infoEl.classList.toggle('complete', strokes.length >= spec.s.length);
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

function triggerMemoryFlash() {
  if (memoryGuideTimer) {
    clearTimeout(memoryGuideTimer);
    memoryGuideTimer = null;
  }
  const memoryMode = document.getElementById('draw-memory-mode').checked;
  if (!memoryMode) {
    memoryGuideVisible = true;
    redrawCanvas();
    return;
  }
  memoryGuideVisible = true;
  redrawCanvas();
  memoryGuideTimer = setTimeout(() => {
    memoryGuideVisible = false;
    memoryGuideTimer = null;
    redrawCanvas();
  }, 1000);
}

function clearDrawingCanvas() {
  strokes = [];
  currentStroke = [];
  if (document.getElementById('draw-memory-mode').checked) {
    triggerMemoryFlash();
  } else {
    redrawCanvas();
  }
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
  if (document.getElementById('draw-memory-mode').checked && memoryGuideVisible) {
    if (memoryGuideTimer) {
      clearTimeout(memoryGuideTimer);
      memoryGuideTimer = null;
    }
    memoryGuideVisible = false;
  }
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

document.getElementById('draw-row-filter').addEventListener('change', () => {
  populateDrawCharSelect();
  clearDrawingCanvas();
});
document.getElementById('draw-char-select').addEventListener('change', clearDrawingCanvas);
document.getElementById('draw-show-guide').addEventListener('change', redrawCanvas);
document.getElementById('draw-show-strokes').addEventListener('change', redrawCanvas);
document.getElementById('draw-memory-mode').addEventListener('change', (e) => {
  document.getElementById('btn-draw-flash').classList.toggle('hidden', !e.target.checked);
  if (e.target.checked) {
    triggerMemoryFlash();
  } else {
    if (memoryGuideTimer) {
      clearTimeout(memoryGuideTimer);
      memoryGuideTimer = null;
    }
    memoryGuideVisible = true;
    redrawCanvas();
  }
});
document.getElementById('btn-draw-flash').addEventListener('click', triggerMemoryFlash);
document.getElementById('btn-draw-clear').addEventListener('click', clearDrawingCanvas);
document.getElementById('btn-draw-say').addEventListener('click', () => {
  speakJP(document.getElementById('draw-char-select').value);
});
document.getElementById('btn-draw-next').addEventListener('click', () => {
  const sel = document.getElementById('draw-char-select');
  if (!sel.options.length) return;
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
        <div class="grammar-ex-jp">${escapeHTML(item.exJp)}</div>
        ${item.exReading ? `<div class="grammar-ex-reading">${escapeHTML(item.exReading)}</div>` : ''}
        <div class="grammar-ex-meta">
          ${item.exRomaji ? `<span class="grammar-ex-romaji">${escapeHTML(item.exRomaji)}</span>` : ''}
          <span class="grammar-ex-en">— ${escapeHTML(item.exEn)}</span>
        </div>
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
ensureSelectedKanaVisible();
updateHeaderStats();
populateScopeSelect(document.getElementById('quiz-scope'));
populateScopeSelect(document.getElementById('draw-row-filter'));
switchTab('kana');
renderKanaGrid();
renderInspector();
filterFlashcards();
buildQuiz();
populateDrawCharSelect();
redrawCanvas();
renderGrammar();
