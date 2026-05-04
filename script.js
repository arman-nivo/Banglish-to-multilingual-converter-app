
// ============================================================
// BANGLISH → BANGLA  —  Phoneme-Aware Engine v2
// ============================================================
// Strategy: tokenise the input into a flat list of typed tokens
// (VOWEL | CONSONANT | OTHER), then render them left-to-right
// applying matra rules correctly.
//
// Rules:
//  • VOWEL at word-start (or after another VOWEL)  → full vowel letter
//  • VOWEL right after a CONSONANT token           → matra (diacritic)
//    except 'o' after consonant = inherent vowel   → no mark needed BUT
//    we treat 'a' / 'o' after consonant as adding 'া' / 'ো' explicitly
//    so the user gets visible feedback
//  • CONSONANT after a CONSONANT with NO vowel between → hasanta (্) join
//  • Word-final consonant with no trailing vowel   → kept with inherent 'a'
//    (standard Bangla rendering) — we add nothing; the font handles it

// --- Token tables (longest key first within each group) ---

// 4-char combos
const T4 = [['kkh','ক্ষ'],['ggy','জ্ঞ'],['tth','ঠ'],['ddh','ঢ']];
// 3-char combos
const T3 = [['chh','ছ'],['rng','রং']];
// 2-char combos
const T2C = [ // consonant digraphs
  ['kh','খ'],['gh','ঘ'],['ng','ং'],['ch','চ'],['jh','ঝ'],
  ['ny','ঞ'],['tt','ট'],['dd','ড'],['nn','ণ'],['th','থ'],
  ['dh','ধ'],['ph','ফ'],['bh','ভ'],['sh','শ'],['ss','ষ'],
  ['rr','ড়'],['zh','ড়'],['ww','ঢ়'],['Ng','ঙ'],
];
const T2V = [ // vowel digraphs
  ['aa','আ','া'],['ii','ঈ','ী'],['uu','ঊ','ূ'],
  ['ee','এ','ে'],['oo','ও','ো'],
  ['oi','ঐ','ৈ'],['ou','ঔ','ৌ'],
  ['ai','ঐ','ৈ'],['au','ঔ','ৌ'],
  ['ey','এ','ে'],
];
// 1-char consonants
const T1C = [
  ['k','ক'],['g','গ'],['c','ক'],['j','জ'],
  ['t','ত'],['d','দ'],['n','ন'],['p','প'],
  ['b','ব'],['m','ম'],['y','য'],['r','র'],
  ['l','ল'],['s','স'],['h','হ'],['f','ফ'],
  ['v','ভ'],['w','ও'],['z','য'],['q','ক'],
  ['x','ক্স'],
];
// 1-char vowels: [latin, full-letter, matra]
const T1V = [
  ['a','আ','া'],
  ['i','ই','ি'],
  ['u','উ','ু'],
  ['e','এ','ে'],
  ['o','ও','ো'],
];

// ---- Tokeniser ----
// Returns array of {type:'C'|'V'|'O', full, matra, raw}
function tokenise(word) {
  const tokens = [];
  let i = 0;
  const w = word; // already lowercased

  while (i < w.length) {
    let hit = false;

    // 4-char
    if (i + 3 < w.length) {
      const s = w.slice(i, i+4);
      const f = T4.find(([k]) => k === s);
      if (f) { tokens.push({type:'C', full:f[1], matra:null, raw:s}); i+=4; hit=true; }
    }
    if (hit) continue;

    // 3-char
    if (i + 2 < w.length) {
      const s = w.slice(i, i+3);
      const f = T3.find(([k]) => k === s);
      if (f) { tokens.push({type:'C', full:f[1], matra:null, raw:s}); i+=3; hit=true; }
    }
    if (hit) continue;

    // 2-char vowels
    if (i + 1 < w.length) {
      const s = w.slice(i, i+2);
      const fv = T2V.find(([k]) => k === s);
      if (fv) { tokens.push({type:'V', full:fv[1], matra:fv[2], raw:s}); i+=2; hit=true; }
    }
    if (hit) continue;

    // 2-char consonants
    if (i + 1 < w.length) {
      const s = w.slice(i, i+2);
      const fc = T2C.find(([k]) => k === s);
      if (fc) { tokens.push({type:'C', full:fc[1], matra:null, raw:s}); i+=2; hit=true; }
    }
    if (hit) continue;

    // 1-char vowels
    const cv = T1V.find(([k]) => k === w[i]);
    if (cv) { tokens.push({type:'V', full:cv[1], matra:cv[2], raw:w[i]}); i++; continue; }

    // 1-char consonants
    const cc = T1C.find(([k]) => k === w[i]);
    if (cc) { tokens.push({type:'C', full:cc[1], matra:null, raw:w[i]}); i++; continue; }

    // Pass-through (digits, punctuation, etc.)
    tokens.push({type:'O', full:w[i], matra:null, raw:w[i]}); i++;
  }
  return tokens;
}

// ---- Renderer ----
function renderTokens(tokens) {
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const prev = tokens[i-1];

    if (tok.type === 'O') {
      out += tok.full;
      continue;
    }

    if (tok.type === 'V') {
      if (prev && prev.type === 'C') {
        out += tok.matra;
      } else {
        out += tok.full;
      }
      continue;
    }

    if (tok.type === 'C') {
      if (prev && prev.type === 'C') {
        out += '্' + tok.full;
      } else {
        out += tok.full;
      }
      continue;
    }
  }
  return out;
}

function banglishToBangla(input) {
  if (!input.trim()) return '';
  return input.trim().toLowerCase()
    .split(/\s+/)
    .map(w => renderTokens(tokenise(w)))
    .join(' ');
}

