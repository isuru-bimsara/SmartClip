// // const { contextBridge, ipcRenderer } = require("electron");

// // contextBridge.exposeInMainWorld("smartClip", {
// //   selectItem: (content) => ipcRenderer.invoke("smartclip:select-item", content),
// //   copyImage: (id) => ipcRenderer.invoke("smartclip:copy-image", id),
// //   minimizeMainWindow: () => ipcRenderer.invoke("smartclip:minimize-main"),
// //   toggleMainWindowMaximize: () => ipcRenderer.invoke("smartclip:toggle-main-maximize"),
// //   closeMainWindow: () => ipcRenderer.invoke("smartclip:close-main"),
// //   closeCompact: () => ipcRenderer.send("smartclip:close-compact"),
// //   getClipboardHistory: () => ipcRenderer.invoke("smartclip:get-history"),
// //   deleteItem: (id) => ipcRenderer.invoke("smartclip:delete-item", id),
// //   togglePin: (id) => ipcRenderer.invoke("smartclip:toggle-pin", id),
// //   clearHistory: () => ipcRenderer.invoke("smartclip:clear-history"),
// //   compactDeleteItem: (id) => ipcRenderer.invoke("smartclip:compact-delete-item", id),
// //   clearCompactView: () => ipcRenderer.invoke("smartclip:clear-compact-view"),
// //   getSettings: () => ipcRenderer.invoke("smartclip:get-settings"),
// //   updateSettings: (settings) => ipcRenderer.invoke("smartclip:update-settings", settings),

// //   onClipboardUpdate: (callback) => {
// //     const listener = (_event, item) => callback(item);
// //     ipcRenderer.on("smartclip:clipboard-update", listener);
// //     return () => ipcRenderer.removeListener("smartclip:clipboard-update", listener);
// //   },

// //   onHistoryChanged: (callback) => {
// //     const listener = (_event, history) => callback(history);
// //     ipcRenderer.on("smartclip:history-changed", listener);
// //     return () => ipcRenderer.removeListener("smartclip:history-changed", listener);
// //   },

// //   onSettingsChanged: (callback) => {
// //     const listener = (_event, settings) => callback(settings);
// //     ipcRenderer.on("smartclip:settings-changed", listener);
// //     return () => ipcRenderer.removeListener("smartclip:settings-changed", listener);
// //   },
// // });


// const { contextBridge, ipcRenderer } = require("electron");

// contextBridge.exposeInMainWorld("smartClip", {
//   selectItem: (content) => ipcRenderer.invoke("smartclip:select-item", content),
//   copyImage: (id) => ipcRenderer.invoke("smartclip:copy-image", id),
//   minimizeMainWindow: () => ipcRenderer.invoke("smartclip:minimize-main"),
//   toggleMainWindowMaximize: () => ipcRenderer.invoke("smartclip:toggle-main-maximize"),
//   closeMainWindow: () => ipcRenderer.invoke("smartclip:close-main"),
//   closeCompact: () => ipcRenderer.send("smartclip:close-compact"),
//   getClipboardHistory: () => ipcRenderer.invoke("smartclip:get-history"),
//   rescanFiles: () => ipcRenderer.invoke("smartclip:rescan-files"),
//   deleteItem: (id) => ipcRenderer.invoke("smartclip:delete-item", id),
//   togglePin: (id) => ipcRenderer.invoke("smartclip:toggle-pin", id),
//   clearHistory: () => ipcRenderer.invoke("smartclip:clear-history"),
//   compactDeleteItem: (id) => ipcRenderer.invoke("smartclip:compact-delete-item", id),
//   clearCompactView: () => ipcRenderer.invoke("smartclip:clear-compact-view"),
//   getSettings: () => ipcRenderer.invoke("smartclip:get-settings"),
//   updateSettings: (settings) => ipcRenderer.invoke("smartclip:update-settings", settings),

//   onClipboardUpdate: (callback) => {
//     const listener = (_event, item) => callback(item);
//     ipcRenderer.on("smartclip:clipboard-update", listener);
//     return () => ipcRenderer.removeListener("smartclip:clipboard-update", listener);
//   },

//   onHistoryChanged: (callback) => {
//     const listener = (_event, history) => callback(history);
//     ipcRenderer.on("smartclip:history-changed", listener);
//     return () => ipcRenderer.removeListener("smartclip:history-changed", listener);
//   },

//   onSettingsChanged: (callback) => {
//     const listener = (_event, settings) => callback(settings);
//     ipcRenderer.on("smartclip:settings-changed", listener);
//     return () => ipcRenderer.removeListener("smartclip:settings-changed", listener);
//   },
// });



const { contextBridge, ipcRenderer } = require("electron");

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
  onSettingsChanged: (callback) => {
    const listener = (_event, settings) => callback(settings);
    ipcRenderer.on("smartclip:settings-changed", listener);
    return () => ipcRenderer.removeListener("smartclip:settings-changed", listener);
  },
});
