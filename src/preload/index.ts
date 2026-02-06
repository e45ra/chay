import { contextBridge, ipcRenderer } from 'electron';
import type { AIPlan, AppSettings, GitRunOptions, RepoHistoryItem, RepoStatus } from '../shared/types';

const api = {
  selectRepo: () => ipcRenderer.invoke('app:selectRepo'),
  selectFolder: () => ipcRenderer.invoke('app:selectFolder'),
  getRecentRepos: () => ipcRenderer.invoke('app:getRecentRepos') as Promise<string[]>,
  getLastRepo: () => ipcRenderer.invoke('app:getLastRepo') as Promise<string | null>,
  setLastRepo: (path: string) => ipcRenderer.invoke('app:setLastRepo', path),
  validateRepo: (path: string) => ipcRenderer.invoke('repo:validate', path) as Promise<boolean>,
  getStatus: (path: string) => ipcRenderer.invoke('repo:status', path) as Promise<RepoStatus>,
  getHistory: (path: string) => ipcRenderer.invoke('repo:history', path) as Promise<RepoHistoryItem[]>,
  getChangedFiles: (path: string) => ipcRenderer.invoke('repo:changedFiles', path) as Promise<string[]>,
  initRepo: (path: string) => ipcRenderer.invoke('repo:init', path) as Promise<{ ok: boolean; error?: string }>,
  getDiffContents: (path: string, filePath: string, type: 'staged' | 'unstaged') =>
    ipcRenderer.invoke('repo:diffContents', path, filePath, type) as Promise<{ original: string; modified: string }>,
  getDiffText: (path: string, filePath: string, type: 'staged' | 'unstaged') =>
    ipcRenderer.invoke('repo:diffText', path, filePath, type) as Promise<string>,
  runGit: (options: GitRunOptions) => ipcRenderer.invoke('git:run', options) as Promise<{ ok: boolean; error?: string }>,
  applyPatch: (repoPath: string, patch: string, cached: boolean, reverse: boolean) =>
    ipcRenderer.invoke('git:applyPatch', repoPath, patch, cached, reverse) as Promise<{ ok: boolean; error?: string }>,
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<AppSettings>,
  setSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke('settings:set', patch) as Promise<AppSettings>,
  setSecret: (key: string, value: string) => ipcRenderer.invoke('settings:setSecret', key, value),
  getSecret: (key: string) => ipcRenderer.invoke('settings:getSecret', key) as Promise<string | undefined>,
  aiPlan: (repoPath: string, userRequest: string) =>
    ipcRenderer.invoke('ai:plan', repoPath, userRequest) as Promise<{ ok: boolean; error?: string; plan?: AIPlan }>,
  startOAuth: (provider: 'github' | 'gitlab') =>
    ipcRenderer.invoke('oauth:start', provider) as Promise<any>,
  pollOAuth: (provider: 'github' | 'gitlab') =>
    ipcRenderer.invoke('oauth:poll', provider) as Promise<any>,
  getAuthToken: (provider: 'github' | 'gitlab') =>
    ipcRenderer.invoke('auth:getToken', provider) as Promise<string | undefined>,
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximize: () => ipcRenderer.invoke('window:maximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  windowIsMaximized: () => ipcRenderer.invoke('window:isMaximized') as Promise<boolean>,
  getPlatform: () => process.platform,
  onTerminalLog: (callback: (line: string) => void) => {
    ipcRenderer.on('terminal:log', (_event, data) => callback(data));
  },
  onTerminalCommand: (callback: (cmd: string) => void) => {
    ipcRenderer.on('terminal:command', (_event, cmd) => callback(cmd));
  }
};

contextBridge.exposeInMainWorld('chay', api);

export type ChayApi = typeof api;
