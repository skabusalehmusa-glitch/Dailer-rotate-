import React from 'react';

/**
 * Photorealistic top Bakelite cradle & antique handset silhouette inspired by
 * classic 1930s-1950s Western Electric Model 302 telephones.
 */
export const VintageHandsetHeader: React.FC<{ ringing?: boolean }> = ({ ringing = false }) => {
  return (
    <div
      className={`relative mx-auto w-full max-w-[360px] pt-1 pb-2 select-none ${
        ringing ? 'animate-ring-bell' : ''
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 360 58" className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="handsetGloss" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3f3a36" />
            <stop offset="16%" stopColor="#1b1816" />
            <stop offset="48%" stopColor="#090807" />
            <stop offset="86%" stopColor="#1d1815" />
            <stop offset="100%" stopColor="#040404" />
          </linearGradient>
          <linearGradient id="handsetHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,244,218,0)" />
            <stop offset="30%" stopColor="rgba(255,244,218,0.42)" />
            <stop offset="55%" stopColor="rgba(255,244,218,0.22)" />
            <stop offset="85%" stopColor="rgba(255,244,218,0.38)" />
            <stop offset="100%" stopColor="rgba(255,244,218,0)" />
          </linearGradient>
          <linearGradient id="brassCradle" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7a541a" />
            <stop offset="50%" stopColor="#f1d38c" />
            <stop offset="100%" stopColor="#6c4916" />
          </linearGradient>
          <filter id="handsetShadow" x="-10%" y="-20%" width="120%" height="160%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#000000" floodOpacity="0.82" />
          </filter>
        </defs>

        {/* Brass cradle posts */}
        <rect x="86" y="34" width="16" height="19" rx="3" fill="url(#brassCradle)" />
        <rect x="258" y="34" width="16" height="19" rx="3" fill="url(#brassCradle)" />
        <ellipse cx="94" cy="53" rx="14" ry="4" fill="rgba(0,0,0,0.65)" />
        <ellipse cx="266" cy="53" rx="14" ry="4" fill="rgba(0,0,0,0.65)" />

        {/* Classic curved Bakelite handset */}
        <g filter="url(#handsetShadow)">
          <path
            d="M 28 32 C 26 17, 52 9, 86 11 C 118 13, 134 17, 180 17 C 226 17, 242 13, 274 11 C 308 9, 334 17, 332 32 L 328 43 C 324 48, 294 49, 282 43 L 274 34 C 244 29, 224 30, 180 30 C 136 30, 116 29, 86 34 L 78 43 C 66 49, 36 48, 32 43 Z"
            fill="url(#handsetGloss)"
            stroke="rgba(255,224,170,0.16)"
            strokeWidth="0.9"
          />
          {/* Specular phenolic edge reflection */}
          <path
            d="M 42 20 C 70 12, 128 19, 180 19 C 232 19, 290 12, 318 20"
            fill="none"
            stroke="url(#handsetHighlight)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Earpiece & Mouthpiece brass trim rings */}
          <ellipse cx="55" cy="43" rx="18" ry="3.2" fill="#0d0907" stroke="rgba(218,176,98,0.45)" strokeWidth="0.8" />
          <ellipse cx="305" cy="43" rx="18" ry="3.2" fill="#0d0907" stroke="rgba(218,176,98,0.45)" strokeWidth="0.8" />
        </g>
      </svg>
    </div>
  );
};
