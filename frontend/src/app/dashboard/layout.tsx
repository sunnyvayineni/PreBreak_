import React from 'react';
import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ProjectProvider } from '@/lib/project';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProjectProvider>
      <Shell>
        {children}
      </Shell>
    </ProjectProvider>
  );
}
