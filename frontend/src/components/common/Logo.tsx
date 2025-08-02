
import React from 'react';
import { APP_NAME } from '../../constants';

interface LogoProps extends React.SVGProps<SVGSVGElement> {
  // no specific new props needed yet
}

const Logo: React.FC<LogoProps> = (props) => {
  return (
    <svg 
      width="40" 
      height="40" 
      viewBox="0 0 24 24" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`${APP_NAME} logo`}
      {...props} // Spread additional SVG props like className, etc.
    >
      <defs>
        <linearGradient id="logoBarGradientVetero" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--color-brand-accent-light, #60a5fa)" />
          <stop offset="100%" stopColor="var(--color-brand-accent, #2563eb)" />
        </linearGradient>
      </defs>
      
      {/* Group the bars, this group is rotated */}
      {/* The bars defined here form an UPWARD V (middle tallest): */}
      <g transform="rotate(180, 12, 12)"> 
        {/* Outer left bar (shortest) */}
        <rect x="2.75" y="13" width="2.5" height="5" rx="1" fill="url(#logoBarGradientVetero)" opacity="0.4"/>
        <rect x="5.25" y="10" width="2.5" height="8" rx="1" fill="url(#logoBarGradientVetero)" opacity="0.6"/>
        {/* Inner left bar (medium) */}
        <rect x="7.75" y="7" width="2.5" height="11" rx="1" fill="url(#logoBarGradientVetero)" opacity="0.8"/>
        {/* Center bar (tallest - forms the peak of the upward V) */}
        <rect x="10.25" y="4" width="2.5" height="14" rx="1" fill="url(#logoBarGradientVetero)"/>

        {/* Inner right bar (medium) */}
        <rect x="12.75" y="7" width="2.5" height="11" rx="1" fill="url(#logoBarGradientVetero)" opacity="0.8"/>
        {/* Outer right bar (shortest) */}
        <rect x="15.25" y="10" width="2.5" height="8" rx="1" fill="url(#logoBarGradientVetero)" opacity="0.6"/>
                <rect x="17.75" y="13" width="2.5" height="5" rx="1" fill="url(#logoBarGradientVetero)" opacity="0.4"/>

      </g>
    </svg>
  );
};

export default Logo;
