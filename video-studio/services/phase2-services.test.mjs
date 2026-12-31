import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateBrandSafety } from './brand-guard.mjs';
import {
  buildSrt,
  buildVtt,
  groupWordsIntoCues,
  normalizeBrandSpelling,
  parseSubtitleFileToWords,
} from './caption-service.mjs';
import { applyPronunciationHints, BRAND_AUDIO_CLIPS } from './tts-service.mjs';

describe('brand-guard', () => {
  it('passes clean Babbal Exchange copy', () => {
    const res = validateBrandSafety([
      'Have this. Need that. Exchange it on Babbal Exchange.',
      'Earn non-monetary ExP after dual confirmation.',
      'List a Give Away in under 60 seconds.',
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.violations.length, 0);
  });

  it('catches restricted terms', () => {
    const res = validateBrandSafety('Use Lock In Exchange to buy and sell items for EXs with a cash top-up.');
    assert.equal(res.ok, false);
    const terms = new Set(res.violations.map((v) => v.term));
    assert.ok(terms.has('Lock In Exchange'));
    assert.ok(terms.has('buy'));
    assert.ok(terms.has('sell'));
    assert.ok(terms.has('EXs'));
    assert.ok(terms.has('cash top-up'));
  });
});

describe('caption-service helpers', () => {
  it('parses SRT cues into word timestamps, groups cues, and builds SRT/VTT', () => {
    const sample = `1
00:00:00,000 --> 00:00:02,000
Have this. Need that.

2
00:00:02,100 --> 00:00:04,000
Exchange it with neighbors.
`;
    const { words } = parseSubtitleFileToWords(sample, 0.25);
    assert.equal(words.length, 8);
    assert.equal(words[0].start, 0.25);

    const cues = groupWordsIntoCues(words, { maxWords: 4 });
    assert.ok(cues.length >= 2);

    const srt = buildSrt(cues);
    assert.match(srt, /00:00:00,250 -->/);
    const vtt = buildVtt(cues);
    assert.match(vtt, /^WEBVTT/);
  });

  it('normalizes Whisper brand-spelling artifacts while preserving timestamps', () => {
    const raw = [
      { word: 'Babble', start: 0.0, end: 0.4 },
      { word: 'Exchange', start: 0.4, end: 0.8 },
      { word: 'non', start: 0.8, end: 1.0 },
      { word: '-monetary', start: 1.0, end: 1.4 },
      { word: 'XP.', start: 1.4, end: 1.7 },
      { word: 'Visit', start: 1.7, end: 1.9 },
      { word: 'babbalexchange', start: 1.9, end: 2.3 },
      { word: '.com.', start: 2.3, end: 2.6 },
    ];
    const fixed = normalizeBrandSpelling(raw);
    assert.deepEqual(
      fixed.map((w) => w.word),
      ['Babbal', 'Exchange', 'non-monetary', 'ExP.', 'Visit', 'babbalexchange.com.']
    );
    assert.equal(fixed[2].start, 0.8);
    assert.equal(fixed[2].end, 1.4);
    assert.equal(fixed[5].start, 1.9);
    assert.equal(fixed[5].end, 2.6);
  });
});

describe('tts-service pronunciation helpers', () => {
  it('applies phonetic respellings for TTS without altering unrelated copy', () => {
    const out = applyPronunciationHints(
      'Exchange on Babbal Exchange. Visit www.babbalexchange.com or Babbal today.'
    );
    assert.equal(
      out,
      'Exchange on Bu-baal Exchange. Visit bu-baal exchange dot com or Bu-baal today.'
    );
    assert.match(BRAND_AUDIO_CLIPS.male, /babbal-pronunciation-male\.wav$/);
    assert.match(BRAND_AUDIO_CLIPS.female, /babbal-pronunciation-female\.wav$/);
  });
});
