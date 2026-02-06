import { app, BrowserWindow, dialog, ipcMain, shell, Menu } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import fsSync from 'node:fs';
import type { AIPlan, AppSettings, GitRunOptions, RepoHistoryItem, RepoStatus } from '../shared/types';
import { buildAiPrompt, isValidAiPlan } from '../shared/aiPrompt';
import { isAllowlistedCommand, isBlockedCommand, riskForCommand } from '../shared/risk';

const isDev = !app.isPackaged;

type StoreData = {
  settings?: AppSettings;
  recentRepos?: string[];
  secrets?: Record<string, string>;
  lastRepo?: string;
};

let storeCache: StoreData | null = null;

function getStorePath() {
  return path.join(app.getPath('userData'), 'chay-store.json');
}

function loadStore(): StoreData {
  if (storeCache) return storeCache;
  try {
    const raw = fsSync.readFileSync(getStorePath(), 'utf-8');
    storeCache = JSON.parse(raw) as StoreData;
  } catch {
    storeCache = {};
  }
  return storeCache;
}

function saveStore(next: StoreData) {
  const filePath = getStorePath();
  fsSync.mkdirSync(path.dirname(filePath), { recursive: true });
  fsSync.writeFileSync(filePath, JSON.stringify(next, null, 2), 'utf-8');
  storeCache = next;
}

let mainWindow: BrowserWindow | null = null;
let askpassPath: string | null = null;

const defaultSettings: AppSettings = {
  openRouterModel: 'deepseek/deepseek-chat',
  defaultPullRebase: true,
  confirmLevel: 'normal',
  dangerMode: false
};

function getSettings(): AppSettings {
  const data = loadStore();
  return { ...defaultSettings, ...(data.settings || {}) };
}

async function loadKeytar(): Promise<any | null> {
  try {
    const mod = await import('keytar');
    return mod.default || mod;
  } catch (error) {
    return null;
  }
}

async function getSecret(key: string): Promise<string | undefined> {
  const keytar = await loadKeytar();
  if (keytar) {
    return (await keytar.getPassword('chay', key)) ?? undefined;
  }
  const secrets = loadStore().secrets || {};
  return secrets[key];
}

async function setSecret(key: string, value: string): Promise<void> {
  const keytar = await loadKeytar();
  if (keytar) {
    await keytar.setPassword('chay', key, value);
    return;
  }
  const data = loadStore();
  const secrets = data.secrets || {};
  saveStore({ ...data, secrets: { ...secrets, [key]: value } });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#0b1220',
    frame: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow.setMenuBarVisibility(false);
  Menu.setApplicationMenu(null);

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  ensureAskPassScript().catch(() => undefined);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.handle('window:maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.handle('window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('window:isMaximized', () => {
  return mainWindow?.isMaximized() ?? false;
});

function splitCommand(command: string): string[] {
  const parts: string[] = [];
  const regex = /[^\s"]+|"([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(command))) {
    parts.push(match[1] ?? match[0]);
  }
  return parts;
}

async function ensureAskPassScript() {
  const userData = app.getPath('userData');
  const scriptPath = path.join(userData, 'chay-askpass.sh');
  const content = `#!/bin/sh\ncase \"$1\" in\n  *Username*) echo \"oauth2\" ;;\n  *) echo \"$CHAY_GIT_TOKEN\" ;;\nesac\n`;
  await fs.writeFile(scriptPath, content, { encoding: 'utf-8', mode: 0o700 });
  askpassPath = scriptPath;
}

async function getGitOutputPlain(cwd: string, command: string): Promise<string> {
  return new Promise((resolve) => {
    const [cmd, ...args] = splitCommand(command);
    const child = spawn(cmd, args, { cwd });
    let stdout = '';
    child.stdout.on('data', (data) => (stdout += data.toString()));
    child.on('close', () => resolve(stdout.trim()));
  });
}

async function getTokenForRepo(cwd: string): Promise<string | undefined> {
  try {
    const url = await getGitOutputPlain(cwd, 'git remote get-url origin');
    if (url.includes('github.com')) return getSecret('github_token');
    if (url.includes('gitlab.com')) return getSecret('gitlab_token');
    return undefined;
  } catch (error) {
    return undefined;
  }
}

async function runGitCommand(cwd: string, command: string): Promise<{ code: number; stdout: string; stderr: string }> {
  const [cmd, ...args] = splitCommand(command);
  const env = { ...process.env } as Record<string, string>;
  if (askpassPath) {
    const token = await getTokenForRepo(cwd);
    if (token) {
      env.GIT_ASKPASS = askpassPath;
      env.CHAY_GIT_TOKEN = token;
      env.GIT_TERMINAL_PROMPT = '0';
    }
  }
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (data) => {
      const text = data.toString();
      stdout += text;
      mainWindow?.webContents.send('terminal:log', text);
    });
    child.stderr.on('data', (data) => {
      const text = data.toString();
      stderr += text;
      mainWindow?.webContents.send('terminal:log', text);
    });
    child.on('close', (code) => {
      resolve({ code: code ?? 0, stdout, stderr });
    });
  });
}

