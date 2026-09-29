'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import {
  Network,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ArrowRight,
  Code2,
  FileCode2,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';

interface EndpointContract {
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  controller: string;
  clients: string[];
  status: 'COMPATIBLE' | 'BREAKING_CHANGE' | 'DEPRECATED';
  changeSummary: string;
  requestDiff: string;
  responseDiff: string;
}

const CONTRACTS: EndpointContract[] = [
  {
    endpoint: '/api/v1/orders/checkout',
    method: 'POST',
    controller: 'OrderController.java:24',
    clients: ['ShopSphere Web (<CheckoutButton />)', 'Mobile App v2.1', 'Affiliate Webhook'],
    status: 'BREAKING_CHANGE',
    changeSummary: 'New mandatory field "shippingPincode" added without default value. Legacy clients will fail.',
    requestDiff: `+ "shippingPincode": String (REQUIRED, NEW)\n- "postalCode": String (REMOVED)`,
    responseDiff: `+ "estimatedDeliveryDays": Integer\n+ "trackingNumber": String`,
  },
  {
    endpoint: '/api/v1/products/{id}',
    method: 'GET',
    controller: 'ProductController.java:18',
    clients: ['ProductDetailPage.tsx', 'SearchGrid.tsx'],
    status: 'COMPATIBLE',
    changeSummary: 'Non-breaking addition of "discountPercentage" field. Full backward compatibility maintained.',
    requestDiff: `// No changes to query parameters or path variables`,
    responseDiff: `+ "discountPercentage": Double (OPTIONAL)`,
  },
  {
    endpoint: '/api/v1/users/profile',
    method: 'GET',
    controller: 'UserController.java:31',
    clients: ['AccountSettings.tsx', 'UserProfileModal.tsx'],
    status: 'COMPATIBLE',
    changeSummary: 'Compatible field additions for user role permissions.',
    requestDiff: `// No changes`,
    responseDiff: `+ "roles": List<String>`,
  },
];

export default function APIContractPage() {
  const [selectedContract, setSelectedContract] = useState<EndpointContract>(CONTRACTS[0]);

  return (
    <div className="flex-1 pb-16">
      <Header
        title="REST API Contract Backward Compatibility Checker"
        subtitle="Enforce strict API governance, detect breaking contract mutations, and protect mobile/frontend clients"
      />

      <div className="p-8 max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Endpoint Selector */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-primaryText uppercase font-mono tracking-wider">
              Scanned API Endpoints ({CONTRACTS.length})
            </h3>

            <div className="space-y-2">
              {CONTRACTS.map((c, i) => {
                const isSelected = selectedContract.endpoint === c.endpoint;
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedContract(c)}
                    className={`w-full p-4 rounded-xl text-left border transition-all space-y-1.5 ${
                      isSelected
                        ? 'border-accent bg-accent/5 shadow-sm'
                        : 'border-border bg-card hover:border-accent/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-tertiary text-accent">
                        {c.method}
                      </span>
                      {c.status === 'BREAKING_CHANGE' ? (
                        <span className="text-[10px] font-mono font-bold text-danger flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> BREAKING
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono font-bold text-success flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> COMPATIBLE
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono font-bold text-primaryText truncate">{c.endpoint}</div>
                    <div className="text-[11px] text-mutedText truncate">{c.controller}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Contract Inspection Detail */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase text-mutedText">Inspecting API Contract</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2.5 py-1 rounded bg-accent text-white font-mono text-xs font-bold">
                      {selectedContract.method}
                    </span>
                    <h2 className="text-lg font-bold font-mono text-primaryText">{selectedContract.endpoint}</h2>
                  </div>
                  <p className="text-xs text-secondaryText mt-1">{selectedContract.changeSummary}</p>
                </div>

                <div className={`p-2.5 rounded-xl border ${selectedContract.status === 'BREAKING_CHANGE' ? 'bg-danger/10 text-danger border-danger/30' : 'bg-success/10 text-success border-success/30'}`}>
                  <span className="text-xs font-bold font-mono">
                    {selectedContract.status === 'BREAKING_CHANGE' ? '✕ BREAKING API MUTATION' : '✓ BACKWARD COMPATIBLE'}
                  </span>
                </div>
              </div>

              {/* Connected Client Applications */}
              <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
                <span className="text-xs font-bold text-primaryText font-mono uppercase">
                  Connected Downstream Consumers ({selectedContract.clients.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedContract.clients.map((cl, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-card border border-border text-xs text-secondaryText font-mono">
                      {cl}
                    </span>
                  ))}
                </div>
              </div>

              {/* Request & Response Schema Diffs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-primaryText font-mono">Request Payload Schema Diff</span>
                  <pre className="p-3.5 rounded-xl bg-tertiary border border-border font-mono text-xs text-primaryText leading-relaxed whitespace-pre-wrap">
                    {selectedContract.requestDiff}
                  </pre>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-primaryText font-mono">Response Payload Schema Diff</span>
                  <pre className="p-3.5 rounded-xl bg-tertiary border border-border font-mono text-xs text-primaryText leading-relaxed whitespace-pre-wrap">
                    {selectedContract.responseDiff}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
