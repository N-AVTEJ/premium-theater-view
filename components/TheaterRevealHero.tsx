'use client';

import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import {
  computeTheaterRevealState,
  getCurtainOrientation,
  RevealFrameState,
} from '@/lib/theater-reveal';
import { ChevronDown, Film } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface TheaterRevealHeroProps {
  onToggleStyleGuide?: () => void;
  showStyleGuide?: boolean;
}

const HOUSE_LIGHT_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const PLACEHOLDER_TEASER_SLOTS = [
  {
    id: 'slot-01',
    index: 'PROGRAMME I · 19:30',
    title: 'Feature Presentation Title Placeholder',
    format: '70MM ARCHIVAL PRINT · ASPECT 2.20:1',
    tierNote: 'Private Loge & Sovereign Mezzanine Available',
  },
  {
    id: 'slot-02',
    index: 'PROGRAMME II · 22:15',
    title: 'Late Night Retrospective Placeholder',
    format: '35MM NITRATE RESTORATION · DOLBY ATMOS',
    tierNote: 'Sommelier Intermission Service Included',
  },
  {
    id: 'slot-03',
    index: 'PROGRAMME III · MATINEE',
    title: 'Curator’s Avant-Garde Premiere Placeholder',
    format: '4K LASER REFERENCE · DIRECTOR Q&A',
    tierNote: 'Orchestra & Parterre Seating Open',
  },
];

