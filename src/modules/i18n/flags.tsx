/**
 * Renders accessible flag SVGs for the supported language choices.
 *
 * @remarks
 * These icons are presentation-only; language codes, names, and selection state
 * are defined by the i18n module.
 *
 * @packageDocumentation
 */
import React from 'react';
import { SupportedLanguage } from './types';

interface FlagProps {
  className?: string | undefined;
  /**
   * Accessible name for the flag. When omitted, the flag is decorative and
   * hidden from assistive technology (the surrounding label names the choice).
   */
  title?: string | undefined;
}

/** Renders the French flag as an accessible SVG icon. */
export const FlagFrance: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* Blue stripe */}
    <rect width="10" height="20" fill="#002654" />
    {/* White stripe */}
    <rect x="10" width="10" height="20" fill="#FFFFFF" />
    {/* Red stripe */}
    <rect x="20" width="10" height="20" fill="#ED2939" />
  </svg>
);

/** Renders the United Kingdom flag as an accessible SVG icon. */
export const FlagUK: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 60 40"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    <clipPath id="uk-flag-clip">
      <rect width="60" height="40" rx="2" />
    </clipPath>
    <g clipPath="url(#uk-flag-clip)">
      {/* Blue background */}
      <rect width="60" height="40" fill="#012169" />
      {/* White saltires */}
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="8" />
      {/* Red saltires */}
      <path
        d="M0,0 L25,16.67 M60,40 L35,23.33 M0,40 L25,23.33 M60,0 L35,16.67"
        stroke="#C8102E"
        strokeWidth="4"
      />
      {/* White cross */}
      <path d="M30,0 v40 M0,20 h60" stroke="#FFFFFF" strokeWidth="12" />
      {/* Red cross */}
      <path d="M30,0 v40 M0,20 h60" stroke="#C8102E" strokeWidth="7" />
    </g>
  </svg>
);

/** Renders the German flag as an accessible SVG icon. */
export const FlagGermany: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* Black stripe */}
    <rect width="30" height="6.67" fill="#000000" />
    {/* Red stripe */}
    <rect y="6.67" width="30" height="6.67" fill="#DD0000" />
    {/* Gold/Yellow stripe */}
    <rect y="13.34" width="30" height="6.66" fill="#FFCE00" />
  </svg>
);

/** Renders the Taiwan flag as an accessible SVG icon. */
export const FlagTaiwan: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* Red field */}
    <rect width="30" height="20" fill="#FE0000" />
    {/* Blue canton */}
    <rect width="15" height="10" fill="#000095" />
    {/* White 12-ray sun */}
    <g transform="translate(7.5, 5)">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
        <polygon
          key={angle}
          points="0,-3.4 -0.65,-1.6 0.65,-1.6"
          fill="#FFFFFF"
          transform={`rotate(${angle})`}
        />
      ))}
      {/* Sun disk with blue ring separator */}
      <circle r="1.8" fill="#000095" />
      <circle r="1.5" fill="#FFFFFF" />
    </g>
  </svg>
);

