'use client';

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { playClick, setSound, soundOn } from '@/lib/sound';

const CLICKABLE = 'button, a[href], summary, select, input[type="checkbox"], [role="option"], .react-flow__node';

/** Listens once for the whole app, so every button sounds the same. */
export function ClickSound() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest(CLICKABLE) : null;
      if (target && !target.hasAttribute('data-quiet')) playClick(target.classList.contains('btn-main') ? 'main' : 'tap');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}

export function SoundButton() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(soundOn()), []);
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      data-quiet
      onClick={() => {
        setSound(!on);
        setOn(!on);
        if (!on) playClick('main');
      }}
      aria-pressed={on}
      aria-label="Click sounds"
      title={on ? 'Turn click sounds off' : 'Turn click sounds on'}
      className="btn-quiet !px-2.5"
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
}
