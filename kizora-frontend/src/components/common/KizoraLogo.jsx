import React from 'react';
import { useTheme } from '../../providers/ThemeProvider';

const KizoraLogo = ({ className = "h-8", ...props }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Colors from the provided image
  // Light theme: Maroon (#722F37)
  // Dark theme: Off-white (#E2E2E2) and Red accent (#DC143C)
  const primaryColor = isDark ? '#E2E2E2' : '#722F37';
  const accentColor = isDark ? '#DC143C' : '#722F37';

  return (
    <svg 
      viewBox="0 0 540 80" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* K */}
      <rect x="10" y="15" width="14" height="50" fill={primaryColor} />
      <path d="M60 15L30 40" stroke={accentColor} strokeWidth="14" />
      <path d="M30 40L60 65" stroke={primaryColor} strokeWidth="14" />

      {/* I */}
      <rect x="90" y="15" width="14" height="50" fill={primaryColor} />

      {/* Z */}
      <path d="M135 15H185L135 65H185" stroke={primaryColor} strokeWidth="14" strokeLinecap="butt" fill="none" />

      {/* Q (Stylized) */}
      <path d="M255 40C255 53.8071 243.807 65 230 65C216.193 65 205 53.8071 205 40C205 26.1929 216.193 15 230 15C243.807 15 255 26.1929 255 40Z" stroke={primaryColor} strokeWidth="14" />
      <rect x="240" y="55" width="14" height="18" transform="rotate(-45 240 55)" fill={accentColor} />

      {/* R */}
      <path d="M295 65V15H335C350 15 350 40 335 40H295" stroke={primaryColor} strokeWidth="14" strokeLinejoin="round" fill="none" />
      <path d="M320 40L350 65" stroke={primaryColor} strokeWidth="14" />

      {/* A (Chevron) */}
      <path d="M390 65L425 15L460 65" stroke={primaryColor} strokeWidth="14" strokeLinecap="butt" fill="none" />
    </svg>
  );
};

export default KizoraLogo;
