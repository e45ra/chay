export type RiskLevel = 'low' | 'medium' | 'high';

export interface AICommand {
  cmd: string;
  risk: RiskLevel;
  why: string;
}

export interface AIPlan {
  goal: string;
  explanation: string;
  commands: AICommand[];
  questions: string[];
  warnings: string[];
  suggested_commit_messages: string[];
}

export interface RepoStatusFile {
  path: string;
  indexStatus: string;
  worktreeStatus: string;
}

export interface RepoStatus {
  branch: string;
  ahead: number;
  behind: number;
  files: RepoStatusFile[];
}

export interface RepoHistoryItem {
  hash: string;
  message: string;
  author: string;
  date: string;
}

export interface CommandParseResult {
  ok: boolean;
  error?: string;
  commands?: string[];
  requiresClean?: boolean;
  risk?: RiskLevel;
}

export interface GitRunOptions {
  cwd: string;
  commands: string[];
  allowHighRisk: boolean;
}

export interface AppSettings {
  openRouterApiKey?: string;
  openRouterModel: string;
  defaultPullRebase: boolean;
  confirmLevel: 'normal' | 'strict';
  dangerMode: boolean;
  githubClientId?: string;
  gitlabClientId?: string;
}

export interface OAuthStatus {
  provider: 'github' | 'gitlab';
  status: 'idle' | 'pending' | 'authorized' | 'error';
  message?: string;
  verificationUri?: string;
  userCode?: string;
}
