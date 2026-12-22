import React from 'react';

interface BrandMarkProps {
  className?: string;
  color?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-6 h-6',
  color = 'currentColor',
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer Ancient Diamond Bastion */}
      <path
        d="M32 6L58 32L32 58L6 32L32 6Z"
        stroke={color}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Inner Split River / Mythic Cleave */}
      <path
        d="M17 47L47 17"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Top-Left & Bottom-Right Lore Relics */}
      <path d="M21 21H27V27H21V21Z" fill={color} />
      <path d="M37 37H43V43H37V37Z" fill={color} />
    </svg>
  );
};
