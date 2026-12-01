'use strict';

// This list is specialized for TC39. It may not make sense for your application.
const REPLACEMENTS = [
  [/([ \t]*)(?:\b(?:uh|um)\b,?[ \t]*)+(\S)?/gi, (match, spaceBefore, nextChar, offset, str) => {
    if (nextChar == null) {
      // end of segment: keep the space so the next segment joins up correctly
      // before a newline: drop it so we don't leave trailing whitespace
      return offset + match.length === str.length ? spaceBefore : '';
    }
    if (/[.,?!;:]/.test(nextChar)) {
      return nextChar;
    }
    // capitalized filler means it started a sentence
    return spaceBefore + (match.trimStart()[0] === 'U' ? nextChar.toUpperCase() : nextChar);
  }],
  [/\bsho(?:e|ot?)\b/gi, 'Shu'],
  [/\bWadwick\b/gi, 'WHATWG'],
  [/\bIntel\b/gi, 'Intl'],
  [/\bbig int\b/gi, 'BigInt'],
  [/\btemporal\b/gi, 'Temporal'],
  [/\bsymbol(s)?\b/gi, 'Symbol$1'],
  [/\bpromise(s)?\b/gi, 'Promise$1'],
  [/\bproxy\b/gi, 'Proxy'],
  [/\bplain ?time\b/gi, 'PlainTime'],
  [/\bplain ?date\b/gi, 'PlainDate'],
  [/\btest262\b/gi, 'Test262'],
  [/\bagalya\b/gi, 'Igalia'],
  [/\bregalia\b/gi, 'Igalia'],
  [/\bgalia\b/gi, 'Igalia'],
  [/\begalia\b/gi, 'Igalia'],
  [/\bNan\b/gi, 'NaN'],
  [/\bFukara\b/gi, 'Ficarra'],
  [/\bPekara\b/gi, 'Ficarra'],
  [/\bMiner\b/gi, 'Minor'],
  [/\bValdemar\b/gi, 'Waldemar'],
  [/\bSemina\b/gi, 'Samina'],
  [/\bANBA\b/gi, 'Anba'],
  [/\bUPCERT\b/gi, 'Upsert'],
  [/\bNicola\b/gi, 'NRO'],
  [/\bNikola\b/gi, 'NRO'],
  [/\bMikkel\b/gi, 'Mikhail'],
  [/\bDom\b/gi, 'DOM'],
  [/\bDOM exception\b/gi, 'DOMException'],
  [/\bBuxton\b/gi, 'Buckton'],
  [/\btwo-string\b/gi, 'toString'],
  [/\bsealed yard\b/gi, 'CLDR'],
  [/\bemily\b/gi, 'EAO'],
  [/\boliviay\b/gi, 'OFR'],
  [/\bolivia\b/gi, 'OFR'],
  [/\bshared array buffer(s?)\b/gi, 'SharedArrayBuffer$1'],
  [/\barray buffer(s?)\b/gi, 'ArrayBuffer$1'],
  [/\btyped array(s?)\b/gi, 'TypedArray$1'],
  [/\bdata view(s?)\b/gi, 'DataView$1'],
  [/\babort controller(s?)\b/gi, 'AbortController$1'],
  [/\babort signal(s?)\b/gi, 'AbortSignal$1'],
  [/\bweak map(s?)\b/gi, 'WeakMap$1'],
  [/\bflat map\b/gi, 'flatMap'],
  [/\bShenzong\b/gi, 'CZW'],
  [/\bCheng Song\b/gi, 'CZW'],
  [/\bZhengzheng\b/gi, 'CZW'],
  [/\bwanna\b/gi, 'want to'],
  [/\bgonna\b/gi, 'going to'],
  [/\bkinda\b/gi, 'kind of'],
  [/\bSPIES\b/gi, 'spies'],
  [/\bSPIE\b/gi, 'spy'],
  [/\bcue\b/gi, 'queue'],
  [/\bdaytime\b/gi, 'datetime'],
  [/\brange error\b/gi, 'RangeError'],
  [/\btype error\b/gi, 'TypeError'],
  [/\bsyntax error\b/gi, 'SyntaxError'],
  [/\bmessage format\b/gi, 'MessageFormat'],
  [/\bvenable\b/gi, 'thenable'],
  [/\bmodible\b/gi, 'Moddable'],
  [/\bmodibles\b/gi, 'Moddable\'s'],
  [/, you know(,|\b)/gi, ','],
  [/, like,/gi, ','],
  [/\b(and|but|the|in|a|if|of|their|my|this|is|are|how|or|I|I'll|I'm|we|we're|on|what|it|it's|to|just|some)(?:, | ?— ?)\1(?:(?:, | ?— ?)\1)*\b/gi, '$1'],
  // repeats around a dash are restarts, so collapse any short phrase
  [/\b((?:[\w']+ ){0,2}[\w']+) ?— ?\1(?: ?— ?\1)*\b/gi, '$1'],
];

// turn a string replacement (with $1 etc) into a function which capitalizes the result
// if the match was capitalized because it started a sentence
function keepSentenceCase(template) {
  return (match, ...args) => {
    // args is: ...groups, offset, string, [namedGroups]
    let offsetIdx = args.findIndex(a => typeof a === 'number');
    let groups = args.slice(0, offsetIdx);
    let offset = args[offsetIdx];
    let str = args[offsetIdx + 1];
    let out = template.replace(/\$(\d)/g, (_, n) => groups[n - 1] ?? '');
    let titleCase = /^[A-Z](?![A-Z])/.test(match);
    let sentenceStart = /(?:^\s*|[.?!]\s+)$/.test(str.slice(0, offset));
    if (titleCase && sentenceStart && /^[a-z]/.test(out)) {
      out = out[0].toUpperCase() + out.slice(1);
    }
    return out;
  };
}

// used to track whether we need to capitalize the next segment
let endsWithFiller = false;

let endsWithSpace = false;
function makeReplacements(text) {
  if (endsWithSpace && text[0] === ' ') {
    text = text.slice(1);
  }

  if (endsWithFiller) {
    let idx = 0;
    if (text[0] === ' ') {
      idx = 1;
    }
    if (/[a-z]/.test(text[idx] ?? '')) {
      text = ((idx === 1) ? ' ' : '') + text[idx].toUpperCase() + text.slice(idx + 1);
    }
  }
  endsWithFiller = /\bU[mh], ?$/.test(text);

  for (let [pattern, replacement] of REPLACEMENTS) {
    if (typeof replacement === 'string') {
      replacement = keepSentenceCase(replacement);
    }
    text = text.replaceAll(pattern, replacement);
  }

  endsWithSpace = text.endsWith(' ');
  return text;
}

// this is not a no-op: this file is going to be 'eval'd
makeReplacements;
