#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'data', 'manifest.json');
const KANJIUM_URL = 'https://raw.githubusercontent.com/mifunetoshiro/kanjium/master/data/source_files/raw/accents.txt';
const CACHE_PATH = path.join(os.tmpdir(), 'nihongo-studio-kanjium-accents.txt');
const SMALL_COMBINING_KANA_RE = /^[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]$/;

const KNOWN_OVERRIDES = {
  'おはようございます': 8,
  'こんにちは': 5,
  'こんばんは': 5,
  'ありがとうございます': 2,
  'すみません': 4,
  'おねがいします': 6,
  'お願いします': 6,
  'さようなら': 4,
  'スマホ': 0
};

function printHelp() {
  console.log(`Usage: node scripts/enrich-pitch.js [options] [pack1.json ...]

Auto-fill Standard Tokyo pitch-accent numbers ("pitch") on vocabulary pack JSON files
using Kanjium (accents.txt). If no pack files are passed, all packs listed in
data/manifest.json are processed.

Options:
  --dry-run          Preview changes without writing files
  --force            Re-lookup and update words that already have valid pitch values
  --strict           Exit with code 1 if any word cannot be matched
  --accents <path>   Use a local Kanjium accents.txt file instead of downloading
  --no-cache         Bypass cached accents.txt in OS temp directory and re-download
  -h, --help         Show this help message
`);
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    force: false,
    strict: false,
    noCache: false,
    accentsPath: null,
    help: false,
    files: []
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--force') {
      opts.force = true;
    } else if (arg === '--strict') {
      opts.strict = true;
    } else if (arg === '--no-cache') {
      opts.noCache = true;
    } else if (arg === '--accents') {
      const next = argv[++i];
      if (!next) {
        throw new Error('--accents requires a file path argument');
      }
      opts.accentsPath = next;
    } else if (arg.startsWith('--accents=')) {
      const val = arg.slice('--accents='.length);
      if (!val) {
        throw new Error('--accents requires a file path argument');
      }
      opts.accentsPath = val;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      opts.files.push(arg);
    }
  }
  return opts;
}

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

function kataToHira(str) {
  return String(str || '').replace(/[\u30A1-\u30F6]/g, ch =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

function parseAccentList(rawAccent) {
  const out = [];
  const seen = new Set();
  for (const part of String(rawAccent || '').split(',')) {
    const cleaned = part.replace(/^\([^)]*\)/, '').trim();
    if (!/^\d+$/.test(cleaned)) continue;
    const num = parseInt(cleaned, 10);
    if (!seen.has(num)) {
      seen.add(num);
      out.push(num);
    }
  }
  return out;
}

function downloadViaHttps(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        resolve(downloadViaHttps(nextUrl, redirectsLeft - 1));
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.setEncoding('utf8');
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(chunks.join('')));
    });
    req.on('error', reject);
  });
}

