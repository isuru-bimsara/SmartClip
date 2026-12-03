import type { SmartClipSettings, UpdateStatus } from "../components/SettingsPage";

type UpdateActionResult = {
  ok: boolean;
  version?: string | null;
  message?: string;
};

declare global {
  interface Window {
    smartClip: {
      selectItem(content: string): Promise<boolean>;
      selectFileItem(id: number): Promise<boolean>;
      copyImage(id: number): Promise<boolean>;
      minimizeMainWindow(): Promise<boolean>;
      toggleMainWindowMaximize(): Promise<boolean>;
      closeMainWindow(): Promise<boolean>;
      closeCompact(): void;
      getClipboardHistory(): Promise<any[]>;
      rescanFiles(): Promise<any[]>;
      deleteItem(id: number): Promise<boolean>;
      togglePin(id: number): Promise<any>;
      clearHistory(): Promise<boolean>;
      compactDeleteItem(id: number): Promise<boolean>;
      clearCompactView(): Promise<boolean>;
      getSettings(): Promise<SmartClipSettings>;
      updateSettings(settings: SmartClipSettings): Promise<SmartClipSettings>;
      checkForUpdates(): Promise<UpdateActionResult>;
      downloadUpdate(): Promise<UpdateActionResult>;
      installUpdate(): Promise<boolean>;
      onUpdateStatus(callback: (status: UpdateStatus) => void): () => void;
      onClipboardUpdate(callback: (item: any) => void): () => void;
      onHistoryChanged(callback: (items: any[]) => void): () => void;
      onSettingsChanged(callback: (settings: SmartClipSettings) => void): () => void;
    };
  }
}

export {};
