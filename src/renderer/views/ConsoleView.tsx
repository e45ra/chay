import React, { useState } from 'react';
import { parseChayCommand } from '@shared/parser';
import { useAppStore } from '../state/appStore';

export function ConsoleView() {
  const { repoPath, status, setStatus, settings } = useAppStore();
  const [command, setCommand] = useState('');
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [commitMessage, setCommitMessage] = useState('');
  const [showCommit, setShowCommit] = useState(false);

  const refresh = async () => {
    if (!repoPath) return;
    const data = await window.chay.getStatus(repoPath);
    setStatus(data);
  };

  const runCommand = async () => {
    if (!repoPath) {
      setError('Select a repository first.');
      return;
    }
    const result = parseChayCommand(command);
    if (!result.ok || !result.commands) {
      setError(result.error);
      return;
    }
    if (result.requiresClean && status && status.files.length > 0) {
      setError('Working tree must be clean for this command.');
      return;
    }
    const commands = result.commands.map((cmd) => {
      if (cmd.startsWith('git pull') && settings?.defaultPullRebase) {
        return 'git pull --rebase';
      }
      return cmd;
    });
    setError(undefined);
    setConfirm(commands);
  };

  const execute = async () => {
    if (!repoPath || !confirm) return;
    await window.chay.runGit({ cwd: repoPath, commands: confirm, allowHighRisk: true });
    setConfirm(null);
    setCommand('');
    refresh();
  };

  const stageAll = async () => {
    if (!repoPath) return;
    await window.chay.runGit({ cwd: repoPath, commands: ['git add -A'], allowHighRisk: false });
    refresh();
  };

  const unstageAll = async () => {
    if (!repoPath) return;
    await window.chay.runGit({ cwd: repoPath, commands: ['git reset'], allowHighRisk: true });
    refresh();
  };

  const commit = async () => {
    if (!repoPath || !commitMessage) return;
    await window.chay.runGit({ cwd: repoPath, commands: [`git commit -m "${commitMessage.replace(/"/g, '\\"')}"`], allowHighRisk: false });
    setCommitMessage('');
    setShowCommit(false);
    refresh();
  };

  return (
    <div className="h-full flex">
      <div className="w-1/2 border-r border-slate-800 p-4 overflow-auto">
        <div className="text-sm text-slate-300 mb-2">Command Input</div>
        <input
          className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm"
          placeholder="chay status"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && runCommand()}
        />
        {error && <div className="text-xs text-red-400 mt-2">{error}</div>}
        {confirm && (
          <div className="mt-3 text-xs text-slate-300">
            <div className="mb-2">Commands to run:</div>
            <div className="bg-slate-900 rounded p-2 font-mono text-xs">
              {confirm.map((cmd) => (
                <div key={cmd}>{cmd}</div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button className="px-3 py-1 bg-accent text-slate-950 rounded transition active:scale-[0.98] hover:brightness-110" onClick={execute}>
                Confirm & Run
              </button>
              <button className="px-3 py-1 border border-slate-700 rounded transition hover:bg-slate-800 active:scale-[0.98]" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-2">
          <button className="px-3 py-1 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={refresh}>
            Refresh
          </button>
          <button className="px-3 py-1 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={stageAll}>
            Stage All
          </button>
          <button className="px-3 py-1 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={unstageAll}>
            Unstage All
          </button>
          <button className="px-3 py-1 bg-accent text-slate-950 rounded text-xs transition active:scale-[0.98] hover:brightness-110" onClick={() => setShowCommit(true)}>
            Commit
          </button>
        </div>

        {showCommit && (
          <div className="mt-3">
            <input
              className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm"
              placeholder="Commit message"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
            />
            <div className="mt-2 flex gap-2">
              <button className="px-3 py-1 bg-accent text-slate-950 rounded text-xs transition active:scale-[0.98] hover:brightness-110" onClick={commit}>
                Commit Now
              </button>
              <button className="px-3 py-1 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={() => setShowCommit(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="w-1/2 p-4 overflow-auto">
        <div className="text-sm text-slate-300 mb-2">Changes</div>
        {!status && <div className="text-xs text-slate-500">No repo selected.</div>}
        {status && status.files.length === 0 && <div className="text-xs text-slate-500">Working tree clean.</div>}
        {status && status.files.length > 0 && (
          <div className="space-y-2 text-xs">
            {status.files.map((file) => (
              <div key={file.path} className="flex justify-between bg-slate-900/60 rounded px-2 py-1">
                <span>{file.path}</span>
                <span className="text-slate-400">
                  {file.indexStatus}{file.worktreeStatus}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
