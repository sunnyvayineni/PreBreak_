'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { account, engine, ProjectAnalysis, ProjectInfo, User } from '@/lib/api';

export const DEMO: ProjectInfo = {
  slug: 'shopsphere-demo',
  name: 'ShopSphere (demo)',
  description: 'A small Spring Boot and React shop with flaws planted on purpose.',
};
const ACTIVE = 'active_project_id';

interface ProjectState {
  user: User | null;
  /** The user's own projects. The demo is always available on top of these. */
  projects: ProjectInfo[];
  project: ProjectInfo;
  analysis: ProjectAnalysis | null;
  error: string | null;
  loading: boolean;
  open: (slug: string) => void;
  rescan: () => void;
  refreshProjects: () => Promise<void>;
}

const Context = createContext<ProjectState | null>(null);

export function useProject() {
  const value = useContext(Context);
  if (!value) throw new Error('useProject needs a ProjectProvider');
  return value;
}

/** Holds the open project for every dashboard page, so moving between pages is instant. */
export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [slug, setSlug] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ProjectAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const load = useCallback(async (id: string, rescan: boolean) => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await (rescan ? engine.reanalyze(id) : engine.project(id));
      if (request === latest.current) setAnalysis(result);
    } catch (e) {
      if (request === latest.current) {
        setAnalysis(null);
        setError((e as Error).message);
        setUser(account.current());
      }
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, []);

  const refreshProjects = useCallback(async () => {
    const current = account.current();
    setUser(current);
    setProjects(current ? await engine.projects().catch(() => []) : []);
  }, []);

  useEffect(() => {
    const id = (account.current() && localStorage.getItem(ACTIVE)) || DEMO.slug;
    setSlug(id);
    load(id, false);
    refreshProjects();
  }, [load, refreshProjects]);

  const open = useCallback(
    (id: string) => {
      localStorage.setItem(ACTIVE, id);
      setSlug(id);
      setAnalysis(null);
      load(id, false);
    },
    [load]
  );

  const value = useMemo<ProjectState>(() => {
    const id = slug ?? DEMO.slug;
    return {
      user,
      projects,
      project: id === DEMO.slug ? DEMO : projects.find((p) => p.slug === id) ?? { slug: id, name: id, description: '' },
      analysis,
      error,
      loading,
      open,
      rescan: () => load(id, true),
      refreshProjects,
    };
  }, [user, projects, slug, analysis, error, loading, open, load, refreshProjects]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
