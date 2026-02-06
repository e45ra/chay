import React, { useEffect, useState } from 'react';
import { FolderOpen, RefreshCw, Settings, UserCircle } from 'lucide-react';
import { useAppStore } from '../state/appStore';
import { useUIStore } from '../state/store';

export function TitleBar() {
  const [platform, setPlatform] = useState<'darwin' | 'win32' | 'linux'>('linux');
  const { repoPath, setRepoPath, setStatus, setHistory } = useAppStore();
  const { setActiveTab } = useUIStore();

  useEffect(() => {
    setPlatform(window.chay.getPlatform() as 'darwin' | 'win32' | 'linux');
  }, []);

  const isMac = platform === 'darwin';

  const openRepo = async () => {
    const result = await window.chay.selectRepo();
    if (result?.path) {
      setRepoPath(result.path);
      window.chay.setLastRepo(result.path);
      const status = await window.chay.getStatus(result.path);
      const history = await window.chay.getHistory(result.path);
      setStatus(status);
      setHistory(history);
    }
  };

  const syncRepo = async () => {
    if (!repoPath) return;
    await window.chay.runGit({ cwd: repoPath, commands: ['git fetch'], allowHighRisk: false });
  };

  return (
    <div className="drag h-[34px] bg-[var(--surface)] border-b border-[var(--border)] flex items-center px-3">
      <div className="flex items-center gap-2 min-w-[170px]">
        {isMac && (
          <div className="no-drag flex items-center gap-2 mr-2">
            <button className="h-3 w-3 rounded-full bg-[#ff5f57] hover:brightness-110" onClick={() => window.chay.windowClose()} />
            <button className="h-3 w-3 rounded-full bg-[#febc2e] hover:brightness-110" onClick={() => window.chay.windowMinimize()} />
            <button className="h-3 w-3 rounded-full bg-[#28c840] hover:brightness-110" onClick={() => window.chay.windowMaximize()} />
          </div>
        )}
        <div className="h-5 w-5 rounded bg-[var(--accent)]" />
        <div className="text-xs text-[var(--text)] font-medium">Chay</div>
      </div>

      <div className="flex-1 flex justify-center">
        <div className="no-drag w-[480px]">
          <input
            className="w-full h-[26px] rounded-md bg-[var(--surface2)] border border-[var(--border)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
            placeholder="Type a command or describe what you want…"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 min-w-[170px] justify-end">
        <div className="no-drag flex items-center gap-1">
          <button className="h-7 w-7 rounded hover:bg-[var(--hover)] text-[var(--muted)]" onClick={openRepo} title="Open Repo">
            <FolderOpen size={14} />
          </button>
          <button className="h-7 w-7 rounded hover:bg-[var(--hover)] text-[var(--muted)]" onClick={syncRepo} title="Fetch">
            <RefreshCw size={14} />
          </button>
          <button className="h-7 w-7 rounded hover:bg-[var(--hover)] text-[var(--muted)]" onClick={() => setActiveTab('settings')} title="Settings">
            <Settings size={14} />
          </button>
          <button className="h-7 w-7 rounded hover:bg-[var(--hover)] text-[var(--muted)]" title="Account">
            <UserCircle size={14} />
          </button>
        </div>
        {!isMac && (
          <div className="no-drag flex items-center ml-2">
            <button className="h-7 w-10 text-[var(--muted)] hover:bg-[var(--hover)]" onClick={() => window.chay.windowMinimize()}>
              ─
            </button>
            <button className="h-7 w-10 text-[var(--muted)] hover:bg-[var(--hover)]" onClick={() => window.chay.windowMaximize()}>
              ▢
            </button>
            <button className="h-7 w-10 text-[var(--text)] hover:bg-[#c42b1c]" onClick={() => window.chay.windowClose()}>
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
