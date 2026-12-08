import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTheaterRevealState,
  getCurtainOrientation,
  clamp01,
} from './theater-reveal';

test('getCurtainOrientation returns horizontal on desktop and vertical on mobile (<768px)', () => {
  assert.equal(getCurtainOrientation(1440), 'horizontal');
  assert.equal(getCurtainOrientation(768), 'horizontal');
  assert.equal(getCurtainOrientation(767), 'vertical');
  assert.equal(getCurtainOrientation(390), 'vertical');
});

test('initial closed curtain state (progress = 0) hides title with tight letter-spacing', () => {
  const state = computeTheaterRevealState(0, 'horizontal', false);
  assert.equal(state.progress, 0);
  assert.equal(state.firstPanelTranslatePct, 0);
  assert.equal(state.secondPanelTranslatePct, 0);
  assert.equal(state.titleOpacity, 0);
  assert.equal(state.titleScale, 0.88);
  assert.equal(state.titleLetterSpacingEm, -0.06);
  assert.equal(state.isFullyRevealed, false);
});

test('mid-scroll and full-scroll progress drives curtain translation and title letter-spacing tight -> normal', () => {
  const mid = computeTheaterRevealState(0.5, 'horizontal', false);
  assert.equal(mid.firstPanelTranslatePct, -48);
  assert.equal(mid.secondPanelTranslatePct, 48);
  assert.ok(mid.titleOpacity > 0.5 && mid.titleOpacity < 1);
  assert.ok(mid.titleScale > 0.88 && mid.titleScale < 1);
  assert.ok(mid.titleLetterSpacingEm > -0.06 && mid.titleLetterSpacingEm < 0.02);

  const end = computeTheaterRevealState(1, 'vertical', false);
  assert.equal(end.orientation, 'vertical');
  assert.equal(end.firstPanelTranslatePct, -96);
  assert.equal(end.secondPanelTranslatePct, 96);
  assert.equal(end.titleOpacity, 1);
  assert.equal(end.titleScale, 1);
  assert.equal(end.titleLetterSpacingEm, 0.02);
  assert.equal(end.isFullyRevealed, true);
});

test('prefers-reduced-motion skips animation and returns revealed state immediately even at progress = 0', () => {
  const reduced = computeTheaterRevealState(0, 'horizontal', true);
  assert.equal(reduced.progress, 1);
  assert.equal(reduced.firstPanelTranslatePct, -94);
  assert.equal(reduced.secondPanelTranslatePct, 94);
  assert.equal(reduced.titleOpacity, 1);
  assert.equal(reduced.titleScale, 1);
  assert.equal(reduced.titleLetterSpacingEm, 0.02);
  assert.equal(reduced.isFullyRevealed, true);
});

test('clamp01 bounds out-of-range and NaN inputs safely', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.8), 1);
  assert.equal(clamp01(NaN), 0);
});
