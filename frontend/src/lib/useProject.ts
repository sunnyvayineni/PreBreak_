'use client';

import { useCallback, useEffect, useState } from 'react';
import { engine, ProjectAnalysis } from '@/lib/api';

export const DEMO_ID = 'shopsphere-demo';
const ACTIVE_KEY = 'active_project_id';
const LIST_KEY = 'prebreak_projects';

export interface SavedProject {
  slug: string;
  name: string;
  description: string;
}

export const DEMO_PROJECT: SavedProject = {
  slug: DEMO_ID,
  name: 'ShopSphere E-Commerce',
  description: 'Bundled demo: a small Spring Boot and React shop with planted flaws.',
};

export function savedProjects(): SavedProject[] {
  try {
    const list = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function storeProjects(list: SavedProject[]) {
  localStorage.setItem(LIST_KEY, JSON.stringify(list));
}

export function setActiveProject(slug: string) {
  localStorage.setItem(ACTIVE_KEY, slug);
}

export function activeProject(): SavedProject {
  const slug = localStorage.getItem(ACTIVE_KEY) || DEMO_ID;
  return savedProjects().find((p) => p.slug === slug) || (slug === DEMO_ID ? DEMO_PROJECT : { slug, name: slug, description: '' });
}

/** Loads the analysis of the project chosen in the Projects Hub. */
export function useProject() {
  const [project, setProject] = useState<SavedProject | null>(null);
  const [analysis, setAnalysis] = useState<ProjectAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(true);

  const load = useCallback(async (rescan: boolean) => {
    const active = activeProject();
    setProject(active);
    setIsAnalyzing(true);
    setError(null);
    try {
      setAnalysis(await (rescan ? engine.reanalyze(active.slug) : engine.project(active.slug)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const reanalyze = useCallback(() => load(true), [load]);
  return { project, analysis, error, isAnalyzing, reanalyze };
}
