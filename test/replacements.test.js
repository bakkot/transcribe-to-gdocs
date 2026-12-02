import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../replacements.js', import.meta.url), 'utf8');

// replacements.js keeps state between segments, so each test gets a fresh copy
function fresh() {
  return (0, eval)(src);
}

// run one string through a fresh instance
function fix(text) {
  return fresh()(text);
}

// run a sequence of segments through a single instance, as run.ts does
function fixSegments(segments) {
  let f = fresh();
  return segments.map(f);
}

test('loads as a function', () => {
  assert.equal(typeof fresh(), 'function');
});

test('filler words', () => {
  assert.equal(fix(' uh, a bunch of them.'), ' a bunch of them.');
  assert.equal(fix('is um, for somebody'), 'is for somebody');
  assert.equal(fix('is, uh, sort of'), 'is, sort of');
  assert.equal(fix('so uh um, uh the thing'), 'so the thing');
  // capitalized filler means it started a sentence, so capitalize what follows
  assert.equal(fix('you are. Uh, and leading us.'), 'you are. And leading us.');
  assert.equal(fix('Um, uh, so'), 'So');
  assert.equal(fix('said um. Next'), 'said. Next');
  assert.equal(fix('said, um,\n\nSo next'), 'said,\n\nSo next');
  assert.equal(fix('I\'ve—uh, been'), 'I\'ve—been');
  // only whole words
  assert.equal(fix('an umbrella and a hum'), 'an umbrella and a hum');
});

test('filler at end of segment capitalizes the next segment', () => {
  assert.deepEqual(
    fixSegments(['opinionated people. Um,', ' you\'ve done', ' this']),
    ['opinionated people. ', 'You\'ve done', ' this'],
  );
  assert.deepEqual(
    fixSegments([' Um,', ' so one of the things']),
    [' ', 'So one of the things'],
  );
  // lowercase filler doesn't trigger capitalization
  assert.deepEqual(
    fixSegments(['and um,', ' so']),
    ['and ', 'so'],
  );
});

test('leading space is dropped when previous segment ended with a space', () => {
  assert.deepEqual(fixSegments(['one ', ' two', ' three']), ['one ', 'two', ' three']);
});

test('you know / like', () => {
  assert.equal(fix('So, you know, I think'), 'So, I think');
  assert.equal(fix('and, you know, important'), 'and, important');
  assert.equal(fix('it was, like, fine'), 'it was, fine');
  // "like" without a following comma is probably a real word
  assert.equal(fix('some features, like Temporal'), 'some features, like Temporal');
  // only after a comma
  assert.equal(fix('I like it and you know it'), 'I like it and you know it');
});

test('stutters', () => {
  assert.equal(fix('echoing what, what he just said'), 'echoing what he just said');
  assert.equal(fix('important in, in, in imposing'), 'important in imposing');
  assert.equal(fix('ability to, to set'), 'ability to set');
  assert.equal(fix('would, would, would, would get'), 'would get');
  assert.equal(fix('They\'re, they\'re there forever'), 'They\'re there forever');
  assert.equal(fix('I, I think'), 'I think');
  assert.equal(fix('I\'m, I\'m sure'), 'I\'m sure');
  assert.equal(fix('some, some of'), 'some of');
  // keeps the case of the first occurrence
  assert.equal(fix('And, and so'), 'And so');
  assert.equal(fix('And, AND so'), 'And so');
});

test('stutters with em dashes', () => {
  assert.equal(fix('it— it is'), 'it is');
  assert.equal(fix('I — I think'), 'I think');
  assert.equal(fix('I— I— I think'), 'I think');
  assert.equal(fix('I, I— I think'), 'I think');
  assert.equal(fix('and, and— and so'), 'and so');
  assert.equal(fix('the—the first'), 'the first');
  assert.equal(fix('a—a large API'), 'a large API');
});

test('dash stutters collapse any short repeated phrase', () => {
  assert.equal(fix('that—that one'), 'that one');
  assert.equal(fix('it\'s a—it\'s a fairly large'), 'it\'s a fairly large');
  assert.equal(fix('The—the blue—the blue has'), 'The blue has');
  assert.equal(fix('in the—in apparently'), 'in the—in apparently');
  assert.equal(fix('I\'m doing—I\'m a delegate'), 'I\'m doing—I\'m a delegate');
});

