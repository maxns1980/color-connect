import React from 'react';

interface CrestRailProps {
  uid: string;
  position: 'top' | 'bottom';
  accentStart: string;
  accentMid: string;
  accentEnd: string;
  strokeDark: string;
}

const CrestRail: React.FC<CrestRailProps> = ({
  uid,
  position,
  accentStart,
  accentMid,
  accentEnd,
  strokeDark,
}) => {
  const leftGradId = `${uid}-${position}-l`;
  const rightGradId = `${uid}-${position}-r`;
  const isTop = position === 'top';
  const diamondHalf = isTop ? 5.5 : 4.5;

  return (
    <svg
      viewBox="0 0 420 16"
      className="w-full h-4 block overflow-visible pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={leftGradId} gradientUnits="userSpaceOnUse" x1="18" y1="0" x2="194" y2="0">
          <stop offset="0%" stopColor={accentStart} stopOpacity="0" />
          <stop offset="55%" stopColor={accentStart} stopOpacity="0.62" />
          <stop offset="100%" stopColor={accentMid} stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={rightGradId} gradientUnits="userSpaceOnUse" x1="226" y1="0" x2="402" y2="0">
          <stop offset="0%" stopColor={accentMid} stopOpacity="0.92" />
          <stop offset="45%" stopColor={accentEnd} stopOpacity="0.62" />
          <stop offset="100%" stopColor={accentEnd} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="18" y1="8" x2="194" y2="8" stroke={`url(#${leftGradId})`} strokeWidth="1.5" strokeLinecap="round" />
      <polygon points="199,8 202,5 205,8 202,11" fill={accentStart} opacity="0.88" />
      <polygon
        points={`210,${8 - diamondHalf} ${210 + diamondHalf},8 210,${8 + diamondHalf} ${210 - diamondHalf},8`}
        fill={accentMid}
        stroke={strokeDark}
        strokeWidth="1.4"
      />
      <polygon points="215,8 218,5 221,8 218,11" fill={accentEnd} opacity="0.88" />
      <line x1="226" y1="8" x2="402" y2="8" stroke={`url(#${rightGradId})`} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

export default CrestRail;
