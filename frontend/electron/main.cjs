
// const {
//   app,
//   BrowserWindow,
//   globalShortcut,
//   screen,
//   clipboard,
//   ipcMain,
// } = require("electron");

// const path = require("path");
// const fs = require("fs");
// const net = require("net");

// let mainWindow = null;
// let compactWindow = null;
// let pipeServer = null;

// const isDev = !app.isPackaged;
// const DEV_URL = "http://127.0.0.1:5173";
// const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";

// let clipboardHistory = [];
// let nextItemId = 1;

// // --------------------------------------------------
// // Image data URL
// // --------------------------------------------------

// function getImageUrl(item) {
//   if (item.type !== "image") return undefined;

//   try {
//     if (!fs.existsSync(item.content)) return undefined;

//     const image = fs.readFileSync(item.content);

//     return `data:image/bmp;base64,${image.toString("base64")}`;
//   } catch (error) {
//     console.error("Unable to load image:", error);
//     return undefined;
//   }
// }

// function prepareItem(item) {
//   return {
//     ...item,
//     imageUrl: getImageUrl(item),
//   };
// }

// // --------------------------------------------------
// // Add clipboard item
// // --------------------------------------------------

// function addClipboardItem(data) {
//   if (!data || !data.type) return null;

//   let content = data.content || "";
//   let category = data.category || "Text";

//   if (data.type === "files") {
//     if (!Array.isArray(data.files) || data.files.length === 0) {
//       return null;
//     }

//     content = JSON.stringify(data.files);
//   }

//   if (data.type === "image" && !content) return null;

//   if (data.type === "text" && !content.trim()) return null;

//   const existingIndex = clipboardHistory.findIndex(
//     (item) =>
//       item.type === data.type &&
//       item.content === content
//   );

//   let pinned = false;

//   if (existingIndex !== -1) {
//     pinned = clipboardHistory[existingIndex].pinned;
//     clipboardHistory.splice(existingIndex, 1);
//   }

//   const newItem = {
//     id: nextItemId++,
//     type: data.type,
//     category,
//     content,
//     time: "Just now",
//     pinned,
//   };

//   clipboardHistory.unshift(newItem);
//   clipboardHistory = clipboardHistory.slice(0, 500);

//   return newItem;
// }

// // --------------------------------------------------
// // Broadcast updated history
// // --------------------------------------------------

// function broadcastHistory() {
//   const history = clipboardHistory.map(prepareItem);

//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.webContents.send(
//       "smartclip:history-changed",
//       history
//     );
//   }

//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.webContents.send(
//       "smartclip:history-changed",
//       history
//     );
//   }
// }

// function sendClipboardUpdate(item) {
//   if (!item) return;

//   const preparedItem = prepareItem(item);

//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.webContents.send(
//       "smartclip:clipboard-update",
//       preparedItem
//     );
//   }

//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.webContents.send(
//       "smartclip:clipboard-update",
//       preparedItem
//     );
//   }
// }

// // --------------------------------------------------
// // Named Pipe Server
// // --------------------------------------------------

// function startPipeServer() {
//   pipeServer = net.createServer((socket) => {
//     let buffer = "";

//     socket.on("data", (chunk) => {
//       buffer += chunk.toString("utf8");

//       const messages = buffer.split("\n");
//       buffer = messages.pop() || "";

//       for (const message of messages) {
//         if (!message.trim()) continue;

//         try {
//           const data = JSON.parse(message);
//           const item = addClipboardItem(data);

//           if (item) {
//             console.log(
//               "[SmartClip] Received:",
//               item.category,
//               item.type
//             );

//             sendClipboardUpdate(item);
//           }
//         } catch (error) {
//           console.error(
//             "[SmartClip] Invalid clipboard message:",
//             error.message
//           );
//         }
//       }
//     });

//     socket.on("error", (error) => {
//       console.error("Pipe connection error:", error.message);
//     });
//   });

//   pipeServer.on("error", (error) => {
//     console.error("Named Pipe Server error:", error.message);
//   });

//   pipeServer.listen(PIPE_NAME, () => {
//     console.log("[SmartClip] Named Pipe Server Started");
//   });
// }

// // --------------------------------------------------
// // Load React Page
// // --------------------------------------------------

// function loadPage(window, page = "") {
//   if (isDev) {
//     const url = page
//       ? `${DEV_URL}/#${page}`
//       : DEV_URL;

//     window.loadURL(url);
//   } else {
//     window.loadFile(
//       path.join(__dirname, "../dist/index.html"),
//       page ? { hash: page } : undefined
//     );
//   }
// }

