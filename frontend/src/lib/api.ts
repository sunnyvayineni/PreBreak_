import { loadSettings } from '@/lib/settings';

export interface GraphNode {
  id: string;
  label: string;
  file_path: string;
  node_type: string;
  layer: string;
  line_number?: number;
  metrics?: Record<string, any>;
  details?: Record<string, any>;
}

export interface GraphEdge {
  source: string;
  target: string;
  edge_type: string;
  weight?: number;
  metadata?: Record<string, any>;
}

export interface Finding {
  id: string;
  category: 'SECURITY' | 'QUALITY' | 'PERFORMANCE' | 'ARCHITECTURE' | 'TESTING';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  file_path: string;
  line_number: number;
  evidence: string;
  explanation: string;
  remediation: string;
}

export interface EngineeringHealth {
  overall_score: number;
  architecture: number;
  code_quality: number;
  security: number;
  testing: number;
  performance: number;
  maintainability: number;
  findings_count: Record<string, number>;
  summary: string;
}

export interface ImpactResult {
  target_component: GraphNode;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  risk_score: number;
  risk_evidence: string[];
  direct_dependents: GraphNode[];
  indirect_dependents: GraphNode[];
  affected_files: string[];
  affected_apis: GraphNode[];
  affected_database_entities: GraphNode[];
  affected_frontend_components: GraphNode[];
  affected_tests: GraphNode[];
  dependency_chain: string[][];
  blast_radius_score: number;
  refactoring_recommendations: string[];
}

export interface ProjectAnalysis {
  project_id: string;
  detected_technologies: string[];
  primary_language: string;
  frameworks: string[];
  total_files: number;
  total_components: number;
  total_dependencies: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
  findings: Finding[];
  health: EngineeringHealth;
  timestamp: string;
}

/** Calls an API through the Next.js proxy and turns every failure into a readable Error. */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error('Could not reach the server. Check your connection and that all services are running.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // An expired token would otherwise keep blocking even the public demo
    if (res.status === 401 && url.startsWith('/api/analysis')) localStorage.removeItem('devpilot_token');
    const detail =
      body?.error ??
      body?.detail ??
      (res.status === 413 ? 'This file is too large to upload here. Import the code from GitHub instead.' : undefined);
    throw new Error(
      typeof detail === 'string' ? detail : `The service is unavailable or returned an error (${res.status}).`
    );
  }
  return body as T;
}

const json = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

export interface ContractChange {
  breaking: boolean;
  message: string;
}

export interface EndpointContract {
  method: string;
  path: string;
  status: 'CURRENT' | 'REMOVED' | 'BREAKING' | 'CHANGED' | 'ADDED' | 'UNCHANGED';
  location: string;
  params: { name: string; type: string; in: string | null; required: boolean }[];
  return_type: string;
  changes: ContractChange[];
  callers: GraphNode[];
}

export interface ReviewResult {
  title: string | null;
  verdict: 'BLOCK' | 'REVIEW' | 'PASS';
  reasons: string[];
  risk_score: number;
  risk_evidence: string[];
  changed_files: { path: string; status: string; additions: number; deletions: number }[];
  changed_components: GraphNode[];
  affected_components: GraphNode[];
  affected_apis: GraphNode[];
  affected_frontend_components: GraphNode[];
  affected_tests: GraphNode[];
  breaking_changes: string[];
  contract_changes: EndpointContract[];
  new_findings: Finding[];
  skipped_files: string[];
  markdown: string;
}

export interface MigrationStatement {
  line: number;
  sql: string;
  risk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  explanation: string;
  remediation: string;
  table: string | null;
  column: string | null;
  code_references: string[];
  affected_apis: GraphNode[];
  affected_tests: GraphNode[];
}

export interface SourceFile {
  path: string;
  source: string;
  findings: Finding[];
  components: GraphNode[];
}

/** Calls the analysis engine as the signed-in user, or as a visitor who can only see the demo. */
async function engineRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('devpilot_token');
  const { githubToken } = loadSettings();
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (githubToken) headers['X-GitHub-Token'] = githubToken;
  return request<T>(`/api/analysis${path}`, { ...init, headers });
}

const projectPath = (id: string, rest = '') => `/project/${encodeURIComponent(id)}${rest}`;

const form = (values: Record<string, string | File>): RequestInit => {
  const body = new FormData();
  Object.entries(values).forEach(([key, value]) => body.append(key, value));
  return { method: 'POST', body };
};

export interface ProjectInfo {
  slug: string;
  name: string;
  description: string;
}

