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
  enabledPacks: null,
  customPacks: [],
  xp: 0,
  theme: 'light',
  speechRate: 1,
  speechVoiceURI: 'auto'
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
      if (Array.isArray(parsed.enabledPacks)) {
        state.enabledPacks = [...new Set(parsed.enabledPacks.filter(id => typeof id === 'string' && id.trim()))];
      }
      if (Array.isArray(parsed.customPacks)) {
        state.customPacks = parsed.customPacks
          .map(p => VocabStore.normalizePack(p, true))
          .filter(Boolean);
      }
      state.xp = typeof parsed.xp === 'number' ? parsed.xp : 0;
      if (typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.4 && parsed.speechRate <= 1.5) {
        state.speechRate = parsed.speechRate;
      }
      if (typeof parsed.speechVoiceURI === 'string' && parsed.speechVoiceURI.trim()) {
        state.speechVoiceURI = parsed.speechVoiceURI.trim();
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
  const voiceSelect = document.getElementById('select-speech-voice');
  if (voiceSelect) voiceSelect.value = state.speechVoiceURI;
  if (typeof populateJapaneseVoiceSelect === 'function') populateJapaneseVoiceSelect();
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
      enabledPacks: state.enabledPacks,
      customPacks: state.customPacks,
      xp: state.xp,
      theme: state.theme,
      speechRate: state.speechRate,
      speechVoiceURI: state.speechVoiceURI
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
  const activeWords = VocabStore.getActiveWords();
  const activeIdSet = new Set(activeWords.map(w => w.id));
  const masteredCount = state.masteredVocab.filter(id => activeIdSet.has(id)).length;
  document.getElementById('stat-kana').textContent = `${state.learnedKana.length} / ${totalKana}`;
  document.getElementById('stat-vocab').textContent = `${masteredCount} / ${activeWords.length}`;
  document.getElementById('stat-xp').textContent = `${state.xp}`;
}

