import React from 'react';
import { useUIStore, TabKey } from '../state/store';

const tabs: { key: TabKey; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'changes', label: 'Changes' },
  { key: 'diff', label: 'Diff' },
  { key: 'history', label: 'History' },
  { key: 'ai', label: 'AI Plan' },
  { key: 'settings', label: 'Settings' }
];

export function Tabs() {
  const { activeTab, setActiveTab } = useUIStore();
  return (
    <div className="h-10 flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => setActiveTab(tab.key)}
          className={`px-3 py-1 text-xs rounded-md transition ${
            activeTab === tab.key
              ? 'bg-[var(--surface2)] text-[var(--text)] border border-[var(--border)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
