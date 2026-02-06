import React from 'react';
import { useAppStore } from '../state/appStore';

export function Dashboard() {
  const { repoPath, status, setRepoPath, setStatus, setHistory } = useAppStore();

  const openRepo = async () => {
    const result = await window.chay.selectRepo();
    if (result?.path) {
      setRepoPath(result.path);
      window.chay.setLastRepo(result.path);
      const s = await window.chay.getStatus(result.path);
      const h = await window.chay.getHistory(result.path);
      setStatus(s);
      setHistory(h);
    }
  };

  const initRepo = async () => {
    const folder = await window.chay.selectFolder();
    if (!folder?.path) return;
    const init = await window.chay.initRepo(folder.path);
    if (init.ok) {
      setRepoPath(folder.path);
      window.chay.setLastRepo(folder.path);
      const s = await window.chay.getStatus(folder.path);
      const h = await window.chay.getHistory(folder.path);
      setStatus(s);
      setHistory(h);
    }
  };

  return (
    <div className="p-6 grid gap-4">
      <div className="grid grid-cols-3 gap-4">
        {['Repositories', 'Active Branches', 'Open PRs'].map((label) => (
          <div key={label} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
            <div className="text-xs text-[var(--muted)]">{label}</div>
            <div className="text-2xl mt-2">12</div>
          </div>
        ))}
      </div>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
        <div className="text-sm text-[var(--text)] mb-2">Current Repo</div>
        <div className="text-xs text-[var(--muted)]">{repoPath ?? 'No repo selected'}</div>
        {status && (
          <div className="text-xs text-[var(--muted)] mt-1">Branch: {status.branch}</div>
        )}
        <div className="mt-3 flex gap-2">
          <button className="px-3 py-1 rounded-lg bg-[var(--accent)] text-white text-xs" onClick={openRepo}>
            Open Repo
          </button>
          <button className="px-3 py-1 rounded-lg border border-[var(--border)] text-xs" onClick={initRepo}>
            Init Git
          </button>
        </div>
      </div>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
        <div className="text-sm text-[var(--text)] mb-2">Recent Actions</div>
        <div className="text-xs text-[var(--muted)]">Opened repo · 5 min ago</div>
        <div className="text-xs text-[var(--muted)]">Generated plan · 10 min ago</div>
      </div>
    </div>
  );
}
