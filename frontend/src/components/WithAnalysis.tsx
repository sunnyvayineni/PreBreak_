'use client';

import React from 'react';
import Link from 'next/link';
import { ErrorNote, Loading } from '@/components/ui';
import type { ProjectAnalysis, ProjectInfo } from '@/lib/api';
import { useProject } from '@/lib/project';

/** Shows its children once the open project is analyzed; until then, what is happening or what to do. */
export function WithAnalysis({ children }: { children: (analysis: ProjectAnalysis, project: ProjectInfo) => React.ReactNode }) {
  const { analysis, project, error, rescan } = useProject();
  if (error) {
    return (
      <div className="panel max-w-xl space-y-4 p-6">
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <button onClick={rescan} className="btn-main">
            Try again
          </button>
          <Link href="/dashboard/projects" className="btn-quiet">
            Choose a project
          </Link>
        </div>
      </div>
    );
  }
  if (!analysis) return <Loading>Reading the code…</Loading>;
  return <React.Fragment key={project.slug}>{children(analysis, project)}</React.Fragment>;
}
