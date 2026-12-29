import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ameItemToVideoBrief, resolveAspectRatioForItem } from './ame-adapter.mjs';
import { validateBrandSafety } from './brand-guard.mjs';

describe('ame-adapter', () => {
  it('maps platform and format to studio aspect ratios', () => {
    assert.equal(resolveAspectRatioForItem({ platform: 'instagram', format: 'reel' }), '9:16');
    assert.equal(resolveAspectRatioForItem({ platform: 'linkedin', format: 'post' }), '16:9');
    assert.equal(resolveAspectRatioForItem({ platform: 'facebook', format: 'post' }), '1:1');
    assert.equal(resolveAspectRatioForItem({ aspect_ratio: '1.91:1' }), '16:9');
    assert.equal(resolveAspectRatioForItem({ aspect_ratio: '4:5' }), '9:16');
  });

  it('converts an AME calendar item into a brand-safe video brief', () => {
    const brief = ameItemToVideoBrief({
      id: '12345678-abcd-ef01-2345-67890abcdef0',
      platform: 'instagram',
      pillar: 'product_feature_education',
      format: 'reel',
      title: 'Trade unused gear in minutes',
      caption: 'Have this. Need that. Exchange it on Babbal Exchange with neighbors. #CircularEconomy https://www.babbalexchange.com/explore',
    });

    assert.equal(brief.slug, 'ame-instagram-12345678');
    assert.equal(brief.aspectRatio, '9:16');
    assert.equal(brief.tag, 'Feature Spotlight');
    assert.doesNotMatch(brief.script, /https?:\/\//);
    assert.doesNotMatch(brief.script, /#CircularEconomy/);
    assert.ok(brief.beats.length >= 2);

    const safety = validateBrandSafety([
      brief.script,
      brief.tag,
      ...brief.beats.flatMap((b) => [b.eyebrow, b.badge, b.headlineHtml?.replace(/<[^>]+>/g, ' '), b.subcopy]),
    ]);
    assert.equal(safety.ok, true);
  });
});