export default function TheaterRevealHero({
  onToggleStyleGuide,
  showStyleGuide,
}: TheaterRevealHeroProps) {
  const rootScopeRef = useRef<HTMLDivElement | null>(null);
  const pinSectionRef = useRef<HTMLElement | null>(null);
  const firstCurtainRef = useRef<HTMLDivElement | null>(null);
  const secondCurtainRef = useRef<HTMLDivElement | null>(null);
  const titleContainerRef = useRef<HTMLDivElement | null>(null);
  const mainHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const screenGlowRef = useRef<HTMLDivElement | null>(null);
  const hallLightsRef = useRef<HTMLDivElement | null>(null);
  const scrollPromptRef = useRef<HTMLDivElement | null>(null);
  const headerCtaTextRef = useRef<HTMLSpanElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  /**
   * All GSAP tweens, ScrollTrigger pinning, and Lenis synchronization live inside
   * useGSAP() scoped with gsap.context(). Zero React state updates occur during scroll,
   * and zero React-controlled style={{...}} props exist on any animated DOM node.
   */
  useGSAP(
    () => {
      const sectionEl = pinSectionRef.current;
      const firstCurtain = firstCurtainRef.current;
      const secondCurtain = secondCurtainRef.current;
      const titleContainer = titleContainerRef.current;
      const mainHeading = mainHeadingRef.current;
      const screenGlow = screenGlowRef.current;
      const hallLights = hallLightsRef.current;
      const scrollPrompt = scrollPromptRef.current;

      if (
        !sectionEl ||
        !firstCurtain ||
        !secondCurtain ||
        !titleContainer ||
        !mainHeading ||
        !screenGlow ||
        !hallLights
      ) {
        return;
      }

      const syncTelemetryAttributes = (frame: RevealFrameState, isReduced: boolean) => {
        const pct = Math.round(frame.progress * 100);
        sectionEl.setAttribute('data-orientation', frame.orientation);
        sectionEl.setAttribute('data-reduced-motion', String(isReduced));
        sectionEl.setAttribute('data-curtain-progress', String(pct));
        sectionEl.setAttribute('data-fully-revealed', String(frame.isFullyRevealed));
        if (headerCtaTextRef.current) {
          headerCtaTextRef.current.textContent =
            pct >= 90 ? 'Explore Programme' : 'Part Curtains';
        }
      };

      const urlParams = new URLSearchParams(window.location.search);
      const forcedReduced =
        urlParams.get('reducedMotion') === '1' || urlParams.get('autostart') === '1';
      const forcedMotion = urlParams.get('forceMotion') === '1';
      const mediaReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isReducedMotion = forcedMotion ? false : forcedReduced || mediaReduced;

      const initialOrientation = getCurtainOrientation(window.innerWidth);

      // 1. Respect prefers-reduced-motion: skip animation and set revealed state immediately via GSAP
      if (isReducedMotion) {
        const revealed = computeTheaterRevealState(1, initialOrientation, true);
        syncTelemetryAttributes(revealed, true);

        if (initialOrientation === 'horizontal') {
          gsap.set(firstCurtain, { xPercent: revealed.firstPanelTranslatePct, yPercent: 0 });
          gsap.set(secondCurtain, { xPercent: revealed.secondPanelTranslatePct, yPercent: 0 });
        } else {
          gsap.set(firstCurtain, { xPercent: 0, yPercent: revealed.firstPanelTranslatePct });
          gsap.set(secondCurtain, { xPercent: 0, yPercent: revealed.secondPanelTranslatePct });
        }

        gsap.set(titleContainer, { opacity: 1, scale: 1 });
        gsap.set(mainHeading, { letterSpacing: '0.02em' });
        gsap.set(screenGlow, { opacity: 1 });
        gsap.set(hallLights, { opacity: 0.45 });
        if (scrollPrompt) {
          gsap.set(scrollPrompt, { autoAlpha: 0 });
        }
        return;
      }

      // 2. Bridge Lenis smooth scrolling with GSAP ticker & ScrollTrigger
      const lenis = new Lenis({
        duration: 1.15,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: true,
      });
      lenisRef.current = lenis;

      lenis.on('scroll', ScrollTrigger.update);

      const tickerCallback = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      // 3. Responsive GSAP matchMedia contexts (Desktop Horizontal vs Mobile Vertical parting)
      const mm = gsap.matchMedia();

      const buildRevealTimeline = (orientation: 'horizontal' | 'vertical') => {
        const initialFrame = computeTheaterRevealState(0, orientation, false);
        syncTelemetryAttributes(initialFrame, false);

        gsap.set([firstCurtain, secondCurtain], { xPercent: 0, yPercent: 0 });
        gsap.set(titleContainer, { opacity: 0, scale: 0.88 });
        gsap.set(mainHeading, { letterSpacing: '-0.06em' });
        gsap.set(screenGlow, { opacity: 0.22 });
        gsap.set(hallLights, { opacity: 1 });
        if (scrollPrompt) {
          gsap.set(scrollPrompt, { autoAlpha: 1 });
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionEl,
            start: 'top top',
            end: '+=150%',
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const frame = computeTheaterRevealState(self.progress, orientation, false);
              syncTelemetryAttributes(frame, false);
            },
          },
        });

        // Fade out initial scroll prompt plaque early
        if (scrollPrompt) {
          tl.to(scrollPrompt, { autoAlpha: 0, duration: 0.22, ease: 'power1.out' }, 0);
        }

        // Part curtains horizontally on desktop, vertically (top/bottom) on mobile
        if (orientation === 'horizontal') {
          tl.to(
            firstCurtain,
            { xPercent: -96, yPercent: 0, duration: 1, ease: 'power2.inOut' },
            0
          );
          tl.to(
            secondCurtain,
            { xPercent: 96, yPercent: 0, duration: 1, ease: 'power2.inOut' },
            0
          );
        } else {
          tl.to(
            firstCurtain,
            { yPercent: -96, xPercent: 0, duration: 1, ease: 'power2.inOut' },
            0
          );
          tl.to(
            secondCurtain,
            { yPercent: 96, xPercent: 0, duration: 1, ease: 'power2.inOut' },
            0
          );
        }

        // Intensify radial amber screen spotlight glow and gently dim auditorium perimeter sconces
        tl.to(screenGlow, { opacity: 1, duration: 1, ease: 'power2.inOut' }, 0);
        tl.to(hallLights, { opacity: 0.45, duration: 1, ease: 'power2.inOut' }, 0);

        // Site title in --font-display fades/scales in at center screen while letter-spacing animates tight -> normal
        tl.to(
          titleContainer,
          { opacity: 1, scale: 1, duration: 0.68, ease: 'power3.out' },
          0.15
        );
        tl.to(
          mainHeading,
          { letterSpacing: '0.02em', duration: 0.68, ease: 'power3.out' },
          0.15
        );
      };

      mm.add('(min-width: 768px)', () => {
        buildRevealTimeline('horizontal');
      });

      mm.add('(max-width: 767px)', () => {
        buildRevealTimeline('vertical');
      });

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 60);

      return () => {
        window.clearTimeout(refreshTimer);
        mm.revert();
        gsap.ticker.remove(tickerCallback);
        lenis.destroy();
        lenisRef.current = null;
      };
    },
    { scope: rootScopeRef }
  );

  const handleJumpToReveal = () => {
    const targetY = window.innerHeight * 1.52;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.5 });
    } else {
      window.scrollTo({
        top: targetY,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div ref={rootScopeRef} className="bg-[var(--bg-base)] text-[var(--text-ivory)]">
      {/* ====================================================================
       * TOP BAR CONTRACT: Strictly 3 zones separated by gap-8
       * ==================================================================== */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-8 px-6 lg:px-12 py-4 bg-[#0A0908]/90 border-b border-[rgba(237,230,214,0.11)]">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#theater-hero"
          className="font-display-token text-xl font-semibold tracking-tight text-[var(--text-ivory)] whitespace-nowrap shrink-0"
        >
          TEJ’S
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary Theater Navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#A69E8E]"
        >
          <a
            href="#theater-hero"
            className="hover:text-[var(--text-ivory)] hover:underline underline-offset-8 decoration-[var(--accent-brass)] transition-colors whitespace-nowrap shrink-0"
          >
            Sanctuary
          </a>
          <a
            href="#movie-grid-teaser"
            className="hover:text-[var(--text-ivory)] hover:underline underline-offset-8 decoration-[var(--accent-brass)] transition-colors whitespace-nowrap shrink-0"
          >
            Repertory
          </a>
          <a
            href="#private-loges-preview"
            className="hover:text-[var(--text-ivory)] hover:underline underline-offset-8 decoration-[var(--accent-brass)] transition-colors whitespace-nowrap shrink-0"
          >
            Private Loges
          </a>
          {onToggleStyleGuide && (
            <button
              type="button"
              onClick={onToggleStyleGuide}
              className="hover:text-[var(--text-ivory)] hover:underline underline-offset-8 decoration-[var(--accent-brass)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showStyleGuide ? 'Hide Design Tokens' : 'Design System & 3D'}
            </button>
          )}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleJumpToReveal}
            className="btn-brass px-4 py-2 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span ref={headerCtaTextRef}>Part Curtains</span>
          </button>
        </div>
      </header>

      {/* ====================================================================
       * PINNED SCROLL-DRIVEN THEATER REVEAL HERO SECTION
       * Zero React-controlled style={{...}} on any GSAP-animated node
       * ==================================================================== */}
      <section
        id="theater-hero"
        ref={pinSectionRef}
        data-testid="theater-reveal-hero"
        data-orientation="horizontal"
        data-reduced-motion="false"
        data-curtain-progress="0"
        className="relative w-full h-screen overflow-hidden bg-[var(--bg-base)] select-none"
      >
        {/* ------------------------------------------------------------------
         * LAYER 1 (z-10, BEHIND CURTAINS): THEATER HALL INTERIOR & SCREEN GLOW
         * ------------------------------------------------------------------ */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 pt-16 pb-20">
          {/* Proscenium Arch Outer Frame & Dim Auditorium House Sconces */}
          <div className="relative w-full max-w-[1220px] h-[78vh] border border-[rgba(201,162,75,0.28)] bg-[#0A0908] flex flex-col items-center justify-center overflow-hidden">
            {/* Radial Amber Spotlight Screen Glow (GSAP owns opacity) */}
            <div
              ref={screenGlowRef}
              data-testid="theater-screen-glow"
              className="theater-screen-glow absolute inset-0"
            />

            {/* Proscenium Arch Inner Brass Bezel */}
            <div className="absolute inset-4 sm:inset-7 border border-[rgba(201,162,75,0.22)] pointer-events-none" />

            {/* Dim House Sconce Dot-Lights along Left & Right Auditorium Walls */}
            <div
              ref={hallLightsRef}
              className="absolute inset-x-6 inset-y-12 pointer-events-none flex justify-between"
            >
              <div className="flex flex-col justify-between py-4">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <span key={`wall-left-${idx}`} className="house-dot-light" />
                ))}
              </div>
              <div className="flex flex-col justify-between py-4">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <span key={`wall-right-${idx}`} className="house-dot-light" />
                ))}
              </div>
            </div>

            {/* --------------------------------------------------------------
             * CENTER SCREEN POSITION: SITE TITLE IN --font-display
             * GSAP owns opacity, scale, and letter-spacing exclusively
             * -------------------------------------------------------------- */}
            <div
              ref={titleContainerRef}
              data-testid="theater-screen-title-container"
              className="theater-title-stage-wrap relative z-20 max-w-3xl mx-auto text-center px-4"
            >
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs uppercase tracking-[0.18em] text-[var(--accent-brass)]">
                <span>70mm Single-Screen Sanctuary</span>
                <span aria-hidden="true">·</span>
                <span>142 Bespoke Seats</span>
                <span aria-hidden="true">·</span>
                <span>Archival Acoustics</span>
              </div>

              <h1
                ref={mainHeadingRef}
                data-testid="theater-hero-title"
                className="theater-hero-display-title mt-5 font-medium text-[var(--text-ivory)]"
              >
                TEJ’S PREMIUM THEATER
              </h1>

              <p className="mt-6 font-body-token text-base sm:text-lg text-[var(--text-ivory)]/80 max-w-xl mx-auto leading-relaxed">
                An intimate architectural monument to celluloid projection, hand-tufted proscenium velvet, and private sommelier loges.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-4 pointer-events-auto">
                <a
                  href="#movie-grid-teaser"
                  className="btn-brass px-7 py-3.5 text-xs font-semibold tracking-widest uppercase whitespace-nowrap shrink-0"
                >
                  Enter Screening Room
                </a>
                {onToggleStyleGuide && (
                  <button
                    type="button"
                    onClick={onToggleStyleGuide}
                    className="btn-velvet px-7 py-3.5 text-xs font-semibold tracking-widest uppercase whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showStyleGuide ? 'Close Token Specification' : 'Inspect Token Style Guide'}
                  </button>
                )}
              </div>
            </div>

            {/* Auditorium Seating Silhouette & Brass Balustrade Rails at Bottom of Hall */}
            <div
              aria-hidden="true"
              className="absolute bottom-0 inset-x-0 h-24 pointer-events-none flex flex-col justify-end items-center px-8"
            >
              <div className="w-3/4 h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-brass)]/55 to-transparent mb-3" />
              <div className="w-5/6 max-w-4xl flex items-end justify-center gap-2 opacity-60">
                {Array.from({ length: 18 }).map((_, i) => (
                  <div
                    key={`seat-sil-${i}`}
                    className={`flex-1 h-5 rounded-t-sm border-t border-x ${
                      i >= 6 && i <= 11
                        ? 'bg-[var(--tier-premium)] border-[var(--accent-brass)]'
                        : 'bg-[#14110F] border-[rgba(201,162,75,0.25)]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
         * LAYER 2 (z-30, FOREGROUND): TWO PARTING VELVET CURTAIN PANELS
         * Direct refs on the actual painted .velvet-curtain-panel divs;
         * Zero inline style props — GSAP owns transform (xPercent/yPercent) exclusively.
         * ------------------------------------------------------------------ */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
        >
          {/* PANEL 1: Left Curtain (Desktop >=768px) / Top Curtain (Mobile <768px) */}
          <div
            ref={firstCurtainRef}
            data-testid="curtain-panel-first"
            className="velvet-curtain-panel velvet-curtain-first"
          >
            <div className="curtain-edge-lights">
              {HOUSE_LIGHT_INDICES.map((idx) => (
                <span key={`curtain-1-light-${idx}`} className="house-dot-light" />
              ))}
            </div>
          </div>

          {/* PANEL 2: Right Curtain (Desktop >=768px) / Bottom Curtain (Mobile <768px) */}
          <div
            ref={secondCurtainRef}
            data-testid="curtain-panel-second"
            className="velvet-curtain-panel velvet-curtain-second"
          >
            <div className="curtain-edge-lights">
              {HOUSE_LIGHT_INDICES.map((idx) => (
                <span key={`curtain-2-light-${idx}`} className="house-dot-light" />
              ))}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
         * LAYER 3 (z-40): INITIAL CLOSED-CURTAIN SCROLL INVITATION PLAQUE
         * ------------------------------------------------------------------ */}
        <div
          ref={scrollPromptRef}
          data-testid="curtain-scroll-prompt"
          className="theater-scroll-plaque absolute bottom-10 left-0 right-0 mx-auto z-40 w-fit px-6 py-3 border border-[rgba(201,162,75,0.45)] pointer-events-auto flex flex-col items-center gap-1.5"
        >
          <div className="text-[11px] font-mono-token uppercase tracking-[0.22em] text-[var(--accent-brass)]">
            Scroll to Part the Proscenium Curtains
          </div>
          <button
            type="button"
            onClick={handleJumpToReveal}
            className="flex items-center gap-1.5 text-xs text-[var(--text-ivory)]/80 hover:text-[var(--accent-brass)] transition-colors cursor-pointer"
          >
            <span className="hidden md:inline">Horizontal Grand Drape Reveal</span>
            <span className="inline md:hidden">Vertical Mobile Drape Reveal</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
          </button>
        </div>
      </section>

      {/* ====================================================================
       * NEXT SECTION (AFTER PIN RELEASES): MOVIE GRID TEASER (PLACEHOLDER)
       * ==================================================================== */}
      <section
        id="movie-grid-teaser"
        data-testid="movie-grid-teaser"
        className="relative z-20 max-w-[1280px] mx-auto px-6 lg:px-12 py-24 lg:py-32 border-t border-[rgba(237,230,214,0.11)] bg-stage-spotlight"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[var(--accent-brass)]">
              <span>01. Curated Repertory Teaser</span>
              <span aria-hidden="true">·</span>
              <span>Upcoming Phase 03 Integration</span>
            </div>
            <h2
              className="mt-3 font-display-token font-medium text-[var(--text-ivory)]"
              style={{
                fontSize: 'var(--text-h2-size)',
                lineHeight: 'var(--text-h2-line)',
                letterSpacing: 'var(--text-h2-track)',
              }}
            >
              Evening Screenings & Archival Programme Placeholder
            </h2>
          </div>

          <p className="text-sm text-[#A69E8E] max-w-md">
            Pin released after full curtain reveal. This architectural grid reserves the layout rhythm for upcoming 70mm showtime data.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8">
          {PLACEHOLDER_TEASER_SLOTS.map((slot) => (
            <article
              key={slot.id}
              className="p-8 bg-[#12100E] border border-[rgba(237,230,214,0.12)] flex flex-col justify-between min-h-[320px] hover:border-[var(--accent-brass)] transition-colors"
            >
              <div>
                <div className="font-mono-token text-xs tracking-widest uppercase text-[var(--accent-brass)]">
                  {slot.index}
                </div>

                <div className="mt-5 h-36 w-full bg-[#0A0908] border border-[rgba(201,162,75,0.22)] bg-footlight-warm flex flex-col items-center justify-center p-4 text-center">
                  <Film className="w-5 h-5 text-[var(--accent-brass)] mb-2 opacity-80" />
                  <span className="font-mono-token text-[11px] uppercase tracking-widest text-[#A69E8E]">
                    {slot.format}
                  </span>
                </div>

                <h3 className="mt-6 font-display-token text-2xl font-medium text-[var(--text-ivory)]">
                  {slot.title}
                </h3>
                <p className="mt-2 text-xs text-[#A69E8E]">{slot.tierNote}</p>
              </div>

              <div className="mt-8 pt-4 border-t border-[rgba(237,230,214,0.08)] flex items-center justify-between text-xs">
                <span className="text-[#A69E8E]">Placeholder Programme Slot</span>
                <span className="font-mono-token text-[var(--accent-brass)]">
                  --tier-premium / --tier-gold
                </span>
              </div>
            </article>
          ))}
        </div>

        <div
          id="private-loges-preview"
          className="mt-16 p-8 lg:p-10 bg-[#12100E] border border-[rgba(201,162,75,0.32)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
        >
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[var(--accent-brass)]">
              <span>Phase 01 + Phase 02 Specification</span>
              <span aria-hidden="true">·</span>
              <span>Design Tokens Locked</span>
            </div>
            <h3 className="mt-2 font-display-token text-2xl font-medium text-[var(--text-ivory)]">
              Inspect the Locked Design System, Seat-Tier Badges & 3D Atelier
            </h3>
            <p className="mt-1 text-sm text-[#A69E8E] max-w-2xl">
              Toggle the foundational Phase 01 Style Guide below to review all CSS custom properties, typography matrices, button states, and the interactive Three.js 3D seat specimen.
            </p>
          </div>

          {onToggleStyleGuide && (
            <button
              type="button"
              onClick={onToggleStyleGuide}
              data-testid="toggle-style-guide-btn"
              className="btn-brass px-6 py-3.5 text-xs font-semibold tracking-widest uppercase whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showStyleGuide
                ? 'Hide Phase 01 Style Guide'
                : 'Open Phase 01 Style Guide & 3D Atelier'}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
