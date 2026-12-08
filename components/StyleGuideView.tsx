'use client';

import React, { useState } from 'react';
import {
  CORE_COLOR_TOKENS,
  TYPE_SCALE_SPECS,
  BUTTON_STATE_SPECS,
  SEAT_TIER_SPECS,
  SPACING_SCALE_SPECS,
  computeContrastRatio,
  computeBrightnessRatio,
  ColorTokenSpec,
  SeatTierSpec,
} from '@/lib/design-tokens';
import TheaterSeat3DSpecimen from '@/components/TheaterSeat3DSpecimen';
import { Check, Copy, Sparkles, Sliders, Eye, Compass, Layers } from 'lucide-react';

const RAW_TOKENS_CSS_EXPORT = `:root {
  --bg-base: #0A0908;
  --accent-brass: #C9A24B;
  --accent-velvet: #6B0F1A;
  --text-ivory: #EDE6D6;
  --tier-bronze: #50411E; /* ~40% brightness of --accent-brass */
  --tier-silver: #8A8F99;
  --tier-gold: var(--accent-brass);
  --tier-premium: var(--accent-velvet);
  --tier-premium-trim: var(--accent-brass);
  --font-display: 'Fraunces', Georgia, serif;
  --font-body: 'General Sans', sans-serif;
  --space-unit: 8px;
}`;