test('stutters only collapse identical whole words', () => {
  assert.equal(fix('I— in'), 'I— in');
  assert.equal(fix('a apple'), 'a apple');
  assert.equal(fix('the, then'), 'the, then');
  assert.equal(fix('we, wee'), 'we, wee');
});

test('comma repeats which may be real speech are left alone', () => {
  // words which can end a clause
  assert.equal(fix('where it already is, is not negligible'), 'where it already is, is not negligible');
  assert.equal(fix('if you need it, it is there'), 'if you need it, it is there');
  assert.equal(fix('when we do that, that list gets stale'), 'when we do that, that list gets stale');
  assert.equal(fix('I think so, so we'), 'I think so, so we');
  assert.equal(fix('a concern about this, this is'), 'a concern about this, this is');
  assert.equal(fix('I like it, it\'s great'), 'I like it, it\'s great');
  // emphasis
  assert.equal(fix('very, very'), 'very, very');
});

test('comma repeats into a contraction', () => {
  assert.equal(fix('I, I\'m happy'), 'I\'m happy');
  assert.equal(fix('if we, we\'re done'), 'if we\'re done');
  assert.equal(fix('if we, we’re done'), 'if we’re done');
});

test('is/it/this repeats followed by a comma or dash', () => {
  assert.equal(fix('is, is, uh, sort of'), 'is, sort of');
  assert.equal(fix('the problem is, is, that'), 'the problem is, that');
  assert.equal(fix('the problem is, is— that'), 'the problem is— that');
  assert.equal(fix('need it, it, it, would'), 'need it, would');
  assert.equal(fix('about this, this, I mean'), 'about this, I mean');
  assert.equal(fix('as chair is, is, is um, really'), 'as chair is really');
  // the whole run has to be followed by the comma
  assert.equal(fix('where it already is, is, is not'), 'where it already is, is, is not');
});

test('it/this repeats at the start of a clause', () => {
  assert.equal(fix('It, it sounds like'), 'It sounds like');
  assert.equal(fix('And it, it worked.'), 'And it worked.');
  assert.equal(fix('So this, this came up'), 'So this came up');
  assert.equal(fix('a blob of code, it, it certainly'), 'a blob of code, it certainly');
  assert.equal(fix('because it, it, it tries'), 'because it tries');
  assert.equal(fix('ok. This, this is a contract'), 'ok. This is a contract');
  assert.equal(fix('lists— it, it does'), 'lists— it does');
  assert.equal(fix('And so it, it\'s got'), 'And so it\'s got');
  assert.equal(fix('and the this, this pattern'), 'and the this pattern');
});

test('dash repeats are restarts, so contractions are fine', () => {
  assert.equal(fix('I— I\'m not'), 'I\'m not');
  assert.equal(fix('that we— that we\'ve added'), 'that we\'ve added');
});

test('vocabulary', () => {
  assert.equal(fix('the big int proposal'), 'the BigInt proposal');
  assert.equal(fix('a shared array buffer and two array buffers'), 'a SharedArrayBuffer and two ArrayBuffers');
  assert.equal(fix('throws a type error'), 'throws a TypeError');
  assert.equal(fix('a dom exception'), 'a DOMException');
  assert.equal(fix('two-string'), 'toString');
  assert.equal(fix('modible and modibles'), 'Moddable and Moddable\'s');
  assert.equal(fix('agalya and regalia'), 'Igalia and Igalia');
  assert.equal(fix('wanna, gonna, kinda'), 'want to, going to, kind of');
  assert.equal(fix('these SPIES'), 'these spies');
  // whole words only
  assert.equal(fix('Domain'), 'Domain');
  assert.equal(fix('Intelligence'), 'Intelligence');
});

