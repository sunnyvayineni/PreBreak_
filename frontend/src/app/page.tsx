'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Zap,
  Network,
  ShieldCheck,
  Cpu,
  ArrowRight,
  GitPullRequest,
  Search,
  Layers,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Check,
  X,
  Code2,
  Sparkles,
  BotMessageSquare,
  ShieldAlert,
  ChevronRight,
  FileText,
} from 'lucide-react';

export default function LandingPage() {
  const [selectedDemo, setSelectedDemo] = useState<'order' | 'payment' | 'checkout'>('order');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  return (
    <div className="min-h-screen bg-background text-primaryText selection:bg-accent selection:text-white">
      {/* Top Floating Glass Navigation */}
      <nav className="border-b border-border/80 bg-secondary/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-accent to-info flex items-center justify-center font-bold text-white shadow-glow-accent">
              PB
            </div>
            <span className="font-extrabold text-base tracking-tight text-primaryText font-display">
              PreBreak
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-xs font-semibold text-secondaryText">
            <a href="#features" className="hover:text-primaryText transition-colors">Capabilities</a>
            <a href="#demo" className="hover:text-primaryText transition-colors">Live Simulation</a>
            <a href="#comparison" className="hover:text-primaryText transition-colors">Why PreBreak?</a>
            <a href="#architecture" className="hover:text-primaryText transition-colors">Graph Engine</a>
            <a href="#pricing" className="hover:text-primaryText transition-colors">Pricing</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs font-semibold px-4 py-2 rounded-xl text-secondaryText hover:text-primaryText hover:bg-tertiary transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard/impact"
              className="text-xs font-bold px-4 py-2 rounded-xl bg-gradient-to-r from-accent to-accent-hover text-white shadow-glow-accent hover:brightness-110 transition-all flex items-center gap-1.5"
            >
              <span>Launch Simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-28 px-6 overflow-hidden bg-grid-technical">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-tertiary/90 border border-accent/30 text-xs font-mono text-accent-light shadow-glow-accent">
            <Sparkles className="w-3.5 h-3.5 text-accent animate-pulse" />
            <span>Deterministic Static Analysis First · Grounded AI Second</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-primaryText leading-[1.1] font-display">
            Understand your code <br />
            <span className="gradient-text-accent">
              before you change it.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-secondaryText max-w-2xl mx-auto leading-relaxed">
            The intelligent software engineering analyzer answering the single most important question: <strong>&ldquo;If I change this component, what else could break?&rdquo;</strong>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/dashboard/impact"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm shadow-glow-accent transition-all flex items-center justify-center gap-2 hover:scale-[1.02]"
            >
              <Zap className="w-4 h-4" />
              <span>Simulate Change Impact</span>
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-secondary/80 hover:bg-tertiary border border-border text-primaryText font-semibold text-sm transition-all flex items-center justify-center gap-2"
            >
              <Terminal className="w-4 h-4 text-mutedText" />
              <span>Explore Architecture Workspace</span>
            </Link>
          </div>
        </div>

        {/* Live Interactive Hero Demo Card */}
        <div id="demo" className="max-w-5xl mx-auto mt-16 rounded-2xl glass-card border border-border/80 shadow-2xl p-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border/80 gap-3 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-danger/80" />
              <span className="w-3 h-3 rounded-full bg-warning/80" />
              <span className="w-3 h-3 rounded-full bg-success/80" />
              <span className="ml-2 text-secondaryText font-semibold">PreBreak Live Impact Simulator · ShopSphere</span>
            </div>

            {/* Target Switcher */}
            <div className="flex items-center gap-1.5 bg-secondary p-1 rounded-lg border border-border">
              <button
                onClick={() => setSelectedDemo('order')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
                  selectedDemo === 'order' ? 'bg-accent text-white font-bold' : 'text-mutedText hover:text-primaryText'
                }`}
              >
                OrderService.java
              </button>
              <button
                onClick={() => setSelectedDemo('payment')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
                  selectedDemo === 'payment' ? 'bg-accent text-white font-bold' : 'text-mutedText hover:text-primaryText'
                }`}
              >
                PaymentService.java
              </button>
              <button
                onClick={() => setSelectedDemo('checkout')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
                  selectedDemo === 'checkout' ? 'bg-accent text-white font-bold' : 'text-mutedText hover:text-primaryText'
                }`}
              >
                CheckoutButton.tsx
              </button>
            </div>
          </div>

          {/* Interactive Traversal Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-xl bg-secondary/70 border border-border space-y-1">
              <div className="text-[10px] font-mono uppercase text-mutedText">Selected Target</div>
              <div className="text-base font-bold text-primaryText font-mono truncate">
                {selectedDemo === 'order' ? 'OrderService' : selectedDemo === 'payment' ? 'PaymentService' : 'CheckoutButton'}
              </div>
              <div className="text-[11px] text-accent">Core Logic Layer</div>
            </div>

            <div className="p-4 rounded-xl bg-secondary/70 border border-warning/30 space-y-1">
              <div className="text-[10px] font-mono uppercase text-mutedText">Blast Radius Score</div>
              <div className="text-base font-bold text-warning font-mono flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>{selectedDemo === 'order' ? '50/100 (HIGH)' : selectedDemo === 'payment' ? '65/100 (CRITICAL)' : '25/100 (LOW)'}</span>
              </div>
              <div className="text-[11px] text-secondaryText">Cascading Depth: 3 tiers</div>
            </div>

            <div className="p-4 rounded-xl bg-secondary/70 border border-info/30 space-y-1">
              <div className="text-[10px] font-mono uppercase text-mutedText">Affected Endpoints</div>
              <div className="text-base font-bold text-info font-mono">
                {selectedDemo === 'order' ? '1 Public API' : selectedDemo === 'payment' ? '2 Public APIs' : '0 APIs (Client)'}
              </div>
              <div className="text-[11px] text-secondaryText">POST /orders/checkout</div>
            </div>

            <div className="p-4 rounded-xl bg-secondary/70 border border-success/30 space-y-1">
              <div className="text-[10px] font-mono uppercase text-mutedText">Test Safety Matrix</div>
              <div className="text-base font-bold text-success font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{selectedDemo === 'order' ? '2 Mapped Tests' : selectedDemo === 'payment' ? '0 Tests (GAP!)' : '1 Mapped Test'}</span>
              </div>
              <div className="text-[11px] text-secondaryText">Automated suites ready</div>
            </div>
          </div>

          {/* Interactive Ripple Chain Visual */}
          <div className="mt-6 p-4 rounded-xl bg-tertiary/40 border border-border flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <span className="text-mutedText font-semibold">Active Ripple Path:</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded bg-secondary border border-border text-emerald-400">&lt;CheckoutButton /&gt;</span>
              <span className="text-accent font-bold">➔</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border text-sky-400">OrderController.java</span>
              <span className="text-accent font-bold">➔</span>
              <span className="px-2.5 py-1 rounded bg-accent/20 border border-accent text-primaryText font-bold">OrderService.java</span>
              <span className="text-accent font-bold">➔</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border text-amber-400">OrderRepository.java</span>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Section: PreBreak vs Generic Chatbots */}
      <section id="comparison" className="py-20 border-t border-border bg-secondary/30 px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono uppercase text-accent font-bold tracking-wider">Product Differentiation</span>
            <h2 className="text-3xl font-extrabold text-primaryText font-display">
              Why PreBreak is not just another AI chatbot
            </h2>
            <p className="text-xs sm:text-sm text-secondaryText">
              Generic coding bots guess file relationships. PreBreak performs deterministic AST graph parsing first, then uses AI for grounded reasoning.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Generic Chatbots */}
            <div className="p-8 rounded-2xl bg-card border border-danger/20 space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-danger/10 border border-danger/30 flex items-center justify-center text-danger font-bold">
                  ✕
                </div>
                <h3 className="text-lg font-bold text-primaryText">Generic AI Coding Chatbots</h3>
              </div>

              <ul className="space-y-4 text-xs text-secondaryText">
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                  <span>Hallucinates structural relationships that don&apos;t exist in your repo.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                  <span>Cannot guarantee whether a change will break downstream APIs or UI buttons.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                  <span>Forces you to copy-paste code snippets into chat windows manually.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                  <span>Zero visibility into multi-tier call depth, coupling metrics, or blast radius.</span>
                </li>
              </ul>
            </div>

            {/* PreBreak Platform */}
            <div className="p-8 rounded-2xl bg-card border border-accent shadow-glow-accent space-y-6 relative overflow-hidden">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-bold">
                  ✓
                </div>
                <h3 className="text-lg font-bold text-primaryText">PreBreak Codebase Intelligence</h3>
              </div>

              <ul className="space-y-4 text-xs text-primaryText font-medium">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span><strong>Deterministic AST Graph First:</strong> Maps exact caller-to-callee dependencies with zero hallucinations.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span><strong>Full Blast Radius Meter:</strong> Identifies direct callers, indirect ripple effects, affected REST routes, and broken tests.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span><strong>Grounded Gemini AI:</strong> AI reasoning fed with real structural graph facts for safe pre-change checklists.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span><strong>Automated Static Scanner:</strong> Flags hardcoded secrets, SQL injection risks, and N+1 query loops.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Capabilities Grid */}
      <section id="features" className="py-20 px-6 max-w-7xl mx-auto space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono uppercase text-accent font-bold tracking-wider">Comprehensive Intelligence</span>
          <h2 className="text-3xl font-extrabold text-primaryText font-display">
            Engineered for High-Velocity Software Teams
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl glass-card border border-border space-y-3 glass-card-hover">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
              <Network className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-primaryText font-display">Interactive Architecture Maps</h3>
            <p className="text-xs text-secondaryText leading-relaxed">
              Explore multi-tier code topologies categorized into Frontend, REST APIs, Services, Repositories, DB Models, and Tests.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card border border-border space-y-3 glass-card-hover">
            <div className="w-10 h-10 rounded-xl bg-warning/15 border border-warning/30 flex items-center justify-center text-warning">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-primaryText font-display">Change Impact Simulation</h3>
            <p className="text-xs text-secondaryText leading-relaxed">
              Pick any function or service to compute the exact cascading ripple effect, affected APIs, and automated test suites.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card border border-border space-y-3 glass-card-hover">
            <div className="w-10 h-10 rounded-xl bg-info/15 border border-info/30 flex items-center justify-center text-info">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-primaryText font-display">Grounded Gemini AI Co-Pilot</h3>
            <p className="text-xs text-secondaryText leading-relaxed">
              Ask codebase questions grounded in real static AST evidence. Generate step-by-step refactoring checklists.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card border border-border space-y-3 glass-card-hover">
            <div className="w-10 h-10 rounded-xl bg-danger/15 border border-danger/30 flex items-center justify-center text-danger">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-primaryText font-display">Security & Code Smells</h3>
            <p className="text-xs text-secondaryText leading-relaxed">
              Identify exposed secrets, unparameterized SQL queries, N+1 query loops, and God classes before merging pull requests.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card border border-border space-y-3 glass-card-hover">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-primaryText font-display">Test Intelligence Matrix</h3>
            <p className="text-xs text-secondaryText leading-relaxed">
              Map unit and integration tests directly to business services and uncover vulnerable untested components.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card border border-border space-y-3 glass-card-hover">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-primaryText font-display">Executive Audit Reports</h3>
            <p className="text-xs text-secondaryText leading-relaxed">
              Generate one-click printable PDF engineering health reports with compliance summaries and change checklists.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section (Indian Rupees INR) */}
      <section id="pricing" className="py-20 border-t border-border bg-secondary/40 px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <span className="text-xs font-mono uppercase text-accent font-bold">Transparent Indian Rupee (₹ INR) Pricing</span>
            <h2 className="text-3xl font-extrabold text-primaryText font-display">Developer-First Plans for Everyone</h2>
            <p className="text-xs text-secondaryText">
              Affordable passes starting at just <strong className="text-primaryText font-mono">₹49</strong>. Instant activation via UPI (GPay, PhonePe, Paytm, BHIM) & Cards.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { duration: '1 Month', price: 49, original: 99, discount: '50% OFF', desc: 'Starter Pass' },
              { duration: '3 Months', price: 119, original: 249, discount: 'Save 52%', desc: 'Quarterly Builder' },
              { duration: '5 Months', price: 199, original: 499, discount: '60% OFF', desc: 'Pro Developer', popular: true },
              { duration: '8 Months', price: 299, original: 799, discount: '62% OFF', desc: 'Team Architect' },
              { duration: '1 Year (12m)', price: 499, original: 1299, discount: '65% OFF', desc: 'Ultimate Enterprise', badge: 'SUPER SAVER' },
            ].map((p, i) => (
              <div
                key={i}
                className={`p-5 rounded-2xl bg-card border flex flex-col justify-between relative transition-all ${
                  p.popular
                    ? 'border-accent shadow-md shadow-accent/10 ring-1 ring-accent'
                    : 'border-border hover:border-accent/40'
                }`}
              >
                {p.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-accent text-white text-[9px] font-extrabold font-mono uppercase tracking-wider">
                    MOST POPULAR
                  </div>
                )}
                {p.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-accent text-white text-[9px] font-extrabold font-mono uppercase tracking-wider">
                    {p.badge}
                  </div>
                )}

                <div className="space-y-2">
                  <div>
                    <h4 className="text-sm font-bold text-primaryText">{p.duration}</h4>
                    <span className="text-[10px] text-mutedText">{p.desc}</span>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold text-primaryText font-mono">₹{p.price}</span>
                      <span className="text-xs text-mutedText line-through font-mono">₹{p.original}</span>
                    </div>
                    <span className="text-[10px] font-mono text-success font-semibold">{p.discount}</span>
                  </div>
                </div>

                <Link
                  href="/dashboard/billing"
                  className={`w-full mt-4 py-2 rounded-xl text-center text-xs font-semibold transition-all ${
                    p.popular
                      ? 'bg-accent text-white hover:bg-accent-hover shadow-sm'
                      : 'bg-tertiary hover:bg-elevated text-primaryText border border-border'
                  }`}
                >
                  Pay ₹{p.price} with UPI
                </Link>
              </div>
            ))}
          </div>

          {/* Supported Payment Badges */}
          <div className="p-4 rounded-xl bg-card border border-border flex flex-wrap items-center justify-between gap-4 text-xs">
            <span className="text-mutedText font-mono">Supported Instant Payment Channels:</span>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="px-2.5 py-1 rounded bg-secondary border border-border">PhonePe UPI</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border">Google Pay</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border">Paytm</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border">BHIM UPI</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border">Credit / Debit Cards</span>
              <span className="px-2.5 py-1 rounded bg-secondary border border-border">NetBanking (50+ Banks)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 px-6 text-center text-xs text-mutedText">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-primaryText font-display">PreBreak</span>
            <span>— Know what breaks before you push.</span>
          </div>
          <div>Built with Next.js 14, Spring Boot 3.3, FastAPI, and Google Gemini Pro.</div>
        </div>
      </footer>
    </div>
  );
}