const VocabStore = (() => {
  const PACK_CACHE_VERSION = '20261213-pitch';
  const DEFAULT_CATEGORY_LABELS = {
    greetings: 'Greetings & Basics (挨拶・基本)',
    numbers: 'Numbers & Time (数字・時間)',
    food: 'Food & Drink (食事・飲み物)',
    travel: 'Travel & Places (旅行・場所)',
    verbs: 'Daily Verbs (日常の動詞)'
  };

  let manifestPacks = [];
  const loadedPackData = new Map();
  const loadingPackIds = new Set();
  let enabledPackIds = [];
  let fallbackMode = false;
  let activeWords = [];
  let categoriesMap = {};

  function normalizePitch(rawPitch) {
    if (typeof rawPitch === 'number' && Number.isInteger(rawPitch) && rawPitch >= 0) {
      return rawPitch;
    }
    if (Array.isArray(rawPitch) && rawPitch.length > 0 && rawPitch.every(p => typeof p === 'number' && Number.isInteger(p) && p >= 0)) {
      return [...rawPitch];
    }
    return null;
  }

  function normalizeExample(rawEx) {
    if (!rawEx || typeof rawEx !== 'object') return null;
    const jp = String(rawEx.jp || rawEx.exJp || '').trim();
    if (!jp) return null;
    const reading = String(rawEx.reading || rawEx.exReading || jp).trim();
    const romaji = String(rawEx.romaji || rawEx.exRomaji || '').trim();
    const en = String(rawEx.en || rawEx.exEn || '').trim();
    const audio = (typeof rawEx.audio === 'string' && rawEx.audio.trim()) ? rawEx.audio.trim() : null;
    return { jp, reading, romaji, en, audio };
  }

  function normalizeWord(raw, packId, packMeta = {}, fallbackIdx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const jp = String(raw.jp || '').trim();
    const en = String(raw.en || '').trim();
    if (!jp || !en) return null;

    const id = String(raw.id || `${packId}-${fallbackIdx + 1}`).trim();
    const cat = String(raw.cat || 'general').trim() || 'general';
    const reading = String(raw.reading || jp).trim();
    const romaji = String(raw.romaji || '').trim();
    const pitch = normalizePitch(raw.pitch);
    const tts = (typeof raw.tts === 'string' && raw.tts.trim()) ? raw.tts.trim() : null;
    const audio = (typeof raw.audio === 'string' && raw.audio.trim()) ? raw.audio.trim() : null;

    let examples = [];
    if (Array.isArray(raw.examples) && raw.examples.length) {
      examples = raw.examples.map(normalizeExample).filter(Boolean);
    } else if (raw.exJp) {
      const single = normalizeExample({
        jp: raw.exJp,
        reading: raw.exReading || raw.exJp,
        romaji: raw.exRomaji || '',
        en: raw.exEn || '',
        audio: raw.exAudio || ''
      });
      if (single) examples = [single];
    }

    const firstEx = examples[0] || { jp: '', reading: '', romaji: '', en: '', audio: null };
    return {
      id,
      packId,
      packTitle: packMeta.title || packId,
      level: packMeta.level || '',
      cat,
      jp,
      reading,
      romaji,
      pitch,
      tts,
      audio,
      en,
      examples,
      exJp: firstEx.jp,
      exReading: firstEx.reading,
      exRomaji: firstEx.romaji,
      exEn: firstEx.en,
      exAudio: firstEx.audio
    };
  }

  function normalizePack(raw, isCustom = false) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.words)) return null;
    const baseTitle = String(raw.title || raw.id || (isCustom ? 'Custom Pack' : 'Pack')).trim();
    const slug = baseTitle.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'custom-pack';
    const id = String(raw.id || slug).trim();
    const title = baseTitle || id;
    const titleJa = String(raw.titleJa || title).trim();
    const level = String(raw.level || (isCustom ? 'Custom' : 'N5')).trim();

    const categories = {};
    if (raw.categories && typeof raw.categories === 'object' && !Array.isArray(raw.categories)) {
      Object.entries(raw.categories).forEach(([k, v]) => {
        if (typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim()) {
          categories[k.trim()] = v.trim();
        }
      });
    }

    const words = raw.words
      .map((w, idx) => normalizeWord(w, id, { title, level }, idx))
      .filter(Boolean);
    if (!words.length) return null;

    words.forEach(w => {
      if (!categories[w.cat]) {
        categories[w.cat] = DEFAULT_CATEGORY_LABELS[w.cat] || w.cat;
      }
    });

    return {
      id,
      title,
      titleJa,
      level,
      description: String(raw.description || '').trim(),
      isCustom: Boolean(isCustom),
      categories,
      words
    };
  }

  function rebuildActiveIndex() {
    activeWords = [];
    categoriesMap = {};
    enabledPackIds.forEach(packId => {
      const pack = loadedPackData.get(packId);
      if (!pack) return;
      Object.assign(categoriesMap, pack.categories);
      activeWords.push(...pack.words);
    });
  }

  function initFallback() {
    const coreFallback = normalizePack({
      id: 'n5-core',
      title: 'JLPT N5 Core',
      titleJa: 'JLPT N5 基本',
      level: 'N5',
      categories: DEFAULT_CATEGORY_LABELS,
      words: typeof VOCAB !== 'undefined' ? VOCAB : []
    }, false);

    if (coreFallback) {
      loadedPackData.set('n5-core', coreFallback);
      manifestPacks = [{
        id: 'n5-core',
        title: coreFallback.title,
        titleJa: coreFallback.titleJa,
        level: coreFallback.level,
        description: 'Built-in core vocabulary.',
        file: 'data/packs/n5-core.json',
        defaultEnabled: true,
        count: coreFallback.words.length
      }];
    }

    state.customPacks.forEach(cp => {
      loadedPackData.set(cp.id, cp);
    });

    const validIds = new Set(['n5-core', ...state.customPacks.map(p => p.id)]);
    if (Array.isArray(state.enabledPacks)) {
      enabledPackIds = state.enabledPacks.filter(id => validIds.has(id));
    }
    if (!enabledPackIds.length) {
      enabledPackIds = coreFallback ? ['n5-core'] : [];
    }
    rebuildActiveIndex();
  }

  async function fetchPack(meta) {
    if (loadedPackData.has(meta.id) && !meta._needsRefresh) {
      return loadedPackData.get(meta.id);
    }
    const res = await fetch(`${meta.file}?v=${PACK_CACHE_VERSION}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const pack = normalizePack({
      ...json,
      id: meta.id,
      title: json.title || meta.title,
      titleJa: json.titleJa || meta.titleJa,
      level: json.level || meta.level
    }, false);
    if (!pack) throw new Error(`Invalid pack structure for ${meta.id}`);
    loadedPackData.set(meta.id, pack);
    return pack;
  }

  async function loadInitialPacks() {
    state.customPacks.forEach(cp => {
      loadedPackData.set(cp.id, cp);
    });

    try {
      const res = await fetch(`data/manifest.json?v=${PACK_CACHE_VERSION}`);
      if (!res.ok) throw new Error(`Manifest HTTP ${res.status}`);
      const manifest = await res.json();
      if (!manifest || !Array.isArray(manifest.packs) || !manifest.packs.length) {
        throw new Error('Empty manifest');
      }

      manifestPacks = manifest.packs;
      fallbackMode = false;

      // Clear fallback n5-core refresh flag so real JSON with 2 examples replaces built-in 1-example VOCAB
      const coreFallback = loadedPackData.get('n5-core');
      if (coreFallback) {
        const coreMeta = manifestPacks.find(p => p.id === 'n5-core');
        if (coreMeta) coreMeta._needsRefresh = true;
      }

      const validIds = new Set([
        ...manifestPacks.map(p => p.id),
        ...state.customPacks.map(p => p.id)
      ]);
      if (Array.isArray(state.enabledPacks)) {
        enabledPackIds = state.enabledPacks.filter(id => validIds.has(id));
      } else {
        enabledPackIds = [];
      }
      if (!enabledPackIds.length) {
        const defaults = manifestPacks.filter(p => p.defaultEnabled).map(p => p.id);
        enabledPackIds = defaults.length ? defaults : [manifestPacks[0].id];
      }

      const toLoad = manifestPacks.filter(m => enabledPackIds.includes(m.id));
      await Promise.all(toLoad.map(async m => {
        try {
          await fetchPack(m);
          delete m._needsRefresh;
        } catch (err) {
          console.warn(`Failed to load pack ${m.id}:`, err);
        }
      }));

      enabledPackIds = enabledPackIds.filter(id => loadedPackData.has(id));
      if (!enabledPackIds.length && loadedPackData.has('n5-core')) {
        enabledPackIds = ['n5-core'];
      }
      state.enabledPacks = [...enabledPackIds];
      rebuildActiveIndex();
      if (typeof onVocabStoreUpdated === 'function') onVocabStoreUpdated();
    } catch (_) {
      fallbackMode = true;
      const validIds = new Set(['n5-core', ...state.customPacks.map(p => p.id)]);
      if (Array.isArray(state.enabledPacks)) {
        enabledPackIds = state.enabledPacks.filter(id => validIds.has(id));
      }
      if (!enabledPackIds.length && loadedPackData.has('n5-core')) {
        enabledPackIds = ['n5-core'];
      }
      rebuildActiveIndex();
      if (typeof onVocabStoreUpdated === 'function') onVocabStoreUpdated();
    }
  }

  function orderedEnabledIds(idSet) {
    const ordered = [];
    manifestPacks.forEach(m => {
      if (idSet.has(m.id)) ordered.push(m.id);
    });
    state.customPacks.forEach(cp => {
      if (idSet.has(cp.id) && !ordered.includes(cp.id)) ordered.push(cp.id);
    });
    return ordered;
  }

  async function togglePack(packId) {
    if (enabledPackIds.includes(packId)) {
      if (enabledPackIds.length <= 1) {
        if (typeof setPackStatus === 'function') {
          setPackStatus('At least one pack must stay active. (少なくとも1つのパックが必要です)', true);
        }
        return;
      }
      enabledPackIds = enabledPackIds.filter(id => id !== packId);
      state.enabledPacks = [...enabledPackIds];
      saveState();
      rebuildActiveIndex();
      if (typeof setPackStatus === 'function') setPackStatus('');
      if (typeof onVocabStoreUpdated === 'function') onVocabStoreUpdated();
      return;
    }

    const meta = manifestPacks.find(m => m.id === packId);
    if (meta && (!loadedPackData.has(packId) || meta._needsRefresh)) {
      loadingPackIds.add(packId);
      if (typeof renderPackBar === 'function') renderPackBar();
      try {
        await fetchPack(meta);
        delete meta._needsRefresh;
      } catch (err) {
        loadingPackIds.delete(packId);
        if (typeof setPackStatus === 'function') {
          setPackStatus(`Failed to load "${meta.title}": ${err.message}`, true);
        }
        if (typeof renderPackBar === 'function') renderPackBar();
        return;
      }
      loadingPackIds.delete(packId);
    }

    if (!loadedPackData.has(packId)) return;
    const nextSet = new Set([...enabledPackIds, packId]);
    enabledPackIds = orderedEnabledIds(nextSet);
    state.enabledPacks = [...enabledPackIds];
    saveState();
    rebuildActiveIndex();
    if (typeof setPackStatus === 'function') setPackStatus('');
    if (typeof onVocabStoreUpdated === 'function') onVocabStoreUpdated();
  }

  function importCustomPackFromText(jsonText, filename = 'custom-pack.json') {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err) {
      throw new Error(`Invalid JSON file: ${err.message}`);
    }

    let rawObj = parsed;
    if (Array.isArray(parsed)) {
      const baseName = String(filename || 'custom-pack').replace(/\.json$/i, '');
      rawObj = { id: baseName, title: baseName, level: 'Custom', words: parsed };
    }
    if (!rawObj || typeof rawObj !== 'object' || !Array.isArray(rawObj.words) || !rawObj.words.length) {
      throw new Error('JSON must contain a non-empty "words" array with "jp" and "en" fields.');
    }

    const existingPackIds = new Set([
      ...manifestPacks.map(m => m.id),
      ...state.customPacks.map(cp => cp.id)
    ]);
    const baseIdRaw = String(rawObj.id || rawObj.title || filename.replace(/\.json$/i, '') || 'custom-pack');
    let candidateId = baseIdRaw.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'custom-pack';
    if (existingPackIds.has(candidateId)) {
      candidateId = candidateId.startsWith('custom-') ? candidateId : `custom-${candidateId}`;
    }
    let uniqueId = candidateId;
    let suffix = 2;
    while (existingPackIds.has(uniqueId)) {
      uniqueId = `${candidateId}-${suffix}`;
      suffix += 1;
    }

    const existingWordIds = new Set();
    loadedPackData.forEach(p => p.words.forEach(w => existingWordIds.add(w.id)));

    const preparedWords = rawObj.words.map((w, idx) => {
      if (!w || typeof w !== 'object') return null;
      let wid = String(w.id || `${uniqueId}-${idx + 1}`).trim();
      if (existingWordIds.has(wid)) {
        wid = `${uniqueId}-${wid}`;
      }
      while (existingWordIds.has(wid)) {
        wid = `${wid}-x`;
      }
      existingWordIds.add(wid);
      return { ...w, id: wid };
    }).filter(Boolean);

    const normalized = normalizePack({
      ...rawObj,
      id: uniqueId,
      title: rawObj.title || filename.replace(/\.json$/i, '') || uniqueId,
      words: preparedWords
    }, true);

    if (!normalized) {
      throw new Error('No valid words found. Each word requires at least "jp" and "en".');
    }

    state.customPacks.push(normalized);
    loadedPackData.set(normalized.id, normalized);
    const nextSet = new Set([...enabledPackIds, normalized.id]);
    enabledPackIds = orderedEnabledIds(nextSet);
    state.enabledPacks = [...enabledPackIds];
    saveState();
    rebuildActiveIndex();
    if (typeof onVocabStoreUpdated === 'function') onVocabStoreUpdated();
    return normalized;
  }

  async function removeCustomPack(packId) {
    state.customPacks = state.customPacks.filter(cp => cp.id !== packId);
    loadedPackData.delete(packId);
    enabledPackIds = enabledPackIds.filter(id => id !== packId);

    if (!enabledPackIds.length) {
      const defaultMeta = manifestPacks.find(m => m.defaultEnabled) || manifestPacks[0];
      if (defaultMeta) {
        if (!loadedPackData.has(defaultMeta.id)) {
          try {
            await fetchPack(defaultMeta);
          } catch (_) {}
        }
        if (loadedPackData.has(defaultMeta.id)) {
          enabledPackIds = [defaultMeta.id];
        }
      }
    }

    state.enabledPacks = [...enabledPackIds];
    saveState();
    rebuildActiveIndex();
    if (typeof setPackStatus === 'function') {
      setPackStatus('Removed custom pack. (カスタムパックを削除しました)');
    }
    if (typeof onVocabStoreUpdated === 'function') onVocabStoreUpdated();
  }

  function getActiveWords() {
    return activeWords;
  }

  function getEnabledPackIds() {
    return [...enabledPackIds];
  }

  function getAllPackMetas() {
    const builtIn = manifestPacks.map(m => {
      const loaded = loadedPackData.get(m.id);
      return {
        id: m.id,
        title: m.title,
        titleJa: m.titleJa || m.title,
        level: m.level || 'N5',
        description: m.description || '',
        isCustom: false,
        loaded: Boolean(loaded && !m._needsRefresh),
        loading: loadingPackIds.has(m.id),
        count: loaded ? loaded.words.length : (m.count || 0)
      };
    });
    const custom = state.customPacks.map(cp => ({
      id: cp.id,
      title: cp.title,
      titleJa: cp.titleJa || cp.title,
      level: cp.level || 'Custom',
      description: cp.description || '',
      isCustom: true,
      loaded: true,
      loading: false,
      count: cp.words.length
    }));
    return [...builtIn, ...custom];
  }

  function getPackWords(packId) {
    const pack = loadedPackData.get(packId);
    return pack ? pack.words : [];
  }

  function getCategoryLabel(cat) {
    return categoriesMap[cat] || DEFAULT_CATEGORY_LABELS[cat] || cat;
  }

  function getActiveCategories() {
    const counts = new Map();
    activeWords.forEach(w => {
      counts.set(w.cat, (counts.get(w.cat) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([id, count]) => ({
      id,
      label: getCategoryLabel(id),
      count
    }));
  }

  function isFallbackMode() {
    return fallbackMode;
  }

  return {
    normalizePack,
    initFallback,
    loadInitialPacks,
    togglePack,
    importCustomPackFromText,
    removeCustomPack,
    getActiveWords,
    getEnabledPackIds,
    getAllPackMetas,
    getPackWords,
    getCategoryLabel,
    getActiveCategories,
    isFallbackMode
  };
})();

let speechHighlightTimers = [];
let speechSessionId = 0;
let activeAudioEl = null;
let speechHighlightRaf = null;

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
  if (speechHighlightRaf !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(speechHighlightRaf);
    speechHighlightRaf = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl.onplay = null;
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
    } catch (_) {}
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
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

function normalizeLangTag(lang) {
  return String(lang || '').trim().toLowerCase().replace(/_/g, '-');
}

function scoreJapaneseVoice(voice) {
  if (!voice) return -999;
  const lang = normalizeLangTag(voice.lang);
  if (!lang.startsWith('ja')) return -999;
  const name = String(voice.name || '');
  const lower = name.toLowerCase();
  let score = lang === 'ja-jp' ? 30 : 10;

  if (/\b(espeak|compact)\b/i.test(lower)) score -= 80;
  if (/(nanami|keita|shiori|aoi|daichi|mayu|naoki)/i.test(lower)) score += 60;
  if (/(natural|neural|online)/i.test(lower)) score += 45;
  if (/(enhanced|premium|siri)/i.test(lower)) score += 40;
  if (/google\s*(日本語|japanese)/i.test(name)) score += 55;
  if (/(kyoko|o-ren|otoya|hattori)/i.test(lower)) score += 35;
  if (/(haruka|ayumi|ichiro|sayaka)/i.test(lower)) score += 20;
  if (voice.localService === false && !/espeak/i.test(lower)) score += 10;
  if (voice.default) score += 5;
  return score;
}

function getJapaneseVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .filter(v => normalizeLangTag(v.lang).startsWith('ja'))
    .sort((a, b) => {
      const diff = scoreJapaneseVoice(b) - scoreJapaneseVoice(a);
      if (diff !== 0) return diff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
}

function formatVoiceLabel(voice) {
  if (!voice || !voice.name) return 'Japanese (ja-JP)';
  const label = String(voice.name)
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s*-\s*Japanese\s*\(Japan\)\s*$/i, '')
    .replace(/\s*\(ja[-_]JP\)\s*$/i, '')
    .replace(/\s+Japanese\s*\(Japan\)\s*$/i, '')
    .trim();
  return label || String(voice.name).trim();
}

function resolveJapaneseVoice() {
  const jpVoices = getJapaneseVoices();
  if (!jpVoices.length) return null;
  if (state.speechVoiceURI && state.speechVoiceURI !== 'auto') {
    const saved = jpVoices.find(v => (v.voiceURI || v.name) === state.speechVoiceURI);
    if (saved) return saved;
  }
  return jpVoices[0];
}

function populateJapaneseVoiceSelect() {
  const sel = document.getElementById('select-speech-voice');
  if (!sel) return;
  const jpVoices = getJapaneseVoices();
  const best = jpVoices[0];

  sel.innerHTML = '';
  const autoOpt = document.createElement('option');
  autoOpt.value = 'auto';
  autoOpt.textContent = best ? `Auto (${formatVoiceLabel(best)})` : 'Auto (System ja-JP)';
  sel.appendChild(autoOpt);

  jpVoices.forEach(voice => {
    const opt = document.createElement('option');
    opt.value = voice.voiceURI || voice.name;
    opt.textContent = formatVoiceLabel(voice);
    opt.title = `${voice.name} (${voice.lang})`;
    sel.appendChild(opt);
  });

  const hasSaved = state.speechVoiceURI !== 'auto'
    && jpVoices.some(v => (v.voiceURI || v.name) === state.speechVoiceURI);
  sel.value = hasSaved ? state.speechVoiceURI : 'auto';
}

const AMBIGUOUS_KANJI_TTS = new Set(['明日', '家', '風']);

function getWordSpeechText(card) {
  if (!card) return '';
  if (typeof card.tts === 'string' && card.tts.trim()) return card.tts.trim();
  const jp = String(card.jp || '').trim();
  const reading = String(card.reading || jp).trim();
  if (jp.includes('/')) {
    return reading.replace(/\s*\/\s*/g, '、');
  }
  if (jp && !AMBIGUOUS_KANJI_TTS.has(jp)) {
    return jp;
  }
  return reading || jp;
}

function speakJP(text, targetElements = [], options = {}) {
  clearSpeechHighlights();
  const sessionId = speechSessionId;
  const targets = (Array.isArray(targetElements) ? targetElements : [targetElements]).filter(Boolean);
  const utterText = String(text || '');
  const utterChars = Array.from(utterText);
  const timingSource = String((options && options.timingText) || utterText);
  const stepCount = Math.max(utterChars.length, Array.from(timingSource).length);

  let sequenceStarted = false;
  let sequenceFinished = false;
  let currentIdx = -1;

  function scheduleSequenceFrom(startIdx) {
    if (sessionId !== speechSessionId) return;
    speechHighlightTimers.forEach(id => clearTimeout(id));
    speechHighlightTimers = [];
    if (!targets.length || stepCount === 0) return;

    const baseMs = stepCount <= 4 ? 220 : 155;
    const charMs = Math.max(70, Math.round(baseMs / (state.speechRate || 1)));

    for (let i = startIdx; i < stepCount; i++) {
      const delay = (i - startIdx) * charMs;
      const tid = setTimeout(() => {
        if (sessionId !== speechSessionId) return;
        currentIdx = i;
        applySpeechHighlightIndex(targets, i, stepCount);
      }, delay);
      speechHighlightTimers.push(tid);
    }

    const endDelay = Math.max(0, stepCount - startIdx) * charMs + 120;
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

  function startWebSpeechFallback() {
    if (sessionId !== speechSessionId) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      startHighlightSequence();
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(utterText);
    utter.lang = 'ja-JP';
    utter.rate = state.speechRate || 1;
    const jpVoice = resolveJapaneseVoice();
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
      if (sessionId !== speechSessionId || !targets.length || stepCount === 0) return;
      if (typeof e.charIndex === 'number' && e.charIndex >= 0 && utterChars.length > 0) {
        if (!sequenceStarted) {
          clearTimeout(fallbackTimer);
          sequenceStarted = true;
        }
        const mappedIdx = Math.min(
          stepCount - 1,
          Math.floor((e.charIndex / Math.max(1, utterChars.length)) * stepCount)
        );
        if (mappedIdx >= currentIdx) {
          currentIdx = mappedIdx;
          applySpeechHighlightIndex(targets, currentIdx, stepCount);
          scheduleSequenceFrom(currentIdx + 1);
        }
      }
    };

    utter.onend = () => {
      if (sessionId !== speechSessionId) return;
      clearTimeout(fallbackTimer);
      if (sequenceFinished || !sequenceStarted || currentIdx >= stepCount - 1) {
        clearSpeechHighlights();
      }
    };

    utter.onerror = () => {
      if (sessionId !== speechSessionId) return;
      clearSpeechHighlights();
    };

    window.speechSynthesis.speak(utter);
  }

  const audioUrl = options && typeof options.audioUrl === 'string' && options.audioUrl.trim()
    ? options.audioUrl.trim()
    : '';

  if (audioUrl && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(audioUrl);
      activeAudioEl = audio;
      audio.playbackRate = state.speechRate || 1;
      if ('preservesPitch' in audio) audio.preservesPitch = true;

      let fellBack = false;
      const fallbackOnce = () => {
        if (fellBack || sessionId !== speechSessionId) return;
        fellBack = true;
        if (activeAudioEl === audio) activeAudioEl = null;
        startWebSpeechFallback();
      };

      const tickAudioHighlight = () => {
        if (sessionId !== speechSessionId || activeAudioEl !== audio || audio.paused || audio.ended) return;
        if (targets.length && stepCount > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
          const progress = Math.max(0, Math.min(0.9999, audio.currentTime / audio.duration));
          const idx = Math.min(stepCount - 1, Math.floor(progress * stepCount));
          if (idx !== currentIdx) {
            currentIdx = idx;
            applySpeechHighlightIndex(targets, idx, stepCount);
          }
        }
        if (typeof requestAnimationFrame === 'function') {
          speechHighlightRaf = requestAnimationFrame(tickAudioHighlight);
        }
      };

      audio.onplay = () => {
        if (sessionId !== speechSessionId || activeAudioEl !== audio) return;
        if (targets.length && stepCount > 0) {
          currentIdx = 0;
          applySpeechHighlightIndex(targets, 0, stepCount);
          if (typeof requestAnimationFrame === 'function') {
            speechHighlightRaf = requestAnimationFrame(tickAudioHighlight);
          }
        }
      };

      audio.onended = () => {
        if (sessionId !== speechSessionId) return;
        clearSpeechHighlights();
      };

      audio.onerror = fallbackOnce;

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(fallbackOnce);
      }
      return;
    } catch (_) {
      activeAudioEl = null;
    }
  }

  startWebSpeechFallback();
}

document.getElementById('select-speech-rate').addEventListener('change', (e) => {
  const val = parseFloat(e.target.value);
  if (!Number.isNaN(val)) {
    state.speechRate = val;
    saveState();
  }
});

const speechVoiceSelectEl = document.getElementById('select-speech-voice');
if (speechVoiceSelectEl) {
  speechVoiceSelectEl.addEventListener('change', (e) => {
    state.speechVoiceURI = e.target.value || 'auto';
    saveState();
    speakJP('こんにちは');
  });
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', populateJapaneseVoiceSelect);
  } else if ('onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = populateJapaneseVoiceSelect;
  }
  populateJapaneseVoiceSelect();
}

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
          speakJP(q.speak, [], q.speakOptions || {});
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

let inspExampleOffset = 0;
let inspExampleCharKey = '';

function getKanaExamples(item) {
  const builtIn = [
    { ex: item.ex, exK: item.exK || '', exR: item.exR || '', exEn: item.exEn || '' },
    ...(item.moreEx || []).map(m => ({ ex: m.ex, exK: m.exK || '', exR: m.exR || '', exEn: m.exEn || '' }))
  ];
  const dynamic = [];
  VocabStore.getActiveWords().forEach(w => {
    const reading = w.reading || w.jp;
    if (!reading.includes(item.h) && !reading.includes(item.k) && !w.jp.includes(item.h) && !w.jp.includes(item.k)) {
      return;
    }
    const ex = w.reading && w.reading !== w.jp ? w.reading : w.jp;
    const exK = w.reading && w.reading !== w.jp ? w.jp : '';
    dynamic.push({ ex, exK, exR: w.romaji || '', exEn: w.en });
  });

  const seen = new Set();
  const combined = [];
  [...builtIn, ...dynamic].forEach(entry => {
    const dedupKey = `${entry.ex}|${entry.exK}`;
    if (seen.has(dedupKey)) return;
    seen.add(dedupKey);
    combined.push(entry);
  });

  if (state.kanaScript === 'katakana') {
    const kataFirst = combined.filter(e => e.ex.includes(item.k) || (e.exK && e.exK.includes(item.k)));
    const rest = combined.filter(e => !kataFirst.includes(e));
    return [...kataFirst, ...rest];
  }
  if (state.kanaScript === 'hiragana') {
    const hiraFirst = combined.filter(e => e.ex.includes(item.h) || (e.exK && e.exK.includes(item.h)));
    const rest = combined.filter(e => !hiraFirst.includes(e));
    return [...hiraFirst, ...rest];
  }
  return combined;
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

  const exampleKey = `${getKanaKey(item)}:${state.kanaScript}`;
  if (inspExampleCharKey !== exampleKey) {
    inspExampleCharKey = exampleKey;
    inspExampleOffset = 0;
  }
  const allExamples = getKanaExamples(item);
  if (allExamples.length && inspExampleOffset >= allExamples.length) {
    inspExampleOffset = 0;
  }
  const pageSize = Math.min(3, allExamples.length);
  const visibleExamples = [];
  for (let i = 0; i < pageSize; i++) {
    visibleExamples.push(allExamples[(inspExampleOffset + i) % allExamples.length]);
  }
  const examplesLabelEl = document.getElementById('insp-examples-label');
  if (examplesLabelEl) {
    if (allExamples.length > 3) {
      const startNum = inspExampleOffset + 1;
      const endNum = Math.min(inspExampleOffset + pageSize, allExamples.length);
      examplesLabelEl.textContent = `Example Words (単語例 · ${startNum}–${endNum} / ${allExamples.length})`;
    } else {
      examplesLabelEl.textContent = 'Example Words (単語例)';
    }
  }
  const shuffleBtn = document.getElementById('btn-insp-shuffle-examples');
  if (shuffleBtn) {
    shuffleBtn.classList.toggle('hidden', allExamples.length <= 3);
  }

  const examplesContainer = document.getElementById('insp-examples');
  examplesContainer.innerHTML = '';
  visibleExamples.forEach((entry) => {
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
document.getElementById('btn-insp-shuffle-examples').addEventListener('click', () => {
  const item = state.selectedKana || KANA_BASIC[0];
  const total = getKanaExamples(item).length;
  if (total <= 3) return;
  inspExampleOffset = (inspExampleOffset + 3) % total;
  renderInspector();
});
document.getElementById('btn-drill-weak-kana').addEventListener('click', () => {
  const modeSel = document.getElementById('quiz-mode');
  if (modeSel.value === 'vocab' || modeSel.value === 'reverse-vocab' || modeSel.value === 'confusable') {
    modeSel.value = state.kanaScript === 'katakana' ? 'katakana' : 'hiragana';
  }
  syncQuizScopeOptions(modeSel.value);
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
// FLASHCARDS (MODULAR PACKS, SRS SCHEDULING & SENTENCE ROTATION)
// =========================================================================
let fcDeck = [];
let fcIndex = 0;
let fcFlipped = false;
let fcExampleIdx = 0;

function setPackStatus(msg = '', isError = false) {
  const el = document.getElementById('pack-status-msg');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('hidden', !msg);
  el.classList.toggle('error', Boolean(isError && msg));
}

function renderPackBar() {
  const metas = VocabStore.getAllPackMetas();
  const enabledIds = VocabStore.getEnabledPackIds();
  const enabledSet = new Set(enabledIds);
  const activeWords = VocabStore.getActiveWords();

  const summaryEl = document.getElementById('pack-bar-summary');
  if (summaryEl) {
    summaryEl.textContent = `${enabledIds.length} / ${metas.length} packs · ${activeWords.length} words (${enabledIds.length} / ${metas.length}パック・${activeWords.length}語)`;
  }

  const chipsEl = document.getElementById('pack-chips');
  if (!chipsEl) return;
  chipsEl.innerHTML = '';

  metas.forEach(meta => {
    const isEnabled = enabledSet.has(meta.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pack-chip${isEnabled ? ' active' : ''}`;
    btn.dataset.packId = meta.id;
    btn.setAttribute('aria-pressed', String(isEnabled));
    btn.disabled = meta.loading;
    btn.title = meta.description ? `${meta.titleJa} — ${meta.description}` : meta.titleJa;
    btn.innerHTML = `
      <span class="seg-check" aria-hidden="true"></span>
      <span>${escapeHTML(meta.title)}</span>
      <span class="pack-chip-level">${escapeHTML(meta.level)}</span>
      <span class="pack-chip-count">${meta.loading ? '...' : meta.count}</span>
    `;
    btn.addEventListener('click', () => VocabStore.togglePack(meta.id));

    if (meta.isCustom) {
      const wrap = document.createElement('div');
      wrap.className = 'pack-chip-wrap';
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'pack-remove-btn';
      removeBtn.setAttribute('aria-label', `Remove ${meta.title}`);
      removeBtn.title = 'Remove custom pack (削除)';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        VocabStore.removeCustomPack(meta.id);
      });
      wrap.appendChild(btn);
      wrap.appendChild(removeBtn);
      chipsEl.appendChild(wrap);
    } else {
      chipsEl.appendChild(btn);
    }
  });
}

