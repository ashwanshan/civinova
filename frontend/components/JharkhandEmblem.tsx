import React from 'react';

interface JharkhandEmblemProps {
  className?: string;
  size?: number;
}

export const JharkhandEmblem: React.FC<JharkhandEmblemProps> = ({
  className = 'w-16 h-16',
  size = 64,
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="CiviNova Societal Challenge & Innovation Emblem"
    >
      {/* Outer Dark Green Circular Ring */}
      <circle cx="100" cy="100" r="96" fill="#006837" stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="100" cy="100" r="92" fill="none" stroke="#d4af37" strokeWidth="1.5" />

      {/* Outer White Band with Official Text */}
      <circle cx="100" cy="100" r="88" fill="#ffffff" />
      <circle cx="100" cy="100" r="72" fill="#006837" />

      {/* Curved Text Paths */}
      <defs>
        <path
          id="topTextPath"
          d="M 28 100 A 72 72 0 0 1 172 100"
          fill="none"
        />
        <path
          id="bottomTextPath"
          d="M 172 100 A 72 72 0 0 1 28 100"
          fill="none"
        />
      </defs>

      <text
        fill="#006837"
        fontSize="11"
        fontWeight="900"
        fontFamily="sans-serif"
        letterSpacing="1.2"
      >
        <textPath href="#topTextPath" startOffset="50%" textAnchor="middle">
          CIVINOVA PLATFORM
        </textPath>
      </text>

      <text
        fill="#006837"
        fontSize="11.5"
        fontWeight="900"
        fontFamily="sans-serif"
        letterSpacing="1"
      >
        <textPath href="#bottomTextPath" startOffset="50%" textAnchor="middle">
          सामाजिक नवाचार मंच
        </textPath>
      </text>

      {/* Middle Golden Decorative Ring */}
      <circle cx="100" cy="100" r="70" fill="#006837" stroke="#d4af37" strokeWidth="2" />

      {/* Decorative Elephants & Palash Flower Motif Ring */}
      <circle cx="100" cy="100" r="54" fill="#ffffff" stroke="#006837" strokeWidth="1.5" />

      {/* 12 Traditional Jharkhand Folk Motif Dots on green band */}
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const x = 100 + 62 * Math.cos(rad);
        const y = 100 + 62 * Math.sin(rad);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="2.2"
            fill="#d4af37"
            stroke="#ffffff"
            strokeWidth="0.5"
          />
        );
      })}

      {/* Central White Disc */}
      <circle cx="100" cy="100" r="52" fill="#ffffff" />
      <circle cx="100" cy="100" r="48" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />

      {/* Ashoka Lion Capital (National Emblem of India in center) */}
      <g transform="translate(100, 98) scale(0.65)" textAnchor="middle">
        {/* Pillar Abacus Base */}
        <rect x="-35" y="24" width="70" height="7" rx="2" fill="#006837" />
        <rect x="-40" y="31" width="80" height="6" rx="1.5" fill="#d4af37" />

        {/* Ashoka Chakra in Abacus */}
        <circle cx="0" cy="27.5" r="3.5" fill="#ffffff" stroke="#0b3b60" strokeWidth="1" />

        {/* Central Lion */}
        <path
          d="M -16 24 L -16 6 C -16 -4, -10 -12, -4 -16 C -2 -22, 2 -22, 4 -16 C 10 -12, 16 -4, 16 6 L 16 24 Z"
          fill="#006837"
        />
        {/* Left Lion Head */}
        <path
          d="M -16 20 C -24 16, -28 6, -26 -4 C -24 -12, -18 -16, -14 -12 C -12 -6, -14 10, -16 20 Z"
          fill="#0f5132"
        />
        {/* Right Lion Head */}
        <path
          d="M 16 20 C 24 16, 28 6, 26 -4 C 24 -12, 18 -16, 14 -12 C 12 -6, 14 10, 16 20 Z"
          fill="#0f5132"
        />
        {/* Lion Mane & Face Accents */}
        <circle cx="-5" cy="-7" r="2" fill="#ffffff" />
        <circle cx="5" cy="-7" r="2" fill="#ffffff" />
        <path d="M -3 -2 L 3 -2 L 0 3 Z" fill="#ffffff" />
        <path d="M -9 8 L 9 8" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M -12 14 L 12 14" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />

        {/* Crown of Lions */}
        <path d="M -8 -22 L 0 -27 L 8 -22 L 5 -17 L -5 -17 Z" fill="#d4af37" />
      </g>

      {/* Motto: Satyameva Jayate underneath in tiny Devanagari */}
      <text
        x="100"
        y="136"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="bold"
        fill="#006837"
        fontFamily="sans-serif"
      >
        सत्यमेव जयते
      </text>
    </svg>
  );
};