async function fetchAccentsText(opts) {
  if (opts.accentsPath) {
    const resolved = path.resolve(process.cwd(), opts.accentsPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Accents file not found: ${resolved}`);
    }
    return fs.readFileSync(resolved, 'utf8');
  }

  if (!opts.noCache && fs.existsSync(CACHE_PATH)) {
    return fs.readFileSync(CACHE_PATH, 'utf8');
  }

  try {
    let text;
    if (typeof fetch === 'function') {
      const res = await fetch(KANJIUM_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      text = await res.text();
    } else {
      text = await downloadViaHttps(KANJIUM_URL);
    }
    try {
      fs.writeFileSync(CACHE_PATH, text, 'utf8');
    } catch (_) {}
    return text;
  } catch (err) {
    throw new Error(
      `Failed to fetch Kanjium accents.txt (${err.message}). Provide a local copy via --accents /path/to/accents.txt.`
    );
  }
}

function buildKanjiumIndex(rawText) {
  const bySurfaceAndReading = new Map();
  const bySurface = new Map();
  const byReading = new Map();

  for (const line of String(rawText || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split('\t');
    if (parts.length < 3) continue;
    const surface = (parts[0] || '').trim();
    const reading = (parts[1] || '').trim();
    const accents = parseAccentList(parts[2]);
    if (!surface || !accents.length) continue;

    const effectiveReading = reading || surface;
    const rHira = kataToHira(effectiveReading);
    const entry = {
      surface,
      reading: effectiveReading,
      rHira,
      primary: accents[0],
      alts: accents.slice(1)
    };

    const exactKey = `${surface}|${rHira}`;
    if (!bySurfaceAndReading.has(exactKey)) {
      bySurfaceAndReading.set(exactKey, entry);
    }
    if (!bySurface.has(surface)) bySurface.set(surface, []);
    bySurface.get(surface).push(entry);

    if (!byReading.has(rHira)) byReading.set(rHira, []);
    byReading.get(rHira).push(entry);
  }

  return { bySurfaceAndReading, bySurface, byReading };
}

function lookupSegmentPitch(segJp, segReading, index) {
  const jp = String(segJp || '').trim();
  const reading = String(segReading || jp).trim();
  if (!jp || !reading) return null;

  const moraCount = splitMorae(reading).length;
  if (moraCount === 0) return null;

  function accept(pitch, alts, source) {
    if (!Number.isInteger(pitch) || pitch < 0 || pitch > moraCount) return null;
    const validAlts = Array.isArray(alts)
      ? alts.filter(a => Number.isInteger(a) && a !== pitch && a >= 0 && a <= moraCount)
      : [];
    return { pitch, alts: validAlts, source };
  }

  if (Object.prototype.hasOwnProperty.call(KNOWN_OVERRIDES, jp)) {
    return accept(KNOWN_OVERRIDES[jp], [], 'override');
  }
  if (Object.prototype.hasOwnProperty.call(KNOWN_OVERRIDES, reading)) {
    return accept(KNOWN_OVERRIDES[reading], [], 'override');
  }

  const rHira = kataToHira(reading);
  const exact = index.bySurfaceAndReading.get(`${jp}|${rHira}`);
  if (exact) {
    const res = accept(exact.primary, exact.alts, 'kanjium');
    if (res) return res;
  }

  if (jp === reading) {
    const surfHits = index.bySurface.get(jp);
    if (surfHits && surfHits.length) {
      const matching = surfHits.find(h => h.rHira === rHira) || surfHits[0];
      const res = accept(matching.primary, matching.alts, 'kanjium');
      if (res) return res;
    }

    const readHits = index.byReading.get(rHira);
    if (readHits && readHits.length) {
      const exactSurf = readHits.find(h => h.surface === jp);
      if (exactSurf) {
        const res = accept(exactSurf.primary, exactSurf.alts, 'kanjium');
        if (res) return res;
      }
      const firstPrimary = readHits[0].primary;
      if (readHits.every(h => h.primary === firstPrimary)) {
        const res = accept(firstPrimary, readHits[0].alts, 'kanjium');
        if (res) return res;
      }
    }
  }

  if (jp.endsWith('する') && reading.endsWith('する') && jp.length > 2 && reading.length > 2) {
    const stemRes = lookupSegmentPitch(jp.slice(0, -2), reading.slice(0, -2), index);
    if (stemRes) {
      return accept(stemRes.pitch, stemRes.alts, `${stemRes.source}-suru`);
    }
  }

  return null;
}

function lookupWordPitch(word, index) {
  const jp = String(word.jp || '').trim();
  const reading = String(word.reading || jp).trim();
  if (!reading) return null;

  if (reading.includes('/')) {
    const rSegs = reading.split('/').map(s => s.trim());
    const jSegs = jp.includes('/') ? jp.split('/').map(s => s.trim()) : rSegs;
    if (rSegs.length !== jSegs.length || rSegs.some(s => !s) || jSegs.some(s => !s)) {
      return null;
    }
    const hits = [];
    for (let i = 0; i < rSegs.length; i++) {
      const hit = lookupSegmentPitch(jSegs[i], rSegs[i], index);
      if (!hit) return null;
      hits.push(hit);
    }
    return {
      pitch: hits.map(h => h.pitch),
      alts: null,
      source: hits.map(h => h.source).join('+')
    };
  }

  return lookupSegmentPitch(jp, reading, index);
}

function hasValidPitch(word) {
  if (!word || !word.reading) return false;
  if (word.reading.includes('/')) {
    const segs = word.reading.split('/').map(s => s.trim());
    return Array.isArray(word.pitch)
      && word.pitch.length === segs.length
      && segs.every((seg, i) => {
        const m = splitMorae(seg).length;
        const p = word.pitch[i];
        return Number.isInteger(p) && p >= 0 && p <= m;
      });
  }
  const m = splitMorae(word.reading).length;
  return Number.isInteger(word.pitch) && word.pitch >= 0 && word.pitch <= m;
}

function pitchesEqual(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
  }
  return a === b;
}

function formatPitchValue(val) {
  return Array.isArray(val) ? `[${val.join(', ')}]` : String(val);
}

function formatInlineObject(obj) {
  const pairs = Object.entries(obj).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  return `{ ${pairs.join(', ')} }`;
}

function formatWord(word) {
  const orderedKeys = [];
  const rawKeys = Object.keys(word);
  const anchorKey = rawKeys.includes('romaji') ? 'romaji' : (rawKeys.includes('reading') ? 'reading' : null);
  let insertedPitch = false;

  for (const k of rawKeys) {
    if (k === 'pitch') continue;
    orderedKeys.push(k);
    if (k === anchorKey && Object.prototype.hasOwnProperty.call(word, 'pitch')) {
      orderedKeys.push('pitch');
      insertedPitch = true;
    }
  }
  if (!insertedPitch && Object.prototype.hasOwnProperty.call(word, 'pitch')) {
    orderedKeys.push('pitch');
  }

  const lines = ['    {'];
  orderedKeys.forEach((key, idx) => {
    const val = word[key];
    const comma = idx < orderedKeys.length - 1 ? ',' : '';
    if (key === 'examples' && Array.isArray(val)) {
      lines.push(`      "examples": [`);
      val.forEach((ex, exIdx) => {
        const exComma = exIdx < val.length - 1 ? ',' : '';
        lines.push(`        ${formatInlineObject(ex)}${exComma}`);
      });
      lines.push(`      ]${comma}`);
    } else if (Array.isArray(val) && val.every(item => item === null || typeof item !== 'object')) {
      lines.push(`      ${JSON.stringify(key)}: [${val.map(v => JSON.stringify(v)).join(', ')}]${comma}`);
    } else {
      const rendered = JSON.stringify(val, null, 2).replace(/\n/g, '\n      ');
      lines.push(`      ${JSON.stringify(key)}: ${rendered}${comma}`);
    }
  });
  lines.push('    }');
  return lines.join('\n');
}

function formatPackJson(pack) {
  const topKeys = Object.keys(pack);
  const lines = ['{'];
  topKeys.forEach((key, idx) => {
    const val = pack[key];
    const comma = idx < topKeys.length - 1 ? ',' : '';
    if (key === 'words' && Array.isArray(val)) {
      lines.push(`  "words": [`);
      val.forEach((w, wIdx) => {
        const wComma = wIdx < val.length - 1 ? ',' : '';
        lines.push(`${formatWord(w)}${wComma}`);
      });
      lines.push(`  ]${comma}`);
    } else if (key === 'categories' && val && typeof val === 'object' && !Array.isArray(val)) {
      const catEntries = Object.entries(val);
      lines.push(`  "categories": {`);
      catEntries.forEach(([ck, cv], cIdx) => {
        const cComma = cIdx < catEntries.length - 1 ? ',' : '';
        lines.push(`    ${JSON.stringify(ck)}: ${JSON.stringify(cv)}${cComma}`);
      });
      lines.push(`  }${comma}`);
    } else {
      const rendered = JSON.stringify(val, null, 2).replace(/\n/g, '\n  ');
      lines.push(`  ${JSON.stringify(key)}: ${rendered}${comma}`);
    }
  });
  lines.push('}');
  return lines.join('\n') + '\n';
}

function resolveTargetFiles(cliFiles) {
  if (cliFiles.length > 0) {
    return cliFiles.map(f => path.resolve(process.cwd(), f));
  }
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`Manifest not found at ${MANIFEST_PATH}`);
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (!Array.isArray(manifest.packs) || !manifest.packs.length) {
    throw new Error('data/manifest.json contains no packs');
  }
  return manifest.packs.map(p => path.join(ROOT, p.file));
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    return;
  }

  let targetFiles;
  try {
    targetFiles = resolveTargetFiles(opts.files);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  let accentsRaw;
  try {
    accentsRaw = await fetchAccentsText(opts);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  const index = buildKanjiumIndex(accentsRaw);

  let totalFilled = 0;
  let totalUnchanged = 0;
  let totalUnmatched = 0;

  for (const filePath of targetFiles) {
    if (!fs.existsSync(filePath)) {
      console.error(`Error: Pack file not found: ${filePath}`);
      process.exit(1);
    }

    let pack;
    try {
      pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      console.error(`Error: Invalid JSON in ${filePath}: ${err.message}`);
      process.exit(1);
    }

    if (!pack || !Array.isArray(pack.words)) {
      console.error(`Error: Pack file missing "words" array: ${filePath}`);
      process.exit(1);
    }

    const relLabel = path.relative(ROOT, filePath) || filePath;
    let fileChanged = false;
    let fileFilled = 0;
    let fileUnchanged = 0;
    let fileUnmatched = 0;

    for (const word of pack.words) {
      const alreadyValid = hasValidPitch(word);
      if (alreadyValid && !opts.force) {
        fileUnchanged += 1;
        totalUnchanged += 1;
        continue;
      }

      const match = lookupWordPitch(word, index);
      if (!match) {
        fileUnmatched += 1;
        totalUnmatched += 1;
        const moraInfo = String(word.reading || word.jp || '')
          .split('/')
          .map(seg => `${seg.trim()} [0..${splitMorae(seg).length}]`)
          .join(' / ');
        console.warn(`UNMATCHED [${relLabel}] ${word.id || '?'}: ${word.jp} (${moraInfo})`);
        continue;
      }

      const prevPitch = word.pitch;
      if (alreadyValid && pitchesEqual(prevPitch, match.pitch)) {
        fileUnchanged += 1;
        totalUnchanged += 1;
        continue;
      }

      word.pitch = match.pitch;
      fileChanged = true;
      fileFilled += 1;
      totalFilled += 1;

      const altsNote = match.alts && match.alts.length ? ` (alts: ${match.alts.join(', ')})` : '';
      const actionLabel = opts.dryRun ? 'WOULD SET' : (prevPitch !== undefined && prevPitch !== null ? 'UPDATED' : 'FILLED');
      console.log(`${actionLabel} [${relLabel}] ${word.id || '?'}: ${word.jp} (${word.reading}) -> ${formatPitchValue(match.pitch)}${altsNote} [${match.source}]`);
    }

    if (fileChanged && !opts.dryRun) {
      const serialized = formatPackJson(pack);
      JSON.parse(serialized);
      fs.writeFileSync(filePath, serialized, 'utf8');
    }

    console.log(`Pack ${relLabel}: ${fileFilled} filled, ${fileUnchanged} unchanged, ${fileUnmatched} unmatched.`);
  }

  console.log(`Processed ${targetFiles.length} pack(s): ${totalFilled} filled, ${totalUnchanged} unchanged, ${totalUnmatched} unmatched.`);

  if (opts.strict && totalUnmatched > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
