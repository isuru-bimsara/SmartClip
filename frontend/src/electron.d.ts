export {};

import type { SmartClipSettings } from "./components/SettingsPage";

type SmartClipItem = {
  id: number;
  type: string;
  category: string;
  content: string;
  time: string;
  pinned: boolean;
  imageUrl?: string;
};

declare global {
  interface Window {
    smartClip: {
      selectItem: (content: string) => Promise<boolean>;
      copyImage: (id: number) => Promise<boolean>;
      minimizeMainWindow: () => Promise<boolean>;
      toggleMainWindowMaximize: () => Promise<boolean>;
      closeMainWindow: () => Promise<boolean>;
      closeCompact: () => void;
      getClipboardHistory: () => Promise<SmartClipItem[]>;
      deleteItem: (id: number) => Promise<boolean>;
      compactDeleteItem: (id: number) => Promise<boolean>;
      clearCompactView: () => Promise<boolean>;
      getSettings: () => Promise<SmartClipSettings>;
      updateSettings: (settings: SmartClipSettings) => Promise<SmartClipSettings>;
      onClipboardUpdate: (callback: (item: SmartClipItem) => void) => () => void;
      onHistoryChanged: (callback: (items: SmartClipItem[]) => void) => () => void;
      onSettingsChanged: (callback: (settings: SmartClipSettings) => void) => () => void;
    };
  }
}
