import React, { useEffect } from 'react';
import { TitleBar } from './components/TitleBar';
import { NavRail } from './components/NavRail';
import { Tabs } from './components/Tabs';
import { Workspace } from './components/Workspace';
import { BottomDrawer } from './components/BottomDrawer';
import { StatusBar } from './components/StatusBar';
import { CommandPalette } from './components/CommandPalette';
import { useUIStore } from './state/store';
import { useAppStore } from './state/appStore';

export function App() {
  const { toggleRail, toggleDrawer, setPaletteOpen } = useUIStore();
  const { setRepoPath, setStatus, setHistory, setSettings, addLog } = useAppStore();

  useEffect(() => {
    if (!window.chay) return;
    window.chay.getSettings().then(setSettings);
    window.chay.onTerminalLog((line) => addLog(line));
    window.chay.onTerminalCommand((cmd) => addLog(`\n$ ${cmd}\n`));
    window.chay.getLastRepo().then(async (path) => {
      if (!path) return;
      setRepoPath(path);
      const status = await window.chay.getStatus(path);
      const history = await window.chay.getHistory(path);
      setStatus(status);
      setHistory(history);
    });
  }, [setRepoPath, setStatus, setHistory, setSettings, addLog]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        toggleRail();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault();
        toggleDrawer();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggleRail, toggleDrawer, setPaletteOpen]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <NavRail />
        <div className="flex-1 flex flex-col min-h-0">
          <Tabs />
          <Workspace />
          <BottomDrawer />
        </div>
      </div>
      <StatusBar />
      <CommandPalette />
    </div>
  );
}
