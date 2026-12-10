'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  computeTheaterRevealState,
  getCurtainOrientation,
  CurtainOrientation,
  RevealFrameState,
} from '@/lib/theater-reveal';
import { ChevronDown, Film, Sparkles, Compass } from 'lucide-react';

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
  const pinSectionRef = useRef<HTMLElement | null>(null);
  const firstCurtainRef = useRef<HTMLDivElement | null>(null);
  const secondCurtainRef = useRef<HTMLDivElement | null>(null);
  const titleContainerRef = useRef<HTMLDivElement | null>(null);
  const mainHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const screenGlowRef = useRef<HTMLDivElement | null>(null);
  const hallLightsRef = useRef<HTMLDivElement | null>(null);
  const scrollPromptRef = useRef<HTMLDivElement | null>(null);

  const [orientation, setOrientation] = useState<CurtainOrientation>('horizontal');
  const [isReducedMotion, setIsReducedMotion] = useState<boolean>(false);
  const [revealPercent, setRevealPercent] = useState<number>(0);

  // Apply a computed RevealFrameState directly to DOM refs for 60fps zero-re-render performance
  const applyFrameToDom = (frame: RevealFrameState) => {
    const firstEl = firstCurtainRef.current;
    const secondEl = secondCurtainRef.current;
    const titleEl = titleContainerRef.current;
    const headingEl = mainHeadingRef.current;
    const glowEl = screenGlowRef.current;
    const lightsEl = hallLightsRef.current;
    const promptEl = scrollPromptRef.current;

    if (firstEl && secondEl) {
      if (frame.orientation === 'horizontal') {
        firstEl.style.transform = `translate3d(${frame.firstPanelTranslatePct}%, 0, 0)`;
        secondEl.style.transform = `translate3d(${frame.secondPanelTranslatePct}%, 0, 0)`;
      } else {
        firstEl.style.transform = `translate3d(0, ${frame.firstPanelTranslatePct}%, 0)`;
        secondEl.style.transform = `translate3d(0, ${frame.secondPanelTranslatePct}%, 0)`;
      }
    }

    if (titleEl) {
      titleEl.style.opacity = String(frame.titleOpacity);
      titleEl.style.transform = `scale(${frame.titleScale})`;
    }

    if (headingEl) {
      headingEl.style.letterSpacing = `${frame.titleLetterSpacingEm}em`;
    }

    if (glowEl) {
      glowEl.style.opacity = String(frame.screenGlowOpacity);
    }

    if (lightsEl) {
      lightsEl.style.opacity = String(frame.houseLightsDimFactor);
    }

    if (promptEl) {
      const promptOpacity = Math.max(0, 1 - frame.progress * 3.2);
      promptEl.style.opacity = String(promptOpacity.toFixed(2));
    }

    if (pinSectionRef.current) {
      pinSectionRef.current.setAttribute(
        'data-curtain-progress',
        String(Math.round(frame.progress * 100))
      );
      pinSectionRef.current.setAttribute(
        'data-fully-revealed',
        String(frame.isFullyRevealed)
      );
    }
  };

  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const checkReducedMotion = () => {
      if (typeof window === 'undefined') return false;
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('forceMotion') === '1') {
        return false;
      }
      if (urlParams.get('reducedMotion') === '1' || urlParams.get('autostart') === '1') {
        return true;
      }
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    };

    const currentOrientation = getCurtainOrientation(window.innerWidth);
    const reduced = checkReducedMotion();

    const initRaf = window.requestAnimationFrame(() => {
      setOrientation(currentOrientation);
      setIsReducedMotion(reduced);
      if (reduced) {
        setRevealPercent(100);
      }
    });

    // If reduced motion is active, skip animation and show revealed state immediately
    if (reduced) {
      const revealedState = computeTheaterRevealState(1, currentOrientation, true);
      applyFrameToDom(revealedState);
      return () => window.cancelAnimationFrame(initRaf);
    }

    // Initialize initial closed curtain frame (progress = 0)
    const initialFrame = computeTheaterRevealState(0, currentOrientation, false);
    applyFrameToDom(initialFrame);

    // 1. Initialize Lenis Smooth Scroll connected to GSAP ScrollTrigger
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

    // 2. Initialize Pinned ScrollTrigger Sequence
    let lastReportedPct = 0;
    const trigger = ScrollTrigger.create({
      trigger: pinSectionRef.current,
      start: 'top top',
      end: '+=150%',
      pin: true,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const activeOrientation = getCurtainOrientation(window.innerWidth);
        const frame = computeTheaterRevealState(self.progress, activeOrientation, false);
        applyFrameToDom(frame);

        const pct = Math.round(frame.progress * 100);
        if (Math.abs(pct - lastReportedPct) >= 5 || pct === 0 || pct === 100) {
          lastReportedPct = pct;
          setRevealPercent(pct);
        }
      },
    });

    // Refresh ScrollTrigger once layout settles
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 60);

    // Handle responsive viewport orientation transitions (Desktop Horizontal <-> Mobile Vertical)
    const handleResize = () => {
      const nextOrientation = getCurtainOrientation(window.innerWidth);
      setOrientation(nextOrientation);
      ScrollTrigger.refresh();
      const progress = trigger.progress || 0;
      const frame = computeTheaterRevealState(progress, nextOrientation, false);
      applyFrameToDom(frame);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(initRaf);
      window.clearTimeout(refreshTimer);
      window.removeEventListener('resize', handleResize);
      trigger.kill();
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleJumpToReveal = () => {
    if (isReducedMotion) {
      document.getElementById('movie-grid-teaser')?.scrollIntoView({ behavior: 'auto' });
      return;
    }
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
    <div className="bg-[var(--bg-base)] text-[var(--text-ivory)]">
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
            {revealPercent >= 90 ? 'Explore Programme' : 'Part Curtains'}
          </button>
        </div>
      </header>

      {/* ====================================================================
       * PINNED SCROLL-DRIVEN THEATER REVEAL HERO SECTION
       * ==================================================================== */}
      <section
        id="theater-hero"
        ref={pinSectionRef}
        data-testid="theater-reveal-hero"
        data-orientation={orientation}
        data-reduced-motion={String(isReducedMotion)}
        data-curtain-progress={String(revealPercent)}
        className="relative w-full h-screen overflow-hidden bg-[var(--bg-base)] select-none"
      >
        {/* ------------------------------------------------------------------
         * LAYER 1 (BEHIND CURTAINS): THEATER HALL INTERIOR & RADIAL SCREEN GLOW
         * ------------------------------------------------------------------ */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 pt-16 pb-20">
          {/* Proscenium Arch Outer Frame & Dim Auditorium House Sconces */}
          <div className="relative w-full max-w-[1220px] h-[78vh] border border-[rgba(201,162,75,0.28)] bg-[#0A0908] flex flex-col items-center justify-center overflow-hidden">
            {/* Radial Amber Spotlight Screen Glow (Token-driven) */}
            <div
              ref={screenGlowRef}
              data-testid="theater-screen-glow"
              className="absolute inset-0 theater-screen-glow transition-opacity duration-75"
              style={{ opacity: isReducedMotion ? 1 : 0.22 }}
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
             * Fades & scales in while letter-spacing animates tight -> normal
             * -------------------------------------------------------------- */}
            <div
              ref={titleContainerRef}
              data-testid="theater-screen-title-container"
              className="relative z-20 max-w-3xl mx-auto text-center px-4"
              style={{
                opacity: isReducedMotion ? 1 : 0,
                transform: isReducedMotion ? 'scale(1)' : 'scale(0.88)',
              }}
            >
              {/* Clean unboxed editorial metadata with · separators */}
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
                className="mt-5 font-display-token font-medium text-[var(--text-ivory)]"
                style={{
                  fontSize: 'clamp(2.85rem, 6.2vw, 5.5rem)',
                  lineHeight: 1.04,
                  letterSpacing: isReducedMotion ? '0.02em' : '-0.06em',
                }}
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
              {/* Tier IV Premium & Tier III Gold Mezzanine Brass Balustrade Line */}
              <div className="w-3/4 h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-brass)]/55 to-transparent mb-3" />
              {/* Subtle Curved Silhouette of Auditorium Seats */}
              <div className="w-5/6 max-w-4xl flex items-end justify-center gap-2 opacity-60">
                {Array.from({ length: 18 }).map((_, i) => (
                  <div
                    key={`seat-sil-${i}`}
                    className="flex-1 h-5 rounded-t-sm border-t border-x"
                    style={{
                      backgroundColor: i >= 6 && i <= 11 ? 'var(--tier-premium)' : '#14110F',
                      borderColor:
                        i >= 6 && i <= 11
                          ? 'var(--accent-brass)'
                          : 'rgba(201, 162, 75, 0.25)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
         * LAYER 2 (FOREGROUND): TWO PARTING VELVET CURTAIN PANELS
         * Desktop (>= 768px): Left & Right panels parting horizontally (translateX)
         * Mobile (< 768px): Top & Bottom panels parting vertically (translateY)
         * ------------------------------------------------------------------ */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
        >
          {/* PANEL 1: Left Curtain (Desktop) / Top Curtain (Mobile) */}
          <div
            ref={firstCurtainRef}
            data-testid="curtain-panel-first"
            className={
              orientation === 'horizontal'
                ? 'velvet-curtain-panel velvet-curtain-left absolute top-0 left-0 w-1/2 h-full flex items-center justify-end pr-3'
                : 'velvet-curtain-panel velvet-curtain-top absolute top-0 left-0 w-full h-1/2 flex items-end justify-center pb-3'
            }
          >
            {/* Amber Dot-Lights along Curtain Parting Edge */}
            <div
              className={
                orientation === 'horizontal'
                  ? 'flex flex-col justify-between h-[76%] py-4'
                  : 'flex flex-row justify-between w-[82%] px-4'
              }
            >
              {HOUSE_LIGHT_INDICES.map((idx) => (
                <span key={`curtain-1-light-${idx}`} className="house-dot-light" />
              ))}
            </div>
          </div>

          {/* PANEL 2: Right Curtain (Desktop) / Bottom Curtain (Mobile) */}
          <div
            ref={secondCurtainRef}
            data-testid="curtain-panel-second"
            className={
              orientation === 'horizontal'
                ? 'velvet-curtain-panel velvet-curtain-right absolute top-0 right-0 w-1/2 h-full flex items-center justify-start pl-3'
                : 'velvet-curtain-panel velvet-curtain-bottom absolute bottom-0 left-0 w-full h-1/2 flex items-start justify-center pt-3'
            }
          >
            {/* Amber Dot-Lights along Curtain Parting Edge */}
            <div
              className={
                orientation === 'horizontal'
                  ? 'flex flex-col justify-between h-[76%] py-4'
                  : 'flex flex-row justify-between w-[82%] px-4'
              }
            >
              {HOUSE_LIGHT_INDICES.map((idx) => (
                <span key={`curtain-2-light-${idx}`} className="house-dot-light" />
              ))}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
         * LAYER 3: INITIAL CLOSED-CURTAIN SCROLL INVITATION PLAQUE
         * Fades away cleanly as the user starts scrolling to part the curtains
         * ------------------------------------------------------------------ */}
        {!isReducedMotion && (
          <div
            ref={scrollPromptRef}
            data-testid="curtain-scroll-prompt"
            className="absolute bottom-10 left-0 right-0 mx-auto z-40 w-fit px-6 py-3 border border-[rgba(201,162,75,0.45)] pointer-events-auto flex flex-col items-center gap-1.5"
            style={{ backgroundColor: 'rgba(10, 9, 8, 0.90)' }}
          >
            <div className="text-[11px] font-mono-token uppercase tracking-[0.22em] text-[var(--accent-brass)]">
              Scroll to Part the Proscenium Curtains
            </div>
            <button
              type="button"
              onClick={handleJumpToReveal}
              className="flex items-center gap-1.5 text-xs text-[var(--text-ivory)]/80 hover:text-[var(--accent-brass)] transition-colors cursor-pointer"
            >
              <span>
                {orientation === 'horizontal'
                  ? 'Horizontal Grand Drape Reveal'
                  : 'Vertical Mobile Drape Reveal'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
            </button>
          </div>
        )}
      </section>

      {/* ====================================================================
       * NEXT SECTION (AFTER PIN RELEASES): MOVIE GRID TEASER (PLACEHOLDER)
       * Deliverable specifies: "As curtains fully part, pin releases, page
       * scrolls normally into next section (movie grid teaser). No movie data
       * yet — placeholder title text."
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

        {/* 3-Column Placeholder Repertory Grid */}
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

                {/* Architectural 16:9 Screen Frame Placeholder */}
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

        {/* Private Loges & Seat Tier Architecture Summary Banner */}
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