function populateFlashcardCategories() {
  const select = document.getElementById('fc-category');
  if (!select) return;
  const prev = select.value || 'all';
  const activeWords = VocabStore.getActiveWords();
  const cats = VocabStore.getActiveCategories();

  select.innerHTML = '';
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = `All Vocabulary (全単語 ${activeWords.length})`;
  select.appendChild(allOpt);

  cats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = `${cat.label} (${cat.count})`;
    select.appendChild(opt);
  });

  if (Array.from(select.options).some(o => o.value === prev)) {
    select.value = prev;
  } else {
    select.value = 'all';
  }
}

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
  const activeWords = VocabStore.getActiveWords();
  const rawDeck = cat === 'all' ? [...activeWords] : activeWords.filter(v => v.cat === cat);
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
  fcExampleIdx = 0;
  renderFlashcard();
}

function getCardExamples(card) {
  if (card && Array.isArray(card.examples) && card.examples.length) {
    return card.examples;
  }
  if (card && card.exJp) {
    return [{
      jp: card.exJp,
      reading: card.exReading || card.exJp,
      romaji: card.exRomaji || '',
      en: card.exEn || ''
    }];
  }
  return [{ jp: '', reading: '', romaji: '', en: '' }];
}

const SMALL_COMBINING_KANA_RE = /^[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]$/;

