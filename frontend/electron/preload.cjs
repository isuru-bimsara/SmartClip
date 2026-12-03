const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  if (typeof callback !== "function") {
    throw new TypeError("A callback function is required.");
  }
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("smartClip", {
  selectItem: (content) => ipcRenderer.invoke("smartclip:select-item", content),
  selectFileItem: (id) => ipcRenderer.invoke("smartclip:select-file-item", id),
  copyImage: (id) => ipcRenderer.invoke("smartclip:copy-image", id),

  minimizeMainWindow: () => ipcRenderer.invoke("smartclip:minimize-main"),
  toggleMainWindowMaximize: () => ipcRenderer.invoke("smartclip:toggle-main-maximize"),
  closeMainWindow: () => ipcRenderer.invoke("smartclip:close-main"),
  closeCompact: () => ipcRenderer.send("smartclip:close-compact"),

  getClipboardHistory: () => ipcRenderer.invoke("smartclip:get-history"),
  rescanFiles: () => ipcRenderer.invoke("smartclip:rescan-files"),
  deleteItem: (id) => ipcRenderer.invoke("smartclip:delete-item", id),
  togglePin: (id) => ipcRenderer.invoke("smartclip:toggle-pin", id),
  clearHistory: () => ipcRenderer.invoke("smartclip:clear-history"),
  compactDeleteItem: (id) => ipcRenderer.invoke("smartclip:compact-delete-item", id),
  clearCompactView: () => ipcRenderer.invoke("smartclip:clear-compact-view"),

  getSettings: () => ipcRenderer.invoke("smartclip:get-settings"),
  updateSettings: (settings) => ipcRenderer.invoke("smartclip:update-settings", settings),

  checkForUpdates: () => ipcRenderer.invoke("smartclip:check-for-updates"),
  downloadUpdate: () => ipcRenderer.invoke("smartclip:download-update"),
  installUpdate: () => ipcRenderer.invoke("smartclip:install-update"),

  onUpdateStatus: (callback) => subscribe("smartclip:update-status", callback),
  onClipboardUpdate: (callback) => subscribe("smartclip:clipboard-update", callback),
  onHistoryChanged: (callback) => subscribe("smartclip:history-changed", callback),
  onSettingsChanged: (callback) => subscribe("smartclip:settings-changed", callback),
});