/** Renders the Chinese flag as an accessible SVG icon. */
export const FlagChina: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* Red field */}
    <rect width="30" height="20" fill="#DE2910" />
    {/* Main large 5-pointed star at (5, 5) */}
    <polygon
      points="5,2 5.88,4.71 8.73,4.71 6.42,6.38 7.3,9.09 5,7.42 2.7,9.09 3.58,6.38 1.27,4.71 4.12,4.71"
      fill="#FFDE00"
    />
    {/* 4 smaller stars arranged in arc */}
    <g transform="translate(10, 2) rotate(-121)">
      <polygon
        points="0,-1 0.29,-0.31 0.95,-0.31 0.42,0.1 0.62,0.73 0,0.33 -0.62,0.73 -0.42,0.1 -0.95,-0.31 -0.29,-0.31"
        fill="#FFDE00"
      />
    </g>
    <g transform="translate(12, 4) rotate(-98)">
      <polygon
        points="0,-1 0.29,-0.31 0.95,-0.31 0.42,0.1 0.62,0.73 0,0.33 -0.62,0.73 -0.42,0.1 -0.95,-0.31 -0.29,-0.31"
        fill="#FFDE00"
      />
    </g>
    <g transform="translate(12, 7) rotate(-74)">
      <polygon
        points="0,-1 0.29,-0.31 0.95,-0.31 0.42,0.1 0.62,0.73 0,0.33 -0.62,0.73 -0.42,0.1 -0.95,-0.31 -0.29,-0.31"
        fill="#FFDE00"
      />
    </g>
    <g transform="translate(10, 9) rotate(-51)">
      <polygon
        points="0,-1 0.29,-0.31 0.95,-0.31 0.42,0.1 0.62,0.73 0,0.33 -0.62,0.73 -0.42,0.1 -0.95,-0.31 -0.29,-0.31"
        fill="#FFDE00"
      />
    </g>
  </svg>
);

/** Renders the Vietnamese flag as an accessible SVG icon. */
export const FlagVietnam: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* Red field */}
    <rect width="30" height="20" fill="#DA251D" />
    {/* Large centered gold star */}
    <polygon
      points="15,4 16.35,8.15 20.71,8.15 17.18,10.71 18.53,14.85 15,12.29 11.47,14.85 12.82,10.71 9.29,8.15 13.65,8.15"
      fill="#FFFF00"
    />
  </svg>
);

/** Renders the Spanish flag as an accessible SVG icon. */
export const FlagSpain: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* Red top band */}
    <rect width="30" height="5" fill="#AA151B" />
    {/* Yellow middle band */}
    <rect y="5" width="30" height="10" fill="#F1BF00" />
    {/* Red bottom band */}
    <rect y="15" width="30" height="5" fill="#AA151B" />
    {/* Spanish coat-of-arms crest badge */}
    <g transform="translate(6, 10)">
      <circle cx="0" cy="-3.3" r="0.9" fill="#AA151B" />
      <path d="M-2.5,-2 v4 M2.5,-2 v4" stroke="#AA151B" strokeWidth="0.7" strokeLinecap="round" />
      <rect x="-1.8" y="-2" width="3.6" height="4" rx="1.2" fill="#AA151B" />
      <rect x="-1.2" y="-1.4" width="2.4" height="2.8" rx="0.6" fill="#F1BF00" />
    </g>
  </svg>
);

/** Renders the Russian flag as an accessible SVG icon. */
export const FlagRussia: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title,
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
  >
    {title ? <title>{title}</title> : null}
    {/* White stripe */}
    <rect width="30" height="6.67" fill="#FFFFFF" />
    {/* Blue stripe */}
    <rect y="6.67" width="30" height="6.67" fill="#0039A6" />
    {/* Red stripe */}
    <rect y="13.34" width="30" height="6.66" fill="#D52B1E" />
  </svg>
);

/** Renders the flag corresponding to a supported language code. */
export const FlagIcon: React.FC<{
  language: SupportedLanguage;
  className?: string | undefined;
}> = ({ language, className }) => {
  switch (language) {
    case 'fr':
      return <FlagFrance className={className} />;
    case 'en':
      return <FlagUK className={className} />;
    case 'de':
      return <FlagGermany className={className} />;
    case 'es':
      return <FlagSpain className={className} />;
    case 'ru':
      return <FlagRussia className={className} />;
    case 'zh-CN':
      return <FlagChina className={className} />;
    case 'zh-TW':
      return <FlagTaiwan className={className} />;
    case 'vi':
      return <FlagVietnam className={className} />;
    default: {
      const _exhaustiveCheck: never = language;
      throw new Error(`Unhandled language in FlagIcon: ${_exhaustiveCheck}`);
    }
  }
};