function splitIntoMorae(text) {
  const morae = [];
  for (const ch of Array.from(String(text || '').trim())) {
    if (SMALL_COMBINING_KANA_RE.test(ch) && morae.length > 0) {
      morae[morae.length - 1] += ch;
    } else {
      morae.push(ch);
    }
  }
  return morae;
}

function classifyPitchPattern(pitchNum, moraCount) {
  if (pitchNum === 0) {
    return {
      type: 'heiban',
      labelEn: 'Heiban',
      labelJa: '平板',
      tip: 'Heiban [0]: Low on mora 1, High from mora 2, stays High on following particles (は/が).'
    };
  }
  if (pitchNum === 1) {
    return {
      type: 'atamadaka',
      labelEn: 'Atamadaka',
      labelJa: '頭高',
      tip: 'Atamadaka [1]: High on mora 1, drops on mora 2 (and following particles).'
    };
  }
  if (pitchNum === moraCount) {
    return {
      type: 'odaka',
      labelEn: 'Odaka',
      labelJa: '尾高',
      tip: `Odaka [${pitchNum}]: Rises on mora 2, stays High to the end, drops on the following particle (は/が).`
    };
  }
  return {
    type: 'nakadaka',
    labelEn: 'Nakadaka',
    labelJa: '中高',
    tip: `Nakadaka [${pitchNum}]: Rises on mora 2 and drops after mora ${pitchNum}.`
  };
}