// // --------------------------------------------------
// // Main Window
// // --------------------------------------------------

// function createMainWindow() {
//   mainWindow = new BrowserWindow({
//     width: 1200,
//     height: 800,
//     minWidth: 800,
//     minHeight: 600,
//     title: "SmartClip",

//     webPreferences: {
//       preload: path.join(__dirname, "preload.cjs"),
//       contextIsolation: true,
//       nodeIntegration: false,
//     },
//   });

//   loadPage(mainWindow);

//   mainWindow.on("closed", () => {
//     mainWindow = null;
//   });
// }

// // --------------------------------------------------
// // Compact Window
// // --------------------------------------------------

// function createCompactWindow() {
//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.show();
//     compactWindow.focus();
//     return;
//   }

//   const cursor = screen.getCursorScreenPoint();
//   const display = screen.getDisplayNearestPoint(cursor);
//   const workArea = display.workArea;

//   const width = 380;
//   const height = 520;
//   const margin = 12;

//   let x = cursor.x + 12;
//   let y = cursor.y + 12;

//   if (x + width > workArea.x + workArea.width) {
//     x = cursor.x - width - 12;
//   }

//   if (y + height > workArea.y + workArea.height) {
//     y = workArea.y + workArea.height - height - margin;
//   }

//   x = Math.max(workArea.x + margin, x);
//   y = Math.max(workArea.y + margin, y);

//   compactWindow = new BrowserWindow({
//     width,
//     height,
//     x,
//     y,

//     minWidth: width,
//     maxWidth: width,
//     minHeight: height,
//     maxHeight: height,

//     title: "SmartClip Clipboard",
//     show: false,
//     frame: false,
//     resizable: false,
//     minimizable: false,
//     maximizable: false,
//     alwaysOnTop: true,
//     skipTaskbar: true,
//     autoHideMenuBar: true,
//     backgroundColor: "#0b1220",

//     webPreferences: {
//       preload: path.join(__dirname, "preload.cjs"),
//       contextIsolation: true,
//       nodeIntegration: false,
//     },
//   });

//   loadPage(compactWindow, "compact");

//   compactWindow.once("ready-to-show", () => {
//     if (compactWindow && !compactWindow.isDestroyed()) {
//       compactWindow.show();
//       compactWindow.focus();
//     }
//   });

//   compactWindow.on("closed", () => {
//     compactWindow = null;
//   });
// }

// function closeCompactWindow() {
//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.close();
//   }
// }

// // --------------------------------------------------
// // Global Shortcut
// // --------------------------------------------------

// function registerShortcuts() {
//   const registered = globalShortcut.register(
//     "CommandOrControl+Shift+V",
//     createCompactWindow
//   );

//   if (!registered) {
//     console.error(
//       "Unable to register Ctrl+Shift+V shortcut."
//     );
//   }
// }

// // --------------------------------------------------
// // IPC: Get History
// // --------------------------------------------------

// ipcMain.handle("smartclip:get-history", () => {
//   return clipboardHistory.map(prepareItem);
// });

// // --------------------------------------------------
// // IPC: Delete One Item
// // --------------------------------------------------

// ipcMain.handle("smartclip:delete-item", (_event, id) => {
//   clipboardHistory = clipboardHistory.filter(
//     (item) => item.id !== id
//   );

//   broadcastHistory();

//   return true;
// });

// // --------------------------------------------------
// // IPC: Clear All Items
// // --------------------------------------------------

// ipcMain.handle("smartclip:clear-history", () => {
//   clipboardHistory = [];

//   broadcastHistory();

//   return true;
// });

// // --------------------------------------------------
// // IPC: Select Clipboard Item
// // --------------------------------------------------

// ipcMain.handle(
//   "smartclip:select-item",
//   (_event, content) => {
//     if (typeof content !== "string") {
//       throw new Error("Invalid clipboard content");
//     }

//     clipboard.writeText(content);

//     closeCompactWindow();

//     return true;
//   }
// );

// // --------------------------------------------------
// // IPC: Close Compact Window
// // --------------------------------------------------

// ipcMain.on("smartclip:close-compact", () => {
//   closeCompactWindow();
// });

// // --------------------------------------------------
// // Application Startup
// // --------------------------------------------------

// app.whenReady().then(() => {
//   startPipeServer();

//   createMainWindow();
//   registerShortcuts();

//   app.on("activate", () => {
//     if (BrowserWindow.getAllWindows().length === 0) {
//       createMainWindow();
//     }
//   });
// });

