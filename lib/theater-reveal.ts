/**
 * Pure scroll-progress kinematics for TEJ'S Theater Reveal Hero sequence.
 * Used by GSAP ScrollTrigger onUpdate / timeline and verified by unit tests.
 */

export type CurtainOrientation = 'horizontal' | 'vertical';

export interface RevealFrameState {
  /** Normalized scroll progress [0..1] */
  progress: number;
  /** Orientation based on viewport breakpoint (< 768px -> vertical, >= 768px -> horizontal) */
  orientation: CurtainOrientation;
  /** Primary panel translation percentage (-102 to 0) along X (desktop) or Y (mobile) */
  firstPanelTranslatePct: number;
  /** Secondary panel translation percentage (0 to +102) along X (desktop) or Y (mobile) */
  secondPanelTranslatePct: number;
  /** Center screen title opacity [0..1] */
  titleOpacity: number;
  /** Center screen title scale [0.88..1.0] */
  titleScale: number;
  /** Center screen title letter-spacing in em (-0.06em tight -> 0.03em normal) */
  titleLetterSpacingEm: number;
  /** Radial amber screen glow intensity [0.18..1.0] */
  screenGlowOpacity: number;
  /** House lights brightness factor as curtains open [1.0..0.35] */
  houseLightsDimFactor: number;
  /** Whether curtains are considered fully parted */
  isFullyRevealed: boolean;
}

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function getCurtainOrientation(viewportWidth: number): CurtainOrientation {
  return viewportWidth < 768 ? 'vertical' : 'horizontal';
}

/**
 * Computes deterministic reveal state for any scroll progress [0..1] and reduced-motion setting.
 */
export function computeTheaterRevealState(
  rawProgress: number,
  orientation: CurtainOrientation,
  prefersReducedMotion: boolean = false
): RevealFrameState {
  if (prefersReducedMotion) {
    return {
      progress: 1,
      orientation,
      firstPanelTranslatePct: -94,
      secondPanelTranslatePct: 94,
      titleOpacity: 1,
      titleScale: 1,
      titleLetterSpacingEm: 0.02,
      screenGlowOpacity: 1,
      houseLightsDimFactor: 0.45,
      isFullyRevealed: true,
    };
  }

  const p = clamp01(rawProgress);

  // Smooth ease-in-out curve for heavy stage curtain inertia
  const curtainEase = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const maxTravelPct = 96; // Leaves a subtle 4% proscenium valance border at full open
  const firstPanelTranslatePct = Number((-curtainEase * maxTravelPct).toFixed(2));
  const secondPanelTranslatePct = Number((curtainEase * maxTravelPct).toFixed(2));

  // Title reveal begins once curtains part enough to expose center screen (p = 0.15 .. 0.82)
  const titleProgress = clamp01((p - 0.15) / 0.67);
  const titleEase = 1 - Math.pow(1 - titleProgress, 3);

  const titleOpacity = Number(titleEase.toFixed(3));
  const titleScale = Number((0.88 + titleEase * 0.12).toFixed(4));
  // Letter spacing animates from tight (-0.06em) to normal/open (0.02em)
  const titleLetterSpacingEm = Number((-0.06 + titleEase * 0.08).toFixed(4));

  // Screen spotlight glow intensifies as curtains open
  const screenGlowOpacity = Number((0.22 + curtainEase * 0.78).toFixed(3));

  // Auditorium edge house lights gently dim as the main screen illuminates
  const houseLightsDimFactor = Number((1.0 - curtainEase * 0.55).toFixed(3));

  return {
    progress: Number(p.toFixed(3)),
    orientation,
    firstPanelTranslatePct,
    secondPanelTranslatePct,
    titleOpacity,
    titleScale,
    titleLetterSpacingEm,
    screenGlowOpacity,
    houseLightsDimFactor,
    isFullyRevealed: p >= 0.96,
  };
}
