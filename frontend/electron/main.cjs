const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  globalShortcut,
  screen,
  clipboard,
  nativeImage,
  ipcMain,
} = require("electron");

const path = require("path");
const fs = require("fs");
const net = require("net");

let mainWindow = null;
let compactWindow = null;
let pipeServer = null;
let tray = null;
let isQuitting = false;

const isDev = !app.isPackaged;
const DEV_URL = "http://127.0.0.1:5173";
const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";

let clipboardHistory = [];
let nextItemId = 1;
let compactHiddenIds = new Set();
const DEFAULT_SETTINGS = {
  compactClearBehavior: "hide",
  dragDeleteBehavior: "delete",
  launchAtStartup: true,
  startMinimized: true,
  monitoringEnabled: true,
  retentionDays: 30,
  compactItemLimit: 20,
  shortcut: "Ctrl+Shift+V",
  alwaysOnTop: true,
  defaultView: "grid",
  compactWidth: 380,
  compactHeight: 520,
  imageStorageLimitMb: 1024,
  excludePrivateContent: true,
  theme: "dark",
};
let settings = { ...DEFAULT_SETTINGS };
let settingsFilePath = null;

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

function loadSettings() {
  settingsFilePath = path.join(app.getPath("userData"), "settings.json");
  try {
    if (fs.existsSync(settingsFilePath)) {
      const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
      settings = {
        ...DEFAULT_SETTINGS,
        ...saved,
        compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
        dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
        launchAtStartup: saved.launchAtStartup !== false,
        startMinimized: saved.startMinimized !== false,
        monitoringEnabled: saved.monitoringEnabled !== false,
        retentionDays: clampNumber(saved.retentionDays, 30, 1, 3650),
        compactItemLimit: clampNumber(saved.compactItemLimit, 20, 1, 100),
        shortcut: typeof saved.shortcut === "string" && saved.shortcut.trim() ? saved.shortcut.trim() : DEFAULT_SETTINGS.shortcut,
        alwaysOnTop: saved.alwaysOnTop !== false,
        defaultView: saved.defaultView === "list" ? "list" : "grid",
        compactWidth: clampNumber(saved.compactWidth, 380, 320, 800),
        compactHeight: clampNumber(saved.compactHeight, 520, 360, 1000),
        imageStorageLimitMb: clampNumber(saved.imageStorageLimitMb, 1024, 100, 102400),
        excludePrivateContent: saved.excludePrivateContent !== false,
        theme: "dark",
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
  const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
  return limited.map(prepareItem);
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

function broadcastSettings() {
  const currentSettings = { ...settings };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("smartclip:settings-changed", currentSettings);
  }
  if (compactWindow && !compactWindow.isDestroyed()) {
    compactWindow.webContents.send("smartclip:settings-changed", currentSettings);
  }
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


function sendNativeMonitoringCommand(enabled, attempt = 0) {
  const command = enabled ? "RESUME" : "PAUSE";
  const socket = net.createConnection(CONTROL_PIPE_NAME);
  let connected = false;

  socket.once("connect", () => {
    connected = true;
    socket.end(command);
  });

  socket.once("error", (error) => {
    if (!connected && attempt < 8) {
      setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
    } else if (!connected) {
      console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
    }
  });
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
          if (!settings.monitoringEnabled) continue;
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

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }

  mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  if (tray) return;

  // Tray requires an image file; process.execPath is electron.exe, not an icon.
  const trayIconPath = path.join(__dirname, "..", "src", "assets", "smartclip-tray.png");
  if (!fs.existsSync(trayIconPath)) {
    console.error("SmartClip tray icon was not found:", trayIconPath);
    return;
  }
  tray = new Tray(trayIconPath);
  tray.setToolTip("SmartClip - Clipboard Manager");

  const trayMenu = Menu.buildFromTemplate([
    {
      label: "Open SmartClip",
      click: showMainWindow,
    },
    { type: "separator" },
    {
      label: "Exit SmartClip",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(trayMenu);

  tray.on("click", showMainWindow);
  tray.on("double-click", showMainWindow);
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
  if (settings.startMinimized) mainWindow.once("ready-to-show", () => mainWindow && mainWindow.hide());

  // Closing the Main Window hides it instead of quitting SmartClip.
  // Clipboard monitoring and the background process continue running.
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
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
  const width = settings.compactWidth;
  const height = settings.compactHeight;
  const margin = 12;
  let x = cursor.x + 12;
  let y = cursor.y + 12;
  if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
  if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
  x = Math.max(workArea.x + margin, x);
  y = Math.max(workArea.y + margin, y);

  compactWindow = new BrowserWindow({
    width, height, x, y,
    minWidth: 320, maxWidth: 800, minHeight: 360, maxHeight: 1000,
    title: "SmartClip Clipboard",
    show: false, frame: false, resizable: true,
    minimizable: false, maximizable: false,
    alwaysOnTop: settings.alwaysOnTop, skipTaskbar: true, autoHideMenuBar: true,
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

function registerShortcuts(accelerator = settings.shortcut) {
  globalShortcut.unregisterAll();
  const registered = globalShortcut.register(accelerator, createCompactWindow);
  if (!registered) throw new Error(`Shortcut ${accelerator} is unavailable. Choose another shortcut.`);
  return true;
}

ipcMain.handle("smartclip:minimize-main", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.minimize();
  }
  return true;
});

ipcMain.handle("smartclip:toggle-main-maximize", () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;

  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }

  return mainWindow.isMaximized();
});

ipcMain.handle("smartclip:close-main", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.hide();
  }
  return true;
});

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
  const previous = { ...settings };
  const candidate = {
    ...settings,
    compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
    dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
    launchAtStartup: nextSettings.launchAtStartup !== false,
    startMinimized: nextSettings.startMinimized !== false,
    monitoringEnabled: nextSettings.monitoringEnabled !== false,
    retentionDays: clampNumber(nextSettings.retentionDays, settings.retentionDays, 1, 3650),
    compactItemLimit: clampNumber(nextSettings.compactItemLimit, settings.compactItemLimit, 1, 100),
    shortcut: typeof nextSettings.shortcut === "string" ? nextSettings.shortcut.trim() : settings.shortcut,
    alwaysOnTop: nextSettings.alwaysOnTop !== false,
    defaultView: nextSettings.defaultView === "list" ? "list" : "grid",
    compactWidth: clampNumber(nextSettings.compactWidth, settings.compactWidth, 320, 800),
    compactHeight: clampNumber(nextSettings.compactHeight, settings.compactHeight, 360, 1000),
    imageStorageLimitMb: clampNumber(nextSettings.imageStorageLimitMb, settings.imageStorageLimitMb, 100, 102400),
    excludePrivateContent: nextSettings.excludePrivateContent !== false,
    theme: "dark",
  };
  try {
    if (candidate.shortcut !== previous.shortcut) registerShortcuts(candidate.shortcut);
    if (candidate.launchAtStartup !== previous.launchAtStartup) {
      app.setLoginItemSettings({ openAtLogin: candidate.launchAtStartup });
    }
    if (compactWindow && !compactWindow.isDestroyed()) {
      compactWindow.setAlwaysOnTop(candidate.alwaysOnTop);
      compactWindow.setSize(candidate.compactWidth, candidate.compactHeight);
    }
    settings = candidate;
    saveSettings();
    if (candidate.monitoringEnabled !== previous.monitoringEnabled) {
      sendNativeMonitoringCommand(candidate.monitoringEnabled);
    }
    broadcastSettings();
    return { ...settings };
  } catch (error) {
    settings = previous;
    try { registerShortcuts(previous.shortcut); } catch {}
    throw error;
  }
});

ipcMain.handle("smartclip:select-item", (_event, content) => {
  if (typeof content !== "string") throw new Error("Invalid clipboard content");
  clipboard.writeText(content);
  closeCompactWindow();
  return true;
});

// Copy the actual saved image into the Windows clipboard (not its file path).
ipcMain.handle("smartclip:copy-image", (_event, id) => {
  const itemId = Number(id);
  if (!Number.isInteger(itemId)) {
    throw new Error("Invalid image item ID");
  }

  const item = clipboardHistory.find(
    (historyItem) => historyItem.id === itemId
  );

  if (!item || item.type !== "image" || !item.content) {
    throw new Error("Image clipboard item was not found");
  }

  if (!fs.existsSync(item.content)) {
    throw new Error("The saved image file is no longer available");
  }

  const image = nativeImage.createFromPath(item.content);
  if (image.isEmpty()) {
    throw new Error("Electron could not read the saved image");
  }

  clipboard.writeImage(image);
  return true;
});

ipcMain.on("smartclip:close-compact", closeCompactWindow);

app.whenReady().then(() => {
  loadSettings();
  try { app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup }); } catch (error) { console.error("Unable to configure Windows startup:", error); }
  startPipeServer();
  // Apply the saved ON/OFF state to the native Windows clipboard listener.
  sendNativeMonitoringCommand(settings.monitoringEnabled);
  createMainWindow();
  createTray();
  registerShortcuts();

  app.on("activate", showMainWindow);
});

app.on("before-quit", () => {
  isQuitting = true;
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (pipeServer) {
    pipeServer.close();
    pipeServer = null;
  }
});

// Do not quit when all windows are closed. The app stays alive in the tray
// so the C++ clipboard monitor and named-pipe server keep running.
app.on("window-all-closed", () => {});