function buildPitchSegmentHTML(segmentReading, pitchNum, charIdxRef) {
  const morae = splitIntoMorae(segmentReading);
  const moraCount = morae.length;
  const spans = morae.map((mora, idx) => {
    const m = idx + 1;
    let isHigh = false;
    let isDrop = false;
    if (pitchNum === 0) {
      isHigh = m >= 2;
    } else if (pitchNum === 1) {
      isHigh = m === 1;
      isDrop = m === 1;
    } else {
      isHigh = m >= 2 && m <= pitchNum;
      isDrop = m === pitchNum;
    }
    const charIdx = charIdxRef.value;
    charIdxRef.value += 1;
    const cls = ['speak-char', 'pitch-mora'];
    if (isHigh) cls.push('pitch-high');
    if (isDrop) cls.push('pitch-drop');
    return `<span class="${cls.join(' ')}" data-char-idx="${charIdx}">${escapeHTML(mora)}</span>`;
  });

  if (pitchNum === 0) {
    spans.push('<span class="pitch-particle pitch-high" aria-hidden="true" title="Particle stays High (助詞も高い)">◦</span>');
  } else if (pitchNum === moraCount) {
    spans.push('<span class="pitch-particle pitch-low" aria-hidden="true" title="Drops on following particle (助詞で下がる)">◦</span>');
  }
  return spans.join('');
}

