import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useUIStore } from '../state/store';
import { useAppStore } from '../state/appStore';
import { parseChayCommand } from '@shared/parser';

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useUIStore();
  const { repoPath, status, settings } = useAppStore();
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [confirm, setConfirm] = useState<string[] | null>(null);

  if (!paletteOpen) return null;

  const runCommand = () => {
    if (!repoPath) {
      setError('Select a repository first.');
      return;
    }
    const result = parseChayCommand(input);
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
    setInput('');
    setPaletteOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center pt-24" onClick={() => setPaletteOpen(false)}>
      <div className="w-[520px] bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--border)]">
          <Search size={14} className="text-[var(--muted)]" />
          <input
            className="w-full bg-transparent text-sm text-[var(--text)] outline-none"
            placeholder='Type chay status, chay commit "message"'
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runCommand();
              if (e.key === 'Escape') setPaletteOpen(false);
            }}
          />
        </div>
        {error && <div className="px-3 py-2 text-xs text-red-400">{error}</div>}
        {confirm && (
          <div className="px-3 py-3 text-xs text-[var(--text)]">
            <div className="mb-2 text-[var(--muted)]">Commands to run</div>
            <div className="bg-[var(--surface2)] border border-[var(--border)] rounded p-2 font-mono">
              {confirm.map((cmd) => (
                <div key={cmd}>{cmd}</div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button className="px-3 py-1 rounded bg-[var(--accent)] text-white" onClick={execute}>
                Confirm & Run
              </button>
              <button className="px-3 py-1 rounded border border-[var(--border)]" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
