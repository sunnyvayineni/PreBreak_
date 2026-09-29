'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import {
  Database,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
} from 'lucide-react';

interface MigrationCheck {
  id: string;
  migrationFile: string;
  targetTable: string;
  sqlStatement: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  estimatedLockTime: string;
  breakingEntityImpacts: string[];
  remediation: string;
}

const MIGRATIONS: MigrationCheck[] = [
  {
    id: 'V4__add_order_discount.sql',
    migrationFile: 'src/main/resources/db/migration/V4__add_order_discount.sql',
    targetTable: 'orders',
    sqlStatement: 'ALTER TABLE orders ADD COLUMN discount_code VARCHAR(50) NOT NULL;',
    riskLevel: 'HIGH',
    estimatedLockTime: '~1200ms Exclusive Table Lock',
    breakingEntityImpacts: [
      'Adding NOT NULL column without a DEFAULT value locks table on large datasets (>500k rows)',
      'Breaks JPA Entity Order.java instantiation for pre-existing rows in staging',
    ],
    remediation: 'Add column as NULLABLE first, backfill existing rows asynchronously, then add NOT NULL constraint.',
  },
  {
    id: 'V5__create_idx_orders_customer.sql',
    migrationFile: 'src/main/resources/db/migration/V5__create_idx_orders_customer.sql',
    targetTable: 'orders',
    sqlStatement: 'CREATE INDEX CONCURRENTLY idx_orders_customer_id ON orders(customer_id);',
    riskLevel: 'LOW',
    estimatedLockTime: '0ms (Zero-Downtime Concurrent Index)',
    breakingEntityImpacts: [],
    remediation: 'Safe for zero-downtime production deployment.',
  },
  {
    id: 'V6__drop_legacy_order_status.sql',
    migrationFile: 'src/main/resources/db/migration/V6__drop_legacy_order_status.sql',
    targetTable: 'orders',
    sqlStatement: 'ALTER TABLE orders DROP COLUMN legacy_status;',
    riskLevel: 'CRITICAL',
    estimatedLockTime: 'Irreversible Data Loss',
    breakingEntityImpacts: [
      'Column is still mapped in Order.java:42 (OrderStatus enum mapping)',
      'Will cause Hibernate MappingException upon application boot',
    ],
    remediation: 'Remove JPA field mapping from Java code first, deploy backend, then execute column drop.',
  },
];

export default function DBMigrationPage() {
  const [selectedMigration, setSelectedMigration] = useState<MigrationCheck>(MIGRATIONS[0]);

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Database Schema Migration & SQL Lock Analyzer"
        subtitle="Detect table lock hazards, JPA entity mapping mismatches, and data loss risks before running Flyway/Liquibase"
      />

      <div className="p-8 max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Migration List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-primaryText uppercase font-mono tracking-wider">
              Flyway SQL Migrations ({MIGRATIONS.length})
            </h3>

            <div className="space-y-2">
              {MIGRATIONS.map((m) => {
                const isSelected = selectedMigration.id === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMigration(m)}
                    className={`w-full p-4 rounded-xl text-left border transition-all space-y-2 ${
                      isSelected
                        ? 'border-accent bg-accent/5 shadow-sm'
                        : 'border-border bg-card hover:border-accent/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-accent">{m.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                          m.riskLevel === 'CRITICAL'
                            ? 'bg-danger/10 text-danger'
                            : m.riskLevel === 'HIGH'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                        }`}
                      >
                        {m.riskLevel} RISK
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-mutedText truncate">{m.sqlStatement}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Migration Risk Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase text-mutedText">Migration Script Analysis</span>
                  <h2 className="text-base font-bold font-mono text-primaryText mt-0.5">{selectedMigration.id}</h2>
                  <p className="text-xs font-mono text-mutedText mt-0.5">{selectedMigration.migrationFile}</p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-mono uppercase text-mutedText">Lock Hazard</span>
                  <div className="text-xs font-bold font-mono text-primaryText mt-0.5">{selectedMigration.estimatedLockTime}</div>
                </div>
              </div>

              {/* SQL Statement Box */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold font-mono text-primaryText uppercase">Target DDL Statement</span>
                <pre className="p-3.5 rounded-xl bg-tertiary border border-border font-mono text-xs text-primaryText">
                  {selectedMigration.sqlStatement}
                </pre>
              </div>

              {/* Breaking Entity Impacts */}
              <div className="space-y-3">
                <span className="text-xs font-bold font-mono text-primaryText uppercase">JPA / Hibernate Entity Risk Check</span>
                {selectedMigration.breakingEntityImpacts.length > 0 ? (
                  <div className="space-y-2">
                    {selectedMigration.breakingEntityImpacts.map((imp, i) => (
                      <div key={i} className="p-3 rounded-xl bg-secondary border border-border flex items-start gap-2 text-xs text-secondaryText">
                        <span className="w-1.5 h-1.5 rounded-full bg-danger mt-1.5 shrink-0" />
                        <span>{imp}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-xs text-success flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>No JPA entity contract mismatches detected. Fully zero-downtime compatible.</span>
                  </div>
                )}
              </div>

              {/* Zero-Downtime Remediation Advice */}
              <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-1 text-xs">
                <div className="font-bold text-primaryText font-mono uppercase">Zero-Downtime Safe Deployment Recipe</div>
                <p className="text-secondaryText leading-relaxed">{selectedMigration.remediation}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
