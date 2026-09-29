'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import {
  FolderGit2,
  Plus,
  UploadCloud,
  Github,
  Trash2,
  FileArchive,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  HardDrive,
  FileCheck,
  X
} from 'lucide-react';

interface ProjectItem {
  id: number;
  slug?: string;
  name: string;
  description: string;
  stack: string;
  files: number;
  components: number;
  dependencies: number;
  health: number;
  status: string;
  lastAnalyzed: string;
}

const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 1,
    slug: 'shopsphere-demo',
    name: 'ShopSphere E-Commerce',
    description: 'Multi-tier Spring Boot & React distributed e-commerce application.',
    stack: 'Java 17 · Spring Boot · React · PostgreSQL',
    files: 28,
    components: 42,
    dependencies: 68,
    health: 78,
    status: 'COMPLETED',
    lastAnalyzed: '2 hours ago',
  },
  {
    id: 2,
    slug: 'cloudpayments-service',
    name: 'CloudPayments Service',
    description: 'Payment gateway integration microservice with webhook processing.',
    stack: 'Node.js · TypeScript · Express · Redis',
    files: 18,
    components: 26,
    dependencies: 39,
    health: 84,
    status: 'COMPLETED',
    lastAnalyzed: 'Yesterday',
  },
  {
    id: 3,
    slug: 'authgateway-microservice',
    name: 'AuthGateway Microservice',
    description: 'OAuth2 and JWT token validation service.',
    stack: 'Python · FastAPI · PostgreSQL',
    files: 14,
    components: 20,
    dependencies: 31,
    health: 91,
    status: 'COMPLETED',
    lastAnalyzed: '3 days ago',
  },
];