export const engine = {
  projects: () => engineRequest<ProjectInfo[]>('/projects'),
  project: (id: string) => engineRequest<ProjectAnalysis>(projectPath(id)),
  reanalyze: (id: string) => engineRequest<ProjectAnalysis>(projectPath(id, '/reanalyze'), { method: 'POST' }),
  remove: (id: string) => engineRequest<unknown>(projectPath(id), { method: 'DELETE' }),
  impact: (id: string, componentId: string) =>
    engineRequest<ImpactResult>(
      '/impact-analysis',
      json({ project_id: id, component_id: componentId, max_depth: loadSettings().maxDepth })
    ),
  upload: (file: File, name: string, description: string) =>
    engineRequest<ProjectAnalysis>('/upload-and-analyze', form({ file, project_name: name, description })),
  importGithub: (url: string, name: string, description: string) =>
    engineRequest<ProjectAnalysis>('/import-github', json({ repository_url: url, project_name: name, description })),
  review: (id: string, change: { diff?: string; pull_request_url?: string }) =>
    engineRequest<ReviewResult>(projectPath(id, '/review'), json(change)),
  contracts: (id: string) => engineRequest<EndpointContract[]>(projectPath(id, '/contracts')),
  compareContracts: (id: string, file: File) =>
    engineRequest<EndpointContract[]>(projectPath(id, '/contracts/compare'), form({ file })),
  migrations: (id: string) => engineRequest<string[]>(projectPath(id, '/migrations')),
  checkMigration: (id: string, sql: string) =>
    engineRequest<MigrationStatement[]>(projectPath(id, '/migrations/check'), json({ sql })),
  files: (id: string) => engineRequest<string[]>(projectPath(id, '/files')),
  file: (id: string, path: string) =>
    engineRequest<SourceFile>(projectPath(id, `/file?path=${encodeURIComponent(path)}`)),
  ask: (id: string, prompt: string) => {
    const { provider, model, apiKey } = loadSettings();
    const ai = apiKey ? { provider, api_key: apiKey, model: model || undefined } : {};
    return engineRequest<{ response: string; grounded_evidence: string[]; suggested_actions: string[] }>(
      '/assistant',
      json({ project_id: id, prompt, ...ai })
    );
  },
};

interface AuthResponse {
  accessToken: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  authProvider?: string;
}

export interface User {
  name: string;
  email: string;
  phoneNumber?: string;
  /** Signs in with Google only, so there is no password to ask for */
  googleOnly?: boolean;
}

const signed = () => ({ Authorization: `Bearer ${localStorage.getItem('devpilot_token')}` });

const startSession = (data: AuthResponse) => {
  localStorage.setItem('devpilot_token', data.accessToken);
  const user: User = { name: data.fullName, email: data.email, phoneNumber: data.phoneNumber, googleOnly: data.authProvider === 'GOOGLE' };
  localStorage.setItem('devpilot_user', JSON.stringify(user));
};

export const account = {
  options: async () => {
    const options = await request<{ passwordReset: boolean; google: boolean } | null>('/api/backend/auth/options');
    if (typeof options?.google !== 'boolean') throw new Error('The sign-in service is not ready yet.');
    return options;
  },
  /** Signs in, or returns what is needed to connect an existing account with its password. */
  finishGoogle: async (code: string, state: string): Promise<{ ticket: string; email: string } | null> => {
    const answer = await request<AuthResponse | { ticket: string; email: string }>('/api/backend/auth/google/finish', json({ code, state }));
    if ('ticket' in answer) return answer;
    startSession(answer);
    return null;
  },
  connectGoogle: async (ticket: string, password: string) =>
    startSession(await request<AuthResponse>('/api/backend/auth/google/connect', json({ ticket, password }))),
  forgotPassword: (email: string) => request<unknown>('/api/backend/auth/forgot-password', json({ email })),
  resetPassword: (token: string, newPassword: string) =>
    request<unknown>('/api/backend/auth/reset-password', json({ token, newPassword })),
  login: async (identifier: string, password: string) =>
    startSession(await request<AuthResponse>('/api/backend/auth/login', json({ identifier, password }))),
  register: async (values: { fullName: string; email?: string; phoneNumber?: string; password: string }) =>
    startSession(await request<AuthResponse>('/api/backend/auth/register', json(values))),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<unknown>('/api/backend/auth/password', json({ currentPassword, newPassword }, signed())),
  delete: (password: string) => request<unknown>('/api/backend/auth/delete-account', json({ password }, signed())),
  current: (): User | null => {
    try {
      return localStorage.getItem('devpilot_token') ? JSON.parse(localStorage.getItem('devpilot_user') || 'null') : null;
    } catch {
      return null;
    }
  },
  /** Leaves nothing of this user behind in the browser. */
  signOut: () => {
    ['devpilot_token', 'devpilot_user', 'devpilot_plan', 'active_project_id', 'prebreak_projects'].forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  },
};
