import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-center gap-2.5 text-xl font-bold tracking-tight ${className}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/icon.svg" alt="" width={34} height={34} />
    BugBefore
  </span>
);
