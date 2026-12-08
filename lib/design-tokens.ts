export interface ColorTokenSpec {
  id: string;
  cssVar: string;
  name: string;
  hex: string;
  rgb: string;
  category: 'core' | 'tier';
  role: string;
  usageNotes: string;
  borderHex?: string;
}

export interface TypeScaleSpec {
  level: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body' | 'caption';
  label: string;
  fontFamilyVar: '--font-display' | '--font-body';
  fontFamilyName: string;
  sizeCssVar: string;
  sizeRem: string;
  pxEquivalent: string;
  lineHeight: string;
  letterSpacing: string;
  weight: string;
  specimenText: string;
  architecturalUsage: string;
}

export interface ButtonStateSpec {
  variant: 'brass' | 'velvet';
  variantTitle: string;
  roleDescription: string;
  states: {
    state: 'default' | 'hover' | 'active';
    label: string;
    backgroundHex: string;
    textHex: string;
    borderHex: string;
    cssClass: string;
    caption: string;
  }[];
}

export interface SeatTierSpec {
  id: 'bronze' | 'silver' | 'gold' | 'premium';
  name: string;
  cssVar: string;
  primaryHex: string;
  trimHex: string;
  textHex: string;
  acousticZone: string;
  rowRange: string;
  reclineAngle: string;
  priceFormatted: string;
  materialDescription: string;
  pbrConfig: {
    PrimaryColor: number;
    TrimColor: number;
    UpholsteryRoughness: number;
    TrimMetalness: number;
    TrimRoughness: number;
    Sheen: number;
  };
}

export interface SpacingScaleSpec {
  token: string;
  multiplier: number;
  px: number;
  rem: string;
  architecturalRole: string;
}

/**
 * Parses a 6-digit hex color string into [r, g, b] in 0..255.
 */
export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

/**
 * Scales a hex color's RGB channels by a brightness factor (0..1) and returns uppercase hex.
 */
export function scaleHexBrightness(hex: string, factor: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const sr = clamp(r * factor).toString(16).padStart(2, '0');
  const sg = clamp(g * factor).toString(16).padStart(2, '0');
  const sb = clamp(b * factor).toString(16).padStart(2, '0');
  return `#${sr}${sg}${sb}`.toUpperCase();
}

/**
 * Computes the brightness ratio between a derived hex and a reference hex (in 0..1).
 */
export function computeBrightnessRatio(targetHex: string, referenceHex: string): number {
  const [tr, tg, tb] = hexToRgbTuple(targetHex);
  const [rr, rg, rb] = hexToRgbTuple(referenceHex);
  const targetMax = Math.max(tr, tg, tb);
  const refMax = Math.max(rr, rg, rb);
  if (refMax === 0) return 0;
  return Number((targetMax / refMax).toFixed(2));
}

/**
 * Computes WCAG 2.1 relative luminance and contrast ratio between two hex colors.
 */