function renderFlashcardPitch(card, showKana, showPitch) {
  const readingEl = document.getElementById('fc-reading');
  const pitchMetaEl = document.getElementById('fc-pitch-meta');
  if (!readingEl) return;

  const segments = String(card.reading || '').split('/').map(s => s.trim()).filter(Boolean);
  let hasValidPitch = false;
  let pitchValues = [];

  if (segments.length > 1 && Array.isArray(card.pitch) && card.pitch.length === segments.length) {
    hasValidPitch = segments.every((seg, i) => {
      const m = splitIntoMorae(seg).length;
      const p = card.pitch[i];
      return Number.isInteger(p) && p >= 0 && p <= m;
    });
    if (hasValidPitch) pitchValues = card.pitch;
  } else if (segments.length === 1 && typeof card.pitch === 'number') {
    const m = splitIntoMorae(segments[0]).length;
    if (Number.isInteger(card.pitch) && card.pitch >= 0 && card.pitch <= m) {
      hasValidPitch = true;
      pitchValues = [card.pitch];
    }
  }

  if (showPitch && hasValidPitch) {
    if (showKana || card.jp === card.reading) {
      const charIdxRef = { value: 0 };
      const segHtml = segments.map((seg, i) => buildPitchSegmentHTML(seg, pitchValues[i], charIdxRef));
      readingEl.innerHTML = segHtml.join('<span class="pitch-sep" aria-hidden="true">/</span>');
      readingEl.classList.add('has-pitch');
      readingEl.classList.remove('hidden');
    } else {
      readingEl.classList.remove('has-pitch');
      setSpeakableText(readingEl, card.reading);
      readingEl.classList.add('hidden');
    }

    if (pitchMetaEl) {
      const infos = segments.map((seg, i) => classifyPitchPattern(pitchValues[i], splitIntoMorae(seg).length));
      const allSame = pitchValues.every(p => p === pitchValues[0])
        && infos.every(info => info.type === infos[0].type);

      if (allSame) {
        const info = infos[0];
        const numLabel = pitchValues.join(' / ');
        pitchMetaEl.innerHTML = `<span class="pitch-pill pitch-${info.type}" title="${escapeHTML(info.tip)}">[${numLabel}] ${info.labelEn} (${info.labelJa})</span>`;
      } else {
        pitchMetaEl.innerHTML = infos.map((info, i) =>
          `<span class="pitch-pill pitch-${info.type}" title="${escapeHTML(info.tip)}">[${pitchValues[i]}] ${info.labelJa}</span>`
        ).join('');
      }
      pitchMetaEl.classList.remove('hidden');
    }
  } else {
    readingEl.classList.remove('has-pitch');
    setSpeakableText(readingEl, card.reading);
    readingEl.classList.toggle('hidden', !showKana || card.jp === card.reading);
    if (pitchMetaEl) {
      pitchMetaEl.innerHTML = '';
      pitchMetaEl.classList.add('hidden');
    }
  }
}

function renderFlashcard() {
  clearSpeechHighlights();
  const card = fcDeck[fcIndex];
  if (!card) {
    document.getElementById('fc-due-badge').textContent = 'Due (復習): 0';
    document.getElementById('fc-progress').textContent = 'Card 0 / 0 (カード 0 / 0)';
    const pitchMetaEl = document.getElementById('fc-pitch-meta');
    if (pitchMetaEl) {
      pitchMetaEl.innerHTML = '';
      pitchMetaEl.classList.add('hidden');
    }
    document.getElementById('btn-fc-prev').disabled = true;
    document.getElementById('btn-fc-flip').disabled = true;
    document.getElementById('btn-fc-next').disabled = true;
    return;
  }
  document.getElementById('flashcard-inner').classList.toggle('flipped', fcFlipped);

  document.getElementById('fc-badge-cat').textContent = VocabStore.getCategoryLabel(card.cat);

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
  document.getElementById('fc-romaji').textContent = card.romaji;
  document.getElementById('fc-meaning').textContent = card.en;

  const examples = getCardExamples(card);
  if (fcExampleIdx >= examples.length) fcExampleIdx = 0;
  const ex = examples[fcExampleIdx];
  const exJp = ex.jp || '';
  const exReading = ex.reading || exJp;
  const exRomaji = ex.romaji || '';
  const exEn = ex.en || '';

  const exLabelText = examples.length > 1
    ? `Example Sentence (例文 ${fcExampleIdx + 1}/${examples.length})`
    : 'Example Sentence (例文)';
  const frontExLabel = document.getElementById('fc-front-example-label');
  const backExLabel = document.getElementById('fc-back-example-label');
  if (frontExLabel) frontExLabel.textContent = exLabelText;
  if (backExLabel) backExLabel.textContent = exLabelText;

  const nextFrontBtn = document.getElementById('btn-fc-next-example-front');
  const nextBackBtn = document.getElementById('btn-fc-next-example-back');
  if (nextFrontBtn) nextFrontBtn.classList.toggle('hidden', examples.length <= 1);
  if (nextBackBtn) nextBackBtn.classList.toggle('hidden', examples.length <= 1);

  setSpeakableText(document.getElementById('fc-front-example-jp'), exJp);
  setSpeakableText(document.getElementById('fc-front-example-reading'), exReading);
  document.getElementById('fc-front-example-romaji').textContent = exRomaji;
  document.getElementById('fc-front-example-en').textContent = exEn;

  setSpeakableText(document.getElementById('fc-example-jp'), exJp);
  setSpeakableText(document.getElementById('fc-example-reading'), exReading);
  document.getElementById('fc-example-romaji').textContent = exRomaji;
  document.getElementById('fc-example-en').textContent = exEn;

  const showRomaji = document.getElementById('fc-show-romaji').checked;
  const showKana = document.getElementById('fc-show-kana').checked;
  const pitchToggleEl = document.getElementById('fc-show-pitch');
  const showPitch = pitchToggleEl ? pitchToggleEl.checked : true;

  renderFlashcardPitch(card, showKana, showPitch);

  document.getElementById('fc-romaji').classList.toggle('hidden', !showRomaji);
  document.getElementById('fc-front-example-romaji').classList.toggle('hidden', !showRomaji || !exRomaji);
  document.getElementById('fc-example-romaji').classList.toggle('hidden', !showRomaji || !exRomaji);

  const hideExReading = !showKana || !exReading || exJp === exReading;
  document.getElementById('fc-front-example-reading').classList.toggle('hidden', hideExReading);
  document.getElementById('fc-example-reading').classList.toggle('hidden', hideExReading);

  document.getElementById('fc-progress').textContent = `Card ${fcIndex + 1} / ${fcDeck.length} (カード ${fcIndex + 1} / ${fcDeck.length})`;
  const canSwap = fcDeck.length > 1;
  document.getElementById('btn-fc-prev').disabled = !canSwap;
  document.getElementById('btn-fc-next').disabled = !canSwap;
  document.getElementById('btn-fc-flip').disabled = fcDeck.length === 0;
}

let fcSlideTimer = null;
let fcSuppressNextClick = false;
let fcSuppressTimer = null;

function triggerFlashcardSlide(direction) {
  const wrap = document.getElementById('flashcard-swipe-wrap');
  if (!wrap) return;
  wrap.classList.remove('slide-next', 'slide-prev');
  if (fcSlideTimer) {
    clearTimeout(fcSlideTimer);
    fcSlideTimer = null;
  }
  void wrap.offsetWidth;
  wrap.classList.add(direction === 'prev' ? 'slide-prev' : 'slide-next');
  fcSlideTimer = setTimeout(() => {
    wrap.classList.remove('slide-next', 'slide-prev');
    fcSlideTimer = null;
  }, 220);
}

function navigateFlashcard(delta) {
  if (!fcDeck.length) return;
  fcIndex = ((fcIndex + delta) % fcDeck.length + fcDeck.length) % fcDeck.length;
  fcFlipped = false;
  fcExampleIdx = 0;
  renderFlashcard();
  triggerFlashcardSlide(delta >= 0 ? 'next' : 'prev');
}

