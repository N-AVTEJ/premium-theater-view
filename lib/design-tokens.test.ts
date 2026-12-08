import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_COLOR_TOKENS,
  TYPE_SCALE_SPECS,
  BUTTON_STATE_SPECS,
  SEAT_TIER_SPECS,
  SPACING_SCALE_SPECS,
  scaleHexBrightness,
  computeBrightnessRatio,
  computeContrastRatio,
  isEightPxMultiple,
} from './design-tokens';

test('core color tokens match exact client specification', () => {
  const byVar = new Map(CORE_COLOR_TOKENS.map((t) => [t.cssVar, t]));
  assert.equal(byVar.get('--bg-base')?.hex, '#0A0908');
  assert.equal(byVar.get('--accent-brass')?.hex, '#C9A24B');
  assert.equal(byVar.get('--accent-velvet')?.hex, '#6B0F1A');
  assert.equal(byVar.get('--text-ivory')?.hex, '#EDE6D6');
  assert.equal(byVar.get('--tier-silver')?.hex, '#8A8F99');
  assert.equal(byVar.get('--tier-gold')?.hex, '#C9A24B');
  assert.equal(byVar.get('--tier-premium')?.hex, '#6B0F1A');
  assert.equal(byVar.get('--tier-premium')?.borderHex, '#C9A24B');
});

test('--tier-bronze is calibrated to ~40% brightness of --accent-brass', () => {
  const derived40 = scaleHexBrightness('#C9A24B', 0.4);
  assert.equal(derived40, '#50411E');
  const ratio = computeBrightnessRatio('#50411E', '#C9A24B');
  assert.equal(ratio, 0.4);
});

test('color tokens satisfy WCAG AA/AAA legibility contrast ratios', () => {
  const ivoryOnBase = computeContrastRatio('#EDE6D6', '#0A0908');
  assert.ok(ivoryOnBase >= 14, `Expected ivory on base >= 14:1, got ${ivoryOnBase}`);

  const baseOnBrass = computeContrastRatio('#0A0908', '#C9A24B');
  assert.ok(baseOnBrass >= 7, `Expected obsidian text on brass CTA >= 7:1, got ${baseOnBrass}`);
});

test('typography scale defines h1 through h6, body, and caption with Fraunces and General Sans', () => {
  const levels = TYPE_SCALE_SPECS.map((s) => s.level);
  assert.deepEqual(levels, ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body', 'caption']);

  for (const spec of TYPE_SCALE_SPECS) {
    assert.ok(
      spec.fontFamilyName === 'Fraunces' || spec.fontFamilyName === 'General Sans',
      `Forbidden font family detected: ${spec.fontFamilyName}`
    );
  }
});

test('button states cover default, hover, and active for both brass and velvet', () => {
  assert.equal(BUTTON_STATE_SPECS.length, 2);
  for (const variant of BUTTON_STATE_SPECS) {
    const states = variant.states.map((s) => s.state);
    assert.deepEqual(states, ['default', 'hover', 'active']);
  }
});

test('seat-tier badges define bronze, silver, gold, and premium with calibrated PBR configs', () => {
  const tierIds = SEAT_TIER_SPECS.map((t) => t.id);
  assert.deepEqual(tierIds, ['bronze', 'silver', 'gold', 'premium']);

  for (const tier of SEAT_TIER_SPECS) {
    const roughnessDelta = Math.abs(
      tier.pbrConfig.UpholsteryRoughness - tier.pbrConfig.TrimRoughness
    );
    assert.ok(
      roughnessDelta >= 0.25,
      `Expected roughness delta >= 0.25 between upholstery and metallic trim for ${tier.id}, got ${roughnessDelta}`
    );
  }
});

test('spacing scale adheres strictly to 8px base unit multiples', () => {
  for (const sp of SPACING_SCALE_SPECS) {
    assert.equal(isEightPxMultiple(sp.px), true, `${sp.token} (${sp.px}px) is not a multiple of 8px`);
    assert.equal(sp.px, sp.multiplier * 8);
  }
});
