'use strict';

// This list is specialized for TC39. It may not make sense for your application.
const REPLACEMENTS = [
  // these can end a clause, but not if they're followed by another comma or a dash or filler ("is, is, uh, sort of")
  // this needs to come before filler removal
  [/(?<!\b(?:is|it|this), )\b(is|it|this)(?:, \1)+(?!, \1\b)(?=,| ?—| (?:uh|um)\b)/gi, '$1'],
  // "is, is" is real when the first one ends a clause which is the subject ("what it is, is", "all it is, is"),
  // or when the second one starts a question ("the question is, is there")
  [new RegExp(
    // a wh-word earlier in the clause: "what it is, is", "where it already is, is"
    /(?<!\b(?:what|where|how|who|whom|why|when|whatever|wherever|however|whoever|whichever)\b[^,.?!;—]*)/.source +
    // a pronoun subject after a non-conjunction word: "all it is, is", "the way it is, is", "I think it is, is that ok?"
    /(?<!\b(?!(?:and|but|so|or|because|if|when|then|well|yeah|okay|now|also|oh|yes|no)\b)[\w']+ (?:it|he|she|this|that) (?:(?:already|really|still|just|actually|currently|always|also|not|[\w']+ly) )?)/.source +
    /(?<!\bis, )\b(is)(?:, is\b)+/.source +
    // the second one starts a question: "the question is, is there"
    // (the next word has to be visible, since a segment can end right after "is, is")
    /(?= \S)(?! (?:there|it|everyone|everybody|anyone|anybody|someone|somebody)(?![\w'’]))/.source,
    'gi'), '$1'],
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
  [/\bWhatwig\b/gi, 'WHATWG'],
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
  [/\bVoldemort\b/gi, 'Waldemar'],
  [/\bSemina\b/gi, 'Samina'],
  [/\bANBA\b/gi, 'Anba'],
  [/\bUPCERT\b/gi, 'Upsert'],
  [/\bNicola\b/gi, 'NRO'],
  [/\bNikola\b/gi, 'NRO'],
  [/\bMikkel\b/gi, 'Mikhail'],
  [/\bDom\b/gi, 'DOM'],
  [/\bDOM exception\b/gi, 'DOMException'],
  [/\bevent target\b/gi, 'EventTarget'],
  [/\bBuxton\b/gi, 'Buckton'],
  [/\btwo-string\b/gi, 'toString'],
  [/\bmax safe integer\b/gi, 'MAX_SAFE_INTEGER'],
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
  [/\bfootcun\b/gi, 'footgun'],
  [/\bdaytime\b/gi, 'datetime'],
  [/\bsub-string\b/gi, 'substring'],
  [/\bsubster\b/gi, 'substr'],
  [/\brange error\b/gi, 'RangeError'],
  [/\btype error\b/gi, 'TypeError'],
  [/\bsyntax error\b/gi, 'SyntaxError'],
  [/\bmessage format\b/gi, 'MessageFormat'],
  [/\bvenable\b/gi, 'thenable'],
  [/\bmodible\b/gi, 'Moddable'],
  [/\bmodibles\b/gi, 'Moddable\'s'],
  [/, you know(,|\b)/gi, ','],
  [/, like,/gi, ','],
  // a repeat with a comma might be real ("what it is, is"), so only collapse words which rarely end a clause
  [/\b(and|but|the|in|a|if|of|their|my|are|how|or|I|I'll|I'm|we|we're|we've|we'll|they|they're|on|what|it's|that's|to|just|some|with|for|at|when|where|which|should|would|not|even)(?:, \1)+\b/gi, '$1'],
  // these can end a clause, but not if they're at the start of one ("and it, it worked", but not "if you need it, it is there")
  [/(?<=(?:^|[.?!,—]|\b(?:and|but|so|or|because|if|when|then|that|the|well|yeah|okay|now|also))\s*)\b(it|this)(?:, \1)+\b/gi, '$1'],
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

// the end of the previous output
let context = '';
const CONTEXT_LENGTH = 300;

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

  // segments can start mid-sentence, so run the rules over the end of the previous output as well,
  // so lookbehinds can see it, but only replace matches which start in the new text
  let start = context.length;
  let full = context + text;
  for (let [pattern, replacement] of REPLACEMENTS) {
    if (typeof replacement === 'string') {
      replacement = keepSentenceCase(replacement);
    }
    let onlyNew = (match, ...args) => {
      let offset = args.find(a => typeof a === 'number');
      if (offset >= start) {
        return replacement(match, ...args);
      }
      // already-written text can't change, but allow matches which only reach back over whitespace, keeping it
      let overlap = full.slice(offset, start);
      let out = replacement(match, ...args);
      if (/^\s*$/.test(overlap)) {
        return out.startsWith(overlap) ? out : overlap + out;
      }
      // a stutter split across segments ("I think that, " + "that really"):
      // if the new part is just more copies of what the rule keeps, drop them
      let newPart = match.slice(overlap.length);
      // only if a word follows: "with, " + "with. Next" would leave "with, . Next", which is worse than leaving it,
      // and "I, " + "I'm" would leave "'m"
      let followedByWord = /^ +\w/.test(full.slice(offset + match.length));
      if (/\w/.test(out) && /\w/.test(newPart) && followedByWord && overlap.toLowerCase().startsWith(out.toLowerCase())) {
        let copy = new RegExp(`(?<![\\w'])${RegExp.escape(out)}(?![\\w'])`, 'gi');
        if (/^[\s,—]*$/.test(newPart.replace(copy, ''))) {
          return overlap;
        }
      }
      return match;
    };
    // repeat until stable, since a replacement can create a new match (e.g. "The—the blue—the blue")
    let prev;
    do {
      prev = full;
      full = full.replaceAll(pattern, onlyNew);
    } while (full !== prev);
  }
  text = full.slice(start);
  // dropping a cross-segment stutter leaves a leading space
  if (/\s$/.test(context) && text[0] === ' ') {
    text = text.slice(1);
  }
  full = context + text;
  context = full.slice(-CONTEXT_LENGTH);

  endsWithSpace = text.endsWith(' ');
  return text;
}

// this is not a no-op: this file is going to be 'eval'd
makeReplacements;
