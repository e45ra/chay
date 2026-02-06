import { create } from 'zustand';
import type { AIPlan, AppSettings, RepoHistoryItem, RepoStatus } from '@shared/types';

interface AppState {
  repoPath?: string;
  status?: RepoStatus;
  history: RepoHistoryItem[];
  logs: string[];
  settings?: AppSettings;
  aiPlan?: AIPlan;
  aiError?: string;
  setRepoPath: (path?: string) => void;
  setStatus: (status?: RepoStatus) => void;
  setHistory: (history: RepoHistoryItem[]) => void;
  addLog: (line: string) => void;
  setSettings: (settings: AppSettings) => void;
  setAiPlan: (plan?: AIPlan) => void;
  setAiError: (err?: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  history: [],
  logs: [],
  setRepoPath: (path) => set({ repoPath: path }),
  setStatus: (status) => set({ status }),
  setHistory: (history) => set({ history }),
  addLog: (line) => set((state) => ({ logs: [...state.logs, line] })),
  setSettings: (settings) => set({ settings }),
  setAiPlan: (plan) => set({ aiPlan: plan }),
  setAiError: (err) => set({ aiError: err })
}));
