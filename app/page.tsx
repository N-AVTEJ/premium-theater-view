'use client';

import React, { useState } from 'react';
import TheaterRevealHero from '@/components/TheaterRevealHero';
import StyleGuideView from '@/components/StyleGuideView';

export default function HomePage() {
  const [showStyleGuide, setShowStyleGuide] = useState<boolean>(false);

  return (
    <div className="bg-[var(--bg-base)] min-h-screen">
      <TheaterRevealHero
        showStyleGuide={showStyleGuide}
        onToggleStyleGuide={() => setShowStyleGuide((prev) => !prev)}
      />
      {showStyleGuide && (
        <div className="border-t border-[rgba(201,162,75,0.35)]">
          <StyleGuideView embedded />
        </div>
      )}
    </div>
  );
}