async function getGitOutput(cwd: string, command: string): Promise<string> {
  const result = await runGitCommand(cwd, command);
  return result.stdout.trim();
}

async function validateRepo(cwd: string): Promise<boolean> {
  try {
    const output = await getGitOutput(cwd, 'git rev-parse --is-inside-work-tree');
    return output === 'true';
  } catch (error) {
    return false;
  }
}

async function ensureGitignore(repoPath: string) {
  const ignorePath = path.join(repoPath, '.gitignore');
  const defaults = ['node_modules/', 'dist/', '.env', '.DS_Store'];
  let content = '';
  try {
    content = await fs.readFile(ignorePath, 'utf-8');
  } catch {
    content = '';
  }
  const lines = new Set(content.split('\n').filter(Boolean));
  let changed = false;
  for (const entry of defaults) {
    if (!lines.has(entry)) {
      lines.add(entry);
      changed = true;
    }
  }
  if (changed) {
    const out = Array.from(lines).join('\n') + '\n';
    await fs.writeFile(ignorePath, out, 'utf-8');
  }
}

function parseStatus(statusOutput: string): RepoStatus {
  const lines = statusOutput.trim().split('\n').filter(Boolean);
  const branchLine = lines[0] || '';
  const branchMatch = /## (.+?)(?:\.\.\.|$)/.exec(branchLine);
  const aheadBehindMatch = /ahead (\d+)|behind (\d+)/g;
  let ahead = 0;
  let behind = 0;
  let match: RegExpExecArray | null;
  while ((match = aheadBehindMatch.exec(branchLine))) {
    if (match[1]) ahead = Number(match[1]);
    if (match[2]) behind = Number(match[2]);
  }

  const files = lines.slice(1).map((line) => ({
    indexStatus: line[0],
    worktreeStatus: line[1],
    path: line.slice(3)
  }));

  return {
    branch: branchMatch?.[1] ?? 'unknown',
    ahead,
    behind,
    files
  };
}

async function getRepoStatus(cwd: string): Promise<RepoStatus> {
  const status = await getGitOutput(cwd, 'git status --porcelain -b');
  return parseStatus(status);
}

async function getRepoHistory(cwd: string): Promise<RepoHistoryItem[]> {
  const output = await getGitOutput(cwd, 'git log -n 20 --pretty=format:%H|%an|%ad|%s');
  if (!output) return [];
  return output.split('\n').map((line) => {
    const [hash, author, date, ...messageParts] = line.split('|');
    return { hash, author, date, message: messageParts.join('|') };
  });
}

async function getChangedFiles(cwd: string): Promise<string[]> {
  const output = await getGitOutput(cwd, 'git status --porcelain');
  if (!output) return [];
  return output.split('\n').map((line) => line.slice(3));
}

async function getFileFromGit(cwd: string, ref: string, filePath: string): Promise<string> {
  try {
    const output = await getGitOutput(cwd, `git show ${ref}:${filePath}`);
    return output;
  } catch (error) {
    return '';
  }
}

async function getFileFromDisk(cwd: string, filePath: string): Promise<string> {
  try {
    return await fs.readFile(path.join(cwd, filePath), 'utf-8');
  } catch (error) {
    return '';
  }
}

async function getDiffContents(cwd: string, filePath: string, type: 'staged' | 'unstaged') {
  if (type === 'staged') {
    const original = await getFileFromGit(cwd, 'HEAD', filePath);
    const modified = await getFileFromGit(cwd, '', filePath);
    return { original, modified };
  }
  const original = await getFileFromGit(cwd, '', filePath);
  const modified = await getFileFromDisk(cwd, filePath);
  return { original, modified };
}