// // --------------------------------------------------
// // Cleanup
// // --------------------------------------------------

// app.on("will-quit", () => {
//   globalShortcut.unregisterAll();

//   if (pipeServer) {
//     pipeServer.close();
//     pipeServer = null;
//   }
// });

// app.on("window-all-closed", () => {
//   if (process.platform !== "darwin") {
//     app.quit();
//   }
// });


const {
  app,
  BrowserWindow,
  globalShortcut,
  screen,
  clipboard,
  ipcMain,
} = require("electron");

const path = require("path");
const fs = require("fs");
const net = require("net");

let mainWindow = null;
let compactWindow = null;
let pipeServer = null;

const isDev = !app.isPackaged;
const DEV_URL = "http://127.0.0.1:5173";
const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";

let clipboardHistory = [];
let nextItemId = 1;
let compactHiddenIds = new Set();
let settings = {
  compactClearBehavior: "hide",
  dragDeleteBehavior: "delete",
};
let settingsFilePath = null;

function loadSettings() {
  settingsFilePath = path.join(app.getPath("userData"), "settings.json");
  try {
    if (fs.existsSync(settingsFilePath)) {
      const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
      settings = {
        compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
        dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
      };
    }
  } catch (error) {
    console.error("Unable to load SmartClip settings:", error);
  }
}

function saveSettings() {
  try {
    fs.mkdirSync(path.dirname(settingsFilePath), { recursive: true });
    fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), "utf8");
  } catch (error) {
    console.error("Unable to save SmartClip settings:", error);
    throw error;
  }
}

function getVisibleHistory(forCompact = false) {
  const visible = forCompact
    ? clipboardHistory.filter((item) => !compactHiddenIds.has(item.id))
    : clipboardHistory;
  return visible.map(prepareItem);
}

function getImageUrl(item) {
  if (item.type !== "image") return undefined;
  try {
    if (!fs.existsSync(item.content)) return undefined;
    const image = fs.readFileSync(item.content);
    return `data:image/bmp;base64,${image.toString("base64")}`;
  } catch (error) {
    console.error("Unable to load image:", error);
    return undefined;
  }
}

function prepareItem(item) {
  return { ...item, imageUrl: getImageUrl(item) };
}

function removeImageFile(item) {
  if (!item || item.type !== "image" || !item.content) return;
  try {
    if (fs.existsSync(item.content)) fs.unlinkSync(item.content);
  } catch (error) {
    console.error("Unable to remove clipboard image:", error);
  }
}

function deleteItemsByIds(ids) {
  const idSet = new Set(ids);
  const removed = clipboardHistory.filter((item) => idSet.has(item.id));
  clipboardHistory = clipboardHistory.filter((item) => !idSet.has(item.id));
  removed.forEach(removeImageFile);
  removed.forEach((item) => compactHiddenIds.delete(item.id));
  broadcastHistory();
  return true;
}

function addClipboardItem(data) {
  if (!data || !data.type) return null;
  let content = data.content || "";
  const category = data.category || "Text";

  if (data.type === "files") {
    if (!Array.isArray(data.files) || data.files.length === 0) return null;
    content = JSON.stringify(data.files);
  }
  if (data.type === "image" && !content) return null;
  if (data.type === "text" && !content.trim()) return null;

  const existingIndex = clipboardHistory.findIndex(
    (item) => item.type === data.type && item.content === content
  );
  let pinned = false;
  if (existingIndex !== -1) {
    pinned = clipboardHistory[existingIndex].pinned;
    const oldItem = clipboardHistory[existingIndex];
    clipboardHistory.splice(existingIndex, 1);
    compactHiddenIds.delete(oldItem.id);
  }

  const newItem = {
    id: nextItemId++,
    type: data.type,
    category,
    content,
    time: "Just now",
    pinned,
  };
  clipboardHistory.unshift(newItem);
  clipboardHistory = clipboardHistory.slice(0, 500);
  return newItem;
}

function broadcastHistory() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("smartclip:history-changed", getVisibleHistory(false));
  }
  if (compactWindow && !compactWindow.isDestroyed()) {
    compactWindow.webContents.send("smartclip:history-changed", getVisibleHistory(true));
  }
}

function sendClipboardUpdate(item) {
  if (!item) return;
  const preparedItem = prepareItem(item);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("smartclip:clipboard-update", preparedItem);
  }
  if (compactWindow && !compactWindow.isDestroyed() && !compactHiddenIds.has(item.id)) {
    compactWindow.webContents.send("smartclip:clipboard-update", preparedItem);
  }
}

