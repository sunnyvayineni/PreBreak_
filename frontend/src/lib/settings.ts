export type Provider = 'gemini' | 'openai' | 'anthropic';

export interface Settings {
  provider: Provider;
  model: string;
  apiKey: string;
  githubToken: string;
  maxDepth: number;
}

export const DEFAULT_MODELS: Record<Provider, string> = {
  gemini: 'gemini-3.8-flash',
  openai: 'gpt-6.2-sol',
  anthropic: 'claude-sonnet-5-6',
};

const DEFAULTS: Settings = { provider: 'gemini', model: '', apiKey: '', githubToken: '', maxDepth: 5 };
const PREFERENCES = 'prebreak_settings';
const SECRETS = 'prebreak_keys';

const read = (store: Storage, key: string) => {
  try {
    return JSON.parse(store.getItem(key) || '{}');
  } catch {
    return {};
  }
};

export const loadSettings = (): Settings => ({
  ...DEFAULTS,
  ...read(localStorage, PREFERENCES),
  ...read(sessionStorage, SECRETS),
});

/** Keys go to sessionStorage, so the browser forgets them when the tab closes. */
export function saveSettings({ apiKey, githubToken, ...preferences }: Settings) {
  localStorage.setItem(PREFERENCES, JSON.stringify(preferences));
  sessionStorage.setItem(SECRETS, JSON.stringify({ apiKey, githubToken }));
}