async function getDiffSummary(cwd: string): Promise<string> {
  return await getGitOutput(cwd, 'git diff --stat');
}

function validateCommands(commands: string[], allowHighRisk: boolean, dangerMode: boolean) {
  for (const cmd of commands) {
    if (isBlockedCommand(cmd)) {
      return { ok: false, reason: 'Blocked command detected.' };
    }
    if (!isAllowlistedCommand(cmd)) {
      return { ok: false, reason: 'Command is not allowlisted.' };
    }
    const risk = riskForCommand(cmd);
    if (risk === 'high' && (!allowHighRisk || !dangerMode)) {
      return { ok: false, reason: 'High-risk command requires Danger Mode and explicit confirmation.' };
    }
  }
  return { ok: true };
}

ipcMain.handle('app:selectRepo', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (result.canceled || result.filePaths.length === 0) return null;
  const repoPath = result.filePaths[0];
  const ok = await validateRepo(repoPath);
  if (!ok) return { error: 'Selected folder is not a git repository.' };
  const data = loadStore();
  const recent = data.recentRepos || [];
  if (!recent.includes(repoPath)) {
    saveStore({ ...data, recentRepos: [repoPath, ...recent].slice(0, 8) });
  }
  return { path: repoPath };
});

ipcMain.handle('app:selectFolder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (result.canceled || result.filePaths.length === 0) return null;
  return { path: result.filePaths[0] };
});

ipcMain.handle('app:getRecentRepos', async () => {
  return loadStore().recentRepos || [];
});

ipcMain.handle('app:setLastRepo', async (_event, repoPath: string) => {
  const data = loadStore();
  saveStore({ ...data, lastRepo: repoPath });
  return true;
});

ipcMain.handle('app:getLastRepo', async () => {
  return loadStore().lastRepo || null;
});

ipcMain.handle('repo:init', async (_event, repoPath: string) => {
  const result = await runGitCommand(repoPath, 'git init');
  if (result.code !== 0) {
    return { ok: false, error: result.stderr || result.stdout || 'git init failed' };
  }
  await ensureGitignore(repoPath);
  return { ok: true };
});

ipcMain.handle('repo:validate', async (_event, repoPath: string) => {
  return validateRepo(repoPath);
});

ipcMain.handle('repo:status', async (_event, repoPath: string) => {
  return getRepoStatus(repoPath);
});

ipcMain.handle('repo:history', async (_event, repoPath: string) => {
  return getRepoHistory(repoPath);
});

ipcMain.handle('repo:changedFiles', async (_event, repoPath: string) => {
  return getChangedFiles(repoPath);
});

ipcMain.handle('repo:diffContents', async (_event, repoPath: string, filePath: string, type: 'staged' | 'unstaged') => {
  return getDiffContents(repoPath, filePath, type);
});

ipcMain.handle('repo:diffText', async (_event, repoPath: string, filePath: string, type: 'staged' | 'unstaged') => {
  const cmd = type === 'staged' ? `git diff --cached -- ${filePath}` : `git diff -- ${filePath}`;
  return getGitOutput(repoPath, cmd);
});

ipcMain.handle('git:run', async (_event, options: GitRunOptions) => {
  const settings = getSettings();
  const validation = validateCommands(options.commands, options.allowHighRisk, settings.dangerMode);
  if (!validation.ok) {
    return { ok: false, error: validation.reason };
  }

  for (const cmd of options.commands) {
    mainWindow?.webContents.send('terminal:command', cmd);
    const result = await runGitCommand(options.cwd, cmd);
    if (result.code !== 0) {
      return { ok: false, error: result.stderr || result.stdout || 'Command failed.' };
    }
  }
  return { ok: true };
});

ipcMain.handle('git:applyPatch', async (_event, repoPath: string, patch: string, cached: boolean, reverse: boolean) => {
  const args = ['apply'];
  if (cached) args.push('--cached');
  if (reverse) args.push('-R');
  return new Promise((resolve) => {
    const child = spawn('git', args, { cwd: repoPath });
    child.stdin.write(patch);
    child.stdin.end();
    let stderr = '';
    child.stderr.on('data', (data) => (stderr += data.toString()));
    child.on('close', (code) => {
      resolve({ ok: code === 0, error: stderr });
    });
  });
});

ipcMain.handle('settings:get', async () => {
  return getSettings();
});

ipcMain.handle('settings:set', async (_event, patch: Partial<AppSettings>) => {
  const current = getSettings();
  const next = { ...current, ...patch };
  const data = loadStore();
  saveStore({ ...data, settings: next });
  return next;
});

