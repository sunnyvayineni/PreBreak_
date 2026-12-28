import React from 'react';

export interface Score {
  name: string;
  value: number;
  hint: string;
}

const SHIELD = 'M60 7 109 23V69C109 100 89 121 60 133 31 121 11 100 11 69V23Z';
const PIECE = 100;
const GAP = 3.4;

export const scoreTone = (value: number) => (value >= 80 ? 'safe' : value >= 50 ? 'warn' : 'crack');

/** The emblem as a gauge: one piece of the shield for each score, in the color of that score. */
export const HealthShield: React.FC<{ scores: Score[]; overall: number }> = ({ scores, overall }) => {
  const each = PIECE / scores.length;
  return (
    <svg viewBox="0 0 120 140" role="img" aria-label={`Health ${overall} of 100`} className="h-auto w-44">
      {scores.map((s, i) => (
        <path
          key={s.name}
          d={SHIELD}
          pathLength={PIECE}
          fill="none"
          strokeWidth={8}
          strokeDasharray={`${each - GAP} ${PIECE - each + GAP}`}
          strokeDashoffset={-(i * each + GAP / 2)}
          style={{ stroke: `rgb(var(--${scoreTone(s.value)}))` }}
        />
      ))}
      <text x="60" y="78" textAnchor="middle" className="fill-ink font-display text-[40px] font-bold">
        {overall}
      </text>
      <text x="60" y="94" textAnchor="middle" className="fill-faint text-[10px]">
        of 100
      </text>
    </svg>
  );
};
