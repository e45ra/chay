import React, { useRef } from 'react';
import { useUIStore } from '../state/store';
import { useAppStore } from '../state/appStore';

export function BottomDrawer() {
  const { drawerOpen, drawerHeight, setDrawerHeight, toggleDrawer } = useUIStore();
  const { logs } = useAppStore();
  const startY = useRef(0);
  const startHeight = useRef(0);

  const onMouseDown = (event: React.MouseEvent) => {
    startY.current = event.clientY;
    startHeight.current = drawerHeight;
    const onMove = (e: MouseEvent) => {
      const next = Math.max(120, Math.min(360, startHeight.current - (e.clientY - startY.current)));
      setDrawerHeight(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (!drawerOpen) return null;

  return (
    <div style={{ height: drawerHeight }} className="border-t border-[var(--border)] bg-[var(--surface)] flex flex-col">
      <div className="h-1 cursor-row-resize" onMouseDown={onMouseDown} />
      <div className="h-8 flex items-center justify-between px-4 text-xs text-[var(--muted)] border-b border-[var(--border)]">
        <div className="flex gap-3">
          <button className="text-[var(--text)]">Output</button>
          <button>Logs</button>
        </div>
        <button className="hover:text-[var(--text)]" onClick={toggleDrawer}>
          Hide
        </button>
      </div>
      <div className="flex-1 p-3 text-xs font-mono text-[var(--text)] overflow-auto">
        {logs.length === 0 && <div className="text-[var(--muted)]">No output yet.</div>}
        {logs.map((line, idx) => (
          <div key={idx} className="whitespace-pre-wrap">
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}
