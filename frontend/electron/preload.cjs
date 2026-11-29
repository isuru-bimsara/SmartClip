
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("smartClip", {
  selectItem: (content) =>
    ipcRenderer.invoke("smartclip:select-item", content),

  closeCompact: () =>
    ipcRenderer.send("smartclip:close-compact"),
});
