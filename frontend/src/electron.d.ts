
import type {
  SmartClipSettings,
  UpdateStatus,
} from "./components/SettingsPage";

type SmartClipItem = {
  id: number;
  type: string;
  category: string;
  content: string;
  time: string;
  updated_at?: string;
  pinned: boolean;
  imageUrl?: string;
  filePaths?: string[];
  fileStatus?: "available" | "moved" | "not_found" | "drive_unavailable";
  file_status?: "available" | "moved" | "not_found" | "drive_unavailable";
};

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

      getClipboardHistory(): Promise<SmartClipItem[]>;
      rescanFiles(): Promise<SmartClipItem[]>;
      deleteItem(id: number): Promise<boolean>;
      togglePin(id: number): Promise<SmartClipItem | null>;
      clearHistory(): Promise<boolean>;
      compactDeleteItem(id: number): Promise<boolean>;
      clearCompactView(): Promise<boolean>;

      getSettings(): Promise<SmartClipSettings>;
      updateSettings(
        settings: SmartClipSettings
      ): Promise<SmartClipSettings>;

      checkForUpdates(): Promise<UpdateActionResult>;
      downloadUpdate(): Promise<UpdateActionResult>;
      installUpdate(): Promise<boolean>;

      onUpdateStatus(
        callback: (status: UpdateStatus) => void
      ): () => void;

      onClipboardUpdate(
        callback: (item: SmartClipItem) => void
      ): () => void;

      onHistoryChanged(
        callback: (items: SmartClipItem[]) => void
      ): () => void;

      onSettingsChanged(
        callback: (settings: SmartClipSettings) => void
      ): () => void;
    };
  }
}

export {};
