'use client';

import React from 'react';
import { AlertTriangle, ShieldCheck, Flame, ShieldAlert } from 'lucide-react';

interface RiskMeterProps {
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export const RiskMeter: React.FC<RiskMeterProps> = ({ score, level }) => {
  const getLevelColor = () => {
    switch (level) {
      case 'CRITICAL':
        return {
          text: 'text-danger',
          bg: 'bg-danger/10',
          border: 'border-danger/30',
          gradient: 'from-danger to-warning',
          icon: Flame,
        };
      case 'HIGH':
        return {
          text: 'text-warning',
          bg: 'bg-warning/10',
          border: 'border-warning/30',
          gradient: 'from-warning to-yellow-500',
          icon: ShieldAlert,
        };
      case 'MEDIUM':
        return {
          text: 'text-info',
          bg: 'bg-info/10',
          border: 'border-info/30',
          gradient: 'from-info to-blue-400',
          icon: AlertTriangle,
        };
      case 'LOW':
      default:
        return {
          text: 'text-success',
          bg: 'bg-success/10',
          border: 'border-success/30',
          gradient: 'from-success to-emerald-400',
          icon: ShieldCheck,
        };
    }
  };

  const style = getLevelColor();
  const Icon = style.icon;

  return (
    <div className={`p-5 rounded-xl bg-card border ${style.border} flex flex-col justify-between`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-mutedText">Change Impact Risk</span>
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${style.bg} ${style.text} border ${style.border}`}>
          <Icon className="w-3.5 h-3.5" />
          <span>{level} RISK</span>
        </div>
      </div>

      <div className="my-4">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-3xl font-mono font-extrabold text-primaryText">{score}</span>
          <span className="text-xs font-mono text-mutedText">/ 100 Blast Radius</span>
        </div>
        <div className="w-full h-2.5 bg-tertiary rounded-full overflow-hidden border border-border">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${style.gradient} transition-all duration-700 ease-out`}
            style={{ width: `${Math.max(5, Math.min(100, score))}%` }}
          />
        </div>
      </div>

      <p className="text-[11px] text-secondaryText leading-relaxed">
        Calculated deterministically from direct callers, public API surface, dependency ripple depth, and covering automated test suites.
      </p>
    </div>
  );
};