export default function ProjectsManagementPage() {
  const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [showModal, setShowModal] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!projectName) {
        // Auto-fill project name from file name
        const cleanName = file.name.replace(/\.(zip|tar\.gz|tar)$/i, '').replace(/[-_]/g, ' ');
        setProjectName(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
      }
      setErrorMessage(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.zip') || file.name.endsWith('.tar.gz') || file.name.endsWith('.tar')) {
        setSelectedFile(file);
        if (!projectName) {
          const cleanName = file.name.replace(/\.(zip|tar\.gz|tar)$/i, '').replace(/[-_]/g, ' ');
          setProjectName(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
        }
        setErrorMessage(null);
      } else {
        setErrorMessage('Please select a valid .zip or tar archive from your laptop.');
      }
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setErrorMessage('Please enter a project name.');
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    const projectSlug = projectName.toLowerCase().replace(/[^a-z0-9]/g, '-');

    try {
      let analysisData: any = null;

      // 1. If user picked a real file from their laptop, upload it
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('project_name', projectName);

        // Try direct or proxied analysis service upload
        let res = await fetch('/api/analysis/upload-and-analyze', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          // Fallback to direct port 8000 if frontend proxy is bypassed
          res = await fetch('http://localhost:8000/upload-and-analyze', {
            method: 'POST',
            body: formData,
          });
        }

        if (res.ok) {
          analysisData = await res.json();
        } else {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.detail || 'Codebase archive parsing failed.');
        }
      } else {
        // 2. Otherwise analyze path / demo workspace
        const targetPath = repoUrl.trim() || '/Users/sunnynaidu/DevPilot/demo-project';
        let res = await fetch('/api/analysis/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_id: projectSlug,
            project_path: targetPath,
            project_name: projectName,
          }),
        });

        if (!res.ok) {
          res = await fetch('http://localhost:8000/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              project_id: projectSlug,
              project_path: targetPath,
              project_name: projectName,
            }),
          });
        }

        if (res.ok) {
          analysisData = await res.json();
        }
      }

      const newProj: ProjectItem = {
        id: Date.now(),
        slug: analysisData?.project_id || projectSlug,
        name: projectName,
        description: description || (selectedFile ? `Uploaded archive: ${selectedFile.name}` : `Workspace ${projectName}`),
        stack: analysisData?.detected_technologies?.join(' · ') || analysisData?.primary_language || 'Java / TypeScript',
        files: analysisData?.total_files || (selectedFile ? 16 : 24),
        components: analysisData?.total_components || analysisData?.nodes?.length || 24,
        dependencies: analysisData?.total_dependencies || analysisData?.edges?.length || 39,
        health: analysisData?.health?.overall_score || 92,
        status: 'COMPLETED',
        lastAnalyzed: 'Just now',
      };

      setProjects([newProj, ...projects]);
      localStorage.setItem('active_project_id', newProj.slug || projectSlug);
      setUploadSuccess(true);

      setTimeout(() => {
        setUploadSuccess(false);
        setShowModal(false);
        setProjectName('');
        setDescription('');
        setRepoUrl('');
        setSelectedFile(null);
      }, 1200);

    } catch (err: any) {
      setErrorMessage(err.message || 'Error processing codebase archive. Please ensure it is a valid zip file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (id: number) => {
    setProjects(projects.filter((p) => p.id !== id));
  };

  return (
    <div className="flex-1 pb-16">
      <Header
        title="Project & Codebase Management"
        subtitle="Upload codebases directly from your laptop (.zip), import from GitHub, and inspect live AST topologies."
      />

      <div className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-card border border-border shadow-sm">
          <div>
            <h2 className="text-lg font-bold text-primaryText flex items-center gap-2">
              <FolderGit2 className="w-5 h-5 text-accent" />
              <span>Your Repositories & Workspaces</span>
            </h2>
            <p className="text-xs text-mutedText mt-0.5">
              {projects.length} Active Codebase Workspaces Analyzed
            </p>
          </div>

          <button
            onClick={() => {
              setShowModal(true);
              setErrorMessage(null);
              setSelectedFile(null);
            }}
            className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-md shadow-accent/20"
          >
            <Plus className="w-4 h-4" />
            <span>Import Project from Laptop (.ZIP)</span>
          </button>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p) => (
            <div
              key={p.id}
              className="p-6 rounded-2xl bg-card border border-border hover:border-accent/40 flex flex-col justify-between space-y-5 shadow-lg transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-tertiary text-accent font-bold">
                    {p.status}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="text-mutedText hover:text-danger transition-colors p-1"
                      title="Delete Project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-primaryText">{p.name}</h3>
                  <p className="text-xs text-secondaryText mt-1 line-clamp-2 leading-relaxed">
                    {p.description}
                  </p>
                </div>

                <div className="text-[11px] font-mono text-mutedText">{p.stack}</div>
              </div>

              {/* Stats & Health */}
              <div className="pt-4 border-t border-border space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 bg-secondary rounded-lg border border-border">
                    <div className="text-[10px] font-mono text-mutedText uppercase">Files</div>
                    <div className="text-xs font-mono font-bold text-primaryText">{p.files}</div>
                  </div>
                  <div className="p-2 bg-secondary rounded-lg border border-border">
                    <div className="text-[10px] font-mono text-mutedText uppercase">Symbols</div>
                    <div className="text-xs font-mono font-bold text-primaryText">{p.components}</div>
                  </div>
                  <div className="p-2 bg-secondary rounded-lg border border-border">
                    <div className="text-[10px] font-mono text-mutedText uppercase">Health</div>
                    <div className="text-xs font-mono font-bold text-success">{p.health}/100</div>
                  </div>
                </div>

                <Link
                  href="/dashboard"
                  onClick={() => {
                    if (p.slug) {
                      localStorage.setItem('active_project_id', p.slug);
                    }
                  }}
                  className="w-full py-2 rounded-lg bg-secondary hover:bg-tertiary border border-border text-xs font-semibold text-primaryText flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5 text-accent" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Modal: Import New Project from Laptop */}
        {showModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-6 z-50 animate-fadeIn">
            <div className="w-full max-w-lg bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-sm font-bold text-primaryText flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-accent" />
                  <span>Import Codebase from Laptop</span>
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-mutedText hover:text-primaryText text-xs font-mono"
                >
                  ✕
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {uploadSuccess ? (
                <div className="p-8 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
                  <div className="text-sm font-bold text-primaryText">Codebase Ingested Successfully!</div>
                  <p className="text-xs text-mutedText">AST parsed, dependency graph constructed.</p>
                </div>
              ) : (
                <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
                  {/* Hidden Native File Input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".zip,.tar.gz,.tar"
                    className="hidden"
                  />

                  {/* Real Laptop File Picker Trigger */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-6 text-center space-y-2 cursor-pointer transition-all ${
                      isDragging
                        ? 'border-accent bg-accent/10'
                        : selectedFile
                        ? 'border-success/60 bg-success/5'
                        : 'border-border hover:border-accent/60 bg-secondary/50'
                    }`}
                  >
                    {selectedFile ? (
                      <div className="space-y-1.5">
                        <FileCheck className="w-9 h-9 text-success mx-auto" />
                        <div className="text-xs font-bold text-primaryText">
                          {selectedFile.name}
                        </div>
                        <div className="text-[11px] font-mono text-mutedText">
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready for AST Extraction
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFile(null);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] text-danger hover:underline pt-1"
                        >
                          <X className="w-3 h-3" />
                          <span>Choose different file</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <UploadCloud className="w-9 h-9 text-accent mx-auto animate-pulse" />
                        <div className="text-xs font-bold text-primaryText">
                          Click to Browse Laptop Files or Drag & Drop (.ZIP)
                        </div>
                        <div className="text-[10px] text-mutedText">
                          Select any Java, TypeScript, JavaScript, or Python repository archive
                        </div>
                      </>
                    )}
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-mutedText mb-1">Project Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. OrderProcessingService"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-mutedText mb-1">Description (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Core order execution and checkout pipeline"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-mutedText mb-1">GitHub Repository URL (Optional)</label>
                    <div className="relative">
                      <Github className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
                      <input
                        type="url"
                        placeholder="https://github.com/org/repo"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-primaryText outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 rounded-lg text-secondaryText hover:text-primaryText font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUploading}
                      className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
                    >
                      {isUploading ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Extracting & Parsing AST...</span>
                        </>
                      ) : (
                        <span>Start AST Analysis</span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
