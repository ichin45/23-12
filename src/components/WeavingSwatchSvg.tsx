import React, { useId, useMemo } from 'react';
import { DishColorSwatch } from '../types';
import { buildWovenBlockSpans, WEAVING_GRID_SIZE } from '../data/dataLabConfig';

interface WeavingSwatchSvgProps {
  swatches: DishColorSwatch[];
  highlightedIndex?: number | null;
  ariaLabel?: string;
  className?: string;
}

/**
 * Minimalist 20x20 full-bleed color-block swatch with soft wool yarn texture.
 * Preserves pure borderless color bands (no dark outlines) while adding subtle
 * knitted rib shading and matte spun-wool fiber grain.
 */
export const WeavingSwatchSvg: React.FC<WeavingSwatchSvgProps> = ({
  swatches,
  highlightedIndex = null,
  ariaLabel = '20 by 20 wool yarn color swatch',
  className = 'w-full h-full block',
}) => {
  const uid = useId().replace(/:/g, '');
  const yarnPatternId = `wool-rib-${uid}`;
  const woolGrainId = `wool-grain-${uid}`;
  const clipId = `wool-clip-${uid}`;

  const rowBands = useMemo(
    () => buildWovenBlockSpans(swatches, WEAVING_GRID_SIZE),
    [swatches]
  );

  const cellSize = 12;
  const viewSize = WEAVING_GRID_SIZE * cellSize; // 240 x 240 (20 x 20 yarn units)

  return (
    <svg
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={ariaLabel}
      className={className}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width={viewSize} height={viewSize} />
        </clipPath>

        {/* Soft, borderless 12x12 yarn stitch rib shading (no outlines) */}
        <pattern
          id={yarnPatternId}
          width={cellSize}
          height={cellSize}
          patternUnits="userSpaceOnUse"
        >
          {/* Subtle vertical wale recess between stitches */}
          <rect x="0" y="0" width="1.2" height={cellSize} fill="rgba(0, 0, 0, 0.09)" />
          <rect x="10.8" y="0" width="1.2" height={cellSize} fill="rgba(0, 0, 0, 0.09)" />

          {/* Soft left & right knitted yarn leg highlights (borderless) */}
          <path
            d="M 1.4 0.8 C 1.2 4.2, 2.2 7.8, 3.8 11.2 C 4.5 11.7, 5.4 11.2, 5.4 10.2 C 5.3 6.8, 4.6 3.5, 4.0 0.6 C 3.3 0.1, 1.8 0.2, 1.4 0.8 Z"
            fill="rgba(255, 255, 255, 0.08)"
          />
          <path
            d="M 10.6 0.8 C 10.8 4.2, 9.8 7.8, 8.2 11.2 C 7.5 11.7, 6.6 11.2, 6.6 10.2 C 6.7 6.8, 7.4 3.5, 8.0 0.6 C 8.7 0.1, 10.2 0.2, 10.6 0.8 Z"
            fill="rgba(255, 255, 255, 0.06)"
          />

          {/* Soft center V-pocket and bottom tuck shadow */}
          <path
            d="M 4.4 0.4 L 7.6 0.4 L 6.0 5.4 Z"
            fill="rgba(0, 0, 0, 0.07)"
          />
          <path
            d="M 1.6 9.4 C 3.4 11.4, 8.6 11.4, 10.4 9.4 L 10.8 12.0 L 1.2 12.0 Z"
            fill="rgba(0, 0, 0, 0.08)"
          />

          {/* Whisper-soft diagonal spun yarn twist shading */}
          <path
            d="M 1.5 3.2 L 4.3 2.1 M 1.9 6.4 L 4.8 5.2 M 2.7 9.4 L 5.2 8.2"
            stroke="rgba(0, 0, 0, 0.07)"
            strokeWidth="0.9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 10.5 3.2 L 7.7 2.1 M 10.1 6.4 L 7.2 5.2 M 9.3 9.4 L 6.8 8.2"
            stroke="rgba(0, 0, 0, 0.07)"
            strokeWidth="0.9"
            strokeLinecap="round"
            fill="none"
          />
        </pattern>

        {/* Matte wool fiber surface grain */}
        <filter id={woolGrainId} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            seed="11"
            result="noise"
          />
          <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
        </filter>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Clean proportional color blocks */}
        {rowBands.map((band, idx) => {
          const isDimmed =
            highlightedIndex !== null && highlightedIndex !== band.swatchIndex;
          return (
            <rect
              key={`block-${idx}`}
              x={0}
              y={band.startCol * cellSize}
              width={viewSize}
              height={band.spanCols * cellSize}
              fill={band.hex}
              opacity={isDimmed ? 0.25 : 1}
              className="transition-opacity duration-150"
            />
          );
        })}

        {/* Soft borderless knit rib overlay */}
        <rect
          x="0"
          y="0"
          width={viewSize}
          height={viewSize}
          fill={`url(#${yarnPatternId})`}
          pointerEvents="none"
        />

        {/* Subtle wool fiber fuzz */}
        <rect
          x="0"
          y="0"
          width={viewSize}
          height={viewSize}
          filter={`url(#${woolGrainId})`}
          opacity="0.14"
          style={{ mixBlendMode: 'soft-light' }}
          pointerEvents="none"
        />
      </g>
    </svg>
  );
};
