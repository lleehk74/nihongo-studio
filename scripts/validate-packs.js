#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'data', 'manifest.json');
const KANJI_RE = /[\u4E00-\u9FFF\u3400-\u4DBF\u3005]/;
const SMALL_COMBINING_KANA_RE = /^[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]$/;

function splitMorae(str) {
  const morae = [];
  for (const ch of Array.from(String(str || '').trim())) {
    if (SMALL_COMBINING_KANA_RE.test(ch) && morae.length > 0) {
      morae[morae.length - 1] += ch;
    } else {
      morae.push(ch);
    }
  }
  return morae;
}

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
}

function readJson(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

function main() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    fail(`Missing manifest at ${MANIFEST_PATH}`);
    return;
  }

  let manifest;
  try {
    manifest = readJson(MANIFEST_PATH);
  } catch (err) {
    fail(`Invalid JSON in data/manifest.json: ${err.message}`);
    return;
  }

  if (!Array.isArray(manifest.packs) || manifest.packs.length === 0) {
    fail('manifest.packs must be a non-empty array');
    return;
  }

  const seenPackIds = new Set();
  const seenWordIds = new Set();
  let totalWords = 0;
  let totalPitchWords = 0;
  let totalSentences = 0;

  for (const entry of manifest.packs) {
    if (!entry.id || typeof entry.id !== 'string') {
      fail('Manifest pack entry missing string id');
      continue;
    }
    if (seenPackIds.has(entry.id)) {
      fail(`Duplicate pack id in manifest: ${entry.id}`);
      continue;
    }
    seenPackIds.add(entry.id);

    if (!entry.file || typeof entry.file !== 'string') {
      fail(`Manifest entry "${entry.id}" missing file path`);
      continue;
    }

    const packPath = path.join(ROOT, entry.file);
    if (!fs.existsSync(packPath)) {
      fail(`Pack file missing for "${entry.id}": ${entry.file}`);
      continue;
    }

    let pack;
    try {
      pack = readJson(packPath);
    } catch (err) {
      fail(`Invalid JSON in ${entry.file}: ${err.message}`);
      continue;
    }

    if (pack.id !== entry.id) {
      fail(`Pack id mismatch in ${entry.file}: expected "${entry.id}", got "${pack.id}"`);
    }
    for (const field of ['id', 'title', 'titleJa', 'level']) {
      if (!pack[field] || typeof pack[field] !== 'string') {
        fail(`Pack "${entry.id}" missing non-empty string field "${field}"`);
      }
    }
    if (!pack.categories || typeof pack.categories !== 'object' || Array.isArray(pack.categories) || Object.keys(pack.categories).length === 0) {
      fail(`Pack "${entry.id}" must have a non-empty categories map`);
    }
    if (!Array.isArray(pack.words) || pack.words.length === 0) {
      fail(`Pack "${entry.id}" must have a non-empty words array`);
      continue;
    }
    if (entry.count !== pack.words.length) {
      fail(`Manifest count mismatch for "${entry.id}": manifest=${entry.count}, actual=${pack.words.length}`);
    }

    const legacyIdsSeen = new Set();

    for (const word of pack.words) {
      if (!word.id || typeof word.id !== 'string') {
        fail(`Word missing string id in pack "${entry.id}"`);
        continue;
      }
      if (seenWordIds.has(word.id)) {
        fail(`Duplicate word id "${word.id}" across packs`);
      }
      seenWordIds.add(word.id);

      if (entry.id === 'n5-core') {
        legacyIdsSeen.add(word.id);
      }

      if (!word.cat || !pack.categories[word.cat]) {
        fail(`Word "${word.id}" in "${entry.id}" has invalid cat "${word.cat}"`);
      }

      for (const field of ['jp', 'reading', 'romaji', 'en']) {
        if (!word[field] || typeof word[field] !== 'string' || !word[field].trim()) {
          fail(`Word "${word.id}" in "${entry.id}" missing "${field}"`);
        }
      }

      if (word.reading && KANJI_RE.test(word.reading)) {
        fail(`Word "${word.id}" reading contains kanji: "${word.reading}"`);
      }

      if (word.reading) {
        if (word.reading.includes('/')) {
          const segments = word.reading.split('/').map(s => s.trim());
          if (!Array.isArray(word.pitch) || word.pitch.length !== segments.length) {
            fail(`Word "${word.id}" in "${entry.id}" must have pitch array of length ${segments.length}`);
          } else {
            let validSegs = true;
            segments.forEach((seg, sIdx) => {
              const moraCount = splitMorae(seg).length;
              const p = word.pitch[sIdx];
              if (!Number.isInteger(p) || p < 0 || p > moraCount) {
                fail(`Word "${word.id}" pitch[${sIdx}] (${p}) out of range [0, ${moraCount}] for "${seg}"`);
                validSegs = false;
              }
            });
            if (validSegs) totalPitchWords += 1;
          }
        } else {
          const moraCount = splitMorae(word.reading).length;
          if (!Number.isInteger(word.pitch) || word.pitch < 0 || word.pitch > moraCount) {
            fail(`Word "${word.id}" pitch (${word.pitch}) out of range [0, ${moraCount}] for "${word.reading}"`);
          } else {
            totalPitchWords += 1;
          }
        }
      }

      if (!Array.isArray(word.examples) || word.examples.length < 2) {
        fail(`Word "${word.id}" in "${entry.id}" must have at least 2 examples`);
        continue;
      }

      word.examples.forEach((ex, idx) => {
        for (const field of ['jp', 'reading', 'romaji', 'en']) {
          if (!ex[field] || typeof ex[field] !== 'string' || !ex[field].trim()) {
            fail(`Word "${word.id}" example[${idx}] missing "${field}"`);
          }
        }
        if (ex.reading && KANJI_RE.test(ex.reading)) {
          fail(`Word "${word.id}" example[${idx}] reading contains kanji: "${ex.reading}"`);
        }
        totalSentences += 1;
      });

      totalWords += 1;
    }

    if (entry.id === 'n5-core') {
      for (let i = 1; i <= 32; i++) {
        const expected = `v${i}`;
        if (!legacyIdsSeen.has(expected)) {
          fail(`n5-core.json missing legacy id "${expected}"`);
        }
      }
    }
  }

  if (process.exitCode === 1) {
    console.error('Pack validation failed.');
    process.exit(1);
  }

  console.log(`Validated ${manifest.packs.length} packs, ${totalWords} words (${totalPitchWords} with pitch accent), and ${totalSentences} example sentences.`);
}

main();
