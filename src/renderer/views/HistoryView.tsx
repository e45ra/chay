import React from 'react';
import { useAppStore } from '../state/appStore';

export function HistoryView() {
  const { history } = useAppStore();
  return (
    <div className="h-full p-4 overflow-auto">
      <div className="text-sm text-slate-300 mb-3">History</div>
      {history.length === 0 && <div className="text-xs text-slate-500">No history loaded.</div>}
      <div className="space-y-2">
        {history.map((item) => (
          <div key={item.hash} className="border border-slate-800 rounded p-2">
            <div className="text-xs text-accent">{item.hash.slice(0, 7)}</div>
            <div className="text-sm text-slate-200">{item.message}</div>
            <div className="text-xs text-slate-500">
              {item.author} · {item.date}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
