import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('./replacements.js', import.meta.url), 'utf8');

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
  assert.equal(fix('is, is, uh, sort of'), 'is, sort of');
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
  assert.equal(fix('it, its'), 'it, its');
  // words not on the list are left alone
  assert.equal(fix('that, that'), 'that, that');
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

// Known problems. These show up as TODO in the output rather than failing.

test('stutter split across segments', { todo: true }, () => {
  assert.deepEqual(fixSegments(['I think that, ', 'that really']), ['I think ', 'that really']);
});
