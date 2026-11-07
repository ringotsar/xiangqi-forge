import React from 'react';
import { SupportedLanguage } from './types';

interface FlagProps {
  className?: string | undefined;
  title?: string | undefined;
}

export const FlagFrance: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title = 'Drapeau français',
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    role="img"
    aria-label={title}
  >
    <title>{title}</title>
    {/* Blue stripe */}
    <rect width="10" height="20" fill="#002654" />
    {/* White stripe */}
    <rect x="10" width="10" height="20" fill="#FFFFFF" />
    {/* Red stripe */}
    <rect x="20" width="10" height="20" fill="#ED2939" />
  </svg>
);

export const FlagUK: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title = 'English / UK flag',
}) => (
  <svg
    viewBox="0 0 60 40"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    role="img"
    aria-label={title}
  >
    <title>{title}</title>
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

export const FlagGermany: React.FC<FlagProps> = ({
  className = 'w-5 h-3.5',
  title = 'Deutsche Flagge',
}) => (
  <svg
    viewBox="0 0 30 20"
    className={`inline-block rounded-[2px] shadow-sm flex-shrink-0 border border-slate-700/60 overflow-hidden ${className}`}
    role="img"
    aria-label={title}
  >
    <title>{title}</title>
    {/* Black stripe */}
    <rect width="30" height="6.67" fill="#000000" />
    {/* Red stripe */}
    <rect y="6.67" width="30" height="6.67" fill="#DD0000" />
    {/* Gold/Yellow stripe */}
    <rect y="13.34" width="30" height="6.66" fill="#FFCE00" />
  </svg>
);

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
  }
};
