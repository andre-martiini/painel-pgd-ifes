import React from 'react';

interface IfesMarkProps {
  className?: string;
}

export const IfesMark: React.FC<IfesMarkProps> = ({ className = 'w-9 h-9' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill="#1B5E20" />
      {/* Geometric institutional grid inspired by the Federal Institute emblem */}
      <circle cx="13" cy="11" r="3" fill="#FFFFFF" />
      <rect x="18.5" y="8.5" width="5.5" height="5.5" rx="1" fill="#A5D6A7" />
      <rect x="26" y="8.5" width="5.5" height="5.5" rx="1" fill="#FFFFFF" />

      <rect x="10.5" y="16.5" width="5.5" height="5.5" rx="1" fill="#FFFFFF" />
      <rect x="18.5" y="16.5" width="5.5" height="5.5" rx="1" fill="#FFFFFF" />

      <rect x="10.5" y="24.5" width="5.5" height="5.5" rx="1" fill="#FFFFFF" />
      <rect x="18.5" y="24.5" width="5.5" height="5.5" rx="1" fill="#A5D6A7" />
      <rect x="26" y="24.5" width="5.5" height="5.5" rx="1" fill="#FFFFFF" />
    </svg>
  );
};
