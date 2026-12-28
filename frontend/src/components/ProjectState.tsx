import React from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

/** Shown in place of page content while the active project loads, or when it can't. */
export const ProjectState: React.FC<{ error: string | null; onRetry: () => void }> = ({ error, onRetry }) => (
  <div className="p-8 max-w-7xl mx-auto w-full">
    <div className="p-12 rounded-2xl bg-card border border-border text-center text-xs text-secondaryText space-y-4">
      {error ? (
        <>
          <AlertCircle className="w-8 h-8 text-danger mx-auto" />
          <p>{error}</p>
          <div className="flex items-center justify-center gap-3">
            <button onClick={onRetry} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold">
              Try again
            </button>
            <Link href="/dashboard/projects" className="px-4 py-2 rounded-lg bg-secondary border border-border text-primaryText font-semibold">
              Choose a project
            </Link>
          </div>
        </>
      ) : (
        <>
          <span className="block w-6 h-6 mx-auto border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p>Analyzing project…</p>
        </>
      )}
    </div>
  </div>
);
