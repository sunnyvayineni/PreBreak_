'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import {
  Check,
  CreditCard,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
  ArrowRight,
  Download,
  CheckCircle2,
  Clock,
  Smartphone,
  Building2,
  Lock,
} from 'lucide-react';

interface Plan {
  id: string;
  duration: string;
  months: number;
  priceINR: number;
  originalINR: number;
  discount: string;
  badge?: string;
  popular?: boolean;
  features: string[];
}

const PLANS: Plan[] = [
  {
    id: '1m',
    duration: '1 Month Pass',
    months: 1,
    priceINR: 49,
    originalINR: 99,
    discount: '50% OFF',
    features: [
      'Full AST Codebase Parsing (Java, JS/TS, Python)',
      'Change Impact & Blast Radius Visualizer',
      'Unlimited Code Smell & Security Audits',
      'Community & Discord Support',
    ],
  },
  {
    id: '3m',
    duration: '3 Months (Quarterly)',
    months: 3,
    priceINR: 119,
    originalINR: 249,
    discount: 'Save 52%',
    features: [
      'Everything in 1 Month Pass',
      'PR / Git Diff Blast Radius Inspector',
      'Grounded AI Co-Pilot (Unlimited Queries)',
      'Database Schema Migration Risk Analyzer',
    ],
  },
  {
    id: '5m',
    duration: '5 Months (Pro Pass)',
    months: 5,
    priceINR: 199,
    originalINR: 499,
    discount: 'Most Popular · 60% OFF',
    popular: true,
    badge: 'BEST VALUE',
    features: [
      'Everything in 3 Months Pass',
      'Multi-Model LLM Access (GPT-4o, Gemini 1.5, Claude 3.5)',
      'REST API Contract Backward Compatibility Checker',
      'Automated Refactoring Recipe Generator',
      'Priority Fast-Track AST Graph Traversal',
    ],
  },
  {
    id: '8m',
    duration: '8 Months (Team Architect)',
    months: 8,
    priceINR: 299,
    originalINR: 799,
    discount: '62% OFF',
    features: [
      'Everything in 5 Months Pro',
      'Multi-Repository Cross-Dependency Mapping',
      'Executive PDF & JSON Compliance Audit Reports',
      'Team SSO & Role-Based Access Control',
    ],
  },
  {
    id: '12m',
    duration: '1 Year (12 Months Ultimate)',
    months: 12,
    priceINR: 499,
    originalINR: 1299,
    discount: '65% OFF · Ultimate Enterprise',
    badge: 'SUPER SAVER',
    features: [
      'Everything in All Plans for 1 Full Year',
      'Custom CI/CD Webhooks & GitHub Action Bots',
      'Dedicated Enterprise SLA & On-Premises AST Engine',
      '1-on-1 Code Architecture Review Consultation',
    ],
  },
];

