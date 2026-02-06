import type { CommandParseResult } from './types';

const stripQuotes = (value: string) => {
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
};

export function parseChayCommand(input: string): CommandParseResult {
  const trimmed = input.trim();
  if (!trimmed.startsWith('chay ')) {
    return { ok: false, error: 'Command must start with "chay".' };
  }

  const parts = trimmed.split(' ').slice(1);
  const [verb, ...rest] = parts;

  if (!verb) {
    return { ok: false, error: 'Missing command after "chay".' };
  }

  switch (verb) {
    case 'status':
      return { ok: true, commands: ['git status'] };
    case 'add':
      return { ok: true, commands: ['git add -A'] };
    case 'commit': {
      const message = stripQuotes(rest.join(' '));
      if (!message) {
        return { ok: false, error: 'Commit message required.' };
      }
      return { ok: true, commands: [`git commit -m "${message.replace(/"/g, '\\"')}"`] };
    }
    case 'push':
      return { ok: true, commands: ['git push'] };
    case 'pull':
      return { ok: true, commands: ['git pull'] };
    case 'fetch':
      return { ok: true, commands: ['git fetch'] };
    case 'log':
      return { ok: true, commands: ['git log --oneline -n 20'] };
    case 'revert': {
      const hash = rest[0];
      if (!hash) {
        return { ok: false, error: 'Commit hash required.' };
      }
      return { ok: true, commands: [`git revert ${hash}`], risk: 'medium' };
    }
    case 'undo': {
      if (rest.join(' ') === 'last') {
        return { ok: true, commands: ['git reset --soft HEAD~1'], risk: 'high' };
      }
      return { ok: false, error: 'Unknown undo command.' };
    }
    case 'new': {
      if (rest[0] === 'branch' && rest[1]) {
        return { ok: true, commands: [`git switch -c ${rest[1]}`] };
      }
      return { ok: false, error: 'Usage: chay new branch <name>' };
    }
    case 'switch': {
      if (rest[0] === 'b' && rest[1]) {
        return { ok: true, commands: [`git switch -c ${rest[1]}`] };
      }
      if (rest[0] === 'bm' && rest[1]) {
        return { ok: true, commands: [`git merge ${rest[1]}`], requiresClean: true, risk: 'medium' };
      }
      if (rest[0] === 'branch' && rest[1] === 'merge' && rest[2]) {
        return { ok: true, commands: [`git merge ${rest[2]}`], requiresClean: true, risk: 'medium' };
      }
      if (rest[0] === 'branch' && rest[1]) {
        return { ok: true, commands: [`git switch ${rest[1]}`] };
      }
      if (rest[0]) {
        return { ok: true, commands: [`git switch ${rest[0]}`] };
      }
      return { ok: false, error: 'Usage: chay switch <branch>' };
    }
    default:
      return { ok: false, error: `Unknown command: ${verb}` };
  }
}