// ============================================================
// BANGLISH → ENGLISH
// Capitalise each word sensibly
function banglishToEnglish(input) {
  if (!input.trim()) return '';

  const lower = input.trim().toLowerCase();

  // Sentence-level rules (highest priority)
  const sentenceRules = [
    { pattern: /^ami tomake valobashi$/, result: "I love you" },
    { pattern: /^ami tomake bhalobashi$/, result: "I love you" },
    { pattern: /^amar nam (.+)$/, result: "My name is $1" },
  ];

  for (const rule of sentenceRules) {
    const match = lower.match(rule.pattern);
    if (match) {
      if (match[1]) {
        return rule.result.replace("$1",
          match[1].charAt(0).toUpperCase() + match[1].slice(1)
        );
      }
      return rule.result;
    }
  }

  // Word-level dictionary fallback
  const dictionary = {
    ami: "I",
    tumi: "you",
    tomake: "you",
    valobashi: "love",
    bhalobashi: "love",
    nam: "name",
    amar: "my",
  };

  const words = lower.split(/\s+/);

  let translated = words.map(w => dictionary[w] || w);

  // Simple grammar fix
  if (translated.includes("I") && translated.includes("love") && translated.includes("you")) {
    return "I love you";
  }

  return translated
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
// ============================================================
// BANGLISH → ARABIC SCRIPT  (phoneme mapping)
// ============================================================
// Ordered longest-first
const AR4 = [['kkh','کش'],['ggy','گی']];
const AR3 = [['chh','چھ'],['tth','ٹھ'],['ddh','ڈھ'],['ing','انگ']];
const AR2 = [
  ['kh','خ'],['gh','غ'],['ng','نگ'],['ch','چ'],['sh','ش'],
  ['th','ث'],['dh','ذ'],['ph','ف'],['bh','بھ'],['jh','جھ'],
  ['rr','ڑ'],['tt','ٹ'],['dd','ڈ'],['nn','ن'],['ss','ص'],
  ['aa','آ'],['ii','ای'],['uu','او'],['ee','ای'],['oo','او'],
  ['ai','ای'],['au','او'],['oi','ای'],['ou','او'],
];
const AR1 = [
  ['a','ا'],['b','ب'],['c','ک'],['d','د'],['e','ے'],
  ['f','ف'],['g','گ'],['h','ہ'],['i','ی'],['j','ج'],
  ['k','ک'],['l','ل'],['m','م'],['n','ن'],['o','و'],
  ['p','پ'],['q','ق'],['r','ر'],['s','س'],['t','ت'],
  ['u','و'],['v','و'],['w','و'],['x','کس'],['y','ی'],['z','ز'],
];

function banglishToArabic(input) {
  if (!input.trim()) return '';
  return input.toLowerCase().trim().split(/\s+/).map(word => {
    let out = '', i = 0;
    while (i < word.length) {
      let hit = false;
      for (const [tbl, len] of [[AR4,4],[AR3,3],[AR2,2]]) {
        if (i + len - 1 < word.length) {
          const s = word.slice(i, i+len);
          const f = tbl.find(([k]) => k === s);
          if (f) { out += f[1]; i += len; hit = true; break; }
        }
      }
      if (hit) continue;
      const f1 = AR1.find(([k]) => k === word[i]);
      out += f1 ? f1[1] : word[i];
      i++;
    }
    return out;
  }).join(' ');
}

// ============================================================
// NUMBER → THREE SCRIPTS
// ============================================================
const bnDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
const arDigits = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];

function toScript(numStr, map) {
  return numStr.split('').map(c => { const d = parseInt(c); return isNaN(d) ? c : map[d]; }).join('');
}

function convertNumber(val) {
  const str = String(val);
  return { bn: toScript(str, bnDigits), en: str, ar: toScript(str, arDigits) };
}

// ============================================================
// UI
// ============================================================
const banglishInput   = document.getElementById('banglishInput');
const numberInput     = document.getElementById('numberInput');
const banglishResults = document.getElementById('banglishResults');
const numberResults   = document.getElementById('numberResults');

function setResult(id, content) {
  document.getElementById(id).innerHTML = content || '<span class="placeholder-text">—</span>';
}

function updateBanglish() {
  const val = banglishInput.value;
  if (!val.trim()) {
    banglishResults.classList.remove('visible');
    setResult('bnText', '<span class="placeholder-text">Bengali script will appear here</span>');
    setResult('enText', '<span class="placeholder-text">English text will appear here</span>');
    setResult('arText', '<span class="placeholder-text">Arabic transliteration here</span>');
    return;
  }
  banglishResults.classList.add('visible');
  setResult('bnText', banglishToBangla(val)  || '—');
  setResult('enText', banglishToEnglish(val) || '—');
  setResult('arText', banglishToArabic(val)  || '—');
}

function updateNumber() {
  const val = numberInput.value;
  if (val === '' || isNaN(Number(val))) {
    numberResults.classList.remove('visible');
    setResult('bnNum', '<span class="placeholder-text">Bengali numerals</span>');
    setResult('enNum', '<span class="placeholder-text">English numerals</span>');
    setResult('arNum', '<span class="placeholder-text">Arabic-Indic numerals</span>');
    return;
  }
  numberResults.classList.add('visible');
  const nums = convertNumber(val);
  setResult('bnNum', nums.bn);
  setResult('enNum', nums.en);
  setResult('arNum', nums.ar);
}

banglishInput.addEventListener('input', updateBanglish);
numberInput.addEventListener('input', updateNumber);

// Seed with the corrected example
banglishInput.value = 'amar nam arman';
updateBanglish();
numberInput.value = '2024';
updateNumber();