ipcMain.handle('settings:setSecret', async (_event, key: string, value: string) => {
  await setSecret(key, value);
  return true;
});

ipcMain.handle('settings:getSecret', async (_event, key: string) => {
  return (await getSecret(key)) || process.env.OPENROUTER_API_KEY;
});

ipcMain.handle('ai:plan', async (_event, repoPath: string, userRequest: string) => {
  const apiKey = (await getSecret('openrouter')) || process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return { ok: false, error: 'Missing OpenRouter API key.' };
  }

  const settings = getSettings();
  const status = await getGitOutput(repoPath, 'git status --porcelain');
  const branch = await getGitOutput(repoPath, 'git rev-parse --abbrev-ref HEAD');
  const recentCommits = await getGitOutput(repoPath, 'git log -n 5 --oneline');
  const changedFiles = (await getChangedFiles(repoPath)).join('\n');
  const diffSummary = await getDiffSummary(repoPath);

  const prompt = buildAiPrompt({
    userRequest,
    branch,
    status,
    recentCommits,
    changedFiles,
    diffSummary
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://chay.local',
        'X-Title': 'chay'
      },
      body: JSON.stringify({
        model: settings.openRouterModel,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2
      }),
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return { ok: false, error: `OpenRouter error: ${response.status}` };
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return { ok: false, error: 'Empty AI response.' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch (error) {
      return { ok: false, error: 'AI output invalid JSON.' };
    }

    if (!isValidAiPlan(parsed)) {
      return { ok: false, error: 'AI output does not match schema.' };
    }

    return { ok: true, plan: parsed as AIPlan };
  } catch (error: any) {
    clearTimeout(timeout);
    return { ok: false, error: error?.message || 'AI request failed.' };
  }
});

const oauthSessions = new Map<string, { deviceCode: string; interval: number }>();

ipcMain.handle('oauth:start', async (_event, provider: 'github' | 'gitlab') => {
  const settings = getSettings();
  const clientId = provider === 'github' ? settings.githubClientId : settings.gitlabClientId;
  if (!clientId) return { ok: false, error: 'Missing OAuth client ID.' };

  if (provider === 'github') {
    const res = await fetch('https://github.com/login/device/code', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: clientId,
        scope: 'repo read:user'
      })
    });
    const json = await res.json();
    oauthSessions.set(provider, { deviceCode: json.device_code, interval: json.interval || 5 });
    return {
      ok: true,
      verificationUri: json.verification_uri,
      userCode: json.user_code,
      interval: json.interval || 5
    };
  }

  const res = await fetch('https://gitlab.com/oauth/device/authorize', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: clientId,
      scope: 'api'
    })
  });
  const json = await res.json();
  oauthSessions.set(provider, { deviceCode: json.device_code, interval: json.interval || 5 });
  return {
    ok: true,
    verificationUri: json.verification_uri,
    userCode: json.user_code,
    interval: json.interval || 5
  };
});

ipcMain.handle('oauth:poll', async (_event, provider: 'github' | 'gitlab') => {
  const settings = getSettings();
  const clientId = provider === 'github' ? settings.githubClientId : settings.gitlabClientId;
  const session = oauthSessions.get(provider);
  if (!clientId || !session) return { ok: false, error: 'OAuth session not found.' };

  if (provider === 'github') {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: clientId,
        device_code: session.deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
      })
    });
    const json = await res.json();
    if (json.access_token) {
      await setSecret('github_token', json.access_token);
      oauthSessions.delete(provider);
      return { ok: true, token: json.access_token };
    }
    return { ok: false, error: json.error || 'Authorization pending.' };
  }

  const res = await fetch('https://gitlab.com/oauth/token', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: clientId,
      device_code: session.deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
    })
  });
  const json = await res.json();
  if (json.access_token) {
    await setSecret('gitlab_token', json.access_token);
    oauthSessions.delete(provider);
    return { ok: true, token: json.access_token };
  }
  return { ok: false, error: json.error_description || 'Authorization pending.' };
});

ipcMain.handle('auth:getToken', async (_event, provider: 'github' | 'gitlab') => {
  const key = provider === 'github' ? 'github_token' : 'gitlab_token';
  return getSecret(key);
});

ipcMain.handle('shell:openExternal', async (_event, url: string) => {
  await shell.openExternal(url);
});
