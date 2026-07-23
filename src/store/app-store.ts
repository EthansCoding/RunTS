// RunTS global state — using zustand for a tiny, no-boilerplate store.
// Persists user code, theme, and last-selected snippet to localStorage (browser)
// or to the Tauri store (when running inside the desktop app).

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { snippets, type Snippet } from '../data/snippets';

export type ThemeId =
  | 'one-dark'
  | 'github-light'
  | 'dracula'
  | 'nord'
  | 'solarized'
  | 'monokai';

export type RunStatus = 'idle' | 'compiling' | 'running' | 'done' | 'error';

export interface LogEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error' | 'debug';
  args: string[];
  ts: number;
  /** ms from run start */
  time: number;
  /** True if this entry is from a run that has been superseded. */
  stale?: boolean;
}

export interface RunSummary {
  id: string;
  startedAt: number;
  durationMs: number | null;
  error: string | null;
  result: string | undefined;
  transpiledJs: string;
}

interface AppState {
  // --- Editor ---
  code: string;
  setCode: (code: string) => void;
  loadSnippet: (snippet: Snippet) => void;
  resetCode: () => void;

  // --- Theme ---
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  cycleTheme: () => void;

  // --- Run state ---
  status: RunStatus;
  setStatus: (status: RunStatus) => void;
  currentRunId: string | null;
  startRun: () => string;
  finishRun: (summary: Omit<RunSummary, 'id' | 'startedAt'>) => void;
  clearRun: () => void;

  // --- Console ---
  logs: LogEntry[];
  appendLog: (entry: Omit<LogEntry, 'id' | 'stale'>) => void;
  clearLogs: () => void;
  lastErrorCount: number;

  // --- Transpiled output ---
  transpiledJs: string;
  showTranspiled: boolean;
  toggleTranspiled: () => void;
  setTranspiled: (js: string) => void;

  // --- UI layout ---
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  consoleOpen: boolean;
  toggleConsole: () => void;

  // --- Auto-run ---
  autoRun: boolean;
  setAutoRun: (v: boolean) => void;
}

const DEFAULT_SNIPPET = snippets[0]; // Hello, RunTS!
const STORAGE_KEY = 'runts:state:v1';

export const useAppStore = create<AppState>()(
  persist(
    (set, get): AppState => ({
      code: DEFAULT_SNIPPET.code,
      setCode: (code) => set({ code }),
      loadSnippet: (snippet) => set({ code: snippet.code }),
      resetCode: () => set({ code: DEFAULT_SNIPPET.code }),

      theme: 'one-dark',
      setTheme: (theme) => set({ theme }),
      cycleTheme: () => {
        const order: ThemeId[] = ['one-dark', 'github-light', 'dracula', 'nord', 'solarized', 'monokai'];
        const i = order.indexOf(get().theme);
        set({ theme: order[(i + 1) % order.length] });
      },

      status: 'idle',
      setStatus: (status) => set({ status }),
      currentRunId: null,
      startRun: () => {
        const id = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        set({
          currentRunId: id,
          status: 'compiling',
          logs: [],
          lastErrorCount: 0,
          transpiledJs: '',
        });
        return id;
      },
      finishRun: (summary) => {
        const errs = get().logs.filter((l) => l.level === 'error').length;
        set({
          status: summary.error ? 'error' : 'done',
          transpiledJs: summary.transpiledJs,
          lastErrorCount: errs,
        });
      },
      clearRun: () =>
        set({
          status: 'idle',
          currentRunId: null,
          logs: [],
          transpiledJs: '',
          lastErrorCount: 0,
        }),

      logs: [],
      appendLog: (entry) =>
        set((s) => ({ logs: [...s.logs, { ...entry, id: `${entry.ts}-${Math.random().toString(36).slice(2, 6)}` }] })),
      clearLogs: () => set({ logs: [], lastErrorCount: 0 }),
      lastErrorCount: 0,

      transpiledJs: '',
      showTranspiled: true,
      toggleTranspiled: () => set((s) => ({ showTranspiled: !s.showTranspiled })),
      setTranspiled: (js) => set({ transpiledJs: js }),

      sidebarOpen: true,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      consoleOpen: true,
      toggleConsole: () => set((s) => ({ consoleOpen: !s.consoleOpen })),

      autoRun: true,
      setAutoRun: (v) => set({ autoRun: v }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        code: state.code,
        theme: state.theme,
        autoRun: state.autoRun,
        showTranspiled: state.showTranspiled,
        sidebarOpen: state.sidebarOpen,
        consoleOpen: state.consoleOpen,
      }),
      version: 1,
    },
  ),
);

/** Apply a small typed alias for setting partial state in components. */
export type SetState = typeof useAppStore.setState;
export type GetState = typeof useAppStore.getState;