test('lowercase replacements are capitalized at the start of a sentence', () => {
  assert.equal(fix('Wanna go'), 'Want to go');
  assert.equal(fix('ok. Gonna go'), 'ok. Going to go');
  assert.equal(fix('Done? Daytime is'), 'Done? Datetime is');
  // all-caps matches aren't capitalization
  assert.equal(fix('SPIES are'), 'spies are');
  // capital letters mid-sentence are not sentence starts
  assert.equal(fix('the Venable thing'), 'the thenable thing');
});

test('is, is', () => {
  assert.equal(fix('The problem is, is that'), 'The problem is that');
  assert.equal(fix('but it certainly is, is a normative change'), 'but it certainly is a normative change');
  assert.equal(fix('Is, is maybe one'), 'Is maybe one');
  assert.equal(fix('the general thing is, is it\'s you'), 'the general thing is it\'s you');
  assert.equal(fix('Yes, uh, James Snell is, is up'), 'Yes, James Snell is up');
});

test('is, is which is real speech', () => {
  for (let s of [
    'What it is, is a wrapper',
    'But where it already is, is not negligible',
    'All it is, is syntax',
    'The way it is, is fine',
    'Whatever it is, is fine',
    'Who he is, is irrelevant',
    'How big it is, is the question',
    'the reason it is, is that',
    'The key question is, is there a strong enough sense',
    'My question is, is everyone comfortable',
    'I think it is, is that okay?',
    'Oh, it is, is it?',
  ]) {
    assert.equal(fix(s), s);
  }
});

test('rules can see previous segments', () => {
  assert.deepEqual(fixSegments(['But where ', 'it already is, is not negligible']), ['But where ', 'it already is, is not negligible']);
  assert.deepEqual(fixSegments(['if you need ', 'it, it is there']), ['if you need ', 'it, it is there']);
  assert.deepEqual(fixSegments(['and so ', 'it, it is there']), ['and so ', 'it is there']);
  assert.deepEqual(fixSegments(['ok. ', 'Wanna go']), ['ok. ', 'Want to go']);
  assert.deepEqual(fixSegments(['the ', 'Venable thing']), ['the ', 'thenable thing']);
});

test('already-written text is never changed', () => {
  // filler can reach back over whitespace, but that whitespace stays
  assert.deepEqual(fixSegments(['and ', 'um, so']), ['and ', 'so']);
  assert.deepEqual(fixSegments(['said ', 'um. Next']), ['said ', '. Next']);
  assert.deepEqual(fixSegments(['I, ', 'I think']), ['I, ', 'think']);
});

test('stutter split across segments', () => {
  assert.deepEqual(fixSegments(['and, ', 'and so']), ['and, ', 'so']);
  assert.deepEqual(fixSegments(['I, I, ', 'I, I think']), ['I, ', 'think']);
  assert.deepEqual(fixSegments(['I— ', 'I think']), ['I— ', 'think']);
  assert.deepEqual(fixSegments(['it\'s a—', 'it\'s a fairly large']), ['it\'s a—', ' fairly large']);
  assert.deepEqual(fixSegments(['The problem is, ', 'is that']), ['The problem is, ', 'that']);
  assert.deepEqual(fixSegments(['and so it, ', 'it worked']), ['and so it, ', 'worked']);
  assert.deepEqual(fixSegments(['and, ', 'um, and so']), ['and, ', 'so']);
});

test('split segments which are not stutters are left alone', () => {
  for (let segments of [
    ['when we do that, ', 'that list gets stale'],
    ['if you need it, ', 'it is there'],
    ['But where it already is, ', 'is not negligible'],
    ['The question is, ', 'is there a strong enough sense'],
    ['The question is, ', 'is ', 'there a strong enough sense'],
    ['The question is, is ', 'there a strong enough sense'],
    ['I like it, ', 'it\'s great'],
    ['I— ', 'in fact'],
    ['the abort ', 'controller'],
    ['and, ', 'andromeda'],
    ['But I, ', 'I\'m kind of'],
    ['interrupted—\n\n', '—I guess'],
    // dropping the repeat would leave punctuation after the already-written separator
    ['And, ', 'and, yeah'],
    ['at least with, ', 'with. Was one'],
    ['I— ', 'I.'],
    // can't tell what follows yet
    ['and, ', 'and'],
  ]) {
    assert.deepEqual(fixSegments(segments), segments);
  }
});
