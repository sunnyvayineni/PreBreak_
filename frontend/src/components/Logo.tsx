import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-center gap-2.5 text-lg font-bold [font-stretch:115%] ${className}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/icon.svg" alt="" width={28} height={28} />
    PreBreak
  </span>
);