function startPipeServer() {
  pipeServer = net.createServer((socket) => {
    let buffer = "";
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const messages = buffer.split("\n");
      buffer = messages.pop() || "";
      for (const message of messages) {
        if (!message.trim()) continue;
        try {
          const data = JSON.parse(message);
          const item = addClipboardItem(data);
          if (item) {
            console.log("[SmartClip] Received:", item.category, item.type);
            sendClipboardUpdate(item);
          }
        } catch (error) {
          console.error("[SmartClip] Invalid clipboard message:", error.message);
        }
      }
    });
    socket.on("error", (error) => console.error("Pipe connection error:", error.message));
  });
  pipeServer.on("error", (error) => console.error("Named Pipe Server error:", error.message));
  pipeServer.listen(PIPE_NAME, () => console.log("[SmartClip] Named Pipe Server Started"));
}

function loadPage(window, page = "") {
  if (isDev) {
    const url = page ? `${DEV_URL}/#${page}` : DEV_URL;
    window.loadURL(url);
  } else {
    window.loadFile(path.join(__dirname, "../dist/index.html"), page ? { hash: page } : undefined);
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: "SmartClip",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  loadPage(mainWindow);
  mainWindow.on("closed", () => { mainWindow = null; });
}

function createCompactWindow() {
  if (compactWindow && !compactWindow.isDestroyed()) {
    compactWindow.show();
    compactWindow.focus();
    return;
  }
  compactHiddenIds = new Set();
  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const workArea = display.workArea;
  const width = 380;
  const height = 520;
  const margin = 12;
  let x = cursor.x + 12;
  let y = cursor.y + 12;
  if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
  if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
  x = Math.max(workArea.x + margin, x);
  y = Math.max(workArea.y + margin, y);

  compactWindow = new BrowserWindow({
    width, height, x, y,
    minWidth: width, maxWidth: width, minHeight: height, maxHeight: height,
    title: "SmartClip Clipboard",
    show: false, frame: false, resizable: false,
    minimizable: false, maximizable: false,
    alwaysOnTop: true, skipTaskbar: true, autoHideMenuBar: true,
    backgroundColor: "#0b1220",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  loadPage(compactWindow, "compact");
  compactWindow.once("ready-to-show", () => {
    if (compactWindow && !compactWindow.isDestroyed()) {
      compactWindow.show();
      compactWindow.focus();
    }
  });
  compactWindow.on("closed", () => {
    compactWindow = null;
    compactHiddenIds.clear();
  });
}

function closeCompactWindow() {
  if (compactWindow && !compactWindow.isDestroyed()) compactWindow.close();
}

function registerShortcuts() {
  const registered = globalShortcut.register("CommandOrControl+Shift+V", createCompactWindow);
  if (!registered) console.error("Unable to register Ctrl+Shift+V shortcut.");
}

ipcMain.handle("smartclip:get-history", (event) => {
  return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
});

ipcMain.handle("smartclip:delete-item", (_event, id) => {
  const itemId = Number(id);
  return deleteItemsByIds([itemId]);
});

ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
  const itemId = Number(id);
  if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
  if (clipboardHistory.some((item) => item.id === itemId)) compactHiddenIds.add(itemId);
  broadcastHistory();
  return true;
});

ipcMain.handle("smartclip:clear-compact-view", () => {
  if (settings.compactClearBehavior === "delete") {
    return deleteItemsByIds(clipboardHistory.map((item) => item.id));
  }
  clipboardHistory.forEach((item) => compactHiddenIds.add(item.id));
  broadcastHistory();
  return true;
});

ipcMain.handle("smartclip:get-settings", () => ({ ...settings }));
ipcMain.handle("smartclip:update-settings", (_event, nextSettings) => {
  if (!nextSettings || typeof nextSettings !== "object") throw new Error("Invalid settings");
  settings = {
    compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
    dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
  };
  saveSettings();
  return { ...settings };
});

ipcMain.handle("smartclip:select-item", (_event, content) => {
  if (typeof content !== "string") throw new Error("Invalid clipboard content");
  clipboard.writeText(content);
  closeCompactWindow();
  return true;
});

ipcMain.on("smartclip:close-compact", closeCompactWindow);

app.whenReady().then(() => {
  loadSettings();
  startPipeServer();
  createMainWindow();
  registerShortcuts();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (pipeServer) {
    pipeServer.close();
    pipeServer = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
