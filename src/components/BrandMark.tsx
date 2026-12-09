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
      {/* Crescent moon */}
      <path
        d="M36.8 11.5C25.2 12.6 16.2 22.4 16.2 34.3C16.2 46.9 26.4 57.1 39 57.1C45.8 57.1 51.9 54.1 56.1 49.4C54.3 50.1 52.3 50.5 50.2 50.5C38.7 50.5 29.4 41.2 29.4 29.7C29.4 21.8 33.8 14.9 40.3 11.4C39.2 11.4 38 11.4 36.8 11.5Z"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Gentle companion four-point star */}
      <path
        d="M46.5 14L48.4 19.6L54 21.5L48.4 23.4L46.5 29L44.6 23.4L39 21.5L44.6 19.6L46.5 14Z"
        fill={color}
      />
      {/* Small companion light */}
      <circle cx="54.5" cy="33.5" r="2.2" fill={color} opacity="0.85" />
    </svg>
  );
};
