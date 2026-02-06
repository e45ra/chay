import type { RiskLevel } from './types';

const blockedPatterns = [
  /\brm\b/i,
  /\bdel\b/i,
  /\bformat\b/i,
  /\bshutdown\b/i,
  /\bmkfs\b/i
];

const highRiskGitPatterns = [
  /git\s+reset\s+--hard/i,
  /git\s+clean\s+-fd/i,
  /git\s+push\s+.*--force/i,
  /git\s+push\s+.*--force-with-lease/i,
  /git\s+branch\s+-d/i,
  /git\s+branch\s+-D/i,
  /git\s+rebase\b/i
];

const mediumRiskGitPatterns = [
  /git\s+reset\b/i,
  /git\s+merge\b/i,
  /git\s+revert\b/i
];

const allowlist = [
  /^git\s+status/i,
  /^git\s+diff/i,
  /^git\s+add/i,
  /^git\s+commit/i,
  /^git\s+push/i,
  /^git\s+pull/i,
  /^git\s+fetch/i,
  /^git\s+switch/i,
  /^git\s+checkout/i,
  /^git\s+branch/i,
  /^git\s+log/i,
  /^git\s+merge/i,
  /^git\s+revert/i,
  /^git\s+reset/i,
  /^git\s+clean/i,
  /^git\s+show/i,
  /^git\s+ls-files/i,
  /^git\s+rev-parse/i,
  /^git\s+remote/i,
  /^git\s+config/i,
  /^git\s+init/i
];

export function isBlockedCommand(cmd: string): boolean {
  return blockedPatterns.some((pattern) => pattern.test(cmd));
}

export function isAllowlistedCommand(cmd: string): boolean {
  return allowlist.some((pattern) => pattern.test(cmd.trim()));
}

export function riskForCommand(cmd: string): RiskLevel {
  if (highRiskGitPatterns.some((pattern) => pattern.test(cmd))) {
    return 'high';
  }
  if (mediumRiskGitPatterns.some((pattern) => pattern.test(cmd))) {
    return 'medium';
  }
  return 'low';
}
