import React from 'react';
import { useUIStore } from '../state/store';
import { Dashboard } from '../pages/Dashboard';
import { Changes } from '../pages/Changes';
import { Diff } from '../pages/Diff';
import { History } from '../pages/History';
import { AIPlan } from '../pages/AIPlan';
import { Settings } from '../pages/Settings';

export function Workspace() {
  const { activeTab } = useUIStore();

  return (
    <div className="flex-1 bg-[var(--bg)] min-h-0">
      {activeTab === 'dashboard' && <Dashboard />}
      {activeTab === 'changes' && <Changes />}
      {activeTab === 'diff' && <Diff />}
      {activeTab === 'history' && <History />}
      {activeTab === 'ai' && <AIPlan />}
      {activeTab === 'settings' && <Settings />}
    </div>
  );
}
