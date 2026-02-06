import React from 'react';
import { useAppStore } from '../state/appStore';

export function StatusBar() {
  const { repoPath, status, settings } = useAppStore();
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="h-6 bg-[var(--surface2)] border-t border-[var(--border)] text-[11px] text-[var(--muted)] flex items-center px-3">
      <div className="flex items-center gap-3">
        <span>{status?.branch ?? 'no-branch'}</span>
        <span>{repoPath ?? 'no-repo'}</span>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <span>Synced</span>
        <span>AI: {settings?.openRouterModel ?? 'unset'}</span>
        <span>{time}</span>
      </div>
    </div>
  );
}
