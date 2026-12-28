'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RefreshCw, Search, LogOut, CreditCard, ShieldCheck, ChevronDown, Sparkles } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onReanalyze?: () => void;
  isAnalyzing?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  onReanalyze,
  isAnalyzing = false,
}) => {
  const router = useRouter();
  const [user, setUser] = useState<{
    name: string;
    email: string;
    phoneNumber?: string;
    plan: string;
    avatar: string;
  }>({
    name: 'Lead Architect',
    email: 'lead.architect@devpilot.io',
    phoneNumber: '+919876543210',
    plan: 'PRO',
    avatar: 'LA',
  });
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('devpilot_user');
      const storedPlan = localStorage.getItem('devpilot_plan');
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser({
          name: parsed.name || 'Developer',
          email: parsed.email || 'user@devpilot.io',
          phoneNumber: parsed.phoneNumber,
          plan: storedPlan || parsed.plan || 'FREE',
          avatar: parsed.avatar || (parsed.name ? parsed.name.slice(0, 2).toUpperCase() : 'DP'),
        });
      } else if (storedPlan) {
        setUser((prev) => ({ ...prev, plan: storedPlan }));
      }
    } catch {
      // Keep default
    }
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('devpilot_token');
    localStorage.removeItem('devpilot_user');
    localStorage.removeItem('devpilot_plan');
    localStorage.removeItem('prebreak_projects');
    localStorage.removeItem('active_project_id');
    sessionStorage.removeItem('prebreak_keys');
    router.push('/login');
  };

  return (
    <header className="h-16 border-b border-border/80 bg-secondary/70 backdrop-blur-xl px-8 flex items-center justify-between sticky top-0 z-20">
      <div>
        <h1 className="text-sm md:text-base font-bold text-primaryText tracking-tight font-display flex items-center gap-2">
          {title}
        </h1>
        {subtitle && <p className="text-[11px] text-mutedText truncate max-w-xl">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Search Shortcut */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-tertiary/60 border border-border text-xs text-mutedText font-mono">
          <Search className="w-3.5 h-3.5 text-mutedText" />
          <span className="text-[11px]">Quick Jump</span>
          <kbd className="px-1.5 py-0.5 rounded bg-secondary text-[10px] text-secondaryText border border-border">
            ⌘K
          </kbd>
        </div>

        {/* Re-Analyze Button */}
        {onReanalyze && <button
          onClick={onReanalyze}
          disabled={isAnalyzing}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-tertiary to-elevated border border-border hover:border-accent text-xs font-semibold text-primaryText transition-all disabled:opacity-50 shadow-sm hover:shadow-glow-accent"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin text-accent' : 'text-accent'}`} />
          <span>{isAnalyzing ? 'Parsing AST...' : 'Run AST Scan'}</span>
        </button>}

        {/* User Profile & Subscription Badge */}
        <div className="relative pl-3 border-l border-border/80">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-secondary transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-accent to-purple-600 flex items-center justify-center text-xs font-mono font-bold text-white shadow-glow-accent">
              {user.avatar}
            </div>
            <div className="hidden lg:block text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-primaryText leading-none">{user.name}</span>
                <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${
                  user.plan === 'PRO' || user.plan === 'ENTERPRISE'
                    ? 'bg-accent/20 text-accent border border-accent/30'
                    : 'bg-secondary text-mutedText border border-border'
                }`}>
                  {user.plan}
                </span>
              </div>
              <div className="text-[10px] text-mutedText font-mono mt-0.5 truncate max-w-[140px]">
                {user.phoneNumber || user.email}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-mutedText hidden lg:block" />
          </button>

          {/* Interactive User Dropdown */}
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-card border border-border shadow-2xl p-2 z-50 animate-fadeIn text-xs">
              <div className="p-3 border-b border-border space-y-1">
                <div className="font-bold text-primaryText">{user.name}</div>
                <div className="text-mutedText text-[11px] truncate">{user.email}</div>
                {user.phoneNumber && (
                  <div className="text-accent text-[11px] font-mono">{user.phoneNumber}</div>
                )}
                <div className="pt-1.5 flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono text-mutedText">Subscription</span>
                  <span className="px-2 py-0.5 rounded-full bg-accent/10 border border-accent/30 text-accent font-bold text-[10px]">
                    {user.plan} PLAN
                  </span>
                </div>
              </div>

              <div className="py-1">
                <Link
                  href="/dashboard/billing"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-primaryText hover:bg-secondary transition-colors"
                >
                  <CreditCard className="w-4 h-4 text-accent" />
                  <span>Manage Plans & Invoices</span>
                </Link>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-primaryText hover:bg-secondary transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-mutedText" />
                  <span>Workspace Security & Keys</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-border">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-danger hover:bg-danger/10 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