function flipFlashcard() {
  if (!fcDeck.length) return;
  fcFlipped = !fcFlipped;
  renderFlashcard();
}

function cycleFlashcardExample(e) {
  if (e) e.stopPropagation();
  const card = fcDeck[fcIndex];
  if (!card) return;
  const examples = getCardExamples(card);
  if (examples.length <= 1) return;
  fcExampleIdx = (fcExampleIdx + 1) % examples.length;
  renderFlashcard();
}

document.getElementById('flashcard-inner').addEventListener('click', (e) => {
  if (fcSuppressNextClick) {
    fcSuppressNextClick = false;
    if (fcSuppressTimer) {
      clearTimeout(fcSuppressTimer);
      fcSuppressTimer = null;
    }
    return;
  }
  if (e.target.closest('button')) return;
  flipFlashcard();
});
document.getElementById('btn-fc-speak-front').addEventListener('click', (e) => {
  e.stopPropagation();
  const card = fcDeck[fcIndex];
  if (!card) return;
  speakJP(
    getWordSpeechText(card),
    [
      document.getElementById('fc-kanji'),
      document.getElementById('fc-reading')
    ],
    {
      timingText: card.reading,
      audioUrl: card.audio
    }
  );
});
document.getElementById('btn-fc-next-example-front').addEventListener('click', cycleFlashcardExample);
document.getElementById('btn-fc-next-example-back').addEventListener('click', cycleFlashcardExample);
document.getElementById('btn-fc-speak-example-front').addEventListener('click', (e) => {
  e.stopPropagation();
  const card = fcDeck[fcIndex];
  if (!card) return;
  const examples = getCardExamples(card);
  const ex = examples[fcExampleIdx] || examples[0];
  if (!ex || !ex.jp) return;
  speakJP(
    ex.jp,
    [
      document.getElementById('fc-front-example-jp'),
      document.getElementById('fc-front-example-reading')
    ],
    {
      timingText: ex.reading || ex.jp,
      audioUrl: ex.audio
    }
  );
});
document.getElementById('btn-fc-speak-back').addEventListener('click', (e) => {
  e.stopPropagation();
  const card = fcDeck[fcIndex];
  if (!card) return;
  const examples = getCardExamples(card);
  const ex = examples[fcExampleIdx] || examples[0];
  if (!ex || !ex.jp) return;
  speakJP(
    ex.jp,
    [
      document.getElementById('fc-example-jp'),
      document.getElementById('fc-example-reading')
    ],
    {
      timingText: ex.reading || ex.jp,
      audioUrl: ex.audio
    }
  );
});
document.getElementById('fc-category').addEventListener('change', filterFlashcards);
document.getElementById('fc-show-romaji').addEventListener('change', renderFlashcard);
document.getElementById('fc-show-kana').addEventListener('change', renderFlashcard);
const fcShowPitchEl = document.getElementById('fc-show-pitch');
if (fcShowPitchEl) fcShowPitchEl.addEventListener('change', renderFlashcard);

document.getElementById('btn-import-pack').addEventListener('click', () => {
  const input = document.getElementById('input-import-pack');
  if (input) input.click();
});
document.getElementById('input-import-pack').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const imported = VocabStore.importCustomPackFromText(text, file.name);
    setPackStatus(`Imported "${imported.title}" (${imported.words.length} words). (${imported.words.length}語を読み込みました)`);
  } catch (err) {
    setPackStatus(err.message || 'Failed to import JSON pack.', true);
  }
});

function advanceFlashcard(action) {
  const current = fcDeck[fcIndex];
  if (!current) return;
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
  fcExampleIdx = 0;
  renderFlashcard();
}

document.getElementById('btn-fc-prev').addEventListener('click', () => navigateFlashcard(-1));
document.getElementById('btn-fc-flip').addEventListener('click', () => flipFlashcard());
document.getElementById('btn-fc-next').addEventListener('click', () => navigateFlashcard(1));
document.getElementById('btn-fc-again').addEventListener('click', () => advanceFlashcard('again'));
document.getElementById('btn-fc-good').addEventListener('click', () => advanceFlashcard('good'));
document.getElementById('btn-fc-easy').addEventListener('click', () => advanceFlashcard('easy'));

(() => {
  const wrap = document.getElementById('flashcard-swipe-wrap');
  if (!wrap) return;
  let drag = null;

  wrap.addEventListener('click', (e) => {
    if (!fcSuppressNextClick) return;
    fcSuppressNextClick = false;
    if (fcSuppressTimer) {
      clearTimeout(fcSuppressTimer);
      fcSuppressTimer = null;
    }
    e.stopPropagation();
    e.preventDefault();
  }, true);

  wrap.addEventListener('dragstart', (e) => e.preventDefault());

  function endDrag(e, isCancel) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const wasHorizontal = drag.axis === 'x';
    const dx = wasHorizontal ? (e.clientX - drag.startX) : 0;
    const pointerId = drag.pointerId;
    drag = null;

    wrap.classList.remove('dragging');
    wrap.style.transform = '';
    wrap.style.opacity = '';
    try {
      if (wrap.hasPointerCapture && wrap.hasPointerCapture(pointerId)) {
        wrap.releasePointerCapture(pointerId);
      }
    } catch (_) {}

    if (wasHorizontal) {
      fcSuppressNextClick = true;
      if (fcSuppressTimer) clearTimeout(fcSuppressTimer);
      fcSuppressTimer = setTimeout(() => {
        fcSuppressNextClick = false;
        fcSuppressTimer = null;
      }, 120);

      if (!isCancel && Math.abs(dx) >= 50) {
        navigateFlashcard(dx < 0 ? 1 : -1);
      }
    }
  }

  wrap.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button')) return;
    if (fcDeck.length <= 1) return;

    drag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      axis: null
    };
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.axis === null) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        drag.axis = 'x';
        wrap.classList.remove('slide-next', 'slide-prev');
        wrap.classList.add('dragging');
        if (window.getSelection) {
          const sel = window.getSelection();
          if (sel && sel.rangeCount) sel.removeAllRanges();
        }
        try {
          wrap.setPointerCapture(e.pointerId);
        } catch (_) {}
      } else if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) {
        drag.axis = 'y';
      }
    }

    if (drag.axis === 'x') {
      const clamped = Math.max(-140, Math.min(140, dx));
      const rot = (clamped / 140) * 3.5;
      const opacity = Math.max(0.72, 1 - Math.abs(clamped) / 480);
      wrap.style.transform = `translateX(${clamped}px) rotate(${rot.toFixed(2)}deg)`;
      wrap.style.opacity = opacity.toFixed(3);
    }
  });

  window.addEventListener('pointerup', (e) => endDrag(e, false));
  window.addEventListener('pointercancel', (e) => endDrag(e, true));
})();

document.addEventListener('keydown', (e) => {
  if (state.activeTab !== 'flashcards') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const activeEl = document.activeElement;
  if (activeEl) {
    const tag = activeEl.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || activeEl.isContentEditable) return;
    if (e.key === ' ' && tag === 'BUTTON') return;
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    navigateFlashcard(-1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    navigateFlashcard(1);
  } else if (e.key === ' ') {
    e.preventDefault();
    flipFlashcard();
  }
});

// =========================================================================
// QUIZ (ROW SCOPE, LISTENING, LOOK-ALIKES, WEAK SPOT PRIORITIZATION)
// =========================================================================
let quizQuestions = [];
let quizIdx = 0;
let quizScore = 0;
let quizAnswered = false;
let quizScopeKind = 'kana';
let lastKanaQuizScope = 'all';
let lastVocabQuizScope = 'all';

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

