import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHANNEL_POV_CHARTER,
  DAILY_32S_BLUEPRINT,
  HERO_LORE_SEEDS,
  HOOK_ARCHETYPES,
  SHORTS_500_VIEW_DIAGNOSTICS,
  generateHeroHookPackage,
} from './viralGrowthKit';

test('daily 32-second blueprint beats sum exactly to ideal short duration', () => {
  const totalSec = DAILY_32S_BLUEPRINT.reduce((sum, beat) => sum + beat.durationSec, 0);
  assert.equal(totalSec, CHANNEL_POV_CHARTER.idealLengthSec);
});

test('500-view diagnostics address mixed audience, slow hook, and retention loop', () => {
  assert.equal(SHORTS_500_VIEW_DIAGNOSTICS.length, 3);
  for (const rule of SHORTS_500_VIEW_DIAGNOSTICS) {
    assert.ok(rule.problem.length > 5);
    assert.ok(rule.exactFix.length > 10);
    assert.ok(rule.metricTarget.length > 3);
  }
});

test('generateHeroHookPackage produces complete 4-beat packages for every hero and archetype', () => {
  const heroIds = Object.keys(HERO_LORE_SEEDS) as Array<keyof typeof HERO_LORE_SEEDS>;
  assert.ok(heroIds.length >= 7);

  for (const heroId of heroIds) {
    for (const arch of HOOK_ARCHETYPES) {
      const pkg = generateHeroHookPackage(heroId, arch.id);
      assert.equal(pkg.heroId, heroId);
      assert.equal(pkg.archetypeId, arch.id);
      assert.ok(pkg.onScreenWords.split(/\s+/).length <= 6);
      assert.ok(pkg.spokenHook.length > 15);
      assert.ok(pkg.shortTitle.length <= 75);
      assert.ok(pkg.full32SecScript.includes('[0:00–0:02.5 HOOK]'));
      assert.ok(pkg.full32SecScript.includes('[0:25–0:32 REVEAL & LOOP]'));
      assert.ok(pkg.hashtags.includes('#shorts'));
    }
  }
});
