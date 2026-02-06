import React from 'react';
import { Home, Folder, GitCommit, History, Bot, Settings } from 'lucide-react';
import { useUIStore, TabKey } from '../state/store';

const items: { key: TabKey; icon: React.ReactNode; label: string }[] = [
  { key: 'dashboard', icon: <Home size={18} />, label: 'Home' },
  { key: 'changes', icon: <Folder size={18} />, label: 'Repo' },
  { key: 'diff', icon: <GitCommit size={18} />, label: 'Changes' },
  { key: 'history', icon: <History size={18} />, label: 'History' },
  { key: 'ai', icon: <Bot size={18} />, label: 'AI' },
  { key: 'settings', icon: <Settings size={18} />, label: 'Settings' }
];

export function NavRail() {
  const { activeTab, setActiveTab, railOpen } = useUIStore();
  if (!railOpen) return null;

  return (
    <div className="w-12 bg-[var(--surface2)] border-r border-[var(--border)] flex flex-col items-center py-2 gap-1">
      {items.map((item) => (
        <button
          key={item.key}
          title={item.label}
          onClick={() => setActiveTab(item.key)}
          className={`relative h-10 w-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] transition ${
            activeTab === item.key ? 'text-[var(--text)]' : ''
          }`}
        >
          {activeTab === item.key && <span className="absolute left-0 h-6 w-[2px] bg-[var(--accent)]" />}
          {item.icon}
        </button>
      ))}
    </div>
  );
}
