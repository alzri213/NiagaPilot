import { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

export function BrandLogo({ size = 38, animated = false, className = '' }: BrandLogoProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const bgId = `np-bg-${uid}`;
  const rimId = `np-rim-${uid}`;
  const emeraldId = `np-em-${uid}`;
  const pilotId = `np-pl-${uid}`;
  const sparkId = `np-sp-${uid}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 group ${className}`}
      style={{ width: size, height: size }}
    >
      {animated && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-emerald-500/35 via-indigo-500/25 to-cyan-400/35 blur-md opacity-80 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      )}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-full drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)] transition-transform duration-300 group-hover:scale-105"
        aria-label="NiagaPilot Logo"
      >
        <defs>
          <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#191C2B" />
            <stop offset="100%" stopColor="#090A10" />
          </linearGradient>
          <linearGradient id={rimId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#6366F1" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id={emeraldId} x1="14" y1="48" x2="38" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
          <linearGradient id={pilotId} x1="26" y1="16" x2="50" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id={sparkId} x1="42" y1="10" x2="52" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={`url(#${bgId})`}
          stroke={`url(#${rimId})`}
          strokeWidth="2"
        />

        <path
          d="M16 44C14 31 21 19 34 15"
          stroke="#34D399"
          strokeOpacity="0.3"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="3 3"
        />

        {/* Left Wing / N Pillar */}
        <path
          d="M17 47V22.5C17 19.6 20.6 18.2 22.6 20.3L36.5 35.4"
          stroke={`url(#${emeraldId})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Right Pilot Vector / N Completion */}
        <path
          d="M27.5 28.5L41.4 43.7C43.4 45.8 47 44.4 47 41.5V19"
          stroke={`url(#${pilotId})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Diagonal Navigation Beam */}
        <path
          d="M19 45L44 19"
          stroke="#F8FAFC"
          strokeOpacity="0.95"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Agentic Orbital Beacon (HITL Human Gate Core) */}
        <g className={animated ? 'animate-pulse' : ''}>
          <circle cx="47" cy="16.5" r="4.8" stroke={`url(#${sparkId})`} strokeOpacity="0.45" strokeWidth="1.4" />
          <circle cx="47" cy="16.5" r="2.4" fill={`url(#${sparkId})`} />
        </g>

        <circle cx="17" cy="47" r="3" fill="#34D399" />
      </svg>
    </div>
  );
}
