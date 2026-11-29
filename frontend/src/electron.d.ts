
export {};

declare global {
  interface Window {
    smartClip: {
      selectItem: (content: string) => Promise<boolean>;
      closeCompact: () => void;
    };
  }
}
