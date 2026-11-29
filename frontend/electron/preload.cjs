const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("smartClip", {
  selectItem: (content) => ipcRenderer.invoke("smartclip:select-item", content),
  closeCompact: () => ipcRenderer.send("smartclip:close-compact"),
  getClipboardHistory: () => ipcRenderer.invoke("smartclip:get-history"),
  deleteItem: (id) => ipcRenderer.invoke("smartclip:delete-item", id),
  compactDeleteItem: (id) => ipcRenderer.invoke("smartclip:compact-delete-item", id),
  clearCompactView: () => ipcRenderer.invoke("smartclip:clear-compact-view"),
  getSettings: () => ipcRenderer.invoke("smartclip:get-settings"),
  updateSettings: (settings) => ipcRenderer.invoke("smartclip:update-settings", settings),

  onClipboardUpdate: (callback) => {
    const listener = (_event, item) => callback(item);
    ipcRenderer.on("smartclip:clipboard-update", listener);
    return () => ipcRenderer.removeListener("smartclip:clipboard-update", listener);
  },

  onHistoryChanged: (callback) => {
    const listener = (_event, history) => callback(history);
    ipcRenderer.on("smartclip:history-changed", listener);
    return () => ipcRenderer.removeListener("smartclip:history-changed", listener);
  },
});
