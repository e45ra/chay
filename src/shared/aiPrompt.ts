import type { AIPlan } from './types';

export function buildAiPrompt(args: {
  userRequest: string;
  branch: string;
  status: string;
  recentCommits: string;
  changedFiles: string;
  diffSummary: string;
}): string {
  return `You are a Git assistant. Respond with STRICT JSON ONLY.
JSON schema:
{
  "goal": "string",
  "explanation": "string",
  "commands": [
    { "cmd": "string", "risk": "low|medium|high", "why": "string" }
  ],
  "questions": ["string"],
  "warnings": ["string"],
  "suggested_commit_messages": ["string"]
}
No extra keys. No markdown.

Context:
- Current branch: ${args.branch}
- git status --porcelain:\n${args.status}
- Recent commits:\n${args.recentCommits}
- Changed files:\n${args.changedFiles}
- Diff summary (short):\n${args.diffSummary}

User request: ${args.userRequest}
`;
}

export function isValidAiPlan(input: unknown): input is AIPlan {
  if (!input || typeof input !== 'object') return false;
  const plan = input as AIPlan;
  if (typeof plan.goal !== 'string') return false;
  if (typeof plan.explanation !== 'string') return false;
  if (!Array.isArray(plan.commands)) return false;
  if (!Array.isArray(plan.questions)) return false;
  if (!Array.isArray(plan.warnings)) return false;
  if (!Array.isArray(plan.suggested_commit_messages)) return false;
  for (const cmd of plan.commands) {
    if (!cmd || typeof cmd !== 'object') return false;
    if (typeof cmd.cmd !== 'string') return false;
    if (!['low', 'medium', 'high'].includes(cmd.risk)) return false;
    if (typeof cmd.why !== 'string') return false;
  }
  return true;
}