export default function StyleGuideView({ embedded = false }: { embedded?: boolean }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [colorFilter, setColorFilter] = useState<'all' | 'core' | 'tier'>('all');
  const [activeTierId, setActiveTierId] = useState<SeatTierSpec['id']>('premium');
  const [customSpecimenText, setCustomSpecimenText] = useState<string>('');
  const [lastTriggeredButton, setLastTriggeredButton] = useState<string>(
    'Awaiting interaction — test the live Brass or Velvet controls below'
  );

  const handleCopyText = (id: string, textToCopy: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  const filteredColors = CORE_COLOR_TOKENS.filter((token) =>
    colorFilter === 'all' ? true : token.category === colorFilter
  );

  const bronzeRatioPercent = Math.round(
    computeBrightnessRatio('#50411E', '#C9A24B') * 100
  );

  return (
    <div className="min-h-screen bg-[#0A0908] text-[#EDE6D6] selection:bg-[#C9A24B] selection:text-[#0A0908]">
      {/* ====================================================================
       * TOP BAR CONTRACT: Strictly 3 zones separated by gap-8
       * Zone 1: Single text element Brand wordmark
       * Zone 2: 5 single-line navigation links
       * Zone 3: 1 primary CTA button
       * ==================================================================== */}
      {!embedded && (
        <header className="sticky top-0 z-40 flex items-center justify-between gap-8 px-6 lg:px-12 py-4 bg-[#0A0908]/95 border-b border-[rgba(237,230,214,0.11)]">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="font-display-token text-xl font-semibold tracking-tight text-[#EDE6D6] whitespace-nowrap shrink-0"
          >
            TEJ’S
          </a>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Design System Sections"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#A69E8E]"
          >
            <a
              href="#color-tokens"
              className="hover:text-[#EDE6D6] hover:underline underline-offset-8 decoration-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            >
              Color Tokens
            </a>
            <a
              href="#typography"
              className="hover:text-[#EDE6D6] hover:underline underline-offset-8 decoration-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            >
              Typography
            </a>
            <a
              href="#button-states"
              className="hover:text-[#EDE6D6] hover:underline underline-offset-8 decoration-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            >
              Button States
            </a>
            <a
              href="#seat-tiers"
              className="hover:text-[#EDE6D6] hover:underline underline-offset-8 decoration-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            >
              Seat Tiers
            </a>
            <a
              href="#spatial-specimen"
              className="hover:text-[#EDE6D6] hover:underline underline-offset-8 decoration-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            >
              3D Specimen
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleCopyText('header-tokens-css', RAW_TOKENS_CSS_EXPORT)}
              className="btn-brass px-4 py-2 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
            >
              {copiedId === 'header-tokens-css' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied tokens.css</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy tokens.css</span>
                </>
              )}
            </button>
          </div>
        </header>
      )}

      <main id="top" className="relative">
        {/* ====================================================================
         * HERO SECTION: Warm Radial Stage Spotlight Illumination
         * ==================================================================== */}
        <section className="relative overflow-hidden border-b border-[rgba(237,230,214,0.11)] bg-proscenium-glow">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-12 pt-16 pb-20 lg:pt-24 lg:pb-28 bg-stage-spotlight">
            <div className="max-w-3xl">
              {/* Clean unboxed editorial metadata with · separators (Zero-Pill Discipline) */}
              <div className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-[0.14em] text-[#C9A24B]">
                <span>Foundational Design System</span>
                <span aria-hidden="true">·</span>
                <span>Phase 01 Locked Specification</span>
                <span aria-hidden="true">·</span>
                <span>Single-Screen Sanctuary</span>
              </div>

              <h1
                className="mt-6 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h1-size)',
                  lineHeight: 'var(--text-h1-line)',
                  letterSpacing: 'var(--text-h1-track)',
                }}
              >
                TEJ’S Premium Theater Architectural Style Guide
              </h1>

              <p className="mt-6 text-base lg:text-lg text-[#EDE6D6]/85 max-w-2xl leading-relaxed">
                Crafted for a private 142-seat 70mm screening sanctuary. Replaces generic digital templates with warm obsidian darkness, unlacquered cast brass, acoustic proscenium velvet, and radial stage-spotlight illumination.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <a
                  href="#color-tokens"
                  className="btn-brass px-6 py-3 text-xs font-semibold tracking-widest uppercase whitespace-nowrap shrink-0"
                >
                  Inspect Token Specification
                </a>
                <a
                  href="#spatial-specimen"
                  className="btn-velvet px-6 py-3 text-xs font-semibold tracking-widest uppercase whitespace-nowrap shrink-0"
                >
                  Launch 3D Seat & Stage Atelier
                </a>
              </div>
            </div>

            {/* Architectural Specification Strip (Full-width 4-column grid below hero) */}
            <dl className="mt-16 pt-10 border-t border-[rgba(237,230,214,0.11)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <dt className="text-xs uppercase tracking-widest text-[#A69E8E]">
                  Primary Canvas & Contrast
                </dt>
                <dd className="mt-2 font-mono-token text-lg text-[#EDE6D6]">
                  #0A0908 · 15.8:1 AAA
                </dd>
                <p className="mt-1 text-xs text-[#A69E8E]">
                  Warm carbon obsidian paired with #EDE6D6 ivory prose
                </p>
              </div>

              <div>
                <dt className="text-xs uppercase tracking-widest text-[#A69E8E]">
                  Typographic Pairing
                </dt>
                <dd className="mt-2 font-display-token text-lg text-[#EDE6D6]">
                  Fraunces & General Sans
                </dd>
                <p className="mt-1 text-xs text-[#A69E8E]">
                  --font-display editorial serif + --font-body geometric UI
                </p>
              </div>

              <div>
                <dt className="text-xs uppercase tracking-widest text-[#A69E8E]">
                  Spatial Cadence
                </dt>
                <dd className="mt-2 font-mono-token text-lg text-[#EDE6D6]">
                  8px Base Unit Scale
                </dd>
                <p className="mt-1 text-xs text-[#A69E8E]">
                  Strict multiples from 8px (--space-1) to 128px (--space-16)
                </p>
              </div>

              <div>
                <dt className="text-xs uppercase tracking-widest text-[#A69E8E]">
                  Illumination Discipline
                </dt>
                <dd className="mt-2 font-display-token text-lg text-[#C9A24B]">
                  Radial Warm-Spotlight
                </dd>
                <p className="mt-1 text-xs text-[#A69E8E]">
                  Amber center to transparent edge; zero diagonal or purple hues
                </p>
              </div>
            </dl>
          </div>
        </section>

        {/* ====================================================================
         * SECTION 01: COLOR TOKENS & ARCHITECTURAL SWATCHES
         * ==================================================================== */}
        <section
          id="color-tokens"
          className="max-w-[1280px] mx-auto px-6 lg:px-12 py-20 lg:py-24 border-b border-[rgba(237,230,214,0.11)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>01. Color Architecture</span>
                <span aria-hidden="true">·</span>
                <span>CSS Custom Properties</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h2-size)',
                  lineHeight: 'var(--text-h2-line)',
                  letterSpacing: 'var(--text-h2-track)',
                }}
              >
                Chromatic Tokens & Surface Calibration
              </h2>
            </div>

            {/* Interactive Segmented Filter Controls */}
            <div
              role="group"
              aria-label="Filter Color Tokens"
              className="flex items-center gap-1 p-1 bg-[#12100E] border border-[rgba(237,230,214,0.12)] self-start lg:self-auto"
            >
              <button
                type="button"
                onClick={() => setColorFilter('all')}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colorFilter === 'all'
                    ? 'bg-[#C9A24B] text-[#0A0908]'
                    : 'text-[#A69E8E] hover:text-[#EDE6D6]'
                }`}
              >
                All Tokens (8)
              </button>
              <button
                type="button"
                onClick={() => setColorFilter('core')}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colorFilter === 'core'
                    ? 'bg-[#C9A24B] text-[#0A0908]'
                    : 'text-[#A69E8E] hover:text-[#EDE6D6]'
                }`}
              >
                Core Palette (4)
              </button>
              <button
                type="button"
                onClick={() => setColorFilter('tier')}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colorFilter === 'tier'
                    ? 'bg-[#C9A24B] text-[#0A0908]'
                    : 'text-[#A69E8E] hover:text-[#EDE6D6]'
                }`}
              >
                Seat-Tier Tokens (4)
              </button>
            </div>
          </div>

          {/* Swatch Grid (Single-level elevation, generous 32px gap, hairline borders) */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {filteredColors.map((token: ColorTokenSpec) => {
              const contrastVsBase = computeContrastRatio(token.hex, '#0A0908');
              const isCopied = copiedId === token.id;
              return (
                <article
                  key={token.id}
                  className="bg-[#12100E] border border-[rgba(237,230,214,0.12)] flex flex-col justify-between"
                  data-testid={`color-swatch-${token.id}`}
                >
                  <div>
                    {/* Visual Color Field */}
                    <div
                      className="h-36 w-full relative flex flex-col justify-between p-4 border-b border-[rgba(237,230,214,0.12)]"
                      style={{
                        backgroundColor: `var(${token.cssVar})`,
                        boxShadow: token.borderHex
                          ? `inset 0 0 0 2px ${token.borderHex}`
                          : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-mono-token text-xs px-2 py-0.5"
                          style={{
                            backgroundColor: 'rgba(10, 9, 8, 0.78)',
                            color: '#EDE6D6',
                          }}
                        >
                          {token.hex}
                        </span>
                        {token.id === 'tier-bronze' && (
                          <span
                            className="font-mono-token text-[11px] px-2 py-0.5"
                            style={{
                              backgroundColor: 'rgba(10, 9, 8, 0.85)',
                              color: '#C9A24B',
                            }}
                          >
                            {bronzeRatioPercent}% Brass Brightness
                          </span>
                        )}
                        {token.borderHex && (
                          <span
                            className="font-mono-token text-[11px] px-2 py-0.5"
                            style={{
                              backgroundColor: 'rgba(10, 9, 8, 0.85)',
                              color: '#C9A24B',
                            }}
                          >
                            + #C9A24B Trim
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <span
                          className="font-mono-token text-[11px] px-2 py-0.5"
                          style={{
                            backgroundColor: 'rgba(10, 9, 8, 0.78)',
                            color: '#A69E8E',
                          }}
                        >
                          RGB({token.rgb})
                        </span>
                        <span
                          className="font-mono-token text-[11px] px-2 py-0.5"
                          style={{
                            backgroundColor: 'rgba(10, 9, 8, 0.78)',
                            color: '#EDE6D6',
                          }}
                        >
                          {contrastVsBase}:1
                        </span>
                      </div>
                    </div>

                    {/* Token Metadata */}
                    <div className="p-6">
                      <div className="font-mono-token text-xs text-[#C9A24B]">
                        {token.cssVar}
                      </div>
                      <h3 className="mt-1 font-display-token text-lg font-medium text-[#EDE6D6]">
                        {token.name}
                      </h3>
                      <div className="mt-1 text-xs text-[#A69E8E]">
                        {token.role}
                      </div>
                      <p className="mt-3 text-xs text-[#EDE6D6]/75 leading-relaxed">
                        {token.usageNotes}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Copy Token Footer */}
                  <div className="px-6 py-3.5 border-t border-[rgba(237,230,214,0.08)] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleCopyText(token.id, `var(${token.cssVar})`)}
                      className="text-xs font-mono-token text-[#A69E8E] hover:text-[#C9A24B] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#C9A24B]" />
                          <span className="text-[#C9A24B]">Copied CSS Var</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>var({token.cssVar})</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyText(`${token.id}-hex`, token.hex)}
                      className="text-xs font-mono-token text-[#A69E8E] hover:text-[#EDE6D6] px-2 py-0.5 bg-[#0A0908] border border-[rgba(237,230,214,0.1)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedId === `${token.id}-hex` ? 'Copied' : token.hex}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ====================================================================
         * SECTION 02: TYPOGRAPHY & EDITORIAL TYPE SCALE (H1-H6, BODY, CAPTION)
         * ==================================================================== */}
        <section
          id="typography"
          className="max-w-[1280px] mx-auto px-6 lg:px-12 py-20 lg:py-24 border-b border-[rgba(237,230,214,0.11)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>02. Typographic Scale</span>
                <span aria-hidden="true">·</span>
                <span>--font-display & --font-body</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h2-size)',
                  lineHeight: 'var(--text-h2-line)',
                  letterSpacing: 'var(--text-h2-track)',
                }}
              >
                Editorial Serif & Geometric UI Hierarchy
              </h2>
            </div>

            {/* Interactive Live Type Tester Input */}
            <div className="w-full lg:w-96">
              <label
                htmlFor="specimen-custom-input"
                className="block text-xs uppercase tracking-wider text-[#A69E8E] mb-1.5"
              >
                Live Marquee Specimen Override
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="specimen-custom-input"
                  type="text"
                  value={customSpecimenText}
                  onChange={(e) => setCustomSpecimenText(e.target.value)}
                  placeholder="Type custom premiere title to preview..."
                  className="w-full px-3.5 py-2 text-xs bg-[#12100E] text-[#EDE6D6] border border-[rgba(201,162,75,0.35)] focus:border-[#C9A24B] focus:outline-none"
                />
                {customSpecimenText && (
                  <button
                    type="button"
                    onClick={() => setCustomSpecimenText('')}
                    className="px-3 py-2 text-xs text-[#A69E8E] hover:text-[#EDE6D6] bg-[#12100E] border border-[rgba(237,230,214,0.15)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Font Family Token Cards */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="p-8 bg-[#12100E] border border-[rgba(237,230,214,0.12)]">
              <div className="flex items-center justify-between text-xs text-[#C9A24B] font-mono-token">
                <span>--font-display</span>
                <span>Display / Marquee Headers (H1–H6)</span>
              </div>
              <div className="mt-4 font-display-token text-4xl font-medium text-[#EDE6D6]">
                Fraunces Editorial Serif
              </div>
              <p className="mt-3 text-sm text-[#A69E8E] leading-relaxed">
                High-contrast optical old-style serif with dramatic terminals and theatrical authority. Reserved exclusively for marquee titles, architectural chapters, and curatorial headings.
              </p>
              <div className="mt-6 pt-4 border-t border-[rgba(237,230,214,0.08)] font-display-token text-lg tracking-wide text-[#EDE6D6]/90">
                ABCDEFGHIJKLMNOPQRSTUVWXYZ · abcdefghijklmnopqrstuvwxyz · 0123456789
              </div>
            </div>

            <div className="p-8 bg-[#12100E] border border-[rgba(237,230,214,0.12)]">
              <div className="flex items-center justify-between text-xs text-[#C9A24B] font-mono-token">
                <span>--font-body</span>
                <span>Body Prose / UI Controls / Captions</span>
              </div>
              <div className="mt-4 font-body-token text-4xl font-medium text-[#EDE6D6]">
                General Sans UI
              </div>
              <p className="mt-3 text-sm text-[#A69E8E] leading-relaxed">
                Crisp neo-grotesque geometric sans-serif engineered for dark-room legibility at 12px–16px. Paired with +0.01em dark-mode optical tracking compensation.
              </p>
              <div className="mt-6 pt-4 border-t border-[rgba(237,230,214,0.08)] font-body-token text-lg tracking-wide text-[#EDE6D6]/90">
                ABCDEFGHIJKLMNOPQRSTUVWXYZ · abcdefghijklmnopqrstuvwxyz · 0123456789
              </div>
            </div>
          </div>

          {/* Complete Type Scale Matrix: H1, H2, H3, H4, H5, H6, Body, Caption */}
          <div className="mt-12 divide-y divide-[rgba(237,230,214,0.11)] border-t border-b border-[rgba(237,230,214,0.11)]">
            {TYPE_SCALE_SPECS.map((spec) => {
              const displayString =
                customSpecimenText.trim().length > 0 && spec.level !== 'body'
                  ? customSpecimenText
                  : spec.specimenText;

              const isDisplay = spec.fontFamilyVar === '--font-display';

              return (
                <div
                  key={spec.level}
                  className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline"
                  data-testid={`type-scale-${spec.level}`}
                >
                  {/* Left Column: Technical Spec & Token Metrics */}
                  <div className="lg:col-span-4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-token text-xs font-semibold uppercase text-[#C9A24B]">
                        {spec.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-token text-[#A69E8E]">
                      <span>{spec.fontFamilyName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{spec.pxEquivalent}</span>
                      <span aria-hidden="true">·</span>
                      <span>LH {spec.lineHeight}</span>
                      <span aria-hidden="true">·</span>
                      <span>Track {spec.letterSpacing}</span>
                    </div>
                    <div className="text-xs text-[#787062] pt-1">
                      {spec.architecturalUsage}
                    </div>
                  </div>

                  {/* Right Column: Live Rendered Typography Specimen */}
                  <div className="lg:col-span-8">
                    {spec.level === 'h1' && (
                      <h1
                        className="font-display-token font-medium text-[#EDE6D6]"
                        style={{
                          fontSize: 'var(--text-h1-size)',
                          lineHeight: 'var(--text-h1-line)',
                          letterSpacing: 'var(--text-h1-track)',
                        }}
                      >
                        {displayString}
                      </h1>
                    )}
                    {spec.level === 'h2' && (
                      <h2
                        className="font-display-token font-medium text-[#EDE6D6]"
                        style={{
                          fontSize: 'var(--text-h2-size)',
                          lineHeight: 'var(--text-h2-line)',
                          letterSpacing: 'var(--text-h2-track)',
                        }}
                      >
                        {displayString}
                      </h2>
                    )}
                    {spec.level === 'h3' && (
                      <h3
                        className="font-display-token font-medium text-[#EDE6D6]"
                        style={{
                          fontSize: 'var(--text-h3-size)',
                          lineHeight: 'var(--text-h3-line)',
                          letterSpacing: 'var(--text-h3-track)',
                        }}
                      >
                        {displayString}
                      </h3>
                    )}
                    {spec.level === 'h4' && (
                      <h4
                        className="font-display-token font-semibold text-[#EDE6D6]"
                        style={{
                          fontSize: 'var(--text-h4-size)',
                          lineHeight: 'var(--text-h4-line)',
                          letterSpacing: 'var(--text-h4-track)',
                        }}
                      >
                        {displayString}
                      </h4>
                    )}
                    {spec.level === 'h5' && (
                      <h5
                        className="font-display-token font-medium text-[#EDE6D6]"
                        style={{
                          fontSize: 'var(--text-h5-size)',
                          lineHeight: 'var(--text-h5-line)',
                          letterSpacing: 'var(--text-h5-track)',
                        }}
                      >
                        {displayString}
                      </h5>
                    )}
                    {spec.level === 'h6' && (
                      <h6
                        className="font-display-token font-semibold uppercase text-[#C9A24B]"
                        style={{
                          fontSize: 'var(--text-h6-size)',
                          lineHeight: 'var(--text-h6-line)',
                          letterSpacing: 'var(--text-h6-track)',
                        }}
                      >
                        {displayString}
                      </h6>
                    )}
                    {spec.level === 'body' && (
                      <p
                        className="font-body-token text-[#EDE6D6] max-w-2xl"
                        style={{
                          fontSize: 'var(--text-body-size)',
                          lineHeight: 'var(--text-body-line)',
                          letterSpacing: 'var(--text-body-track)',
                        }}
                      >
                        {displayString}
                      </p>
                    )}
                    {spec.level === 'caption' && (
                      <p
                        className="font-body-token uppercase text-[#A69E8E]"
                        style={{
                          fontSize: 'var(--text-caption-size)',
                          lineHeight: 'var(--text-caption-line)',
                          letterSpacing: 'var(--text-caption-track)',
                        }}
                      >
                        {displayString}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ====================================================================
         * SECTION 03: BUTTON STATES (DEFAULT / HOVER / ACTIVE IN BRASS + VELVET)
         * ==================================================================== */}
        <section
          id="button-states"
          className="max-w-[1280px] mx-auto px-6 lg:px-12 py-20 lg:py-24 border-b border-[rgba(237,230,214,0.11)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>03. Action Affordances</span>
                <span aria-hidden="true">·</span>
                <span>160ms Settling Curve</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h2-size)',
                  lineHeight: 'var(--text-h2-line)',
                  letterSpacing: 'var(--text-h2-track)',
                }}
              >
                Button State Matrix: Cast Brass & Proscenium Velvet
              </h2>
            </div>

            <div className="text-xs font-mono-token text-[#C9A24B] bg-[#12100E] px-4 py-2.5 border border-[rgba(201,162,75,0.28)]">
              {lastTriggeredButton}
            </div>
          </div>

          <div className="mt-12 space-y-12">
            {BUTTON_STATE_SPECS.map((group) => (
              <div
                key={group.variant}
                className="p-8 bg-[#12100E] border border-[rgba(237,230,214,0.12)]"
                data-testid={`button-matrix-${group.variant}`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[rgba(237,230,214,0.1)]">
                  <div>
                    <h3 className="font-display-token text-2xl font-medium text-[#EDE6D6]">
                      {group.variantTitle}
                    </h3>
                    <p className="mt-1 text-sm text-[#A69E8E]">{group.roleDescription}</p>
                  </div>
                  <span className="font-mono-token text-xs uppercase tracking-widest text-[#C9A24B]">
                    Padding: 16px × 32px (1:2 Ratio)
                  </span>
                </div>

                {/* 3 Locked State Columns: Default, Hover, Active */}
                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                  {group.states.map((st) => (
                    <div
                      key={`${group.variant}-${st.state}`}
                      className="p-6 bg-[#0A0908] border border-[rgba(237,230,214,0.1)] flex flex-col justify-between gap-6"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-mono-token">
                          <span className="uppercase tracking-widest text-[#C9A24B]">
                            State: {st.state.toUpperCase()}
                          </span>
                          <span className="text-[#A69E8E]">{st.backgroundHex}</span>
                        </div>

                        {/* Rendered Button in Locked State */}
                        <div className="my-8 flex items-center justify-center py-6 bg-footlight-warm border border-[rgba(237,230,214,0.06)]">
                          <button
                            type="button"
                            onClick={() =>
                              setLastTriggeredButton(
                                `Triggered ${group.variant.toUpperCase()} [${st.state.toUpperCase()}] — "${st.label}"`
                              )
                            }
                            className={`${st.cssClass} px-8 py-4 text-xs font-semibold tracking-widest uppercase whitespace-nowrap shrink-0 cursor-pointer`}
                          >
                            {st.label}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 pt-3 border-t border-[rgba(237,230,214,0.08)]">
                        <div className="flex items-center justify-between text-[11px] font-mono-token text-[#A69E8E]">
                          <span>Surface: {st.backgroundHex}</span>
                          <span>Text: {st.textHex}</span>
                        </div>
                        <p className="text-xs text-[#EDE6D6]/75 leading-relaxed">
                          {st.caption}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ====================================================================
         * SECTION 04: SEAT-TIER BADGES (ONE SAMPLE SEAT-TIER BADGE PER TIER)
         * Bronze, Silver, Gold, and Premium (Velvet + Brass Trim)
         * ==================================================================== */}
        <section
          id="seat-tiers"
          className="max-w-[1280px] mx-auto px-6 lg:px-12 py-20 lg:py-24 border-b border-[rgba(237,230,214,0.11)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>04. Auditorium Hierarchy</span>
                <span aria-hidden="true">·</span>
                <span>Four Locked Tier Specifications</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h2-size)',
                  lineHeight: 'var(--text-h2-line)',
                  letterSpacing: 'var(--text-h2-track)',
                }}
              >
                Sample Seat-Tier Badges & Acoustic Zones
              </h2>
            </div>

            <p className="text-xs text-[#A69E8E] max-w-md">
              Select any tier card below to synchronize its live PBR upholstery and metallic trim inside the 3D Seat Specimen Atelier.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {SEAT_TIER_SPECS.map((tier) => {
              const isSelected = activeTierId === tier.id;
              return (
                <div
                  key={tier.id}
                  onClick={() => setActiveTierId(tier.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTierId(tier.id);
                    }
                  }}
                  data-testid={`seat-tier-card-${tier.id}`}
                  className={`p-6 bg-[#12100E] border transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#C9A24B]'
                      : 'border-[rgba(237,230,214,0.12)] hover:border-[rgba(201,162,75,0.5)]'
                  }`}
                >
                  <div>
                    {/* Architectural Sample Seat-Tier Badge Specimen */}
                    <div className="py-8 px-4 bg-[#0A0908] border border-[rgba(237,230,214,0.08)] flex items-center justify-center bg-footlight-warm">
                      {tier.id === 'bronze' && (
                        <div
                          data-testid="seat-badge-bronze"
                          className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: 'var(--tier-bronze)',
                            color: 'var(--text-ivory)',
                            border: '1px solid #8C7235',
                          }}
                        >
                          <span
                            className="w-2 h-2 rotate-45"
                            style={{ backgroundColor: '#D4B56A' }}
                          />
                          <span>TIER I · BRONZE</span>
                        </div>
                      )}

                      {tier.id === 'silver' && (
                        <div
                          data-testid="seat-badge-silver"
                          className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: 'var(--tier-silver)',
                            color: '#0A0908',
                            border: '1px solid #C4C9D4',
                          }}
                        >
                          <span
                            className="w-2 h-2 rotate-45"
                            style={{ backgroundColor: '#0A0908' }}
                          />
                          <span>TIER II · SILVER</span>
                        </div>
                      )}

                      {tier.id === 'gold' && (
                        <div
                          data-testid="seat-badge-gold"
                          className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: 'var(--tier-gold)',
                            color: '#0A0908',
                            border: '1px solid #F0D078',
                          }}
                        >
                          <span
                            className="w-2 h-2 rotate-45"
                            style={{ backgroundColor: '#0A0908' }}
                          />
                          <span>TIER III · GOLD</span>
                        </div>
                      )}

                      {tier.id === 'premium' && (
                        <div
                          data-testid="seat-badge-premium"
                          className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: 'var(--tier-premium)',
                            color: 'var(--text-ivory)',
                            border: '2px solid var(--accent-brass)',
                            boxShadow: 'inset 0 0 0 1px rgba(201, 162, 75, 0.35)',
                          }}
                        >
                          <span
                            className="w-2 h-2 rotate-45"
                            style={{ backgroundColor: 'var(--accent-brass)' }}
                          />
                          <span>TIER IV · PREMIUM</span>
                        </div>
                      )}
                    </div>

                    {/* Tier Specification Details */}
                    <div className="mt-6">
                      <div className="flex items-center justify-between text-xs font-mono-token text-[#C9A24B]">
                        <span>{tier.cssVar}</span>
                        <span>{tier.priceFormatted} / Seat</span>
                      </div>

                      <h3 className="mt-2 font-display-token text-xl font-medium text-[#EDE6D6]">
                        {tier.name}
                      </h3>

                      <div className="mt-2 text-xs text-[#A69E8E]">
                        {tier.rowRange} · {tier.reclineAngle}
                      </div>

                      <p className="mt-3 text-xs text-[#EDE6D6]/75 leading-relaxed">
                        {tier.materialDescription}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[rgba(237,230,214,0.08)] flex items-center justify-between text-xs">
                    <span className="font-mono-token text-[#A69E8E]">
                      {tier.primaryHex}
                    </span>
                    <span className="text-[#C9A24B] font-medium">
                      {isSelected ? 'Active in 3D Atelier' : 'Inspect in 3D →'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ====================================================================
         * SECTION 05: 8PX SPACING GRID & WARM RADIAL STAGE SPOTLIGHT GRADIENTS
         * ==================================================================== */}
        <section
          id="spacing-and-lighting"
          className="max-w-[1280px] mx-auto px-6 lg:px-12 py-20 lg:py-24 border-b border-[rgba(237,230,214,0.11)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left 7 Columns: 8px Base Unit Scale */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>05. Spatial Rhythm</span>
                <span aria-hidden="true">·</span>
                <span>--space-unit: 8px</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h3-size)',
                  lineHeight: 'var(--text-h3-line)',
                  letterSpacing: 'var(--text-h3-track)',
                }}
              >
                8px Base Unit Architectural Scale
              </h2>
              <p className="mt-3 text-sm text-[#A69E8E] max-w-xl">
                Luxury digital architecture demands unhurried negative space. Every margin, padding, and structural grid gutter is locked to strict integer multiples of 8px.
              </p>

              <div className="mt-8 space-y-4 bg-[#12100E] p-6 border border-[rgba(237,230,214,0.12)]">
                {SPACING_SCALE_SPECS.map((sp) => (
                  <div
                    key={sp.token}
                    className="grid grid-cols-12 items-center gap-4 text-xs"
                  >
                    <div className="col-span-3 font-mono-token text-[#C9A24B]">
                      {sp.token}
                    </div>
                    <div className="col-span-2 font-mono-token text-[#EDE6D6]">
                      {sp.px}px ({sp.rem})
                    </div>
                    <div className="col-span-4 flex items-center">
                      <div
                        className="h-3 bg-[#C9A24B]/80 border border-[#C9A24B]"
                        style={{ width: `${sp.px}px` }}
                      />
                    </div>
                    <div className="col-span-3 text-[#A69E8E] truncate" title={sp.architecturalRole}>
                      {sp.architecturalRole}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 5 Columns: Warm-Spotlight Stage Lighting Gradients */}
            <div className="lg:col-span-5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>06. Stage Illumination</span>
                <span aria-hidden="true">·</span>
                <span>Radial Spotlight Only</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h3-size)',
                  lineHeight: 'var(--text-h3-line)',
                  letterSpacing: 'var(--text-h3-track)',
                }}
              >
                Warm Radial Stage Lighting
              </h2>
              <p className="mt-3 text-sm text-[#A69E8E]">
                Linear diagonal gradients and cool purple/blue hues are strictly prohibited. Illumination emanates exclusively from radial warm-amber focal emitters fading into #0A0908 obsidian.
              </p>

              <div className="mt-8 space-y-6">
                <div className="p-6 bg-[#0A0908] border border-[rgba(237,230,214,0.12)] bg-stage-spotlight">
                  <div className="font-mono-token text-xs text-[#C9A24B]">
                    --gradient-stage-spotlight
                  </div>
                  <div className="mt-1 font-display-token text-lg text-[#EDE6D6]">
                    Overhead Proscenium Key Light
                  </div>
                  <p className="mt-2 font-mono-token text-[11px] text-[#A69E8E]">
                    radial-gradient(circle at 50% 35%, rgba(201,162,75,0.24) 0%, transparent 72%)
                  </p>
                </div>

                <div className="p-6 bg-[#0A0908] border border-[rgba(237,230,214,0.12)] bg-proscenium-glow">
                  <div className="font-mono-token text-xs text-[#C9A24B]">
                    --gradient-proscenium-glow
                  </div>
                  <div className="mt-1 font-display-token text-lg text-[#EDE6D6]">
                    Curtain Warm Bounce & Velvet Wash
                  </div>
                  <p className="mt-2 font-mono-token text-[11px] text-[#A69E8E]">
                    radial-gradient(ellipse 70% 50% at 50% 0%, rgba(201,162,75,0.20) 0%, rgba(107,15,26,0.14) 45%, transparent 80%)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
         * SECTION 06: THREE.JS 3D SEAT & STAGE MATERIAL SPECIMEN ATELIER
         * ==================================================================== */}
        <section
          id="spatial-specimen"
          className="max-w-[1280px] mx-auto px-6 lg:px-12 py-20 lg:py-24"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#C9A24B]">
                <span>07. Spatial PBR Verification</span>
                <span aria-hidden="true">·</span>
                <span>Three.js Composite 11-Part Model</span>
              </div>
              <h2
                className="mt-3 font-display-token font-medium text-[#EDE6D6]"
                style={{
                  fontSize: 'var(--text-h2-size)',
                  lineHeight: 'var(--text-h2-line)',
                  letterSpacing: 'var(--text-h2-track)',
                }}
              >
                3D Seat-Tier & Stage Spotlight Specimen
              </h2>
            </div>

            <p className="text-xs text-[#A69E8E] max-w-md">
              Inspect how `--tier-bronze`, `--tier-silver`, `--tier-gold`, and `--tier-premium` interact with studio PBR lighting, procedural diamond-tuft velvet bump maps, and anisotropic cast brass.
            </p>
          </div>

          <TheaterSeat3DSpecimen
            activeTierId={activeTierId}
            onSelectTier={(id) => setActiveTierId(id)}
          />
        </section>
      </main>

      {/* ====================================================================
       * QUIET ARCHITECTURAL FOOTER (No telemetry tickers or fake engines)
       * ==================================================================== */}
      <footer className="border-t border-[rgba(237,230,214,0.11)] bg-[#0A0908] py-12 px-6 lg:px-12">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[#A69E8E]">
          <div className="flex items-center gap-3">
            <span className="font-display-token text-sm text-[#EDE6D6] font-medium">
              TEJ’S PREMIUM THEATER
            </span>
            <span aria-hidden="true">·</span>
            <span>Foundational Design System & Token Specification</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#color-tokens" className="hover:text-[#EDE6D6] transition-colors">
              Tokens
            </a>
            <a href="#typography" className="hover:text-[#EDE6D6] transition-colors">
              Typography
            </a>
            <a href="#button-states" className="hover:text-[#EDE6D6] transition-colors">
              Buttons
            </a>
            <a href="#seat-tiers" className="hover:text-[#EDE6D6] transition-colors">
              Seat Tiers
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