export function computeRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeContrastRatio(hexA: string, hexB: string): number {
  const lumA = computeRelativeLuminance(hexA);
  const lumB = computeRelativeLuminance(hexB);
  const brightest = Math.max(lumA, lumB);
  const darkest = Math.min(lumA, lumB);
  return Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

/**
 * Validates that every spacing value adheres strictly to the 8px base unit scale.
 */
export function isEightPxMultiple(pxValue: number): boolean {
  return Number.isInteger(pxValue) && pxValue > 0 && pxValue % 8 === 0;
}

export const CORE_COLOR_TOKENS: ColorTokenSpec[] = [
  {
    id: 'bg-base',
    cssVar: '--bg-base',
    name: 'Auditorium Obsidian',
    hex: '#0A0908',
    rgb: '10, 9, 8',
    category: 'core',
    role: 'Primary Architectural Canvas',
    usageNotes: 'Near-black warm carbon backdrop; absorbs stray screen bounce without harsh digital #000000 contrast.',
  },
  {
    id: 'accent-brass',
    cssVar: '--accent-brass',
    name: 'Cast Architectural Brass',
    hex: '#C9A24B',
    rgb: '201, 162, 75',
    category: 'core',
    role: 'Primary CTA, Gold Tier & Trim',
    usageNotes: 'Unlacquered satin brass accent used strictly for primary booking actions, Gold tier badges, and Premium trim.',
  },
  {
    id: 'accent-velvet',
    cssVar: '--accent-velvet',
    name: 'Proscenium Velvet',
    hex: '#6B0F1A',
    rgb: '107, 15, 26',
    category: 'core',
    role: 'Hero Curtain & Hover States',
    usageNotes: 'Heavy acoustic stage drapery crimson; anchors secondary velvet controls, hover transitions, and Premium upholstery.',
  },
  {
    id: 'text-ivory',
    cssVar: '--text-ivory',
    name: 'Warm Archival Ivory',
    hex: '#EDE6D6',
    rgb: '237, 230, 214',
    category: 'core',
    role: 'Primary Editorial & Body Text',
    usageNotes: 'High-contrast warm parchment off-white (15.8:1 contrast against --bg-base) for effortless dark-room reading.',
  },
  {
    id: 'tier-bronze',
    cssVar: '--tier-bronze',
    name: 'Tier I · Bronze Patina',
    hex: '#50411E',
    rgb: '80, 65, 30',
    category: 'tier',
    role: 'Muted Brass (~40% Brightness)',
    usageNotes: 'Calibrated at exactly 40% brightness of --accent-brass (#C9A24B -> #50411E) for Front Parterre seating.',
  },
  {
    id: 'tier-silver',
    cssVar: '--tier-silver',
    name: 'Tier II · Silver Acoustic Steel',
    hex: '#8A8F99',
    rgb: '138, 143, 153',
    category: 'tier',
    role: 'Cool Steel Grey Specification',
    usageNotes: 'Machined cool steel grey finish designating Mid-Orchestra acoustic sweet-spot rows.',
  },
  {
    id: 'tier-gold',
    cssVar: '--tier-gold',
    name: 'Tier III · Gold Mezzanine',
    hex: '#C9A24B',
    rgb: '201, 162, 75',
    category: 'tier',
    role: 'Full --accent-brass Specification',
    usageNotes: 'Full-luminance cast brass specification designating elevated sightline Sovereign Mezzanine seating.',
  },
  {
    id: 'tier-premium',
    cssVar: '--tier-premium',
    name: 'Tier IV · Director’s Velvet & Brass',
    hex: '#6B0F1A',
    rgb: '107, 15, 26',
    borderHex: '#C9A24B',
    category: 'tier',
    role: '--accent-velvet + Brass Trim',
    usageNotes: 'Deep crimson velvet core enclosed in a 1.5px solid --accent-brass (#C9A24B) architectural bezel.',
  },
];

export const TYPE_SCALE_SPECS: TypeScaleSpec[] = [
  {
    level: 'h1',
    label: 'H1 · Marquee Headline',
    fontFamilyVar: '--font-display',
    fontFamilyName: 'Fraunces',
    sizeCssVar: '--text-h1-size',
    sizeRem: 'clamp(2.75rem, 4.5vw, 4.25rem)',
    pxEquivalent: '68px',
    lineHeight: '1.06',
    letterSpacing: '-0.02em',
    weight: '500 Medium',
    specimenText: 'The 70mm Sovereign Screening Room',
    architecturalUsage: 'Primary film premiere titles and single-screen marquee hero headers.',
  },
  {
    level: 'h2',
    label: 'H2 · Proscenium Section Header',
    fontFamilyVar: '--font-display',
    fontFamilyName: 'Fraunces',
    sizeCssVar: '--text-h2-size',
    sizeRem: 'clamp(2.125rem, 3.2vw, 3rem)',
    pxEquivalent: '48px',
    lineHeight: '1.12',
    letterSpacing: '-0.015em',
    weight: '500 Medium',
    specimenText: 'Acoustic Architecture & Private Loges',
    architecturalUsage: 'Major architectural chapter divisions, auditorium floorplan headers, and seasonal retrospectives.',
  },
  {
    level: 'h3',
    label: 'H3 · Curatorial Feature Title',
    fontFamilyVar: '--font-display',
    fontFamilyName: 'Fraunces',
    sizeCssVar: '--text-h3-size',
    sizeRem: 'clamp(1.625rem, 2.2vw, 2.25rem)',
    pxEquivalent: '36px',
    lineHeight: '1.18',
    letterSpacing: '-0.01em',
    weight: '500 Medium',
    specimenText: 'Restored Nitrate & Archival Prints',
    architecturalUsage: 'Director retrospectives, private champagne loge cards, and acoustic engineering callouts.',
  },
  {
    level: 'h4',
    label: 'H4 · Repertory Program Heading',
    fontFamilyVar: '--font-display',
    fontFamilyName: 'Fraunces',
    sizeCssVar: '--text-h4-size',
    sizeRem: '1.5rem',
    pxEquivalent: '24px',
    lineHeight: '1.25',
    letterSpacing: '-0.005em',
    weight: '600 SemiBold',
    specimenText: 'Evening Intermission & Sommelier Service',
    architecturalUsage: 'Showtime drawers, seat-tier comparison modals, and hospitality menu groupings.',
  },
  {
    level: 'h5',
    label: 'H5 · Salon Subheading',
    fontFamilyVar: '--font-display',
    fontFamilyName: 'Fraunces',
    sizeCssVar: '--text-h5-size',
    sizeRem: '1.25rem',
    pxEquivalent: '20px',
    lineHeight: '1.35',
    letterSpacing: '0em',
    weight: '500 Medium',
    specimenText: 'Dolby Atmos Reference Calibration · 118 Speakers',
    architecturalUsage: 'Technical projection notes, acoustic specifications, and booking summary headers.',
  },
  {
    level: 'h6',
    label: 'H6 · Editorial Rubric',
    fontFamilyVar: '--font-display',
    fontFamilyName: 'Fraunces',
    sizeCssVar: '--text-h6-size',
    sizeRem: '1rem',
    pxEquivalent: '16px',
    lineHeight: '1.40',
    letterSpacing: '0.04em',
    weight: '600 SemiBold',
    specimenText: 'Archival Provenance & Projectionist Notes',
    architecturalUsage: 'Compact subsection titles, seat-map legend headers, and curator attributions.',
  },
  {
    level: 'body',
    label: 'Body · Editorial Prose & UI Copy',
    fontFamilyVar: '--font-body',
    fontFamilyName: 'General Sans',
    sizeCssVar: '--text-body-size',
    sizeRem: '1rem',
    pxEquivalent: '16px',
    lineHeight: '1.65',
    letterSpacing: '0.01em',
    weight: '400 Regular',
    specimenText:
      'Every screening at TEJ’S is presented in our single 142-seat sanctuary, engineered with hand-tufted crimson velvet acoustic baffling, solid unlacquered brass Sightline balustrades, and dual 70mm reel-to-reel film projectors.',
    architecturalUsage: 'Synopsis paragraphs, seat descriptions, and transactional booking flows (65–72ch measure).',
  },
  {
    level: 'caption',
    label: 'Caption · Archival Index & Seat Telemetry',
    fontFamilyVar: '--font-body',
    fontFamilyName: 'General Sans',
    sizeCssVar: '--text-caption-size',
    sizeRem: '0.75rem',
    pxEquivalent: '12px',
    lineHeight: '1.50',
    letterSpacing: '0.08em',
    weight: '500 Medium',
    specimenText: 'REEL 04 · 24 FPS · ASPECT RATIO 2.20:1 TODD-AO · ROW D SEAT 08',
    architecturalUsage: 'Seat coordinates, aspect ratio notations, projection formats, and token metadata.',
  },
];

export const BUTTON_STATE_SPECS: ButtonStateSpec[] = [
  {
    variant: 'brass',
    variantTitle: 'Primary Action · Cast Brass (--accent-brass)',
    roleDescription: 'Reserved for primary transactional commitments: reserving seats, confirming private loges, and completing checkout.',
    states: [
      {
        state: 'default',
        label: 'Reserve Private Loge',
        backgroundHex: '#C9A24B',
        textHex: '#0A0908',
        borderHex: '#C9A24B',
        cssClass: 'btn-brass',
        caption: 'Default resting state: solid #C9A24B surface with #0A0908 obsidian typography (8.6:1 WCAG AAA contrast).',
      },
      {
        state: 'hover',
        label: 'Reserve Private Loge',
        backgroundHex: '#6B0F1A',
        textHex: '#EDE6D6',
        borderHex: '#C9A24B',
        cssClass: 'btn-brass btn-brass-forced-hover',
        caption: 'Hover transition (160ms): shifts into deep curtain velvet (#6B0F1A) framed by a luminous #C9A24B brass bezel.',
      },
      {
        state: 'active',
        label: 'Reserve Private Loge',
        backgroundHex: '#A88434',
        textHex: '#0A0908',
        borderHex: '#C9A24B',
        cssClass: 'btn-brass btn-brass-forced-active',
        caption: 'Active press state: burnished deep brass (#A88434) with 1px physical downward displacement.',
      },
    ],
  },
  {
    variant: 'velvet',
    variantTitle: 'Secondary Action · Proscenium Velvet (--accent-velvet)',
    roleDescription: 'Used for curatorial exploration: viewing 35mm/70mm trailer reels, inspecting sightlines, and browsing sommelier pairings.',
    states: [
      {
        state: 'default',
        label: 'Inspect Sightline & Acoustics',
        backgroundHex: '#6B0F1A',
        textHex: '#EDE6D6',
        borderHex: 'rgba(201, 162, 75, 0.45)',
        cssClass: 'btn-velvet',
        caption: 'Default resting state: deep crimson velvet (#6B0F1A) with warm ivory typography (#EDE6D6) and muted brass hairline.',
      },
      {
        state: 'hover',
        label: 'Inspect Sightline & Acoustics',
        backgroundHex: '#861321',
        textHex: '#EDE6D6',
        borderHex: '#C9A24B',
        cssClass: 'btn-velvet btn-velvet-forced-hover',
        caption: 'Hover transition (160ms): stage-lit crimson velvet (#861321) with full-luminance #C9A24B brass trim.',
      },
      {
        state: 'active',
        label: 'Inspect Sightline & Acoustics',
        backgroundHex: '#4D0A12',
        textHex: '#EDE6D6',
        borderHex: '#C9A24B',
        cssClass: 'btn-velvet btn-velvet-forced-active',
        caption: 'Active press state: shadowed burgundy velvet (#4D0A12) with crisp #C9A24B brass perimeter lock.',
      },
    ],
  },
];

export const SEAT_TIER_SPECS: SeatTierSpec[] = [
  {
    id: 'bronze',
    name: 'Bronze Parterre',
    cssVar: '--tier-bronze',
    primaryHex: '#50411E',
    trimHex: '#8C7235',
    textHex: '#EDE6D6',
    acousticZone: 'Front Orchestra · Immersive Screen Field',
    rowRange: 'Rows A – C · Seats 01–18',
    reclineAngle: '115° Articulated Backrest',
    priceFormatted: '$45',
    materialDescription: 'Muted patinated brass (~40% brightness of --accent-brass) with dark espresso wool bouclé upholstery.',
    pbrConfig: {
      PrimaryColor: 0x50411e,
      TrimColor: 0x7d642e,
      UpholsteryRoughness: 0.78,
      TrimMetalness: 0.72,
      TrimRoughness: 0.38,
      Sheen: 0.35,
    },
  },
  {
    id: 'silver',
    name: 'Silver Orchestra',
    cssVar: '--tier-silver',
    primaryHex: '#8A8F99',
    trimHex: '#B4B9C2',
    textHex: '#0A0908',
    acousticZone: 'Mid-Auditorium · Reference Panning Axis',
    rowRange: 'Rows D – G · Seats 01–22',
    reclineAngle: '125° Counterbalanced Recline',
    priceFormatted: '$65',
    materialDescription: 'Cool brushed steel grey (#8A8F99) chassis paired with charcoal slate nubuck and anodized side rails.',
    pbrConfig: {
      PrimaryColor: 0x5a5f68,
      TrimColor: 0x8a8f99,
      UpholsteryRoughness: 0.62,
      TrimMetalness: 0.88,
      TrimRoughness: 0.22,
      Sheen: 0.45,
    },
  },
  {
    id: 'gold',
    name: 'Gold Sovereign',
    cssVar: '--tier-gold',
    primaryHex: '#C9A24B',
    trimHex: '#E5C36E',
    textHex: '#0A0908',
    acousticZone: 'Elevated Center · THX & Atmos Sweet Spot',
    rowRange: 'Rows H – K · Seats 04–19',
    reclineAngle: '140° Motorized Zero-Gravity',
    priceFormatted: '$95',
    materialDescription: 'Full --accent-brass (#C9A24B) cast frame with warm camel full-grain calfskin and integrated glass side table.',
    pbrConfig: {
      PrimaryColor: 0x9e7b32,
      TrimColor: 0xc9a24b,
      UpholsteryRoughness: 0.48,
      TrimMetalness: 0.94,
      TrimRoughness: 0.16,
      Sheen: 0.6,
    },
  },
  {
    id: 'premium',
    name: 'Premium Director’s Loge',
    cssVar: '--tier-premium',
    primaryHex: '#6B0F1A',
    trimHex: '#C9A24B',
    textHex: '#EDE6D6',
    acousticZone: 'Private Balcony Box · Direct Optical Axis',
    rowRange: 'Row L · Twin Box Suites 01–08',
    reclineAngle: '165° Bespoke Ottoman Suite',
    priceFormatted: '$150',
    materialDescription: 'Deep proscenium velvet (--accent-velvet #6B0F1A) upholstery encased in hand-burnished --accent-brass (#C9A24B) trim.',
    pbrConfig: {
      PrimaryColor: 0x6b0f1a,
      TrimColor: 0xc9a24b,
      UpholsteryRoughness: 0.82,
      TrimMetalness: 0.96,
      TrimRoughness: 0.14,
      Sheen: 0.95,
    },
  },
];

export const SPACING_SCALE_SPECS: SpacingScaleSpec[] = [
  { token: '--space-1', multiplier: 1, px: 8, rem: '0.5rem', architecturalRole: 'Tight inline badge gaps & micro-trim offsets' },
  { token: '--space-2', multiplier: 2, px: 16, rem: '1.0rem', architecturalRole: 'Button vertical padding & compact control grouping' },
  { token: '--space-3', multiplier: 3, px: 24, rem: '1.5rem', architecturalRole: 'Standard card interior inset & grid gutter baseline' },
  { token: '--space-4', multiplier: 4, px: 32, rem: '2.0rem', architecturalRole: 'Button horizontal padding & specimen cell separation' },
  { token: '--space-5', multiplier: 5, px: 40, rem: '2.5rem', architecturalRole: 'Editorial callout padding & tier card breathing room' },
  { token: '--space-6', multiplier: 6, px: 48, rem: '3.0rem', architecturalRole: 'Sub-section vertical rhythm & gallery frame margins' },
  { token: '--space-8', multiplier: 8, px: 64, rem: '4.0rem', architecturalRole: 'Major container padding & luxury desktop column splits' },
  { token: '--space-10', multiplier: 10, px: 80, rem: '5.0rem', architecturalRole: 'Inter-chapter gallery pause & proscenium stage clearance' },
  { token: '--space-12', multiplier: 12, px: 96, rem: '6.0rem', architecturalRole: 'Primary architectural section division (desktop baseline)' },
];