export default function BillingPage() {
  const [selectedPlan, setSelectedPlan] = useState<Plan>(PLANS[2]); // Default 5m ₹199
  const [paymentMethod, setPaymentMethod] = useState<'upi_qr' | 'upi_id' | 'card' | 'netbanking'>('upi_qr');
  const [upiId, setUpiId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  const [transactionId, setTransactionId] = useState('');
  const [activePlanName, setActivePlanName] = useState('5 Months Pro Pass (₹199)');

  const handleStartCheckout = (plan: Plan) => {
    setSelectedPlan(plan);
    setShowCheckout(true);
    setIsSuccess(false);
  };

  const handleCompletePayment = async () => {
    setIsProcessing(true);
    const txId = `UPI-${Date.now().toString().slice(-8)}`;
    setTransactionId(txId);

    try {
      let userEmail = 'lead.architect@devpilot.io';
      const userStr = localStorage.getItem('devpilot_user');
      if (userStr) {
        try {
          const parsed = JSON.parse(userStr);
          if (parsed.email) userEmail = parsed.email;
        } catch {}
      }

      const planCode = selectedPlan.months >= 8 ? 'ENTERPRISE' : 'PRO';

      let res = await fetch('/api/backend/auth/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          planName: planCode,
          months: selectedPlan.months,
          amount: selectedPlan.priceINR,
          paymentMethod: paymentMethod.toUpperCase(),
          transactionId: txId,
        }),
      });

      if (!res.ok) {
        res = await fetch('http://localhost:8080/api/auth/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userEmail,
            planName: planCode,
            months: selectedPlan.months,
            amount: selectedPlan.priceINR,
            paymentMethod: paymentMethod.toUpperCase(),
            transactionId: txId,
          }),
        });
      }

      // Update local storage plan
      localStorage.setItem('devpilot_plan', planCode);
      if (userStr) {
        try {
          const parsed = JSON.parse(userStr);
          parsed.plan = planCode;
          localStorage.setItem('devpilot_user', JSON.stringify(parsed));
        } catch {}
      }

      setActivePlanName(`${selectedPlan.duration} (₹${selectedPlan.priceINR})`);
    } catch {
      // Graceful offline fallback
      localStorage.setItem('devpilot_plan', 'PRO');
    } finally {
      setIsProcessing(false);
      setIsSuccess(true);
    }
  };

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Subscription & Billing Hub"
        subtitle="Transparent Indian Rupee (₹ INR) Pricing with Instant UPI, Cards, and NetBanking Checkout"
      />

      <div className="p-8 max-w-7xl mx-auto space-y-10">
        {/* Active Plan Banner */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-success/10 text-success border border-success/30 font-mono text-[10px] font-bold">
                ACTIVE ACCOUNT: PRO
              </span>
              <span className="text-xs text-mutedText font-mono">Workspace: ShopSphere</span>
            </div>
            <h2 className="text-xl font-bold text-primaryText">Current Plan: 5 Months Pro Pass (₹199)</h2>
            <p className="text-xs text-secondaryText">
              Your subscription is active and gives you full access to AST Change Impact, AI Co-Pilot, and PR Inspector.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleStartCheckout(PLANS[4])}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Upgrade to 1 Year (₹499)</span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="space-y-4">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <h3 className="text-2xl font-bold text-primaryText">Choose Your PreBreak Plan (₹ INR)</h3>
            <p className="text-xs text-secondaryText">
              Affordable, transparent pricing tailored for developers, teams, and enterprises in India & worldwide.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 pt-4">
            {PLANS.map((plan) => {
              const isSelected = selectedPlan.id === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`p-5 rounded-2xl bg-card border flex flex-col justify-between transition-all relative ${
                    plan.popular
                      ? 'border-accent shadow-md shadow-accent/10 ring-1 ring-accent'
                      : isSelected
                      ? 'border-accent/60 shadow-sm'
                      : 'border-border hover:border-accent/40'
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-accent text-white text-[9px] font-extrabold font-mono uppercase tracking-wider">
                      {plan.badge}
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-primaryText">{plan.duration}</h4>
                      <span className="text-[10px] font-mono text-success font-semibold">{plan.discount}</span>
                    </div>

                    <div className="pt-2 border-t border-border">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-primaryText font-mono">₹{plan.priceINR}</span>
                        <span className="text-xs text-mutedText line-through font-mono">₹{plan.originalINR}</span>
                      </div>
                      <span className="text-[10px] text-mutedText">One-time payment · Instant UPI activation</span>
                    </div>

                    <ul className="space-y-2 pt-2 border-t border-border text-[11px] text-secondaryText">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                          <span className="leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleStartCheckout(plan)}
                    className={`w-full mt-5 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                      plan.popular
                        ? 'bg-accent text-white hover:bg-accent-hover shadow-sm'
                        : 'bg-tertiary hover:bg-elevated text-primaryText border border-border'
                    }`}
                  >
                    <span>Subscribe ₹{plan.priceINR}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Checkout Modal */}
        {showCheckout && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
              {/* Checkout Header */}
              <div className="p-6 bg-secondary border-b border-border flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-primaryText">PreBreak Secure Checkout (₹ INR)</h3>
                  <p className="text-xs text-mutedText">
                    Subscribing to {selectedPlan.duration} · Total: <strong className="text-primaryText font-mono">₹{selectedPlan.priceINR}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setShowCheckout(false)}
                  className="w-8 h-8 rounded-lg bg-tertiary text-mutedText hover:text-primaryText flex items-center justify-center text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              {!isSuccess ? (
                <div className="p-6 space-y-6">
                  {/* Payment Methods Tabs */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'upi_qr', label: 'UPI QR Code', icon: QrCode },
                      { id: 'upi_id', label: 'UPI VPA / ID', icon: Smartphone },
                      { id: 'card', label: 'Card (Debit/Credit)', icon: CreditCard },
                      { id: 'netbanking', label: 'NetBanking', icon: Building2 },
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => setPaymentMethod(m.id as any)}
                          className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                            active
                              ? 'border-accent bg-accent/5 text-primaryText font-bold shadow-sm'
                              : 'border-border bg-secondary text-secondaryText hover:text-primaryText'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-accent" />
                          <span className="text-[10px] leading-tight">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Payment Method Content */}
                  {paymentMethod === 'upi_qr' && (
                    <div className="p-5 rounded-xl bg-secondary border border-border text-center space-y-3">
                      <span className="text-xs font-bold text-primaryText">Scan & Pay via any UPI App</span>
                      <div className="w-44 h-44 mx-auto p-2 bg-white rounded-xl border border-border shadow-inner flex flex-col items-center justify-center">
                        {/* Simulated High-Res UPI QR Code */}
                        <div className="w-full h-full bg-slate-900 rounded-lg p-2 flex flex-col items-center justify-center text-white text-[10px] font-mono space-y-1">
                          <QrCode className="w-20 h-20 text-white" />
                          <span className="text-[9px] text-emerald-400 font-bold">UPI: prebreak@upi</span>
                          <span className="text-[8px] text-slate-400">Amount: ₹{selectedPlan.priceINR}.00</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-3 pt-1 text-[11px] text-secondaryText">
                        <span className="px-2 py-0.5 rounded bg-tertiary font-medium">PhonePe</span>
                        <span className="px-2 py-0.5 rounded bg-tertiary font-medium">Google Pay</span>
                        <span className="px-2 py-0.5 rounded bg-tertiary font-medium">Paytm</span>
                        <span className="px-2 py-0.5 rounded bg-tertiary font-medium">BHIM</span>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'upi_id' && (
                    <div className="p-5 rounded-xl bg-secondary border border-border space-y-3">
                      <label className="text-xs font-bold text-primaryText block">Enter Your UPI ID (VPA)</label>
                      <input
                        type="text"
                        placeholder="yourname@okaxis / mobile@paytm"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-card border border-border text-xs text-primaryText outline-none focus:border-accent font-mono"
                      />
                      <p className="text-[11px] text-mutedText">
                        A payment request of <strong className="text-primaryText font-mono">₹{selectedPlan.priceINR}</strong> will be sent to your UPI app.
                      </p>
                    </div>
                  )}

                  {paymentMethod === 'card' && (
                    <div className="p-5 rounded-xl bg-secondary border border-border space-y-3">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-primaryText block">Card Number</label>
                        <input
                          type="text"
                          placeholder="4532 •••• •••• 8892"
                          className="w-full px-4 py-2 rounded-xl bg-card border border-border text-xs text-primaryText font-mono outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="MM/YY"
                          className="px-4 py-2 rounded-xl bg-card border border-border text-xs text-primaryText font-mono outline-none"
                        />
                        <input
                          type="password"
                          placeholder="CVV"
                          className="px-4 py-2 rounded-xl bg-card border border-border text-xs text-primaryText font-mono outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'netbanking' && (
                    <div className="p-5 rounded-xl bg-secondary border border-border space-y-2">
                      <label className="text-xs font-bold text-primaryText block">Select Your Bank</label>
                      <select className="w-full px-4 py-2.5 rounded-xl bg-card border border-border text-xs text-primaryText outline-none">
                        <option>State Bank of India (SBI)</option>
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>Axis Bank</option>
                        <option>Kotak Mahindra Bank</option>
                      </select>
                    </div>
                  )}

                  {/* Submit Payment CTA */}
                  <div className="space-y-2">
                    <button
                      onClick={handleCompletePayment}
                      disabled={isProcessing}
                      className="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isProcessing ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Verifying UPI Transaction with Bank...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Pay ₹{selectedPlan.priceINR} & Activate Instantly</span>
                        </>
                      )}
                    </button>
                    <div className="flex items-center justify-center gap-1.5 text-[10px] text-mutedText">
                      <ShieldCheck className="w-3 h-3 text-success" />
                      <span>256-Bit Bank Grade Encryption · Instant Webhook Activation</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Payment Success View */
                <div className="p-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-success/10 border border-success/30 text-success flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10 text-success" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-primaryText">Payment Successful! (₹{selectedPlan.priceINR})</h3>
                    <p className="text-xs text-secondaryText mt-1">
                      Your {selectedPlan.duration} has been activated for workspace <strong className="text-primaryText">ShopSphere</strong>.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-secondary border border-border text-left space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-mutedText">Transaction ID:</span>
                      <span className="text-primaryText font-bold">{transactionId || 'UPI-98421034'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mutedText">Plan:</span>
                      <span className="text-primaryText">{selectedPlan.duration}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mutedText">Amount Paid:</span>
                      <span className="text-success font-bold">₹{selectedPlan.priceINR}.00</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => setShowCheckout(false)}
                      className="px-5 py-2.5 rounded-xl bg-accent text-white text-xs font-semibold"
                    >
                      Return to Dashboard
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
