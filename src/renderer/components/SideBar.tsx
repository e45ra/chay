import React, { useEffect, useState } from 'react';
import { ChevronDown, MoreHorizontal, Folder, FileText, Plus, RefreshCw, Search } from 'lucide-react';
import { useUIStore } from '../state/store';
import { useAppStore } from '../state/appStore';

const fileTree = [
  { type: 'folder', name: 'src', children: ['main.ts', 'App.tsx', 'styles.css'] },
  { type: 'folder', name: 'tests', children: ['parser.test.ts'] },
  { type: 'file', name: 'package.json' }
] as const;

const commits = [
  { hash: '3e21f9a', message: 'Add UI shell', author: 'net' },
  { hash: 'c1b4aa2', message: 'Update layout', author: 'net' }
];

export function SideBar() {
  const { activeActivity, sidebarOpen } = useUIStore();
  const { repoPath, status, setRepoPath, setStatus, setHistory } = useAppStore();
  const [recent, setRecent] = useState<string[]>([]);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    window.chay?.getRecentRepos().then(setRecent);
  }, []);

  const refreshRepo = async (path?: string) => {
    if (!path) return;
    const statusData = await window.chay.getStatus(path);
    const history = await window.chay.getHistory(path);
    setStatus(statusData);
    setHistory(history);
  };

  const selectRepo = async () => {
    const result = await window.chay.selectRepo();
    if (result?.error) {
      setError(result.error);
      return;
    }
    if (result?.path) {
      setError(undefined);
      setRepoPath(result.path);
      window.chay.setLastRepo(result.path);
      setRecent(await window.chay.getRecentRepos());
      refreshRepo(result.path);
    }
  };

  const initRepo = async () => {
    const folder = await window.chay.selectFolder();
    if (!folder?.path) return;
    const init = await window.chay.initRepo(folder.path);
    if (!init.ok) {
      setError(init.error);
      return;
    }
    setError(undefined);
    setRepoPath(folder.path);
    window.chay.setLastRepo(folder.path);
    setRecent(await window.chay.getRecentRepos());
    refreshRepo(folder.path);
  };
  if (!sidebarOpen) return null;

  return (
    <div className="w-60 bg-[var(--sidebar)] border-r border-[var(--border)] flex flex-col">
      <div className="h-8 px-3 flex items-center justify-between text-xs text-[var(--text-muted)] border-b border-[var(--border)]">
        <span className="uppercase tracking-[0.12em]">
          {activeActivity === 'explorer' && 'Explorer'}
          {activeActivity === 'search' && 'Search'}
          {activeActivity === 'scm' && 'Source Control'}
          {activeActivity === 'history' && 'History'}
          {activeActivity === 'ai' && 'AI Plan'}
          {activeActivity === 'extensions' && 'Extensions'}
        </span>
        <button className="hover:text-[var(--text)]">
          <MoreHorizontal size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        {activeActivity === 'explorer' && (
          <div>
            <div className="px-3 py-2 text-[11px] text-[var(--text-muted)] uppercase tracking-[0.12em]">Workspace</div>
            <div className="px-3 py-2 flex items-center gap-2 text-sm text-[var(--text)]">
              <ChevronDown size={14} />
              {repoPath ? repoPath.split('/').slice(-1)[0] : 'No folder'}
            </div>
            <div className="px-6 text-xs text-[var(--text-muted)]">
              {repoPath ? `Branch: ${status?.branch ?? 'unknown'}` : 'Open a folder to get started'}
            </div>
            <div className="px-3 py-2 flex gap-2">
              <button className="px-2 py-1 text-[11px] border border-[var(--border)] hover:bg-[var(--hover)]" onClick={selectRepo}>
                Open Folder
              </button>
              <button className="px-2 py-1 text-[11px] border border-[var(--border)] hover:bg-[var(--hover)]" onClick={initRepo}>
                Init Git
              </button>
              <button className="px-2 py-1 text-[11px] border border-[var(--border)] hover:bg-[var(--hover)]" onClick={() => refreshRepo(repoPath)}>
                Refresh
              </button>
            </div>
            {error && <div className="px-3 text-[11px] text-red-400">{error}</div>}
            <div className="px-3 py-2">
              {fileTree.map((node, idx) => (
                <div key={idx} className="text-xs text-[var(--text)]">
                  <div className="flex items-center gap-2 py-1">
                    {node.type === 'folder' ? <Folder size={14} /> : <FileText size={14} />}
                    {node.name}
                  </div>
                  {'children' in node && (
                    <div className="pl-5 text-[11px] text-[var(--text-muted)]">
                      {node.children.map((child) => (
                        <div key={child} className="py-0.5 flex items-center gap-2">
                          <FileText size={12} />
                          {child}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeActivity === 'search' && (
          <div className="p-3">
            <div className="flex items-center gap-2 text-[var(--text-muted)] mb-2">
              <Search size={14} />
              <input className="w-full bg-[var(--panel)] border border-[var(--border)] h-6 px-2 text-xs" placeholder="Search" />
            </div>
            <div className="flex gap-2 text-[11px] text-[var(--text-muted)]">
              <span>Match Case</span>
              <span>Regex</span>
              <span>Whole Word</span>
            </div>
          </div>
        )}

        {activeActivity === 'scm' && (
          <div className="p-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Changes</span>
              <div className="flex gap-2">
                <button className="hover:text-[var(--text)]"><Plus size={14} /></button>
                <button className="hover:text-[var(--text)]"><RefreshCw size={14} /></button>
              </div>
            </div>
            <div className="mt-3 text-[11px] text-[var(--text-muted)]">
              {status?.files?.length ? `${status.files.length} changes` : 'No changes'}
            </div>
          </div>
        )}

        {activeActivity === 'history' && (
          <div className="p-3">
            {commits.map((commit) => (
              <div key={commit.hash} className="mb-2">
                <div className="text-xs text-[var(--text)]">{commit.message}</div>
                <div className="text-[11px] text-[var(--text-muted)]">{commit.hash} · {commit.author}</div>
              </div>
            ))}
          </div>
        )}

        {activeActivity === 'ai' && (
          <div className="p-3 text-[11px] text-[var(--text-muted)]">
            AI Plan suggestions will appear here.
          </div>
        )}

        {activeActivity === 'extensions' && (
          <div className="p-3 text-[11px] text-[var(--text-muted)]">
            Browse extensions
          </div>
        )}
      </div>
    </div>
  );
}
