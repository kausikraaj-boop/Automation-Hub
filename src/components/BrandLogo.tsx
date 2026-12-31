import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = React.memo(
  ({ size = 'md', showTagline = false, className = '' }) => {
    const iconBox =
      size === 'lg' ? 'h-12 w-12 rounded-xl' : size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-lg';
    const textSize =
      size === 'lg'
        ? 'text-2xl sm:text-3xl tracking-[0.08em]'
        : size === 'sm'
          ? 'text-sm tracking-[0.09em]'
          : 'text-base tracking-[0.09em]';

    return (
      <div className={`inline-flex items-center gap-3 select-none ${className}`}>
        <div
          className={`${iconBox} relative flex shrink-0 items-center justify-center border border-[#FF9F1C]/40 bg-[#111318] shadow-sm`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none">
            {/* Precision PLC Ladder + Node emblem */}
            <rect x="4" y="4" width="28" height="28" rx="6" stroke="#22262F" strokeWidth="1.5" />
            <line x1="9" y1="9" x2="9" y2="27" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="27" y1="9" x2="27" y2="27" stroke="#9BA1AE" strokeWidth="2" strokeLinecap="round" />
            {/* Rung 1 */}
            <line x1="9" y1="14" x2="14" y2="14" stroke="#38BDF8" strokeWidth="2" />
            <line x1="14" y1="11" x2="14" y2="17" stroke="#FF9F1C" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="11" x2="18" y2="17" stroke="#FF9F1C" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="14" x2="22" y2="14" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="24" cy="14" r="2.1" fill="#FF9F1C" />
            {/* Rung 2 */}
            <line x1="9" y1="22" x2="15.5" y2="22" stroke="#38BDF8" strokeWidth="1.8" strokeOpacity="0.8" />
            <rect x="15.5" y="19.8" width="5" height="4.4" rx="1" stroke="#38BDF8" strokeWidth="1.8" />
            <line x1="20.5" y1="22" x2="27" y2="22" stroke="#9BA1AE" strokeWidth="1.8" strokeOpacity="0.8" />
          </svg>
        </div>
        <div className="flex flex-col leading-none">
          <span className={`font-display font-bold uppercase text-[#F4F7FB] whitespace-nowrap ${textSize}`}>
            AUTOMATION<span className="ml-1.5 text-[#FF9F1C]">HUB</span>
          </span>
          {showTagline && (
            <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#9BA1AE] whitespace-nowrap">
              Virtual PLC Laboratory
            </span>
          )}
        </div>
      </div>
    );
  },
);

BrandLogo.displayName = 'BrandLogo';