function syncQuizScopeOptions(mode) {
  const scopeSelect = document.getElementById('quiz-scope');
  const scopeWrap = document.getElementById('quiz-scope-wrap');
  if (!scopeSelect || !scopeWrap) return;

  const isKanaScoped = mode === 'hiragana' || mode === 'katakana' || mode === 'listen-hiragana' || mode === 'listen-katakana';
  const isVocabScoped = mode === 'vocab' || mode === 'reverse-vocab';

  if (isKanaScoped) {
    if (quizScopeKind === 'vocab' && scopeSelect.value) {
      lastVocabQuizScope = scopeSelect.value;
    }
    if (quizScopeKind !== 'kana' || !scopeSelect.options.length) {
      populateScopeSelect(scopeSelect);
      if (Array.from(scopeSelect.options).some(o => o.value === lastKanaQuizScope)) {
        scopeSelect.value = lastKanaQuizScope;
      } else {
        scopeSelect.value = 'all';
      }
    }
    quizScopeKind = 'kana';
    scopeWrap.classList.remove('hidden');
  } else if (isVocabScoped) {
    if (quizScopeKind === 'kana' && scopeSelect.value) {
      lastKanaQuizScope = scopeSelect.value;
    } else if (quizScopeKind === 'vocab' && scopeSelect.value) {
      lastVocabQuizScope = scopeSelect.value;
    }

    const activeWords = VocabStore.getActiveWords();
    const enabledSet = new Set(VocabStore.getEnabledPackIds());
    const enabledMetas = VocabStore.getAllPackMetas().filter(m => enabledSet.has(m.id));
    const cats = VocabStore.getActiveCategories();

    scopeSelect.innerHTML = '';
    const addOpt = (val, label) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      scopeSelect.appendChild(opt);
    };

    addOpt('all', `All Active Packs (有効な全パック · ${activeWords.length})`);
    addOpt('unmastered', 'Unmastered Only (未習得のみ)');
    enabledMetas.forEach(meta => {
      addOpt(`pack:${meta.id}`, `Pack: ${meta.title} (${meta.count})`);
    });
    cats.forEach(cat => {
      addOpt(`cat:${cat.id}`, `${cat.label} (${cat.count})`);
    });

    if (Array.from(scopeSelect.options).some(o => o.value === lastVocabQuizScope)) {
      scopeSelect.value = lastVocabQuizScope;
    } else {
      scopeSelect.value = 'all';
    }
    quizScopeKind = 'vocab';
    scopeWrap.classList.remove('hidden');
  } else {
    scopeWrap.classList.add('hidden');
  }
}

function getVocabPoolByScope(scopeVal) {
  const activeWords = VocabStore.getActiveWords();
  let pool = activeWords;
  let fallbackMsg = '';

  if (scopeVal === 'unmastered') {
    pool = activeWords.filter(w => !state.masteredVocab.includes(w.id));
    if (!pool.length) {
      pool = activeWords;
      fallbackMsg = 'All active words are mastered! Practicing all active words instead. (有効な単語がすべて習得済みのため、全単語から出題します)';
    }
  } else if (scopeVal && scopeVal.startsWith('pack:')) {
    const packId = scopeVal.slice('pack:'.length);
    const packWords = VocabStore.getPackWords(packId);
    if (packWords.length) {
      pool = packWords;
    }
  } else if (scopeVal && scopeVal.startsWith('cat:')) {
    const catId = scopeVal.slice('cat:'.length);
    const catWords = activeWords.filter(w => w.cat === catId);
    if (catWords.length) {
      pool = catWords;
    }
  }
  return { pool, fallbackMsg };
}

function pickVocabDistractors(pool, allWords, targetItem, getValue, count = 3) {
  const usedValues = new Set([getValue(targetItem)]);
  const out = [];
  const candidates = [...shuffle(pool.filter(v => v.id !== targetItem.id)), ...shuffle(allWords.filter(v => v.id !== targetItem.id))];
  for (const cand of candidates) {
    if (out.length >= count) break;
    const val = getValue(cand);
    if (usedValues.has(val)) continue;
    usedValues.add(val);
    out.push(val);
  }
  return out;
}

function buildQuiz() {
  const mode = document.getElementById('quiz-mode').value;
  const scopeSelect = document.getElementById('quiz-scope');
  const scopeNoteEl = document.getElementById('quiz-scope-note');

  syncQuizScopeOptions(mode);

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
    const allWords = VocabStore.getActiveWords();
    const { pool, fallbackMsg } = getVocabPoolByScope(scopeSelect.value || 'all');
    const picks = shuffle(pool).slice(0, 10);
    picks.forEach(item => {
      const distractors = pickVocabDistractors(pool, allWords, item, v => v.en, 3);
      const readingPart = item.jp !== item.reading ? `${item.reading} / ${item.romaji}` : item.romaji;
      const pitchTag = item.pitch !== null && item.pitch !== undefined
        ? ` [${Array.isArray(item.pitch) ? item.pitch.join('/') : item.pitch}]`
        : '';
      quizQuestions.push({
        label: 'What does this Japanese word mean? (この日本語の意味は？)',
        prompt: item.jp,
        speak: getWordSpeechText(item),
        speakOptions: { timingText: item.reading, audioUrl: item.audio },
        answer: item.en,
        options: shuffle([item.en, ...distractors]),
        note: `${item.jp} (${readingPart}${pitchTag}) = ${item.en}`
      });
    });
    noteMsg = fallbackMsg;
  } else {
    const allWords = VocabStore.getActiveWords();
    const { pool, fallbackMsg } = getVocabPoolByScope(scopeSelect.value || 'all');
    const picks = shuffle(pool).slice(0, 10);
    picks.forEach(item => {
      const distractors = pickVocabDistractors(pool, allWords, item, v => v.jp, 3);
      const readingPart = item.jp !== item.reading ? `${item.reading} / ${item.romaji}` : item.romaji;
      const pitchTag = item.pitch !== null && item.pitch !== undefined
        ? ` [${Array.isArray(item.pitch) ? item.pitch.join('/') : item.pitch}]`
        : '';
      quizQuestions.push({
        label: 'Select the Japanese word for: (次の意味に合う日本語を選択)',
        prompt: item.en,
        speak: getWordSpeechText(item),
        speakOptions: { timingText: item.reading, audioUrl: item.audio },
        answer: item.jp,
        options: shuffle([item.jp, ...distractors]),
        note: `"${item.en}" = ${item.jp} (${readingPart}${pitchTag})`
      });
    });
    noteMsg = fallbackMsg;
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
        speakJP(q.speak, [], q.speakOptions || {});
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
  const q = quizQuestions[quizIdx];
  if (q) {
    speakJP(q.speak, [], q.speakOptions || {});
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
document.getElementById('quiz-scope').addEventListener('change', (e) => {
  if (quizScopeKind === 'vocab') {
    lastVocabQuizScope = e.target.value;
  } else {
    lastKanaQuizScope = e.target.value;
  }
  buildQuiz();
});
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

function onVocabStoreUpdated() {
  updateHeaderStats();
  renderPackBar();
  populateFlashcardCategories();
  filterFlashcards();
  renderInspector();
  const quizMode = document.getElementById('quiz-mode').value;
  if (quizMode === 'vocab' || quizMode === 'reverse-vocab') {
    buildQuiz();
  } else {
    syncQuizScopeOptions(quizMode);
  }
  if (VocabStore.isFallbackMode()) {
    setPackStatus('Built-in core deck loaded — serve over HTTP to load all modular JSON packs. (HTTP配信で全パックを読み込めます)');
  }
}

// =========================================================================
// INIT
// =========================================================================
loadState();
VocabStore.initFallback();
ensureSelectedKanaVisible();
updateHeaderStats();
renderPackBar();
populateFlashcardCategories();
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
VocabStore.loadInitialPacks();
