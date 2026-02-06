import { create } from 'zustand';

export type TabKey = 'dashboard' | 'changes' | 'diff' | 'history' | 'ai' | 'settings';

interface UIState {
  activeTab: TabKey;
  railOpen: boolean;
  drawerOpen: boolean;
  drawerHeight: number;
  paletteOpen: boolean;
  setActiveTab: (tab: TabKey) => void;
  toggleRail: () => void;
  toggleDrawer: () => void;
  setDrawerHeight: (height: number) => void;
  setPaletteOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTab: 'dashboard',
  railOpen: true,
  drawerOpen: true,
  drawerHeight: 200,
  paletteOpen: false,
  setActiveTab: (tab) => set({ activeTab: tab }),
  toggleRail: () => set((s) => ({ railOpen: !s.railOpen })),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
  setDrawerHeight: (height) => set({ drawerHeight: height }),
  setPaletteOpen: (open) => set({ paletteOpen: open })
}));
