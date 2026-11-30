import React from 'react';
import { Mic, Square } from 'lucide-react';

export const AwaazSetuLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-16 h-16' : 'w-10 h-10';
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={dim}
      aria-hidden="true"
    >
      {/* Glowing saffron bridge arch */}
      <path
        d="M8 38C15 21 23 15 32 15C41 15 49 21 56 38"
        stroke="url(#awaazArchGrad)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* Bridge deck */}
      <path
        d="M6 42C18 37 46 37 58 42"
        stroke="url(#awaazDeckGrad)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Two citizen figures connected by voice */}
      <circle cx="25" cy="28" r="3.2" fill="#FFFFFF" />
      <path d="M21 38V34C21 32.5 22.3 31.5 24 31.5H26C27.7 31.5 29 32.5 29 34V38" fill="#FFFFFF" />
      <circle cx="39" cy="28" r="3.2" fill="#FDBA74" />
      <path d="M35 38V34C35 32.5 36.3 31.5 38 31.5H40C41.7 31.5 43 32.5 43 34V38" fill="#FDBA74" />
      {/* Subtle sound arc */}
      <path
        d="M27 21C30 19.2 34 19.2 37 21"
        stroke="#FB923C"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="awaazArchGrad" x1="8" y1="38" x2="56" y2="15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F97316" />
          <stop offset="0.5" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="awaazDeckGrad" x1="6" y1="42" x2="58" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818CF8" />
          <stop offset="0.5" stopColor="#F8FAFC" />
          <stop offset="1" stopColor="#34D399" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const WaveformVisualizer: React.FC<{ active: boolean; barCount?: number }> = ({
  active,
  barCount = 16,
}) => {
  const heights = [30, 55, 40, 80, 95, 50, 75, 100, 65, 88, 45, 70, 90, 50, 65, 35];
  return (
    <div
      className="flex items-center justify-center gap-1 h-9"
      aria-label={active ? 'Audio waveform active' : 'Audio waveform idle'}
    >
      {Array.from({ length: barCount }).map((_, idx) => {
        const h = heights[idx % heights.length];
        return (
          <span
            key={idx}
            className={`w-1 rounded-full transition-opacity duration-200 ${
              active
                ? 'bg-gradient-to-t from-orange-500 to-amber-300 waveform-bar opacity-100'
                : 'bg-orange-400/35 opacity-60'
            }`}
            style={{
              height: `${active ? h : Math.max(20, Math.round(h * 0.42))}%`,
              animationDelay: active ? `${(idx % 6) * 0.11}s` : undefined,
            }}
          />
        );
      })}
    </div>
  );
};

export const GlowingMicButton: React.FC<{
  listening: boolean;
  disabled?: boolean;
  size?: 'md' | 'lg';
  onClick: () => void;
  label?: string;
}> = ({ listening, disabled, size = 'lg', onClick, label }) => {
  const outerSize = size === 'lg' ? 'w-24 h-24' : 'w-14 h-14';
  const innerSize = size === 'lg' ? 'w-18 h-18' : 'w-11 h-11';
  const iconSize = size === 'lg' ? 'w-8 h-8' : 'w-5 h-5';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label || (listening ? 'Stop listening' : 'Tap to speak')}
      className={`relative inline-flex items-center justify-center rounded-full transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${outerSize}`}
    >
      <span
        className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
          listening
            ? 'bg-orange-500/35 ring-4 ring-orange-400/50 animate-pulse'
            : 'bg-orange-500/20 ring-1 ring-orange-400/35'
        }`}
      />
      <span
        className={`relative z-10 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#FB923C] to-[#EA580C] text-white shadow-[0_0_28px_rgba(249,115,22,0.55)] ${innerSize}`}
      >
        {listening ? <Square className="w-6 h-6 fill-white" /> : <Mic className={iconSize} />}
      </span>
    </button>
  );
};
