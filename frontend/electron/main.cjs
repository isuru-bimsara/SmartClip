// // // // // const {
// // // // //   app,
// // // // //   BrowserWindow,
// // // // //   Menu,
// // // // //   Tray,
// // // // //   globalShortcut,
// // // // //   screen,
// // // // //   clipboard,
// // // // //   nativeImage,
// // // // //   ipcMain,
// // // // // } = require("electron");

// // // // // const path = require("path");
// // // // // const fs = require("fs");
// // // // // const net = require("net");
// // // // // const SmartClipDatabase = require("./database.cjs");

// // // // // let mainWindow = null;
// // // // // let compactWindow = null;
// // // // // let pipeServer = null;
// // // // // let tray = null;
// // // // // let isQuitting = false;

// // // // // const isDev = !app.isPackaged;
// // // // // const DEV_URL = "http://127.0.0.1:5173";
// // // // // const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
// // // // // const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";

// // // // // let clipboardDatabase = null;
// // // // // let dataDirectory = null;
// // // // // let compactHiddenIds = new Set();
// // // // // const DEFAULT_SETTINGS = {
// // // // //   compactClearBehavior: "hide",
// // // // //   dragDeleteBehavior: "delete",
// // // // //   launchAtStartup: true,
// // // // //   startMinimized: true,
// // // // //   monitoringEnabled: true,
// // // // //   retentionDays: 30,
// // // // //   compactItemLimit: 20,
// // // // //   shortcut: "Ctrl+Shift+V",
// // // // //   alwaysOnTop: true,
// // // // //   defaultView: "grid",
// // // // //   compactWidth: 380,
// // // // //   compactHeight: 520,
// // // // //   imageStorageLimitMb: 1024,
// // // // //   excludePrivateContent: true,
// // // // //   theme: "dark",
// // // // // };
// // // // // let settings = { ...DEFAULT_SETTINGS };
// // // // // let settingsFilePath = null;

// // // // // function clampNumber(value, fallback, min, max) {
// // // // //   const number = Number(value);
// // // // //   return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
// // // // // }

// // // // // function loadSettings() {
// // // // //   settingsFilePath = path.join(app.getPath("userData"), "settings.json");
// // // // //   try {
// // // // //     if (fs.existsSync(settingsFilePath)) {
// // // // //       const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
// // // // //       settings = {
// // // // //         ...DEFAULT_SETTINGS,
// // // // //         ...saved,
// // // // //         compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
// // // // //         dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
// // // // //         launchAtStartup: saved.launchAtStartup !== false,
// // // // //         startMinimized: saved.startMinimized !== false,
// // // // //         monitoringEnabled: saved.monitoringEnabled !== false,
// // // // //         retentionDays: clampNumber(saved.retentionDays, 30, 1, 3650),
// // // // //         compactItemLimit: clampNumber(saved.compactItemLimit, 20, 1, 100),
// // // // //         shortcut: typeof saved.shortcut === "string" && saved.shortcut.trim() ? saved.shortcut.trim() : DEFAULT_SETTINGS.shortcut,
// // // // //         alwaysOnTop: saved.alwaysOnTop !== false,
// // // // //         defaultView: saved.defaultView === "list" ? "list" : "grid",
// // // // //         compactWidth: clampNumber(saved.compactWidth, 380, 320, 800),
// // // // //         compactHeight: clampNumber(saved.compactHeight, 520, 360, 1000),
// // // // //         imageStorageLimitMb: clampNumber(saved.imageStorageLimitMb, 1024, 100, 102400),
// // // // //         excludePrivateContent: saved.excludePrivateContent !== false,
// // // // //         theme: "dark",
// // // // //       };
// // // // //     }
// // // // //   } catch (error) {
// // // // //     console.error("Unable to load SmartClip settings:", error);
// // // // //   }
// // // // // }

// // // // // function saveSettings() {
// // // // //   try {
// // // // //     fs.mkdirSync(path.dirname(settingsFilePath), { recursive: true });
// // // // //     fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), "utf8");
// // // // //   } catch (error) {
// // // // //     console.error("Unable to save SmartClip settings:", error);
// // // // //     throw error;
// // // // //   }
// // // // // }

// // // // // function getVisibleHistory(forCompact = false) {
// // // // //   if (!clipboardDatabase) return [];
// // // // //   const history = clipboardDatabase.getHistory();
// // // // //   const visible = forCompact
// // // // //     ? history.filter((item) => !compactHiddenIds.has(item.id))
// // // // //     : history;
// // // // //   const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
// // // // //   return limited.map((item) => prepareItem({
// // // // //     ...item,
// // // // //     pinned: Boolean(item.pinned),
// // // // //     time: formatItemTime(item.updated_at),
// // // // //   }));
// // // // // }

// // // // // function formatItemTime(value) {
// // // // //   if (!value) return "Unknown";
// // // // //   const date = new Date(value);
// // // // //   if (Number.isNaN(date.getTime())) return "Unknown";
// // // // //   const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
// // // // //   if (seconds < 60) return "Just now";
// // // // //   if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
// // // // //   if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
// // // // //   return date.toLocaleDateString();
// // // // // }

// // // // // function getImageUrl(item) {
// // // // //   if (item.type !== "image") return undefined;
// // // // //   try {
// // // // //     if (!fs.existsSync(item.content)) return undefined;
// // // // //     const image = fs.readFileSync(item.content);
// // // // //     return `data:image/bmp;base64,${image.toString("base64")}`;
// // // // //   } catch (error) {
// // // // //     console.error("Unable to load image:", error);
// // // // //     return undefined;
// // // // //   }
// // // // // }

// // // // // function prepareItem(item) {
// // // // //   return { ...item, imageUrl: getImageUrl(item) };
// // // // // }

// // // // // function removeImageFile(item) {
// // // // //   if (!item || item.type !== "image" || !item.content) return;
// // // // //   try {
// // // // //     if (fs.existsSync(item.content)) fs.unlinkSync(item.content);
// // // // //   } catch (error) {
// // // // //     console.error("Unable to remove clipboard image:", error);
// // // // //   }
// // // // // }

// // // // // function deleteItemsByIds(ids) {
// // // // //   if (!clipboardDatabase) return false;
// // // // //   const removed = clipboardDatabase.deleteItems(ids);
// // // // //   removed.forEach(removeImageFile);
// // // // //   removed.forEach((item) => compactHiddenIds.delete(item.id));
// // // // //   broadcastHistory();
// // // // //   return true;
// // // // // }

// // // // // function addClipboardItem(data) {
// // // // //   if (!clipboardDatabase) return null;
// // // // //   const item = clipboardDatabase.addItem(data);
// // // // //   if (!item) return null;

// // // // //   // Re-copying an existing item moves it to the top and keeps its pin state.
// // // // //   compactHiddenIds.delete(item.id);
// // // // //   return {
// // // // //     ...item,
// // // // //     pinned: Boolean(item.pinned),
// // // // //     time: formatItemTime(item.updated_at),
// // // // //   };
// // // // // }

// // // // // function broadcastSettings() {
// // // // //   const currentSettings = { ...settings };
// // // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // // //     mainWindow.webContents.send("smartclip:settings-changed", currentSettings);
// // // // //   }
// // // // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // // // //     compactWindow.webContents.send("smartclip:settings-changed", currentSettings);
// // // // //   }
// // // // // }

// // // // // function broadcastHistory() {
// // // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // // //     mainWindow.webContents.send("smartclip:history-changed", getVisibleHistory(false));
// // // // //   }
// // // // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // // // //     compactWindow.webContents.send("smartclip:history-changed", getVisibleHistory(true));
// // // // //   }
// // // // // }

// // // // // function sendClipboardUpdate(item) {
// // // // //   if (!item) return;
// // // // //   const preparedItem = prepareItem(item);
// // // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // // //     mainWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// // // // //   }
// // // // //   if (compactWindow && !compactWindow.isDestroyed() && !compactHiddenIds.has(item.id)) {
// // // // //     compactWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// // // // //   }
// // // // // }


// // // // // function sendNativeMonitoringCommand(enabled, attempt = 0) {
// // // // //   const command = enabled ? "RESUME" : "PAUSE";
// // // // //   const socket = net.createConnection(CONTROL_PIPE_NAME);
// // // // //   let connected = false;

// // // // //   socket.once("connect", () => {
// // // // //     connected = true;
// // // // //     socket.end(command);
// // // // //   });

// // // // //   socket.once("error", (error) => {
// // // // //     if (!connected && attempt < 8) {
// // // // //       setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
// // // // //     } else if (!connected) {
// // // // //       console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
// // // // //     }
// // // // //   });
// // // // // }

// // // // // function startPipeServer() {
// // // // //   pipeServer = net.createServer((socket) => {
// // // // //     let buffer = "";
// // // // //     socket.on("data", (chunk) => {
// // // // //       buffer += chunk.toString("utf8");
// // // // //       const messages = buffer.split("\n");
// // // // //       buffer = messages.pop() || "";
// // // // //       for (const message of messages) {
// // // // //         if (!message.trim()) continue;
// // // // //         try {
// // // // //           const data = JSON.parse(message);
// // // // //           if (!settings.monitoringEnabled) continue;
// // // // //           const item = addClipboardItem(data);
// // // // //           if (item) {
// // // // //             console.log("[SmartClip] Received:", item.category, item.type);
// // // // //             sendClipboardUpdate(item);
// // // // //           }
// // // // //         } catch (error) {
// // // // //           console.error("[SmartClip] Invalid clipboard message:", error.message);
// // // // //         }
// // // // //       }
// // // // //     });
// // // // //     socket.on("error", (error) => console.error("Pipe connection error:", error.message));
// // // // //   });
// // // // //   pipeServer.on("error", (error) => console.error("Named Pipe Server error:", error.message));
// // // // //   pipeServer.listen(PIPE_NAME, () => console.log("[SmartClip] Named Pipe Server Started"));
// // // // // }

// // // // // function loadPage(window, page = "") {
// // // // //   if (isDev) {
// // // // //     const url = page ? `${DEV_URL}/#${page}` : DEV_URL;
// // // // //     window.loadURL(url);
// // // // //   } else {
// // // // //     window.loadFile(path.join(__dirname, "../dist/index.html"), page ? { hash: page } : undefined);
// // // // //   }
// // // // // }

// // // // // function showMainWindow() {
// // // // //   if (!mainWindow || mainWindow.isDestroyed()) {
// // // // //     createMainWindow();
// // // // //     return;
// // // // //   }

// // // // //   if (mainWindow.isMinimized()) {
// // // // //     mainWindow.restore();
// // // // //   }

// // // // //   mainWindow.show();
// // // // //   mainWindow.focus();
// // // // // }

// // // // // function createTray() {
// // // // //   if (tray) return;

// // // // //   // Tray requires an image file; process.execPath is electron.exe, not an icon.
// // // // //   const trayIconPath = path.join(__dirname, "..", "src", "assets", "smartclip-tray.png");
// // // // //   if (!fs.existsSync(trayIconPath)) {
// // // // //     console.error("SmartClip tray icon was not found:", trayIconPath);
// // // // //     return;
// // // // //   }
// // // // //   tray = new Tray(trayIconPath);
// // // // //   tray.setToolTip("SmartClip - Clipboard Manager");

// // // // //   const trayMenu = Menu.buildFromTemplate([
// // // // //     {
// // // // //       label: "Open SmartClip",
// // // // //       click: showMainWindow,
// // // // //     },
// // // // //     { type: "separator" },
// // // // //     {
// // // // //       label: "Exit SmartClip",
// // // // //       click: () => {
// // // // //         isQuitting = true;
// // // // //         app.quit();
// // // // //       },
// // // // //     },
// // // // //   ]);

// // // // //   tray.setContextMenu(trayMenu);

// // // // //   tray.on("click", showMainWindow);
// // // // //   tray.on("double-click", showMainWindow);
// // // // // }

// // // // // function createMainWindow() {
// // // // //   mainWindow = new BrowserWindow({
// // // // //     width: 1200,
// // // // //     height: 800,
// // // // //     minWidth: 800,
// // // // //     minHeight: 600,
// // // // //     title: "SmartClip",
// // // // //     webPreferences: {
// // // // //       preload: path.join(__dirname, "preload.cjs"),
// // // // //       contextIsolation: true,
// // // // //       nodeIntegration: false,
// // // // //     },
// // // // //   });
// // // // //   loadPage(mainWindow);
// // // // //   if (settings.startMinimized) mainWindow.once("ready-to-show", () => mainWindow && mainWindow.hide());

// // // // //   // Closing the Main Window hides it instead of quitting SmartClip.
// // // // //   // Clipboard monitoring and the background process continue running.
// // // // //   mainWindow.on("close", (event) => {
// // // // //     if (!isQuitting) {
// // // // //       event.preventDefault();
// // // // //       mainWindow.hide();
// // // // //     }
// // // // //   });

// // // // //   mainWindow.on("closed", () => {
// // // // //     mainWindow = null;
// // // // //   });
// // // // // }

// // // // // function createCompactWindow() {
// // // // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // // // //     compactWindow.show();
// // // // //     compactWindow.focus();
// // // // //     return;
// // // // //   }
// // // // //   compactHiddenIds = new Set();
// // // // //   const cursor = screen.getCursorScreenPoint();
// // // // //   const display = screen.getDisplayNearestPoint(cursor);
// // // // //   const workArea = display.workArea;
// // // // //   const width = settings.compactWidth;
// // // // //   const height = settings.compactHeight;
// // // // //   const margin = 12;
// // // // //   let x = cursor.x + 12;
// // // // //   let y = cursor.y + 12;
// // // // //   if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
// // // // //   if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
// // // // //   x = Math.max(workArea.x + margin, x);
// // // // //   y = Math.max(workArea.y + margin, y);

// // // // //   compactWindow = new BrowserWindow({
// // // // //     width, height, x, y,
// // // // //     minWidth: 320, maxWidth: 800, minHeight: 360, maxHeight: 1000,
// // // // //     title: "SmartClip Clipboard",
// // // // //     show: false, frame: false, resizable: true,
// // // // //     minimizable: false, maximizable: false,
// // // // //     alwaysOnTop: settings.alwaysOnTop, skipTaskbar: true, autoHideMenuBar: true,
// // // // //     backgroundColor: "#0b1220",
// // // // //     webPreferences: {
// // // // //       preload: path.join(__dirname, "preload.cjs"),
// // // // //       contextIsolation: true,
// // // // //       nodeIntegration: false,
// // // // //     },
// // // // //   });
// // // // //   loadPage(compactWindow, "compact");
// // // // //   compactWindow.once("ready-to-show", () => {
// // // // //     if (compactWindow && !compactWindow.isDestroyed()) {
// // // // //       compactWindow.show();
// // // // //       compactWindow.focus();
// // // // //     }
// // // // //   });
// // // // //   compactWindow.on("closed", () => {
// // // // //     compactWindow = null;
// // // // //     compactHiddenIds.clear();
// // // // //   });
// // // // // }

// // // // // function closeCompactWindow() {
// // // // //   if (compactWindow && !compactWindow.isDestroyed()) compactWindow.close();
// // // // // }

// // // // // function registerShortcuts(accelerator = settings.shortcut) {
// // // // //   globalShortcut.unregisterAll();
// // // // //   const registered = globalShortcut.register(accelerator, createCompactWindow);
// // // // //   if (!registered) throw new Error(`Shortcut ${accelerator} is unavailable. Choose another shortcut.`);
// // // // //   return true;
// // // // // }

// // // // // ipcMain.handle("smartclip:minimize-main", () => {
// // // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // // //     mainWindow.minimize();
// // // // //   }
// // // // //   return true;
// // // // // });

// // // // // ipcMain.handle("smartclip:toggle-main-maximize", () => {
// // // // //   if (!mainWindow || mainWindow.isDestroyed()) return false;

// // // // //   if (mainWindow.isMaximized()) {
// // // // //     mainWindow.unmaximize();
// // // // //   } else {
// // // // //     mainWindow.maximize();
// // // // //   }

// // // // //   return mainWindow.isMaximized();
// // // // // });

// // // // // ipcMain.handle("smartclip:close-main", () => {
// // // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // // //     mainWindow.hide();
// // // // //   }
// // // // //   return true;
// // // // // });

// // // // // ipcMain.handle("smartclip:get-history", (event) => {
// // // // //   return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
// // // // // });

// // // // // ipcMain.handle("smartclip:delete-item", (_event, id) => {
// // // // //   const itemId = Number(id);
// // // // //   return deleteItemsByIds([itemId]);
// // // // // });

// // // // // ipcMain.handle("smartclip:toggle-pin", (_event, id) => {
// // // // //   if (!clipboardDatabase) return null;
// // // // //   const item = clipboardDatabase.togglePin(Number(id));
// // // // //   if (!item) return null;
// // // // //   broadcastHistory();
// // // // //   return { ...item, pinned: Boolean(item.pinned), time: formatItemTime(item.updated_at) };
// // // // // });

// // // // // ipcMain.handle("smartclip:clear-history", () => {
// // // // //   if (!clipboardDatabase) return false;
// // // // //   const removed = clipboardDatabase.clearHistory();
// // // // //   removed.forEach(removeImageFile);
// // // // //   compactHiddenIds.clear();
// // // // //   broadcastHistory();
// // // // //   return true;
// // // // // });

// // // // // ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
// // // // //   const itemId = Number(id);
// // // // //   if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
// // // // //   if (clipboardDatabase && clipboardDatabase.getItem(itemId)) compactHiddenIds.add(itemId);
// // // // //   broadcastHistory();
// // // // //   return true;
// // // // // });

// // // // // ipcMain.handle("smartclip:clear-compact-view", () => {
// // // // //   if (settings.compactClearBehavior === "delete") {
// // // // //     return deleteItemsByIds(clipboardDatabase ? clipboardDatabase.getHistory().map((item) => item.id) : []);
// // // // //   }
// // // // //   if (clipboardDatabase) clipboardDatabase.getHistory().forEach((item) => compactHiddenIds.add(item.id));
// // // // //   broadcastHistory();
// // // // //   return true;
// // // // // });

// // // // // ipcMain.handle("smartclip:get-settings", () => ({ ...settings }));
// // // // // ipcMain.handle("smartclip:update-settings", (_event, nextSettings) => {
// // // // //   if (!nextSettings || typeof nextSettings !== "object") throw new Error("Invalid settings");
// // // // //   const previous = { ...settings };
// // // // //   const candidate = {
// // // // //     ...settings,
// // // // //     compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
// // // // //     dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
// // // // //     launchAtStartup: nextSettings.launchAtStartup !== false,
// // // // //     startMinimized: nextSettings.startMinimized !== false,
// // // // //     monitoringEnabled: nextSettings.monitoringEnabled !== false,
// // // // //     retentionDays: clampNumber(nextSettings.retentionDays, settings.retentionDays, 1, 3650),
// // // // //     compactItemLimit: clampNumber(nextSettings.compactItemLimit, settings.compactItemLimit, 1, 100),
// // // // //     shortcut: typeof nextSettings.shortcut === "string" ? nextSettings.shortcut.trim() : settings.shortcut,
// // // // //     alwaysOnTop: nextSettings.alwaysOnTop !== false,
// // // // //     defaultView: nextSettings.defaultView === "list" ? "list" : "grid",
// // // // //     compactWidth: clampNumber(nextSettings.compactWidth, settings.compactWidth, 320, 800),
// // // // //     compactHeight: clampNumber(nextSettings.compactHeight, settings.compactHeight, 360, 1000),
// // // // //     imageStorageLimitMb: clampNumber(nextSettings.imageStorageLimitMb, settings.imageStorageLimitMb, 100, 102400),
// // // // //     excludePrivateContent: nextSettings.excludePrivateContent !== false,
// // // // //     theme: "dark",
// // // // //   };
// // // // //   try {
// // // // //     if (candidate.shortcut !== previous.shortcut) registerShortcuts(candidate.shortcut);
// // // // //     if (candidate.launchAtStartup !== previous.launchAtStartup) {
// // // // //       app.setLoginItemSettings({ openAtLogin: candidate.launchAtStartup });
// // // // //     }
// // // // //     if (compactWindow && !compactWindow.isDestroyed()) {
// // // // //       compactWindow.setAlwaysOnTop(candidate.alwaysOnTop);
// // // // //       compactWindow.setSize(candidate.compactWidth, candidate.compactHeight);
// // // // //     }
// // // // //     settings = candidate;
// // // // //     saveSettings();
// // // // //     if (candidate.monitoringEnabled !== previous.monitoringEnabled) {
// // // // //       sendNativeMonitoringCommand(candidate.monitoringEnabled);
// // // // //     }
// // // // //     broadcastSettings();
// // // // //     return { ...settings };
// // // // //   } catch (error) {
// // // // //     settings = previous;
// // // // //     try { registerShortcuts(previous.shortcut); } catch {}
// // // // //     throw error;
// // // // //   }
// // // // // });

// // // // // ipcMain.handle("smartclip:select-item", (_event, content) => {
// // // // //   if (typeof content !== "string") throw new Error("Invalid clipboard content");
// // // // //   clipboard.writeText(content);
// // // // //   closeCompactWindow();
// // // // //   return true;
// // // // // });

// // // // // // Copy the actual saved image into the Windows clipboard (not its file path).
// // // // // ipcMain.handle("smartclip:copy-image", (_event, id) => {
// // // // //   const itemId = Number(id);
// // // // //   if (!Number.isInteger(itemId)) {
// // // // //     throw new Error("Invalid image item ID");
// // // // //   }

// // // // //   const item = clipboardDatabase ? clipboardDatabase.getItem(itemId) : null;

// // // // //   if (!item || item.type !== "image" || !item.content) {
// // // // //     throw new Error("Image clipboard item was not found");
// // // // //   }

// // // // //   if (!fs.existsSync(item.content)) {
// // // // //     throw new Error("The saved image file is no longer available");
// // // // //   }

// // // // //   const image = nativeImage.createFromPath(item.content);
// // // // //   if (image.isEmpty()) {
// // // // //     throw new Error("Electron could not read the saved image");
// // // // //   }

// // // // //   clipboard.writeImage(image);
// // // // //   return true;
// // // // // });

// // // // // ipcMain.on("smartclip:close-compact", closeCompactWindow);

// // // // // app.whenReady().then(() => {
// // // // //   loadSettings();
// // // // //   dataDirectory = path.join(app.getPath("appData"), "SmartClip");
// // // // //   fs.mkdirSync(path.join(dataDirectory, "images"), { recursive: true });
// // // // //   clipboardDatabase = new SmartClipDatabase(path.join(dataDirectory, "clipboard.db"));
// // // // //   console.log("[SmartClip] SQLite database ready:", path.join(dataDirectory, "clipboard.db"));
// // // // //   try { app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup }); } catch (error) { console.error("Unable to configure Windows startup:", error); }
// // // // //   startPipeServer();
// // // // //   // Apply the saved ON/OFF state to the native Windows clipboard listener.
// // // // //   sendNativeMonitoringCommand(settings.monitoringEnabled);
// // // // //   createMainWindow();
// // // // //   createTray();
// // // // //   registerShortcuts();

// // // // //   app.on("activate", showMainWindow);
// // // // // });

// // // // // app.on("before-quit", () => {
// // // // //   isQuitting = true;
// // // // // });

// // // // // app.on("will-quit", () => {
// // // // //   globalShortcut.unregisterAll();
// // // // //   if (clipboardDatabase) {
// // // // //     clipboardDatabase.close();
// // // // //     clipboardDatabase = null;
// // // // //   }
// // // // //   if (pipeServer) {
// // // // //     pipeServer.close();
// // // // //     pipeServer = null;
// // // // //   }
// // // // // });

// // // // // // Do not quit when all windows are closed. The app stays alive in the tray
// // // // // // so the C++ clipboard monitor and named-pipe server keep running.
// // // // // app.on("window-all-closed", () => {});


// // // // const {
// // // //   app,
// // // //   BrowserWindow,
// // // //   Menu,
// // // //   Tray,
// // // //   globalShortcut,
// // // //   screen,
// // // //   clipboard,
// // // //   nativeImage,
// // // //   ipcMain,
// // // // } = require("electron");

// // // // const path = require("path");
// // // // const fs = require("fs");
// // // // const net = require("net");
// // // // const SmartClipDatabase = require("./database.cjs");
// // // // const { scanHistory } = require("./fileTracker.cjs");

// // // // // Prevent SmartClip-originated clipboard writes from being re-captured as new history.
// // // // const selfClipboardWrites = new Map();

// // // // let mainWindow = null;
// // // // let compactWindow = null;
// // // // let pipeServer = null;
// // // // let tray = null;
// // // // let isQuitting = false;

// // // // const isDev = !app.isPackaged;
// // // // const DEV_URL = "http://127.0.0.1:5173";
// // // // const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
// // // // const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";

// // // // let clipboardDatabase = null;
// // // // let dataDirectory = null;
// // // // let compactHiddenIds = new Set();
// // // // const DEFAULT_SETTINGS = {
// // // //   compactClearBehavior: "hide",
// // // //   dragDeleteBehavior: "delete",
// // // //   launchAtStartup: true,
// // // //   startMinimized: true,
// // // //   monitoringEnabled: true,
// // // //   retentionDays: 30,
// // // //   compactItemLimit: 20,
// // // //   shortcut: "Ctrl+Shift+V",
// // // //   alwaysOnTop: true,
// // // //   defaultView: "grid",
// // // //   compactWidth: 380,
// // // //   compactHeight: 520,
// // // //   imageStorageLimitMb: 1024,
// // // //   excludePrivateContent: true,
// // // //   theme: "dark",
// // // // };
// // // // let settings = { ...DEFAULT_SETTINGS };
// // // // let settingsFilePath = null;

// // // // function clampNumber(value, fallback, min, max) {
// // // //   const number = Number(value);
// // // //   return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
// // // // }

// // // // function loadSettings() {
// // // //   settingsFilePath = path.join(app.getPath("userData"), "settings.json");
// // // //   try {
// // // //     if (fs.existsSync(settingsFilePath)) {
// // // //       const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
// // // //       settings = {
// // // //         ...DEFAULT_SETTINGS,
// // // //         ...saved,
// // // //         compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
// // // //         dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
// // // //         launchAtStartup: saved.launchAtStartup !== false,
// // // //         startMinimized: saved.startMinimized !== false,
// // // //         monitoringEnabled: saved.monitoringEnabled !== false,
// // // //         retentionDays: clampNumber(saved.retentionDays, 30, 1, 3650),
// // // //         compactItemLimit: clampNumber(saved.compactItemLimit, 20, 1, 100),
// // // //         shortcut: typeof saved.shortcut === "string" && saved.shortcut.trim() ? saved.shortcut.trim() : DEFAULT_SETTINGS.shortcut,
// // // //         alwaysOnTop: saved.alwaysOnTop !== false,
// // // //         defaultView: saved.defaultView === "list" ? "list" : "grid",
// // // //         compactWidth: clampNumber(saved.compactWidth, 380, 320, 800),
// // // //         compactHeight: clampNumber(saved.compactHeight, 520, 360, 1000),
// // // //         imageStorageLimitMb: clampNumber(saved.imageStorageLimitMb, 1024, 100, 102400),
// // // //         excludePrivateContent: saved.excludePrivateContent !== false,
// // // //         theme: "dark",
// // // //       };
// // // //     }
// // // //   } catch (error) {
// // // //     console.error("Unable to load SmartClip settings:", error);
// // // //   }
// // // // }

// // // // function saveSettings() {
// // // //   try {
// // // //     fs.mkdirSync(path.dirname(settingsFilePath), { recursive: true });
// // // //     fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), "utf8");
// // // //   } catch (error) {
// // // //     console.error("Unable to save SmartClip settings:", error);
// // // //     throw error;
// // // //   }
// // // // }

// // // // function getVisibleHistory(forCompact = false) {
// // // //   if (!clipboardDatabase) return [];
// // // //   const history = clipboardDatabase.getHistory();
// // // //   const visible = forCompact
// // // //     ? history.filter((item) => !compactHiddenIds.has(item.id))
// // // //     : history;
// // // //   const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
// // // //   return limited.map((item) => prepareItem({
// // // //     ...item,
// // // //     pinned: Boolean(item.pinned),
// // // //     time: formatItemTime(item.updated_at),
// // // //   }));
// // // // }

// // // // function formatItemTime(value) {
// // // //   if (!value) return "Unknown";
// // // //   const date = new Date(value);
// // // //   if (Number.isNaN(date.getTime())) return "Unknown";
// // // //   const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
// // // //   if (seconds < 60) return "Just now";
// // // //   if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
// // // //   if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
// // // //   return date.toLocaleDateString();
// // // // }

// // // // function getImageUrl(item) {
// // // //   // Clipboard images are metadata-only in this build. No image file is stored.
// // // //   return undefined;
// // // // }

// // // // function prepareItem(item) {
// // // //   let filePaths = [];
// // // //   if (item.type === "files") {
// // // //     try { filePaths = JSON.parse(item.content); } catch {}
// // // //   }
// // // //   return {
// // // //     ...item,
// // // //     pinned: Boolean(item.pinned),
// // // //     filePaths,
// // // //     fileStatus: item.file_status || "available",
// // // //     imageUrl: getImageUrl(item)
// // // //   };
// // // // }

// // // // function removeImageFile(_item) {
// // // //   // Kept as a no-op for compatibility with existing delete handlers.
// // // // }

// // // // function deleteItemsByIds(ids) {
// // // //   if (!clipboardDatabase) return false;
// // // //   const removed = clipboardDatabase.deleteItems(ids);
// // // //   removed.forEach(removeImageFile);
// // // //   removed.forEach((item) => compactHiddenIds.delete(item.id));
// // // //   broadcastHistory();
// // // //   return true;
// // // // }

// // // // function addClipboardItem(data) {
// // // //   if (!clipboardDatabase) return null;
// // // //   const item = clipboardDatabase.addItem(data);
// // // //   if (!item) return null;

// // // //   // Re-copying an existing item moves it to the top and keeps its pin state.
// // // //   compactHiddenIds.delete(item.id);
// // // //   return {
// // // //     ...item,
// // // //     pinned: Boolean(item.pinned),
// // // //     time: formatItemTime(item.updated_at),
// // // //   };
// // // // }

// // // // function broadcastSettings() {
// // // //   const currentSettings = { ...settings };
// // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // //     mainWindow.webContents.send("smartclip:settings-changed", currentSettings);
// // // //   }
// // // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // // //     compactWindow.webContents.send("smartclip:settings-changed", currentSettings);
// // // //   }
// // // // }

// // // // function broadcastHistory() {
// // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // //     mainWindow.webContents.send("smartclip:history-changed", getVisibleHistory(false));
// // // //   }
// // // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // // //     compactWindow.webContents.send("smartclip:history-changed", getVisibleHistory(true));
// // // //   }
// // // // }

// // // // function sendClipboardUpdate(item) {
// // // //   if (!item) return;
// // // //   const preparedItem = prepareItem(item);
// // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // //     mainWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// // // //   }
// // // //   if (compactWindow && !compactWindow.isDestroyed() && !compactHiddenIds.has(item.id)) {
// // // //     compactWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// // // //   }
// // // // }


// // // // function sendNativeMonitoringCommand(enabled, attempt = 0) {
// // // //   const command = enabled ? "RESUME" : "PAUSE";
// // // //   const socket = net.createConnection(CONTROL_PIPE_NAME);
// // // //   let connected = false;

// // // //   socket.once("connect", () => {
// // // //     connected = true;
// // // //     socket.end(command);
// // // //   });

// // // //   socket.once("error", (error) => {
// // // //     if (!connected && attempt < 8) {
// // // //       setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
// // // //     } else if (!connected) {
// // // //       console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
// // // //     }
// // // //   });
// // // // }

// // // // function startPipeServer() {
// // // //   pipeServer = net.createServer((socket) => {
// // // //     let buffer = "";
// // // //     socket.on("data", (chunk) => {
// // // //       buffer += chunk.toString("utf8");
// // // //       const messages = buffer.split("\n");
// // // //       buffer = messages.pop() || "";
// // // //       for (const message of messages) {
// // // //         if (!message.trim()) continue;
// // // //         try {
// // // //           const data = JSON.parse(message);
// // // //           if (!settings.monitoringEnabled) continue;
// // // //           const fingerprint = data.type === "files"
// // // //             ? JSON.stringify(data.files || [])
// // // //             : `${data.type || "text"}:${data.content || ""}`;
// // // //           const expires = selfClipboardWrites.get(fingerprint);
// // // //           if (expires && expires > Date.now()) {
// // // //             selfClipboardWrites.delete(fingerprint);
// // // //             console.log("[SmartClip] Ignored SmartClip-originated clipboard update.");
// // // //             continue;
// // // //           }
// // // //           const item = addClipboardItem(data);
// // // //           if (item) {
// // // //             console.log("[SmartClip] Received:", item.category, item.type);
// // // //             sendClipboardUpdate(item);
// // // //           }
// // // //         } catch (error) {
// // // //           console.error("[SmartClip] Invalid clipboard message:", error.message);
// // // //         }
// // // //       }
// // // //     });
// // // //     socket.on("error", (error) => console.error("Pipe connection error:", error.message));
// // // //   });
// // // //   pipeServer.on("error", (error) => console.error("Named Pipe Server error:", error.message));
// // // //   pipeServer.listen(PIPE_NAME, () => console.log("[SmartClip] Named Pipe Server Started"));
// // // // }

// // // // function loadPage(window, page = "") {
// // // //   if (isDev) {
// // // //     const url = page ? `${DEV_URL}/#${page}` : DEV_URL;
// // // //     window.loadURL(url);
// // // //   } else {
// // // //     window.loadFile(path.join(__dirname, "../dist/index.html"), page ? { hash: page } : undefined);
// // // //   }
// // // // }

// // // // function showMainWindow() {
// // // //   if (!mainWindow || mainWindow.isDestroyed()) {
// // // //     createMainWindow();
// // // //     return;
// // // //   }

// // // //   if (mainWindow.isMinimized()) {
// // // //     mainWindow.restore();
// // // //   }

// // // //   mainWindow.show();
// // // //   mainWindow.focus();
// // // // }

// // // // function createTray() {
// // // //   if (tray) return;

// // // //   // Tray requires an image file; process.execPath is electron.exe, not an icon.
// // // //   const trayIconPath = path.join(__dirname, "..", "src", "assets", "smartclip-tray.png");
// // // //   if (!fs.existsSync(trayIconPath)) {
// // // //     console.error("SmartClip tray icon was not found:", trayIconPath);
// // // //     return;
// // // //   }
// // // //   tray = new Tray(trayIconPath);
// // // //   tray.setToolTip("SmartClip - Clipboard Manager");

// // // //   const trayMenu = Menu.buildFromTemplate([
// // // //     {
// // // //       label: "Open SmartClip",
// // // //       click: showMainWindow,
// // // //     },
// // // //     { type: "separator" },
// // // //     {
// // // //       label: "Exit SmartClip",
// // // //       click: () => {
// // // //         isQuitting = true;
// // // //         app.quit();
// // // //       },
// // // //     },
// // // //   ]);

// // // //   tray.setContextMenu(trayMenu);

// // // //   tray.on("click", showMainWindow);
// // // //   tray.on("double-click", showMainWindow);
// // // // }

// // // // function createMainWindow() {
// // // //   mainWindow = new BrowserWindow({
// // // //     width: 1200,
// // // //     height: 800,
// // // //     minWidth: 800,
// // // //     minHeight: 600,
// // // //     title: "SmartClip",
// // // //     webPreferences: {
// // // //       preload: path.join(__dirname, "preload.cjs"),
// // // //       contextIsolation: true,
// // // //       nodeIntegration: false,
// // // //     },
// // // //   });
// // // //   loadPage(mainWindow);
// // // //   if (settings.startMinimized) mainWindow.once("ready-to-show", () => mainWindow && mainWindow.hide());

// // // //   // Closing the Main Window hides it instead of quitting SmartClip.
// // // //   // Clipboard monitoring and the background process continue running.
// // // //   mainWindow.on("close", (event) => {
// // // //     if (!isQuitting) {
// // // //       event.preventDefault();
// // // //       mainWindow.hide();
// // // //     }
// // // //   });

// // // //   mainWindow.on("closed", () => {
// // // //     mainWindow = null;
// // // //   });
// // // // }

// // // // function createCompactWindow() {
// // // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // // //     compactWindow.show();
// // // //     compactWindow.focus();
// // // //     return;
// // // //   }
// // // //   compactHiddenIds = new Set();
// // // //   const cursor = screen.getCursorScreenPoint();
// // // //   const display = screen.getDisplayNearestPoint(cursor);
// // // //   const workArea = display.workArea;
// // // //   const width = settings.compactWidth;
// // // //   const height = settings.compactHeight;
// // // //   const margin = 12;
// // // //   let x = cursor.x + 12;
// // // //   let y = cursor.y + 12;
// // // //   if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
// // // //   if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
// // // //   x = Math.max(workArea.x + margin, x);
// // // //   y = Math.max(workArea.y + margin, y);

// // // //   compactWindow = new BrowserWindow({
// // // //     width, height, x, y,
// // // //     minWidth: 320, maxWidth: 800, minHeight: 360, maxHeight: 1000,
// // // //     title: "SmartClip Clipboard",
// // // //     show: false, frame: false, resizable: true,
// // // //     minimizable: false, maximizable: false,
// // // //     alwaysOnTop: settings.alwaysOnTop, skipTaskbar: true, autoHideMenuBar: true,
// // // //     backgroundColor: "#0b1220",
// // // //     webPreferences: {
// // // //       preload: path.join(__dirname, "preload.cjs"),
// // // //       contextIsolation: true,
// // // //       nodeIntegration: false,
// // // //     },
// // // //   });
// // // //   loadPage(compactWindow, "compact");
// // // //   compactWindow.once("ready-to-show", () => {
// // // //     if (compactWindow && !compactWindow.isDestroyed()) {
// // // //       compactWindow.show();
// // // //       compactWindow.focus();
// // // //     }
// // // //   });
// // // //   compactWindow.on("closed", () => {
// // // //     compactWindow = null;
// // // //     compactHiddenIds.clear();
// // // //   });
// // // // }

// // // // function closeCompactWindow() {
// // // //   if (compactWindow && !compactWindow.isDestroyed()) compactWindow.close();
// // // // }

// // // // function registerShortcuts(accelerator = settings.shortcut) {
// // // //   globalShortcut.unregisterAll();
// // // //   const registered = globalShortcut.register(accelerator, createCompactWindow);
// // // //   if (!registered) throw new Error(`Shortcut ${accelerator} is unavailable. Choose another shortcut.`);
// // // //   return true;
// // // // }

// // // // ipcMain.handle("smartclip:minimize-main", () => {
// // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // //     mainWindow.minimize();
// // // //   }
// // // //   return true;
// // // // });

// // // // ipcMain.handle("smartclip:toggle-main-maximize", () => {
// // // //   if (!mainWindow || mainWindow.isDestroyed()) return false;

// // // //   if (mainWindow.isMaximized()) {
// // // //     mainWindow.unmaximize();
// // // //   } else {
// // // //     mainWindow.maximize();
// // // //   }

// // // //   return mainWindow.isMaximized();
// // // // });

// // // // ipcMain.handle("smartclip:close-main", () => {
// // // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // // //     mainWindow.hide();
// // // //   }
// // // //   return true;
// // // // });

// // // // ipcMain.handle("smartclip:rescan-files", async () => {
// // // //   if (!clipboardDatabase) return [];
// // // //   await scanHistory(clipboardDatabase);
// // // //   broadcastHistory();
// // // //   return getVisibleHistory(false);
// // // // });

// // // // ipcMain.handle("smartclip:get-history", (event) => {
// // // //   return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
// // // // });

// // // // ipcMain.handle("smartclip:delete-item", (_event, id) => {
// // // //   const itemId = Number(id);
// // // //   return deleteItemsByIds([itemId]);
// // // // });

// // // // ipcMain.handle("smartclip:toggle-pin", (_event, id) => {
// // // //   if (!clipboardDatabase) return null;
// // // //   const item = clipboardDatabase.togglePin(Number(id));
// // // //   if (!item) return null;
// // // //   broadcastHistory();
// // // //   return { ...item, pinned: Boolean(item.pinned), time: formatItemTime(item.updated_at) };
// // // // });

// // // // ipcMain.handle("smartclip:clear-history", () => {
// // // //   if (!clipboardDatabase) return false;
// // // //   const removed = clipboardDatabase.clearHistory();
// // // //   removed.forEach(removeImageFile);
// // // //   compactHiddenIds.clear();
// // // //   broadcastHistory();
// // // //   return true;
// // // // });

// // // // ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
// // // //   const itemId = Number(id);
// // // //   if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
// // // //   if (clipboardDatabase && clipboardDatabase.getItem(itemId)) compactHiddenIds.add(itemId);
// // // //   broadcastHistory();
// // // //   return true;
// // // // });

// // // // ipcMain.handle("smartclip:clear-compact-view", () => {
// // // //   if (settings.compactClearBehavior === "delete") {
// // // //     return deleteItemsByIds(clipboardDatabase ? clipboardDatabase.getHistory().map((item) => item.id) : []);
// // // //   }
// // // //   if (clipboardDatabase) clipboardDatabase.getHistory().forEach((item) => compactHiddenIds.add(item.id));
// // // //   broadcastHistory();
// // // //   return true;
// // // // });

// // // // ipcMain.handle("smartclip:get-settings", () => ({ ...settings }));
// // // // ipcMain.handle("smartclip:update-settings", (_event, nextSettings) => {
// // // //   if (!nextSettings || typeof nextSettings !== "object") throw new Error("Invalid settings");
// // // //   const previous = { ...settings };
// // // //   const candidate = {
// // // //     ...settings,
// // // //     compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
// // // //     dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
// // // //     launchAtStartup: nextSettings.launchAtStartup !== false,
// // // //     startMinimized: nextSettings.startMinimized !== false,
// // // //     monitoringEnabled: nextSettings.monitoringEnabled !== false,
// // // //     retentionDays: clampNumber(nextSettings.retentionDays, settings.retentionDays, 1, 3650),
// // // //     compactItemLimit: clampNumber(nextSettings.compactItemLimit, settings.compactItemLimit, 1, 100),
// // // //     shortcut: typeof nextSettings.shortcut === "string" ? nextSettings.shortcut.trim() : settings.shortcut,
// // // //     alwaysOnTop: nextSettings.alwaysOnTop !== false,
// // // //     defaultView: nextSettings.defaultView === "list" ? "list" : "grid",
// // // //     compactWidth: clampNumber(nextSettings.compactWidth, settings.compactWidth, 320, 800),
// // // //     compactHeight: clampNumber(nextSettings.compactHeight, settings.compactHeight, 360, 1000),
// // // //     imageStorageLimitMb: clampNumber(nextSettings.imageStorageLimitMb, settings.imageStorageLimitMb, 100, 102400),
// // // //     excludePrivateContent: nextSettings.excludePrivateContent !== false,
// // // //     theme: "dark",
// // // //   };
// // // //   try {
// // // //     if (candidate.shortcut !== previous.shortcut) registerShortcuts(candidate.shortcut);
// // // //     if (candidate.launchAtStartup !== previous.launchAtStartup) {
// // // //       app.setLoginItemSettings({ openAtLogin: candidate.launchAtStartup });
// // // //     }
// // // //     if (compactWindow && !compactWindow.isDestroyed()) {
// // // //       compactWindow.setAlwaysOnTop(candidate.alwaysOnTop);
// // // //       compactWindow.setSize(candidate.compactWidth, candidate.compactHeight);
// // // //     }
// // // //     settings = candidate;
// // // //     saveSettings();
// // // //     if (candidate.monitoringEnabled !== previous.monitoringEnabled) {
// // // //       sendNativeMonitoringCommand(candidate.monitoringEnabled);
// // // //     }
// // // //     broadcastSettings();
// // // //     return { ...settings };
// // // //   } catch (error) {
// // // //     settings = previous;
// // // //     try { registerShortcuts(previous.shortcut); } catch {}
// // // //     throw error;
// // // //   }
// // // // });

// // // // ipcMain.handle("smartclip:select-item", (_event, content) => {
// // // //   if (typeof content !== "string") throw new Error("Invalid clipboard content");
// // // //   selfClipboardWrites.set(`text:${content}`, Date.now() + 2500);
// // // //   clipboard.writeText(content);
// // // //   closeCompactWindow();
// // // //   return true;
// // // // });

// // // // // Clipboard-originated images are metadata-only. They cannot be restored/copied
// // // // // because SmartClip intentionally does not retain the image bytes or a source file.
// // // // ipcMain.handle("smartclip:copy-image", (_event, id) => {
// // // //   const item = clipboardDatabase ? clipboardDatabase.getItem(Number(id)) : null;
// // // //   if (!item || item.type !== "image") {
// // // //     throw new Error("Image history item was not found");
// // // //   }
// // // //   throw new Error("This image was saved as metadata only. The original image data is not stored, so it cannot be copied again from SmartClip.");
// // // // });

// // // // ipcMain.on("smartclip:close-compact", closeCompactWindow);

// // // // app.whenReady().then(() => {
// // // //   loadSettings();
// // // //   dataDirectory = path.join(app.getPath("appData"), "SmartClip");
// // // //   clipboardDatabase = new SmartClipDatabase(path.join(dataDirectory, "clipboard.db"));
// // // //   console.log("[SmartClip] SQLite database ready:", path.join(dataDirectory, "clipboard.db"));
// // // //   // Re-check paths periodically in the background. This does not copy file bytes.
// // // //   const fileScanTimer = setInterval(async () => {
// // // //     if (!clipboardDatabase) return;
// // // //     try {
// // // //       await scanHistory(clipboardDatabase);
// // // //       broadcastHistory();
// // // //     } catch (error) {
// // // //       console.warn("[SmartClip] Background file scan failed:", error.message);
// // // //     }
// // // //   }, 60000);
// // // //   fileScanTimer.unref();
// // // //   try { app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup }); } catch (error) { console.error("Unable to configure Windows startup:", error); }
// // // //   startPipeServer();
// // // //   // Apply the saved ON/OFF state to the native Windows clipboard listener.
// // // //   sendNativeMonitoringCommand(settings.monitoringEnabled);
// // // //   createMainWindow();
// // // //   createTray();
// // // //   registerShortcuts();

// // // //   app.on("activate", showMainWindow);
// // // // });

// // // // app.on("before-quit", () => {
// // // //   isQuitting = true;
// // // // });

// // // // app.on("will-quit", () => {
// // // //   globalShortcut.unregisterAll();
// // // //   if (clipboardDatabase) {
// // // //     clipboardDatabase.close();
// // // //     clipboardDatabase = null;
// // // //   }
// // // //   if (pipeServer) {
// // // //     pipeServer.close();
// // // //     pipeServer = null;
// // // //   }
// // // // });

// // // // // Do not quit when all windows are closed. The app stays alive in the tray
// // // // // so the C++ clipboard monitor and named-pipe server keep running.
// // // // app.on("window-all-closed", () => {});



// // // const {
// // //   app,
// // //   BrowserWindow,
// // //   Menu,
// // //   Tray,
// // //   globalShortcut,
// // //   screen,
// // //   clipboard,
// // //   nativeImage,
// // //   ipcMain,
// // // } = require("electron");

// // // const path = require("path");
// // // const fs = require("fs");
// // // const net = require("net");
// // // const SmartClipDatabase = require("./database.cjs");
// // // const { scanHistory } = require("./fileTracker.cjs");

// // // // Prevent SmartClip-originated clipboard writes from being re-captured as new history.
// // // const selfClipboardWrites = new Map();

// // // let mainWindow = null;
// // // let compactWindow = null;
// // // let pipeServer = null;
// // // let tray = null;
// // // let isQuitting = false;

// // // const isDev = !app.isPackaged;
// // // const DEV_URL = "http://127.0.0.1:5173";
// // // const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
// // // const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";
// // // const PASTE_PIPE_NAME = "\\\\.\\pipe\\SmartClipPastePipe";

// // // let clipboardDatabase = null;
// // // let dataDirectory = null;
// // // let compactHiddenIds = new Set();
// // // const DEFAULT_SETTINGS = {
// // //   compactClearBehavior: "hide",
// // //   dragDeleteBehavior: "delete",
// // //   launchAtStartup: true,
// // //   startMinimized: true,
// // //   monitoringEnabled: true,
// // //   retentionDays: 30,
// // //   compactItemLimit: 20,
// // //   shortcut: "Ctrl+Shift+V",
// // //   alwaysOnTop: true,
// // //   defaultView: "grid",
// // //   compactWidth: 380,
// // //   compactHeight: 520,
// // //   imageStorageLimitMb: 1024,
// // //   excludePrivateContent: true,
// // //   theme: "dark",
// // // };
// // // let settings = { ...DEFAULT_SETTINGS };
// // // let settingsFilePath = null;

// // // function clampNumber(value, fallback, min, max) {
// // //   const number = Number(value);
// // //   return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
// // // }

// // // function loadSettings() {
// // //   settingsFilePath = path.join(app.getPath("userData"), "settings.json");
// // //   try {
// // //     if (fs.existsSync(settingsFilePath)) {
// // //       const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
// // //       settings = {
// // //         ...DEFAULT_SETTINGS,
// // //         ...saved,
// // //         compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
// // //         dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
// // //         launchAtStartup: saved.launchAtStartup !== false,
// // //         startMinimized: saved.startMinimized !== false,
// // //         monitoringEnabled: saved.monitoringEnabled !== false,
// // //         retentionDays: clampNumber(saved.retentionDays, 30, 1, 3650),
// // //         compactItemLimit: clampNumber(saved.compactItemLimit, 20, 1, 100),
// // //         shortcut: typeof saved.shortcut === "string" && saved.shortcut.trim() ? saved.shortcut.trim() : DEFAULT_SETTINGS.shortcut,
// // //         alwaysOnTop: saved.alwaysOnTop !== false,
// // //         defaultView: saved.defaultView === "list" ? "list" : "grid",
// // //         compactWidth: clampNumber(saved.compactWidth, 380, 320, 800),
// // //         compactHeight: clampNumber(saved.compactHeight, 520, 360, 1000),
// // //         imageStorageLimitMb: clampNumber(saved.imageStorageLimitMb, 1024, 100, 102400),
// // //         excludePrivateContent: saved.excludePrivateContent !== false,
// // //         theme: "dark",
// // //       };
// // //     }
// // //   } catch (error) {
// // //     console.error("Unable to load SmartClip settings:", error);
// // //   }
// // // }

// // // function saveSettings() {
// // //   try {
// // //     fs.mkdirSync(path.dirname(settingsFilePath), { recursive: true });
// // //     fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), "utf8");
// // //   } catch (error) {
// // //     console.error("Unable to save SmartClip settings:", error);
// // //     throw error;
// // //   }
// // // }

// // // function getVisibleHistory(forCompact = false) {
// // //   if (!clipboardDatabase) return [];
// // //   const history = clipboardDatabase.getHistory();
// // //   const visible = forCompact
// // //     ? history.filter((item) => !compactHiddenIds.has(item.id))
// // //     : history;
// // //   const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
// // //   return limited.map((item) => prepareItem({
// // //     ...item,
// // //     pinned: Boolean(item.pinned),
// // //     time: formatItemTime(item.updated_at),
// // //   }));
// // // }

// // // function formatItemTime(value) {
// // //   if (!value) return "Unknown";
// // //   const date = new Date(value);
// // //   if (Number.isNaN(date.getTime())) return "Unknown";
// // //   const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
// // //   if (seconds < 60) return "Just now";
// // //   if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
// // //   if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
// // //   return date.toLocaleDateString();
// // // }

// // // function getImageUrl(item) {
// // //   // Clipboard images are metadata-only in this build. No image file is stored.
// // //   return undefined;
// // // }

// // // function prepareItem(item) {
// // //   let filePaths = [];
// // //   if (item.type === "files") {
// // //     try { filePaths = JSON.parse(item.content); } catch {}
// // //   }
// // //   return {
// // //     ...item,
// // //     pinned: Boolean(item.pinned),
// // //     filePaths,
// // //     fileStatus: item.file_status || "available",
// // //     imageUrl: getImageUrl(item)
// // //   };
// // // }

// // // function removeImageFile(_item) {
// // //   // Kept as a no-op for compatibility with existing delete handlers.
// // // }

// // // function deleteItemsByIds(ids) {
// // //   if (!clipboardDatabase) return false;
// // //   const removed = clipboardDatabase.deleteItems(ids);
// // //   removed.forEach(removeImageFile);
// // //   removed.forEach((item) => compactHiddenIds.delete(item.id));
// // //   broadcastHistory();
// // //   return true;
// // // }

// // // function addClipboardItem(data) {
// // //   if (!clipboardDatabase) return null;
// // //   const item = clipboardDatabase.addItem(data);
// // //   if (!item) return null;

// // //   // Re-copying an existing item moves it to the top and keeps its pin state.
// // //   compactHiddenIds.delete(item.id);
// // //   return {
// // //     ...item,
// // //     pinned: Boolean(item.pinned),
// // //     time: formatItemTime(item.updated_at),
// // //   };
// // // }

// // // function broadcastSettings() {
// // //   const currentSettings = { ...settings };
// // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // //     mainWindow.webContents.send("smartclip:settings-changed", currentSettings);
// // //   }
// // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // //     compactWindow.webContents.send("smartclip:settings-changed", currentSettings);
// // //   }
// // // }

// // // function broadcastHistory() {
// // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // //     mainWindow.webContents.send("smartclip:history-changed", getVisibleHistory(false));
// // //   }
// // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // //     compactWindow.webContents.send("smartclip:history-changed", getVisibleHistory(true));
// // //   }
// // // }

// // // function sendClipboardUpdate(item) {
// // //   if (!item) return;
// // //   const preparedItem = prepareItem(item);
// // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // //     mainWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// // //   }
// // //   if (compactWindow && !compactWindow.isDestroyed() && !compactHiddenIds.has(item.id)) {
// // //     compactWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// // //   }
// // // }


// // // function sendNativeMonitoringCommand(enabled, attempt = 0) {
// // //   const command = enabled ? "RESUME" : "PAUSE";
// // //   const socket = net.createConnection(CONTROL_PIPE_NAME);
// // //   let connected = false;

// // //   socket.once("connect", () => {
// // //     connected = true;
// // //     socket.end(command);
// // //   });

// // //   socket.once("error", (error) => {
// // //     if (!connected && attempt < 8) {
// // //       setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
// // //     } else if (!connected) {
// // //       console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
// // //     }
// // //   });
// // // }

// // // function sendFilesToNativeClipboard(filePaths) {
// // //   return new Promise((resolve, reject) => {
// // //     const socket = net.createConnection(PASTE_PIPE_NAME);
// // //     let response = "";
// // //     let settled = false;
// // //     const finish = (error, value) => {
// // //       if (settled) return;
// // //       settled = true;
// // //       socket.destroy();
// // //       if (error) reject(error);
// // //       else resolve(value);
// // //     };
// // //     socket.setTimeout(8000);
// // //     socket.once("connect", () => {
// // //       const payload = `FILES\n${filePaths.join("\n")}\nEND\n`;
// // //       socket.write(payload);
// // //     });
// // //     socket.on("data", chunk => { response += chunk.toString("utf8"); });
// // //     socket.once("end", () => {
// // //       if (response.includes("OK")) finish(null, true);
// // //       else finish(new Error("Native Windows file clipboard operation failed."));
// // //     });
// // //     socket.once("timeout", () => finish(new Error("Timed out waiting for native file clipboard.")));
// // //     socket.once("error", error => finish(error));
// // //   });
// // // }

// // // function startPipeServer() {
// // //   pipeServer = net.createServer((socket) => {
// // //     let buffer = "";
// // //     socket.on("data", (chunk) => {
// // //       buffer += chunk.toString("utf8");
// // //       const messages = buffer.split("\n");
// // //       buffer = messages.pop() || "";
// // //       for (const message of messages) {
// // //         if (!message.trim()) continue;
// // //         try {
// // //           const data = JSON.parse(message);
// // //           if (!settings.monitoringEnabled) continue;
// // //           const fingerprint = data.type === "files"
// // //             ? JSON.stringify(data.files || [])
// // //             : `${data.type || "text"}:${data.content || ""}`;
// // //           const expires = selfClipboardWrites.get(fingerprint);
// // //           if (expires && expires > Date.now()) {
// // //             selfClipboardWrites.delete(fingerprint);
// // //             console.log("[SmartClip] Ignored SmartClip-originated clipboard update.");
// // //             continue;
// // //           }
// // //           const item = addClipboardItem(data);
// // //           if (item) {
// // //             console.log("[SmartClip] Received:", item.category, item.type);
// // //             sendClipboardUpdate(item);
// // //           }
// // //         } catch (error) {
// // //           console.error("[SmartClip] Invalid clipboard message:", error.message);
// // //         }
// // //       }
// // //     });
// // //     socket.on("error", (error) => console.error("Pipe connection error:", error.message));
// // //   });
// // //   pipeServer.on("error", (error) => console.error("Named Pipe Server error:", error.message));
// // //   pipeServer.listen(PIPE_NAME, () => console.log("[SmartClip] Named Pipe Server Started"));
// // // }

// // // function loadPage(window, page = "") {
// // //   if (isDev) {
// // //     const url = page ? `${DEV_URL}/#${page}` : DEV_URL;
// // //     window.loadURL(url);
// // //   } else {
// // //     window.loadFile(path.join(__dirname, "../dist/index.html"), page ? { hash: page } : undefined);
// // //   }
// // // }

// // // function showMainWindow() {
// // //   if (!mainWindow || mainWindow.isDestroyed()) {
// // //     createMainWindow();
// // //     return;
// // //   }

// // //   if (mainWindow.isMinimized()) {
// // //     mainWindow.restore();
// // //   }

// // //   mainWindow.show();
// // //   mainWindow.focus();
// // // }

// // // function createTray() {
// // //   if (tray) return;

// // //   // Tray requires an image file; process.execPath is electron.exe, not an icon.
// // //   const trayIconPath = path.join(__dirname, "..", "src", "assets", "smartclip-tray.png");
// // //   if (!fs.existsSync(trayIconPath)) {
// // //     console.error("SmartClip tray icon was not found:", trayIconPath);
// // //     return;
// // //   }
// // //   tray = new Tray(trayIconPath);
// // //   tray.setToolTip("SmartClip - Clipboard Manager");

// // //   const trayMenu = Menu.buildFromTemplate([
// // //     {
// // //       label: "Open SmartClip",
// // //       click: showMainWindow,
// // //     },
// // //     { type: "separator" },
// // //     {
// // //       label: "Exit SmartClip",
// // //       click: () => {
// // //         isQuitting = true;
// // //         app.quit();
// // //       },
// // //     },
// // //   ]);

// // //   tray.setContextMenu(trayMenu);

// // //   tray.on("click", showMainWindow);
// // //   tray.on("double-click", showMainWindow);
// // // }

// // // function createMainWindow() {
// // //   mainWindow = new BrowserWindow({
// // //     width: 1200,
// // //     height: 800,
// // //     minWidth: 800,
// // //     minHeight: 600,
// // //     title: "SmartClip",
// // //     webPreferences: {
// // //       preload: path.join(__dirname, "preload.cjs"),
// // //       contextIsolation: true,
// // //       nodeIntegration: false,
// // //     },
// // //   });
// // //   loadPage(mainWindow);
// // //   if (settings.startMinimized) mainWindow.once("ready-to-show", () => mainWindow && mainWindow.hide());

// // //   // Closing the Main Window hides it instead of quitting SmartClip.
// // //   // Clipboard monitoring and the background process continue running.
// // //   mainWindow.on("close", (event) => {
// // //     if (!isQuitting) {
// // //       event.preventDefault();
// // //       mainWindow.hide();
// // //     }
// // //   });

// // //   mainWindow.on("closed", () => {
// // //     mainWindow = null;
// // //   });
// // // }

// // // function createCompactWindow() {
// // //   if (compactWindow && !compactWindow.isDestroyed()) {
// // //     compactWindow.show();
// // //     compactWindow.focus();
// // //     return;
// // //   }
// // //   compactHiddenIds = new Set();
// // //   const cursor = screen.getCursorScreenPoint();
// // //   const display = screen.getDisplayNearestPoint(cursor);
// // //   const workArea = display.workArea;
// // //   const width = settings.compactWidth;
// // //   const height = settings.compactHeight;
// // //   const margin = 12;
// // //   let x = cursor.x + 12;
// // //   let y = cursor.y + 12;
// // //   if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
// // //   if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
// // //   x = Math.max(workArea.x + margin, x);
// // //   y = Math.max(workArea.y + margin, y);

// // //   compactWindow = new BrowserWindow({
// // //     width, height, x, y,
// // //     minWidth: 320, maxWidth: 800, minHeight: 360, maxHeight: 1000,
// // //     title: "SmartClip Clipboard",
// // //     show: false, frame: false, resizable: true,
// // //     minimizable: false, maximizable: false,
// // //     alwaysOnTop: settings.alwaysOnTop, skipTaskbar: true, autoHideMenuBar: true,
// // //     backgroundColor: "#0b1220",
// // //     webPreferences: {
// // //       preload: path.join(__dirname, "preload.cjs"),
// // //       contextIsolation: true,
// // //       nodeIntegration: false,
// // //     },
// // //   });
// // //   loadPage(compactWindow, "compact");
// // //   compactWindow.once("ready-to-show", () => {
// // //     if (compactWindow && !compactWindow.isDestroyed()) {
// // //       compactWindow.show();
// // //       compactWindow.focus();
// // //     }
// // //   });
// // //   compactWindow.on("closed", () => {
// // //     compactWindow = null;
// // //     compactHiddenIds.clear();
// // //   });
// // // }

// // // function closeCompactWindow() {
// // //   if (compactWindow && !compactWindow.isDestroyed()) compactWindow.close();
// // // }

// // // function registerShortcuts(accelerator = settings.shortcut) {
// // //   globalShortcut.unregisterAll();
// // //   const registered = globalShortcut.register(accelerator, createCompactWindow);
// // //   if (!registered) throw new Error(`Shortcut ${accelerator} is unavailable. Choose another shortcut.`);
// // //   return true;
// // // }

// // // ipcMain.handle("smartclip:minimize-main", () => {
// // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // //     mainWindow.minimize();
// // //   }
// // //   return true;
// // // });

// // // ipcMain.handle("smartclip:toggle-main-maximize", () => {
// // //   if (!mainWindow || mainWindow.isDestroyed()) return false;

// // //   if (mainWindow.isMaximized()) {
// // //     mainWindow.unmaximize();
// // //   } else {
// // //     mainWindow.maximize();
// // //   }

// // //   return mainWindow.isMaximized();
// // // });

// // // ipcMain.handle("smartclip:close-main", () => {
// // //   if (mainWindow && !mainWindow.isDestroyed()) {
// // //     mainWindow.hide();
// // //   }
// // //   return true;
// // // });

// // // ipcMain.handle("smartclip:rescan-files", async () => {
// // //   if (!clipboardDatabase) return [];
// // //   await scanHistory(clipboardDatabase);
// // //   broadcastHistory();
// // //   return getVisibleHistory(false);
// // // });

// // // ipcMain.handle("smartclip:get-history", (event) => {
// // //   return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
// // // });

// // // ipcMain.handle("smartclip:delete-item", (_event, id) => {
// // //   const itemId = Number(id);
// // //   return deleteItemsByIds([itemId]);
// // // });

// // // ipcMain.handle("smartclip:toggle-pin", (_event, id) => {
// // //   if (!clipboardDatabase) return null;
// // //   const item = clipboardDatabase.togglePin(Number(id));
// // //   if (!item) return null;
// // //   broadcastHistory();
// // //   return { ...item, pinned: Boolean(item.pinned), time: formatItemTime(item.updated_at) };
// // // });

// // // ipcMain.handle("smartclip:clear-history", () => {
// // //   if (!clipboardDatabase) return false;
// // //   const removed = clipboardDatabase.clearHistory();
// // //   removed.forEach(removeImageFile);
// // //   compactHiddenIds.clear();
// // //   broadcastHistory();
// // //   return true;
// // // });

// // // ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
// // //   const itemId = Number(id);
// // //   if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
// // //   if (clipboardDatabase && clipboardDatabase.getItem(itemId)) compactHiddenIds.add(itemId);
// // //   broadcastHistory();
// // //   return true;
// // // });

// // // ipcMain.handle("smartclip:clear-compact-view", () => {
// // //   if (settings.compactClearBehavior === "delete") {
// // //     return deleteItemsByIds(clipboardDatabase ? clipboardDatabase.getHistory().map((item) => item.id) : []);
// // //   }
// // //   if (clipboardDatabase) clipboardDatabase.getHistory().forEach((item) => compactHiddenIds.add(item.id));
// // //   broadcastHistory();
// // //   return true;
// // // });

// // // ipcMain.handle("smartclip:get-settings", () => ({ ...settings }));
// // // ipcMain.handle("smartclip:update-settings", (_event, nextSettings) => {
// // //   if (!nextSettings || typeof nextSettings !== "object") throw new Error("Invalid settings");
// // //   const previous = { ...settings };
// // //   const candidate = {
// // //     ...settings,
// // //     compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
// // //     dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
// // //     launchAtStartup: nextSettings.launchAtStartup !== false,
// // //     startMinimized: nextSettings.startMinimized !== false,
// // //     monitoringEnabled: nextSettings.monitoringEnabled !== false,
// // //     retentionDays: clampNumber(nextSettings.retentionDays, settings.retentionDays, 1, 3650),
// // //     compactItemLimit: clampNumber(nextSettings.compactItemLimit, settings.compactItemLimit, 1, 100),
// // //     shortcut: typeof nextSettings.shortcut === "string" ? nextSettings.shortcut.trim() : settings.shortcut,
// // //     alwaysOnTop: nextSettings.alwaysOnTop !== false,
// // //     defaultView: nextSettings.defaultView === "list" ? "list" : "grid",
// // //     compactWidth: clampNumber(nextSettings.compactWidth, settings.compactWidth, 320, 800),
// // //     compactHeight: clampNumber(nextSettings.compactHeight, settings.compactHeight, 360, 1000),
// // //     imageStorageLimitMb: clampNumber(nextSettings.imageStorageLimitMb, settings.imageStorageLimitMb, 100, 102400),
// // //     excludePrivateContent: nextSettings.excludePrivateContent !== false,
// // //     theme: "dark",
// // //   };
// // //   try {
// // //     if (candidate.shortcut !== previous.shortcut) registerShortcuts(candidate.shortcut);
// // //     if (candidate.launchAtStartup !== previous.launchAtStartup) {
// // //       app.setLoginItemSettings({ openAtLogin: candidate.launchAtStartup });
// // //     }
// // //     if (compactWindow && !compactWindow.isDestroyed()) {
// // //       compactWindow.setAlwaysOnTop(candidate.alwaysOnTop);
// // //       compactWindow.setSize(candidate.compactWidth, candidate.compactHeight);
// // //     }
// // //     settings = candidate;
// // //     saveSettings();
// // //     if (candidate.monitoringEnabled !== previous.monitoringEnabled) {
// // //       sendNativeMonitoringCommand(candidate.monitoringEnabled);
// // //     }
// // //     broadcastSettings();
// // //     return { ...settings };
// // //   } catch (error) {
// // //     settings = previous;
// // //     try { registerShortcuts(previous.shortcut); } catch {}
// // //     throw error;
// // //   }
// // // });

// // // ipcMain.handle("smartclip:select-file-item", async (_event, id) => {
// // //   if (!clipboardDatabase) throw new Error("Clipboard database is not ready.");
// // //   const item = clipboardDatabase.getItem(Number(id));
// // //   if (!item || item.type !== "files") throw new Error("File history item was not found.");

// // //   let filePaths;
// // //   try { filePaths = JSON.parse(item.content); }
// // //   catch { throw new Error("The saved file reference is invalid."); }

// // //   if (!Array.isArray(filePaths) || filePaths.length === 0 || !filePaths.every(p => typeof p === "string")) {
// // //     throw new Error("No valid file paths were saved for this item.");
// // //   }

// // //   const missing = filePaths.filter(filePath => !fs.existsSync(filePath));
// // //   if (missing.length) {
// // //     throw new Error(`File not found: ${missing.join(", ")}`);
// // //   }

// // //   const fingerprint = JSON.stringify(filePaths);
// // //   selfClipboardWrites.set(fingerprint, Date.now() + 5000);
// // //   try {
// // //     await sendFilesToNativeClipboard(filePaths);
// // //     closeCompactWindow();
// // //     return true;
// // //   } catch (error) {
// // //     selfClipboardWrites.delete(fingerprint);
// // //     throw error;
// // //   }
// // // });

// // // ipcMain.handle("smartclip:select-item", (_event, content) => {
// // //   if (typeof content !== "string") throw new Error("Invalid clipboard content");
// // //   selfClipboardWrites.set(`text:${content}`, Date.now() + 2500);
// // //   clipboard.writeText(content);
// // //   closeCompactWindow();
// // //   return true;
// // // });

// // // // Clipboard-originated images are metadata-only. They cannot be restored/copied
// // // // because SmartClip intentionally does not retain the image bytes or a source file.
// // // ipcMain.handle("smartclip:copy-image", (_event, id) => {
// // //   const item = clipboardDatabase ? clipboardDatabase.getItem(Number(id)) : null;
// // //   if (!item || item.type !== "image") {
// // //     throw new Error("Image history item was not found");
// // //   }
// // //   throw new Error("This image was saved as metadata only. The original image data is not stored, so it cannot be copied again from SmartClip.");
// // // });

// // // ipcMain.on("smartclip:close-compact", closeCompactWindow);

// // // app.whenReady().then(() => {
// // //   loadSettings();
// // //   dataDirectory = path.join(app.getPath("appData"), "SmartClip");
// // //   clipboardDatabase = new SmartClipDatabase(path.join(dataDirectory, "clipboard.db"));
// // //   console.log("[SmartClip] SQLite database ready:", path.join(dataDirectory, "clipboard.db"));
// // //   // Re-check paths periodically in the background. This does not copy file bytes.
// // //   const fileScanTimer = setInterval(async () => {
// // //     if (!clipboardDatabase) return;
// // //     try {
// // //       await scanHistory(clipboardDatabase);
// // //       broadcastHistory();
// // //     } catch (error) {
// // //       console.warn("[SmartClip] Background file scan failed:", error.message);
// // //     }
// // //   }, 60000);
// // //   fileScanTimer.unref();
// // //   try { app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup }); } catch (error) { console.error("Unable to configure Windows startup:", error); }
// // //   startPipeServer();
// // //   // Apply the saved ON/OFF state to the native Windows clipboard listener.
// // //   sendNativeMonitoringCommand(settings.monitoringEnabled);
// // //   createMainWindow();
// // //   createTray();
// // //   registerShortcuts();

// // //   app.on("activate", showMainWindow);
// // // });

// // // app.on("before-quit", () => {
// // //   isQuitting = true;
// // // });

// // // app.on("will-quit", () => {
// // //   globalShortcut.unregisterAll();
// // //   if (clipboardDatabase) {
// // //     clipboardDatabase.close();
// // //     clipboardDatabase = null;
// // //   }
// // //   if (pipeServer) {
// // //     pipeServer.close();
// // //     pipeServer = null;
// // //   }
// // // });

// // // // Do not quit when all windows are closed. The app stays alive in the tray
// // // // so the C++ clipboard monitor and named-pipe server keep running.
// // // app.on("window-all-closed", () => {});




// // const {
// //   app,
// //   BrowserWindow,
// //   Menu,
// //   Tray,
// //   globalShortcut,
// //   screen,
// //   clipboard,
// //   nativeImage,
// //   ipcMain,
// // } = require("electron");

// // const path = require("path");
// // const fs = require("fs");
// // const net = require("net");
// // const SmartClipDatabase = require("./database.cjs");
// // const { scanHistory } = require("./fileTracker.cjs");

// // // Prevent SmartClip-originated clipboard writes from being re-captured as new history.
// // const selfClipboardWrites = new Map();

// // let mainWindow = null;
// // let compactWindow = null;
// // let pipeServer = null;
// // let tray = null;
// // let isQuitting = false;

// // const isDev = !app.isPackaged;
// // const DEV_URL = "http://127.0.0.1:5173";
// // const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
// // const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";
// // const PASTE_PIPE_NAME = "\\\\.\\pipe\\SmartClipPastePipe";

// // let clipboardDatabase = null;
// // let dataDirectory = null;
// // let compactHiddenIds = new Set();
// // const DEFAULT_SETTINGS = {
// //   compactClearBehavior: "hide",
// //   dragDeleteBehavior: "delete",
// //   launchAtStartup: true,
// //   startMinimized: true,
// //   monitoringEnabled: true,
// //   retentionDays: 30,
// //   compactItemLimit: 20,
// //   shortcut: "Ctrl+Shift+V",
// //   alwaysOnTop: true,
// //   defaultView: "grid",
// //   compactWidth: 380,
// //   compactHeight: 520,
// //   imageStorageLimitMb: 1024,
// //   excludePrivateContent: true,
// //   theme: "dark",
// // };
// // let settings = { ...DEFAULT_SETTINGS };
// // let settingsFilePath = null;

// // function clampNumber(value, fallback, min, max) {
// //   const number = Number(value);
// //   return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
// // }

// // function loadSettings() {
// //   settingsFilePath = path.join(app.getPath("userData"), "settings.json");
// //   try {
// //     if (fs.existsSync(settingsFilePath)) {
// //       const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
// //       settings = {
// //         ...DEFAULT_SETTINGS,
// //         ...saved,
// //         compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
// //         dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
// //         launchAtStartup: saved.launchAtStartup !== false,
// //         startMinimized: saved.startMinimized !== false,
// //         monitoringEnabled: saved.monitoringEnabled !== false,
// //         retentionDays: clampNumber(saved.retentionDays, 30, 1, 3650),
// //         compactItemLimit: clampNumber(saved.compactItemLimit, 20, 1, 100),
// //         shortcut: typeof saved.shortcut === "string" && saved.shortcut.trim() ? saved.shortcut.trim() : DEFAULT_SETTINGS.shortcut,
// //         alwaysOnTop: saved.alwaysOnTop !== false,
// //         defaultView: saved.defaultView === "list" ? "list" : "grid",
// //         compactWidth: clampNumber(saved.compactWidth, 380, 320, 800),
// //         compactHeight: clampNumber(saved.compactHeight, 520, 360, 1000),
// //         imageStorageLimitMb: clampNumber(saved.imageStorageLimitMb, 1024, 100, 102400),
// //         excludePrivateContent: saved.excludePrivateContent !== false,
// //         theme: "dark",
// //       };
// //     }
// //   } catch (error) {
// //     console.error("Unable to load SmartClip settings:", error);
// //   }
// // }

// // function saveSettings() {
// //   try {
// //     fs.mkdirSync(path.dirname(settingsFilePath), { recursive: true });
// //     fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), "utf8");
// //   } catch (error) {
// //     console.error("Unable to save SmartClip settings:", error);
// //     throw error;
// //   }
// // }

// // function getVisibleHistory(forCompact = false) {
// //   if (!clipboardDatabase) return [];
// //   const history = clipboardDatabase.getHistory();
// //   const visible = forCompact
// //     ? history.filter((item) => !compactHiddenIds.has(item.id))
// //     : history;
// //   const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
// //   return limited.map((item) => prepareItem({
// //     ...item,
// //     pinned: Boolean(item.pinned),
// //     time: formatItemTime(item.updated_at),
// //   }));
// // }

// // function formatItemTime(value) {
// //   if (!value) return "Unknown";
// //   const date = new Date(value);
// //   if (Number.isNaN(date.getTime())) return "Unknown";
// //   const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
// //   if (seconds < 60) return "Just now";
// //   if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
// //   if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
// //   return date.toLocaleDateString();
// // }

// // function getImageUrl(item) {
// //   // Clipboard images are metadata-only in this build. No image file is stored.
// //   return undefined;
// // }

// // function prepareItem(item) {
// //   let filePaths = [];
// //   if (item.type === "files") {
// //     try { filePaths = JSON.parse(item.content); } catch {}
// //   }
// //   return {
// //     ...item,
// //     pinned: Boolean(item.pinned),
// //     filePaths,
// //     fileStatus: item.file_status || "available",
// //     imageUrl: getImageUrl(item)
// //   };
// // }

// // function removeImageFile(_item) {
// //   // Kept as a no-op for compatibility with existing delete handlers.
// // }

// // function deleteItemsByIds(ids) {
// //   if (!clipboardDatabase) return false;
// //   const removed = clipboardDatabase.deleteItems(ids);
// //   removed.forEach(removeImageFile);
// //   removed.forEach((item) => compactHiddenIds.delete(item.id));
// //   broadcastHistory();
// //   return true;
// // }

// // function addClipboardItem(data) {
// //   if (!clipboardDatabase) return null;
// //   const item = clipboardDatabase.addItem(data);
// //   if (!item) return null;

// //   // Re-copying an existing item moves it to the top and keeps its pin state.
// //   compactHiddenIds.delete(item.id);
// //   return {
// //     ...item,
// //     pinned: Boolean(item.pinned),
// //     time: formatItemTime(item.updated_at),
// //   };
// // }

// // function broadcastSettings() {
// //   const currentSettings = { ...settings };
// //   if (mainWindow && !mainWindow.isDestroyed()) {
// //     mainWindow.webContents.send("smartclip:settings-changed", currentSettings);
// //   }
// //   if (compactWindow && !compactWindow.isDestroyed()) {
// //     compactWindow.webContents.send("smartclip:settings-changed", currentSettings);
// //   }
// // }

// // function broadcastHistory() {
// //   if (mainWindow && !mainWindow.isDestroyed()) {
// //     mainWindow.webContents.send("smartclip:history-changed", getVisibleHistory(false));
// //   }
// //   if (compactWindow && !compactWindow.isDestroyed()) {
// //     compactWindow.webContents.send("smartclip:history-changed", getVisibleHistory(true));
// //   }
// // }

// // function sendClipboardUpdate(item) {
// //   if (!item) return;
// //   const preparedItem = prepareItem(item);
// //   if (mainWindow && !mainWindow.isDestroyed()) {
// //     mainWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// //   }
// //   if (compactWindow && !compactWindow.isDestroyed() && !compactHiddenIds.has(item.id)) {
// //     compactWindow.webContents.send("smartclip:clipboard-update", preparedItem);
// //   }
// // }


// // function sendNativeCommand(command, timeoutMs = 5000) {
// //   return new Promise((resolve, reject) => {
// //     const socket = net.createConnection(CONTROL_PIPE_NAME);
// //     let response = "";
// //     let settled = false;

// //     const finish = (error) => {
// //       if (settled) return;
// //       settled = true;
// //       socket.destroy();
// //       if (error) reject(error);
// //       else if (response.includes("OK")) resolve(true);
// //       else reject(new Error(response || `Native command failed: ${command}`));
// //     };

// //     socket.setTimeout(timeoutMs);
// //     socket.once("connect", () => socket.end(command, "utf8"));
// //     socket.on("data", (chunk) => { response += chunk.toString("utf8"); });
// //     socket.once("end", () => finish());
// //     socket.once("timeout", () => finish(new Error(`Native command timed out: ${command}`)));
// //     socket.once("error", (error) => finish(error));
// //   });
// // }

// // function sendNativeMonitoringCommand(enabled, attempt = 0) {
// //   sendNativeCommand(enabled ? "RESUME" : "PAUSE").catch((error) => {
// //     if (attempt < 8) {
// //       setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
// //     } else {
// //       console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
// //     }
// //   });
// // }

// // async function pasteIntoPreviousWindow() {
// //   closeCompactWindow();
// //   // Let Electron release focus before the native helper restores the target app.
// //   await new Promise((resolve) => setTimeout(resolve, 120));
// //   await sendNativeCommand("PASTE_TARGET", 5000);
// //   return true;
// // }

// // function sendFilesToNativeClipboard(filePaths) {
// //   return new Promise((resolve, reject) => {
// //     if (!Array.isArray(filePaths) || filePaths.length === 0) {
// //       reject(new Error("No file paths were provided."));
// //       return;
// //     }

// //     const socket = net.createConnection(PASTE_PIPE_NAME);
// //     let response = "";
// //     let settled = false;

// //     const finish = (error, value) => {
// //       if (settled) return;
// //       settled = true;
// //       socket.destroy();
// //       if (error) reject(error);
// //       else resolve(value);
// //     };

// //     socket.setTimeout(15000);

// //     socket.once("connect", () => {
// //       console.log("[SmartClip] Connected to native file paste pipe.");

// //       // The END marker is the application-level request terminator.
// //       // end() sends the payload and signals that no more request bytes follow.
// //       const payload = `FILES\n${filePaths.join("\n")}\nEND\n`;
// //       socket.end(payload, "utf8");
// //     });

// //     socket.on("data", (chunk) => {
// //       response += chunk.toString("utf8");

// //       if (response.includes("OK")) {
// //         console.log("[SmartClip] Native Windows file clipboard operation succeeded.");
// //         finish(null, true);
// //       } else if (response.includes("ERROR")) {
// //         finish(new Error("The C++ backend rejected the Windows file clipboard request."));
// //       }
// //     });

// //     socket.once("end", () => {
// //       if (!settled) {
// //         if (response.includes("OK")) {
// //           finish(null, true);
// //         } else {
// //           finish(new Error(
// //             `Native paste pipe closed without a successful response. Response: ${response || "empty"}`
// //           ));
// //         }
// //       }
// //     });

// //     socket.once("timeout", () => {
// //       finish(new Error("Timed out waiting for the C++ file clipboard response."));
// //     });

// //     socket.once("error", (error) => {
// //       console.error("[SmartClip] Native file paste pipe error:", error);
// //       finish(error);
// //     });

// //     socket.once("close", () => {
// //       if (!settled) {
// //         finish(new Error(
// //           `Native paste pipe closed unexpectedly. Response: ${response || "empty"}`
// //         ));
// //       }
// //     });
// //   });
// // }

// // function startPipeServer() {
// //   pipeServer = net.createServer((socket) => {
// //     let buffer = "";
// //     socket.on("data", (chunk) => {
// //       buffer += chunk.toString("utf8");
// //       const messages = buffer.split("\n");
// //       buffer = messages.pop() || "";
// //       for (const message of messages) {
// //         if (!message.trim()) continue;
// //         try {
// //           const data = JSON.parse(message);
// //           if (!settings.monitoringEnabled) continue;
// //           const fingerprint = data.type === "files"
// //             ? JSON.stringify(data.files || [])
// //             : `${data.type || "text"}:${data.content || ""}`;
// //           const expires = selfClipboardWrites.get(fingerprint);
// //           if (expires && expires > Date.now()) {
// //             selfClipboardWrites.delete(fingerprint);
// //             console.log("[SmartClip] Ignored SmartClip-originated clipboard update.");
// //             continue;
// //           }
// //           const item = addClipboardItem(data);
// //           if (item) {
// //             console.log("[SmartClip] Received:", item.category, item.type);
// //             sendClipboardUpdate(item);
// //           }
// //         } catch (error) {
// //           console.error("[SmartClip] Invalid clipboard message:", error.message);
// //         }
// //       }
// //     });
// //     socket.on("error", (error) => console.error("Pipe connection error:", error.message));
// //   });
// //   pipeServer.on("error", (error) => console.error("Named Pipe Server error:", error.message));
// //   pipeServer.listen(PIPE_NAME, () => console.log("[SmartClip] Named Pipe Server Started"));
// // }

// // function loadPage(window, page = "") {
// //   if (isDev) {
// //     const url = page ? `${DEV_URL}/#${page}` : DEV_URL;
// //     window.loadURL(url);
// //   } else {
// //     window.loadFile(path.join(__dirname, "../dist/index.html"), page ? { hash: page } : undefined);
// //   }
// // }

// // function showMainWindow() {
// //   if (!mainWindow || mainWindow.isDestroyed()) {
// //     createMainWindow();
// //     return;
// //   }

// //   if (mainWindow.isMinimized()) {
// //     mainWindow.restore();
// //   }

// //   mainWindow.show();
// //   mainWindow.focus();
// // }

// // function createTray() {
// //   if (tray) return;

// //   // Tray requires an image file; process.execPath is electron.exe, not an icon.
// //   const trayIconPath = path.join(__dirname, "..", "src", "assets", "smartclip-tray.png");
// //   if (!fs.existsSync(trayIconPath)) {
// //     console.error("SmartClip tray icon was not found:", trayIconPath);
// //     return;
// //   }
// //   tray = new Tray(trayIconPath);
// //   tray.setToolTip("SmartClip - Clipboard Manager");

// //   const trayMenu = Menu.buildFromTemplate([
// //     {
// //       label: "Open SmartClip",
// //       click: showMainWindow,
// //     },
// //     { type: "separator" },
// //     {
// //       label: "Exit SmartClip",
// //       click: () => {
// //         isQuitting = true;
// //         app.quit();
// //       },
// //     },
// //   ]);

// //   tray.setContextMenu(trayMenu);

// //   tray.on("click", showMainWindow);
// //   tray.on("double-click", showMainWindow);
// // }

// // function createMainWindow() {
// //   mainWindow = new BrowserWindow({
// //     width: 1200,
// //     height: 800,
// //     minWidth: 800,
// //     minHeight: 600,
// //     title: "SmartClip",
// //     webPreferences: {
// //       preload: path.join(__dirname, "preload.cjs"),
// //       contextIsolation: true,
// //       nodeIntegration: false,
// //     },
// //   });
// //   loadPage(mainWindow);
// //   if (settings.startMinimized) mainWindow.once("ready-to-show", () => mainWindow && mainWindow.hide());

// //   // Closing the Main Window hides it instead of quitting SmartClip.
// //   // Clipboard monitoring and the background process continue running.
// //   mainWindow.on("close", (event) => {
// //     if (!isQuitting) {
// //       event.preventDefault();
// //       mainWindow.hide();
// //     }
// //   });

// //   mainWindow.on("closed", () => {
// //     mainWindow = null;
// //   });
// // }

// // async function createCompactWindow() {
// //   if (compactWindow && !compactWindow.isDestroyed()) {
// //     compactWindow.show();
// //     compactWindow.focus();
// //     return;
// //   }

// //   // Capture the application that was active before SmartClip takes focus.
// //   try {
// //     await sendNativeCommand("CAPTURE_TARGET", 3000);
// //   } catch (error) {
// //     console.error("[SmartClip] Could not capture the previous foreground window:", error.message);
// //   }

// //   compactHiddenIds = new Set();
// //   const cursor = screen.getCursorScreenPoint();
// //   const display = screen.getDisplayNearestPoint(cursor);
// //   const workArea = display.workArea;
// //   const width = settings.compactWidth;
// //   const height = settings.compactHeight;
// //   const margin = 12;
// //   let x = cursor.x + 12;
// //   let y = cursor.y + 12;
// //   if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
// //   if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
// //   x = Math.max(workArea.x + margin, x);
// //   y = Math.max(workArea.y + margin, y);

// //   compactWindow = new BrowserWindow({
// //     width, height, x, y,
// //     minWidth: 320, maxWidth: 800, minHeight: 360, maxHeight: 1000,
// //     title: "SmartClip Clipboard",
// //     show: false, frame: false, resizable: true,
// //     minimizable: false, maximizable: false,
// //     alwaysOnTop: settings.alwaysOnTop, skipTaskbar: true, autoHideMenuBar: true,
// //     backgroundColor: "#0b1220",
// //     webPreferences: {
// //       preload: path.join(__dirname, "preload.cjs"),
// //       contextIsolation: true,
// //       nodeIntegration: false,
// //     },
// //   });
// //   loadPage(compactWindow, "compact");
// //   compactWindow.once("ready-to-show", () => {
// //     if (compactWindow && !compactWindow.isDestroyed()) {
// //       compactWindow.show();
// //       compactWindow.focus();
// //     }
// //   });
// //   compactWindow.on("closed", () => {
// //     compactWindow = null;
// //     compactHiddenIds.clear();
// //   });
// // }

// // function closeCompactWindow() {
// //   if (compactWindow && !compactWindow.isDestroyed()) compactWindow.close();
// // }

// // function registerShortcuts(accelerator = settings.shortcut) {
// //   globalShortcut.unregisterAll();
// //   const registered = globalShortcut.register(accelerator, createCompactWindow);
// //   if (!registered) throw new Error(`Shortcut ${accelerator} is unavailable. Choose another shortcut.`);
// //   return true;
// // }

// // ipcMain.handle("smartclip:minimize-main", () => {
// //   if (mainWindow && !mainWindow.isDestroyed()) {
// //     mainWindow.minimize();
// //   }
// //   return true;
// // });

// // ipcMain.handle("smartclip:toggle-main-maximize", () => {
// //   if (!mainWindow || mainWindow.isDestroyed()) return false;

// //   if (mainWindow.isMaximized()) {
// //     mainWindow.unmaximize();
// //   } else {
// //     mainWindow.maximize();
// //   }

// //   return mainWindow.isMaximized();
// // });

// // ipcMain.handle("smartclip:close-main", () => {
// //   if (mainWindow && !mainWindow.isDestroyed()) {
// //     mainWindow.hide();
// //   }
// //   return true;
// // });

// // ipcMain.handle("smartclip:rescan-files", async () => {
// //   if (!clipboardDatabase) return [];
// //   await scanHistory(clipboardDatabase);
// //   broadcastHistory();
// //   return getVisibleHistory(false);
// // });

// // ipcMain.handle("smartclip:get-history", (event) => {
// //   return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
// // });

// // ipcMain.handle("smartclip:delete-item", (_event, id) => {
// //   const itemId = Number(id);
// //   return deleteItemsByIds([itemId]);
// // });

// // ipcMain.handle("smartclip:toggle-pin", (_event, id) => {
// //   if (!clipboardDatabase) return null;
// //   const item = clipboardDatabase.togglePin(Number(id));
// //   if (!item) return null;
// //   broadcastHistory();
// //   return { ...item, pinned: Boolean(item.pinned), time: formatItemTime(item.updated_at) };
// // });

// // ipcMain.handle("smartclip:clear-history", () => {
// //   if (!clipboardDatabase) return false;
// //   const removed = clipboardDatabase.clearHistory();
// //   removed.forEach(removeImageFile);
// //   compactHiddenIds.clear();
// //   broadcastHistory();
// //   return true;
// // });

// // ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
// //   const itemId = Number(id);
// //   if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
// //   if (clipboardDatabase && clipboardDatabase.getItem(itemId)) compactHiddenIds.add(itemId);
// //   broadcastHistory();
// //   return true;
// // });

// // ipcMain.handle("smartclip:clear-compact-view", () => {
// //   if (settings.compactClearBehavior === "delete") {
// //     return deleteItemsByIds(clipboardDatabase ? clipboardDatabase.getHistory().map((item) => item.id) : []);
// //   }
// //   if (clipboardDatabase) clipboardDatabase.getHistory().forEach((item) => compactHiddenIds.add(item.id));
// //   broadcastHistory();
// //   return true;
// // });

// // ipcMain.handle("smartclip:get-settings", () => ({ ...settings }));
// // ipcMain.handle("smartclip:update-settings", (_event, nextSettings) => {
// //   if (!nextSettings || typeof nextSettings !== "object") throw new Error("Invalid settings");
// //   const previous = { ...settings };
// //   const candidate = {
// //     ...settings,
// //     compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
// //     dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
// //     launchAtStartup: nextSettings.launchAtStartup !== false,
// //     startMinimized: nextSettings.startMinimized !== false,
// //     monitoringEnabled: nextSettings.monitoringEnabled !== false,
// //     retentionDays: clampNumber(nextSettings.retentionDays, settings.retentionDays, 1, 3650),
// //     compactItemLimit: clampNumber(nextSettings.compactItemLimit, settings.compactItemLimit, 1, 100),
// //     shortcut: typeof nextSettings.shortcut === "string" ? nextSettings.shortcut.trim() : settings.shortcut,
// //     alwaysOnTop: nextSettings.alwaysOnTop !== false,
// //     defaultView: nextSettings.defaultView === "list" ? "list" : "grid",
// //     compactWidth: clampNumber(nextSettings.compactWidth, settings.compactWidth, 320, 800),
// //     compactHeight: clampNumber(nextSettings.compactHeight, settings.compactHeight, 360, 1000),
// //     imageStorageLimitMb: clampNumber(nextSettings.imageStorageLimitMb, settings.imageStorageLimitMb, 100, 102400),
// //     excludePrivateContent: nextSettings.excludePrivateContent !== false,
// //     theme: "dark",
// //   };
// //   try {
// //     if (candidate.shortcut !== previous.shortcut) registerShortcuts(candidate.shortcut);
// //     if (candidate.launchAtStartup !== previous.launchAtStartup) {
// //       app.setLoginItemSettings({ openAtLogin: candidate.launchAtStartup });
// //     }
// //     if (compactWindow && !compactWindow.isDestroyed()) {
// //       compactWindow.setAlwaysOnTop(candidate.alwaysOnTop);
// //       compactWindow.setSize(candidate.compactWidth, candidate.compactHeight);
// //     }
// //     settings = candidate;
// //     saveSettings();
// //     if (candidate.monitoringEnabled !== previous.monitoringEnabled) {
// //       sendNativeMonitoringCommand(candidate.monitoringEnabled);
// //     }
// //     broadcastSettings();
// //     return { ...settings };
// //   } catch (error) {
// //     settings = previous;
// //     try { registerShortcuts(previous.shortcut); } catch {}
// //     throw error;
// //   }
// // });

// // ipcMain.handle("smartclip:select-file-item", async (event, id) => {
// //   if (!clipboardDatabase) {
// //     throw new Error("Clipboard database is not ready.");
// //   }

// //   const item = clipboardDatabase.getItem(Number(id));
// //   if (!item || item.type !== "files") {
// //     throw new Error("File history item was not found.");
// //   }

// //   let filePaths;
// //   try {
// //     filePaths = JSON.parse(item.content);
// //   } catch {
// //     throw new Error("The saved file reference is invalid.");
// //   }

// //   if (
// //     !Array.isArray(filePaths) ||
// //     filePaths.length === 0 ||
// //     !filePaths.every((filePath) => typeof filePath === "string" && filePath.trim())
// //   ) {
// //     throw new Error("No valid file paths were saved for this item.");
// //   }

// //   const missing = filePaths.filter((filePath) => !fs.existsSync(filePath));
// //   if (missing.length > 0) {
// //     throw new Error(`File not found: ${missing.join(", ")}`);
// //   }

// //   const fingerprint = JSON.stringify(filePaths);
// //   selfClipboardWrites.set(fingerprint, Date.now() + 5000);

// //   try {
// //     await sendFilesToNativeClipboard(filePaths);
// //     if (compactWindow && event.sender === compactWindow.webContents) {
// //       await pasteIntoPreviousWindow();
// //     }
// //     return true;
// //   } catch (error) {
// //     selfClipboardWrites.delete(fingerprint);
// //     console.error("[SmartClip] Could not copy file references:", error);
// //     throw error;
// //   }
// // });

// // ipcMain.handle("smartclip:select-item", async (event, content) => {
// //   if (typeof content !== "string") throw new Error("Invalid clipboard content");
// //   selfClipboardWrites.set(`text:${content}`, Date.now() + 5000);
// //   clipboard.writeText(content);

// //   // Main-window Copy buttons only update the clipboard. Compact-window
// //   // selections restore the previously focused application and send Ctrl+V.
// //   if (compactWindow && event.sender === compactWindow.webContents) {
// //     await pasteIntoPreviousWindow();
// //   }
// //   return true;
// // });

// // // Clipboard-originated images are metadata-only. They cannot be restored/copied
// // // because SmartClip intentionally does not retain the image bytes or a source file.
// // ipcMain.handle("smartclip:copy-image", (_event, id) => {
// //   const item = clipboardDatabase ? clipboardDatabase.getItem(Number(id)) : null;
// //   if (!item || item.type !== "image") {
// //     throw new Error("Image history item was not found");
// //   }
// //   throw new Error("This image was saved as metadata only. The original image data is not stored, so it cannot be copied again from SmartClip.");
// // });

// // ipcMain.on("smartclip:close-compact", closeCompactWindow);

// // app.whenReady().then(() => {
// //   loadSettings();
// //   dataDirectory = path.join(app.getPath("appData"), "SmartClip");
// //   clipboardDatabase = new SmartClipDatabase(path.join(dataDirectory, "clipboard.db"));
// //   console.log("[SmartClip] SQLite database ready:", path.join(dataDirectory, "clipboard.db"));
// //   // Re-check paths periodically in the background. This does not copy file bytes.
// //   const fileScanTimer = setInterval(async () => {
// //     if (!clipboardDatabase) return;
// //     try {
// //       await scanHistory(clipboardDatabase);
// //       broadcastHistory();
// //     } catch (error) {
// //       console.warn("[SmartClip] Background file scan failed:", error.message);
// //     }
// //   }, 60000);
// //   fileScanTimer.unref();
// //   try { app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup }); } catch (error) { console.error("Unable to configure Windows startup:", error); }
// //   startPipeServer();
// //   // Apply the saved ON/OFF state to the native Windows clipboard listener.
// //   sendNativeMonitoringCommand(settings.monitoringEnabled);
// //   createMainWindow();
// //   createTray();
// //   registerShortcuts();

// //   app.on("activate", showMainWindow);
// // });

// // app.on("before-quit", () => {
// //   isQuitting = true;
// // });

// // app.on("will-quit", () => {
// //   globalShortcut.unregisterAll();
// //   if (clipboardDatabase) {
// //     clipboardDatabase.close();
// //     clipboardDatabase = null;
// //   }
// //   if (pipeServer) {
// //     pipeServer.close();
// //     pipeServer = null;
// //   }
// // });

// // // Do not quit when all windows are closed. The app stays alive in the tray
// // // so the C++ clipboard monitor and named-pipe server keep running.
// // app.on("window-all-closed", () => {});





// const {
//   app,
//   BrowserWindow,
//   Menu,
//   Tray,
//   globalShortcut,
//   screen,
//   clipboard,
//   nativeImage,
//   ipcMain,
// } = require("electron");

// const path = require("path");
// const fs = require("fs");
// const net = require("net");
// const SmartClipDatabase = require("./database.cjs");
// const { scanHistory } = require("./fileTracker.cjs");

// // Prevent SmartClip-originated clipboard writes from being re-captured as new history.
// const selfClipboardWrites = new Map();

// let mainWindow = null;
// let compactWindow = null;
// let pipeServer = null;
// let tray = null;
// let isQuitting = false;

// const isDev = !app.isPackaged;
// const DEV_URL = "http://127.0.0.1:5173";
// const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
// const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";
// const PASTE_PIPE_NAME = "\\\\.\\pipe\\SmartClipPastePipe";

// let clipboardDatabase = null;
// let dataDirectory = null;
// let compactHiddenIds = new Set();
// const DEFAULT_SETTINGS = {
//   compactClearBehavior: "hide",
//   dragDeleteBehavior: "delete",
//   launchAtStartup: true,
//   startMinimized: true,
//   monitoringEnabled: true,
//   retentionDays: 30,
//   compactItemLimit: 20,
//   shortcut: "Ctrl+Shift+V",
//   alwaysOnTop: true,
//   defaultView: "grid",
//   compactWidth: 380,
//   compactHeight: 520,
//   imageStorageLimitMb: 1024,
//   excludePrivateContent: true,
//   theme: "dark",
// };
// let settings = { ...DEFAULT_SETTINGS };
// let settingsFilePath = null;

// function clampNumber(value, fallback, min, max) {
//   const number = Number(value);
//   return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
// }

// function loadSettings() {
//   settingsFilePath = path.join(app.getPath("userData"), "settings.json");
//   try {
//     if (fs.existsSync(settingsFilePath)) {
//       const saved = JSON.parse(fs.readFileSync(settingsFilePath, "utf8"));
//       settings = {
//         ...DEFAULT_SETTINGS,
//         ...saved,
//         compactClearBehavior: saved.compactClearBehavior === "delete" ? "delete" : "hide",
//         dragDeleteBehavior: saved.dragDeleteBehavior === "hide" ? "hide" : "delete",
//         launchAtStartup: saved.launchAtStartup !== false,
//         startMinimized: saved.startMinimized !== false,
//         monitoringEnabled: saved.monitoringEnabled !== false,
//         retentionDays: clampNumber(saved.retentionDays, 30, 1, 3650),
//         compactItemLimit: clampNumber(saved.compactItemLimit, 20, 1, 100),
//         shortcut: typeof saved.shortcut === "string" && saved.shortcut.trim() ? saved.shortcut.trim() : DEFAULT_SETTINGS.shortcut,
//         alwaysOnTop: saved.alwaysOnTop !== false,
//         defaultView: saved.defaultView === "list" ? "list" : "grid",
//         compactWidth: clampNumber(saved.compactWidth, 380, 320, 800),
//         compactHeight: clampNumber(saved.compactHeight, 520, 360, 1000),
//         imageStorageLimitMb: clampNumber(saved.imageStorageLimitMb, 1024, 100, 102400),
//         excludePrivateContent: saved.excludePrivateContent !== false,
//         theme: "dark",
//       };
//     }
//   } catch (error) {
//     console.error("Unable to load SmartClip settings:", error);
//   }
// }

// function saveSettings() {
//   try {
//     fs.mkdirSync(path.dirname(settingsFilePath), { recursive: true });
//     fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), "utf8");
//   } catch (error) {
//     console.error("Unable to save SmartClip settings:", error);
//     throw error;
//   }
// }

// function getVisibleHistory(forCompact = false) {
//   if (!clipboardDatabase) return [];
//   const history = clipboardDatabase.getHistory();
//   const visible = forCompact
//     ? history.filter((item) => !compactHiddenIds.has(item.id))
//     : history;
//   const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
//   return limited.map((item) => prepareItem({
//     ...item,
//     pinned: Boolean(item.pinned),
//     time: formatItemTime(item.updated_at),
//   }));
// }

// function formatItemTime(value) {
//   if (!value) return "Unknown";
//   const date = new Date(value);
//   if (Number.isNaN(date.getTime())) return "Unknown";
//   const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
//   if (seconds < 60) return "Just now";
//   if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
//   if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
//   return date.toLocaleDateString();
// }

// function getImageUrl(item) {
//   // Clipboard images are metadata-only in this build. No image file is stored.
//   return undefined;
// }

// function prepareItem(item) {
//   let filePaths = [];
//   if (item.type === "files") {
//     try { filePaths = JSON.parse(item.content); } catch {}
//   }
//   return {
//     ...item,
//     pinned: Boolean(item.pinned),
//     filePaths,
//     fileStatus: item.file_status || "available",
//     imageUrl: getImageUrl(item)
//   };
// }

// function removeImageFile(_item) {
//   // Kept as a no-op for compatibility with existing delete handlers.
// }

// function deleteItemsByIds(ids) {
//   if (!clipboardDatabase) return false;
//   const removed = clipboardDatabase.deleteItems(ids);
//   removed.forEach(removeImageFile);
//   removed.forEach((item) => compactHiddenIds.delete(item.id));
//   broadcastHistory();
//   return true;
// }

// function addClipboardItem(data) {
//   if (!clipboardDatabase) return null;
//   const item = clipboardDatabase.addItem(data);
//   if (!item) return null;

//   // Re-copying an existing item moves it to the top and keeps its pin state.
//   compactHiddenIds.delete(item.id);
//   return {
//     ...item,
//     pinned: Boolean(item.pinned),
//     time: formatItemTime(item.updated_at),
//   };
// }

// function broadcastSettings() {
//   const currentSettings = { ...settings };
//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.webContents.send("smartclip:settings-changed", currentSettings);
//   }
//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.webContents.send("smartclip:settings-changed", currentSettings);
//   }
// }

// function broadcastHistory() {
//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.webContents.send("smartclip:history-changed", getVisibleHistory(false));
//   }
//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.webContents.send("smartclip:history-changed", getVisibleHistory(true));
//   }
// }

// function sendClipboardUpdate(item) {
//   if (!item) return;
//   const preparedItem = prepareItem(item);
//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.webContents.send("smartclip:clipboard-update", preparedItem);
//   }
//   if (compactWindow && !compactWindow.isDestroyed() && !compactHiddenIds.has(item.id)) {
//     compactWindow.webContents.send("smartclip:clipboard-update", preparedItem);
//   }
// }


// function sendNativeCommand(command, timeoutMs = 5000) {
//   return new Promise((resolve, reject) => {
//     const socket = net.createConnection(CONTROL_PIPE_NAME);
//     let response = "";
//     let settled = false;

//     const finish = (error) => {
//       if (settled) return;
//       settled = true;

//       // Close the client only after receiving the native response.
//       socket.destroy();

//       if (error) {
//         reject(error);
//       } else if (response.includes("OK")) {
//         resolve(true);
//       } else {
//         reject(new Error(response || `Native command failed: ${command}`));
//       }
//     };

//     socket.setTimeout(timeoutMs);

//     socket.once("connect", () => {
//       // Do not call socket.end() here. Keep the pipe open while the C++
//       // backend processes the command and sends its OK/ERROR response.
//       socket.write(command, "utf8", (error) => {
//         if (error) finish(error);
//       });
//     });

//     socket.on("data", (chunk) => {
//       response += chunk.toString("utf8");

//       if (response.includes("OK")) {
//         finish();
//       } else if (response.includes("ERROR")) {
//         finish(new Error(`Native command failed: ${command}`));
//       }
//     });

//     socket.once("timeout", () => {
//       finish(new Error(`Native command timed out: ${command}`));
//     });

//     socket.once("error", (error) => {
//       finish(error);
//     });

//     socket.once("end", () => {
//       if (!settled) finish();
//     });

//     socket.once("close", () => {
//       if (!settled) {
//         finish(new Error(
//           `Native control pipe closed before replying to ${command}. Response: ${response || "empty"}`
//         ));
//       }
//     });
//   });
// }

// function sendNativeMonitoringCommand(enabled, attempt = 0) {
//   sendNativeCommand(enabled ? "RESUME" : "PAUSE").catch((error) => {
//     if (attempt < 8) {
//       setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
//     } else {
//       console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
//     }
//   });
// }

// async function pasteIntoPreviousWindow() {
//   closeCompactWindow();
//   // Let Electron release focus before the native helper restores the target app.
//   await new Promise((resolve) => setTimeout(resolve, 120));
//   await sendNativeCommand("PASTE_TARGET", 5000);
//   return true;
// }

// function sendFilesToNativeClipboard(filePaths) {
//   return new Promise((resolve, reject) => {
//     if (!Array.isArray(filePaths) || filePaths.length === 0) {
//       reject(new Error("No file paths were provided."));
//       return;
//     }

//     const socket = net.createConnection(PASTE_PIPE_NAME);
//     let response = "";
//     let settled = false;

//     const finish = (error, value) => {
//       if (settled) return;
//       settled = true;
//       socket.destroy();
//       if (error) reject(error);
//       else resolve(value);
//     };

//     socket.setTimeout(15000);

//     socket.once("connect", () => {
//       console.log("[SmartClip] Connected to native file paste pipe.");

//       // The END marker is the application-level request terminator.
//       // end() sends the payload and signals that no more request bytes follow.
//       const payload = `FILES\n${filePaths.join("\n")}\nEND\n`;
//       socket.end(payload, "utf8");
//     });

//     socket.on("data", (chunk) => {
//       response += chunk.toString("utf8");

//       if (response.includes("OK")) {
//         console.log("[SmartClip] Native Windows file clipboard operation succeeded.");
//         finish(null, true);
//       } else if (response.includes("ERROR")) {
//         finish(new Error("The C++ backend rejected the Windows file clipboard request."));
//       }
//     });

//     socket.once("end", () => {
//       if (!settled) {
//         if (response.includes("OK")) {
//           finish(null, true);
//         } else {
//           finish(new Error(
//             `Native paste pipe closed without a successful response. Response: ${response || "empty"}`
//           ));
//         }
//       }
//     });

//     socket.once("timeout", () => {
//       finish(new Error("Timed out waiting for the C++ file clipboard response."));
//     });

//     socket.once("error", (error) => {
//       console.error("[SmartClip] Native file paste pipe error:", error);
//       finish(error);
//     });

//     socket.once("close", () => {
//       if (!settled) {
//         finish(new Error(
//           `Native paste pipe closed unexpectedly. Response: ${response || "empty"}`
//         ));
//       }
//     });
//   });
// }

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
//           if (!settings.monitoringEnabled) continue;
//           const fingerprint = data.type === "files"
//             ? JSON.stringify(data.files || [])
//             : `${data.type || "text"}:${data.content || ""}`;
//           const expires = selfClipboardWrites.get(fingerprint);
//           if (expires && expires > Date.now()) {
//             selfClipboardWrites.delete(fingerprint);
//             console.log("[SmartClip] Ignored SmartClip-originated clipboard update.");
//             continue;
//           }
//           const item = addClipboardItem(data);
//           if (item) {
//             console.log("[SmartClip] Received:", item.category, item.type);
//             sendClipboardUpdate(item);
//           }
//         } catch (error) {
//           console.error("[SmartClip] Invalid clipboard message:", error.message);
//         }
//       }
//     });
//     socket.on("error", (error) => console.error("Pipe connection error:", error.message));
//   });
//   pipeServer.on("error", (error) => console.error("Named Pipe Server error:", error.message));
//   pipeServer.listen(PIPE_NAME, () => console.log("[SmartClip] Named Pipe Server Started"));
// }

// function loadPage(window, page = "") {
//   if (isDev) {
//     const url = page ? `${DEV_URL}/#${page}` : DEV_URL;
//     window.loadURL(url);
//   } else {
//     window.loadFile(path.join(__dirname, "../dist/index.html"), page ? { hash: page } : undefined);
//   }
// }

// function showMainWindow() {
//   if (!mainWindow || mainWindow.isDestroyed()) {
//     createMainWindow();
//     return;
//   }

//   if (mainWindow.isMinimized()) {
//     mainWindow.restore();
//   }

//   mainWindow.show();
//   mainWindow.focus();
// }

// function createTray() {
//   if (tray) return;

//   // Tray requires an image file; process.execPath is electron.exe, not an icon.
//   const trayIconPath = path.join(__dirname, "..", "src", "assets", "smartclip-tray.png");
//   if (!fs.existsSync(trayIconPath)) {
//     console.error("SmartClip tray icon was not found:", trayIconPath);
//     return;
//   }
//   tray = new Tray(trayIconPath);
//   tray.setToolTip("SmartClip - Clipboard Manager");

//   const trayMenu = Menu.buildFromTemplate([
//     {
//       label: "Open SmartClip",
//       click: showMainWindow,
//     },
//     { type: "separator" },
//     {
//       label: "Exit SmartClip",
//       click: () => {
//         isQuitting = true;
//         app.quit();
//       },
//     },
//   ]);

//   tray.setContextMenu(trayMenu);

//   tray.on("click", showMainWindow);
//   tray.on("double-click", showMainWindow);
// }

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
//   if (settings.startMinimized) mainWindow.once("ready-to-show", () => mainWindow && mainWindow.hide());

//   // Closing the Main Window hides it instead of quitting SmartClip.
//   // Clipboard monitoring and the background process continue running.
//   mainWindow.on("close", (event) => {
//     if (!isQuitting) {
//       event.preventDefault();
//       mainWindow.hide();
//     }
//   });

//   mainWindow.on("closed", () => {
//     mainWindow = null;
//   });
// }

// async function createCompactWindow() {
//   if (compactWindow && !compactWindow.isDestroyed()) {
//     compactWindow.show();
//     compactWindow.focus();
//     return;
//   }

//   // Capture the application that was active before SmartClip takes focus.
//   try {
//     await sendNativeCommand("CAPTURE_TARGET", 3000);
//   } catch (error) {
//     console.error("[SmartClip] Could not capture the previous foreground window:", error.message);
//   }

//   compactHiddenIds = new Set();
//   const cursor = screen.getCursorScreenPoint();
//   const display = screen.getDisplayNearestPoint(cursor);
//   const workArea = display.workArea;
//   const width = settings.compactWidth;
//   const height = settings.compactHeight;
//   const margin = 12;
//   let x = cursor.x + 12;
//   let y = cursor.y + 12;
//   if (x + width > workArea.x + workArea.width) x = cursor.x - width - 12;
//   if (y + height > workArea.y + workArea.height) y = workArea.y + workArea.height - height - margin;
//   x = Math.max(workArea.x + margin, x);
//   y = Math.max(workArea.y + margin, y);

//   compactWindow = new BrowserWindow({
//     width, height, x, y,
//     minWidth: 320, maxWidth: 800, minHeight: 360, maxHeight: 1000,
//     title: "SmartClip Clipboard",
//     show: false, frame: false, resizable: true,
//     minimizable: false, maximizable: false,
//     alwaysOnTop: settings.alwaysOnTop, skipTaskbar: true, autoHideMenuBar: true,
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
//     compactHiddenIds.clear();
//   });
// }

// function closeCompactWindow() {
//   if (compactWindow && !compactWindow.isDestroyed()) compactWindow.close();
// }

// function registerShortcuts(accelerator = settings.shortcut) {
//   globalShortcut.unregisterAll();
//   const registered = globalShortcut.register(accelerator, createCompactWindow);
//   if (!registered) throw new Error(`Shortcut ${accelerator} is unavailable. Choose another shortcut.`);
//   return true;
// }

// ipcMain.handle("smartclip:minimize-main", () => {
//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.minimize();
//   }
//   return true;
// });

// ipcMain.handle("smartclip:toggle-main-maximize", () => {
//   if (!mainWindow || mainWindow.isDestroyed()) return false;

//   if (mainWindow.isMaximized()) {
//     mainWindow.unmaximize();
//   } else {
//     mainWindow.maximize();
//   }

//   return mainWindow.isMaximized();
// });

// ipcMain.handle("smartclip:close-main", () => {
//   if (mainWindow && !mainWindow.isDestroyed()) {
//     mainWindow.hide();
//   }
//   return true;
// });

// ipcMain.handle("smartclip:rescan-files", async () => {
//   if (!clipboardDatabase) return [];
//   await scanHistory(clipboardDatabase);
//   broadcastHistory();
//   return getVisibleHistory(false);
// });

// ipcMain.handle("smartclip:get-history", (event) => {
//   return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
// });

// ipcMain.handle("smartclip:delete-item", (_event, id) => {
//   const itemId = Number(id);
//   return deleteItemsByIds([itemId]);
// });

// ipcMain.handle("smartclip:toggle-pin", (_event, id) => {
//   if (!clipboardDatabase) return null;
//   const item = clipboardDatabase.togglePin(Number(id));
//   if (!item) return null;
//   broadcastHistory();
//   return { ...item, pinned: Boolean(item.pinned), time: formatItemTime(item.updated_at) };
// });

// ipcMain.handle("smartclip:clear-history", () => {
//   if (!clipboardDatabase) return false;
//   const removed = clipboardDatabase.clearHistory();
//   removed.forEach(removeImageFile);
//   compactHiddenIds.clear();
//   broadcastHistory();
//   return true;
// });

// ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
//   const itemId = Number(id);
//   if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
//   if (clipboardDatabase && clipboardDatabase.getItem(itemId)) compactHiddenIds.add(itemId);
//   broadcastHistory();
//   return true;
// });

// ipcMain.handle("smartclip:clear-compact-view", () => {
//   if (settings.compactClearBehavior === "delete") {
//     return deleteItemsByIds(clipboardDatabase ? clipboardDatabase.getHistory().map((item) => item.id) : []);
//   }
//   if (clipboardDatabase) clipboardDatabase.getHistory().forEach((item) => compactHiddenIds.add(item.id));
//   broadcastHistory();
//   return true;
// });

// ipcMain.handle("smartclip:get-settings", () => ({ ...settings }));
// ipcMain.handle("smartclip:update-settings", (_event, nextSettings) => {
//   if (!nextSettings || typeof nextSettings !== "object") throw new Error("Invalid settings");
//   const previous = { ...settings };
//   const candidate = {
//     ...settings,
//     compactClearBehavior: nextSettings.compactClearBehavior === "delete" ? "delete" : "hide",
//     dragDeleteBehavior: nextSettings.dragDeleteBehavior === "hide" ? "hide" : "delete",
//     launchAtStartup: nextSettings.launchAtStartup !== false,
//     startMinimized: nextSettings.startMinimized !== false,
//     monitoringEnabled: nextSettings.monitoringEnabled !== false,
//     retentionDays: clampNumber(nextSettings.retentionDays, settings.retentionDays, 1, 3650),
//     compactItemLimit: clampNumber(nextSettings.compactItemLimit, settings.compactItemLimit, 1, 100),
//     shortcut: typeof nextSettings.shortcut === "string" ? nextSettings.shortcut.trim() : settings.shortcut,
//     alwaysOnTop: nextSettings.alwaysOnTop !== false,
//     defaultView: nextSettings.defaultView === "list" ? "list" : "grid",
//     compactWidth: clampNumber(nextSettings.compactWidth, settings.compactWidth, 320, 800),
//     compactHeight: clampNumber(nextSettings.compactHeight, settings.compactHeight, 360, 1000),
//     imageStorageLimitMb: clampNumber(nextSettings.imageStorageLimitMb, settings.imageStorageLimitMb, 100, 102400),
//     excludePrivateContent: nextSettings.excludePrivateContent !== false,
//     theme: "dark",
//   };
//   try {
//     if (candidate.shortcut !== previous.shortcut) registerShortcuts(candidate.shortcut);
//     if (candidate.launchAtStartup !== previous.launchAtStartup) {
//       app.setLoginItemSettings({ openAtLogin: candidate.launchAtStartup });
//     }
//     if (compactWindow && !compactWindow.isDestroyed()) {
//       compactWindow.setAlwaysOnTop(candidate.alwaysOnTop);
//       compactWindow.setSize(candidate.compactWidth, candidate.compactHeight);
//     }
//     settings = candidate;
//     saveSettings();
//     if (candidate.monitoringEnabled !== previous.monitoringEnabled) {
//       sendNativeMonitoringCommand(candidate.monitoringEnabled);
//     }
//     broadcastSettings();
//     return { ...settings };
//   } catch (error) {
//     settings = previous;
//     try { registerShortcuts(previous.shortcut); } catch {}
//     throw error;
//   }
// });

// ipcMain.handle("smartclip:select-file-item", async (event, id) => {
//   if (!clipboardDatabase) {
//     throw new Error("Clipboard database is not ready.");
//   }

//   const item = clipboardDatabase.getItem(Number(id));
//   if (!item || item.type !== "files") {
//     throw new Error("File history item was not found.");
//   }

//   let filePaths;
//   try {
//     filePaths = JSON.parse(item.content);
//   } catch {
//     throw new Error("The saved file reference is invalid.");
//   }

//   if (
//     !Array.isArray(filePaths) ||
//     filePaths.length === 0 ||
//     !filePaths.every((filePath) => typeof filePath === "string" && filePath.trim())
//   ) {
//     throw new Error("No valid file paths were saved for this item.");
//   }

//   const missing = filePaths.filter((filePath) => !fs.existsSync(filePath));
//   if (missing.length > 0) {
//     throw new Error(`File not found: ${missing.join(", ")}`);
//   }

//   const fingerprint = JSON.stringify(filePaths);
//   selfClipboardWrites.set(fingerprint, Date.now() + 5000);

//   try {
//     await sendFilesToNativeClipboard(filePaths);
//     if (compactWindow && event.sender === compactWindow.webContents) {
//       await pasteIntoPreviousWindow();
//     }
//     return true;
//   } catch (error) {
//     selfClipboardWrites.delete(fingerprint);
//     console.error("[SmartClip] Could not copy file references:", error);
//     throw error;
//   }
// });

// ipcMain.handle("smartclip:select-item", async (event, content) => {
//   if (typeof content !== "string") throw new Error("Invalid clipboard content");
//   selfClipboardWrites.set(`text:${content}`, Date.now() + 5000);
//   clipboard.writeText(content);

//   // Main-window Copy buttons only update the clipboard. Compact-window
//   // selections restore the previously focused application and send Ctrl+V.
//   if (compactWindow && event.sender === compactWindow.webContents) {
//     await pasteIntoPreviousWindow();
//   }
//   return true;
// });

// // Clipboard-originated images are metadata-only. They cannot be restored/copied
// // because SmartClip intentionally does not retain the image bytes or a source file.
// ipcMain.handle("smartclip:copy-image", (_event, id) => {
//   const item = clipboardDatabase ? clipboardDatabase.getItem(Number(id)) : null;
//   if (!item || item.type !== "image") {
//     throw new Error("Image history item was not found");
//   }
//   throw new Error("This image was saved as metadata only. The original image data is not stored, so it cannot be copied again from SmartClip.");
// });

// ipcMain.on("smartclip:close-compact", closeCompactWindow);

// app.whenReady().then(() => {
//   loadSettings();
//   dataDirectory = path.join(app.getPath("appData"), "SmartClip");
//   clipboardDatabase = new SmartClipDatabase(path.join(dataDirectory, "clipboard.db"));
//   console.log("[SmartClip] SQLite database ready:", path.join(dataDirectory, "clipboard.db"));
//   // Re-check paths periodically in the background. This does not copy file bytes.
//   const fileScanTimer = setInterval(async () => {
//     if (!clipboardDatabase) return;
//     try {
//       await scanHistory(clipboardDatabase);
//       broadcastHistory();
//     } catch (error) {
//       console.warn("[SmartClip] Background file scan failed:", error.message);
//     }
//   }, 60000);
//   fileScanTimer.unref();
//   try { app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup }); } catch (error) { console.error("Unable to configure Windows startup:", error); }
//   startPipeServer();
//   // Apply the saved ON/OFF state to the native Windows clipboard listener.
//   sendNativeMonitoringCommand(settings.monitoringEnabled);
//   createMainWindow();
//   createTray();
//   registerShortcuts();

//   app.on("activate", showMainWindow);
// });

// app.on("before-quit", () => {
//   isQuitting = true;
// });

// app.on("will-quit", () => {
//   globalShortcut.unregisterAll();
//   if (clipboardDatabase) {
//     clipboardDatabase.close();
//     clipboardDatabase = null;
//   }
//   if (pipeServer) {
//     pipeServer.close();
//     pipeServer = null;
//   }
// });

// // Do not quit when all windows are closed. The app stays alive in the tray
// // so the C++ clipboard monitor and named-pipe server keep running.
// app.on("window-all-closed", () => {});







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
const SmartClipDatabase = require("./database.cjs");
const { scanHistory } = require("./fileTracker.cjs");

// Prevent SmartClip-originated clipboard writes from being re-captured as new history.
const selfClipboardWrites = new Map();

let mainWindow = null;
let compactWindow = null;
let pipeServer = null;
let tray = null;
let isQuitting = false;

const isDev = !app.isPackaged;
const DEV_URL = "http://127.0.0.1:5173";
const PIPE_NAME = "\\\\.\\pipe\\SmartClipPipe";
const CONTROL_PIPE_NAME = "\\\\.\\pipe\\SmartClipControlPipe";
const PASTE_PIPE_NAME = "\\\\.\\pipe\\SmartClipPastePipe";

let clipboardDatabase = null;
let dataDirectory = null;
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
  if (!clipboardDatabase) return [];
  const history = clipboardDatabase.getHistory();
  const visible = forCompact
    ? history.filter((item) => !compactHiddenIds.has(item.id))
    : history;
  const limited = forCompact ? visible.slice(0, settings.compactItemLimit) : visible;
  return limited.map((item) => prepareItem({
    ...item,
    pinned: Boolean(item.pinned),
    time: formatItemTime(item.updated_at),
  }));
}

function formatItemTime(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return date.toLocaleDateString();
}

function getImageUrl(item) {
  // Clipboard images are metadata-only in this build. No image file is stored.
  return undefined;
}

function prepareItem(item) {
  let filePaths = [];
  if (item.type === "files") {
    try { filePaths = JSON.parse(item.content); } catch {}
  }
  return {
    ...item,
    pinned: Boolean(item.pinned),
    filePaths,
    fileStatus: item.file_status || "available",
    imageUrl: getImageUrl(item)
  };
}

function removeImageFile(_item) {
  // Kept as a no-op for compatibility with existing delete handlers.
}

function deleteItemsByIds(ids) {
  if (!clipboardDatabase) return false;
  const removed = clipboardDatabase.deleteItems(ids);
  removed.forEach(removeImageFile);
  removed.forEach((item) => compactHiddenIds.delete(item.id));
  broadcastHistory();
  return true;
}

function addClipboardItem(data) {
  if (!clipboardDatabase) return null;
  const item = clipboardDatabase.addItem(data);
  if (!item) return null;

  // Re-copying an existing item moves it to the top and keeps its pin state.
  compactHiddenIds.delete(item.id);
  return {
    ...item,
    pinned: Boolean(item.pinned),
    time: formatItemTime(item.updated_at),
  };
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


function sendNativeCommand(command, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection(CONTROL_PIPE_NAME);
    let response = "";
    let settled = false;

    const finish = (error) => {
      if (settled) return;
      settled = true;

      // Close the client only after receiving the native response.
      socket.destroy();

      if (error) {
        reject(error);
      } else if (response.includes("OK")) {
        resolve(true);
      } else {
        reject(new Error(response || `Native command failed: ${command}`));
      }
    };

    socket.setTimeout(timeoutMs);

    socket.once("connect", () => {
      // Do not call socket.end() here. Keep the pipe open while the C++
      // backend processes the command and sends its OK/ERROR response.
      socket.write(command, "utf8", (error) => {
        if (error) finish(error);
      });
    });

    socket.on("data", (chunk) => {
      response += chunk.toString("utf8");

      if (response.includes("OK")) {
        finish();
      } else if (response.includes("ERROR")) {
        finish(new Error(`Native command failed: ${command}`));
      }
    });

    socket.once("timeout", () => {
      finish(new Error(`Native command timed out: ${command}`));
    });

    socket.once("error", (error) => {
      finish(error);
    });

    socket.once("end", () => {
      if (!settled) finish();
    });

    socket.once("close", () => {
      if (!settled) {
        finish(new Error(
          `Native control pipe closed before replying to ${command}. Response: ${response || "empty"}`
        ));
      }
    });
  });
}

function sendNativeMonitoringCommand(enabled, attempt = 0) {
  sendNativeCommand(enabled ? "RESUME" : "PAUSE").catch((error) => {
    if (attempt < 8) {
      setTimeout(() => sendNativeMonitoringCommand(enabled, attempt + 1), 300);
    } else {
      console.warn("[SmartClip] Native monitoring control pipe is unavailable:", error.message);
    }
  });
}

async function pasteIntoPreviousWindow() {
  // Wait until the compact popup is actually closed before asking Windows
  // to restore the application that was active before the popup opened.
  const windowToClose = compactWindow;

  if (windowToClose && !windowToClose.isDestroyed()) {
    await new Promise((resolve) => {
      let finished = false;

      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(fallbackTimer);
        windowToClose.removeListener("closed", finish);
        resolve();
      };

      const fallbackTimer = setTimeout(finish, 1500);
      windowToClose.once("closed", finish);
      windowToClose.close();
    });
  }

  // Give Windows a short moment to update the foreground window after
  // Electron has finished destroying the compact popup.
  await new Promise((resolve) => setTimeout(resolve, 150));

  await sendNativeCommand("PASTE_TARGET", 5000);
  return true;
}

function sendFilesToNativeClipboard(filePaths) {
  return new Promise((resolve, reject) => {
    if (!Array.isArray(filePaths) || filePaths.length === 0) {
      reject(new Error("No file paths were provided."));
      return;
    }

    const socket = net.createConnection(PASTE_PIPE_NAME);
    let response = "";
    let settled = false;

    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error);
      else resolve(value);
    };

    socket.setTimeout(15000);

    socket.once("connect", () => {
      console.log("[SmartClip] Connected to native file paste pipe.");

      // The END marker is the application-level request terminator.
      // end() sends the payload and signals that no more request bytes follow.
      const payload = `FILES\n${filePaths.join("\n")}\nEND\n`;
      socket.end(payload, "utf8");
    });

    socket.on("data", (chunk) => {
      response += chunk.toString("utf8");

      if (response.includes("OK")) {
        console.log("[SmartClip] Native Windows file clipboard operation succeeded.");
        finish(null, true);
      } else if (response.includes("ERROR")) {
        finish(new Error("The C++ backend rejected the Windows file clipboard request."));
      }
    });

    socket.once("end", () => {
      if (!settled) {
        if (response.includes("OK")) {
          finish(null, true);
        } else {
          finish(new Error(
            `Native paste pipe closed without a successful response. Response: ${response || "empty"}`
          ));
        }
      }
    });

    socket.once("timeout", () => {
      finish(new Error("Timed out waiting for the C++ file clipboard response."));
    });

    socket.once("error", (error) => {
      console.error("[SmartClip] Native file paste pipe error:", error);
      finish(error);
    });

    socket.once("close", () => {
      if (!settled) {
        finish(new Error(
          `Native paste pipe closed unexpectedly. Response: ${response || "empty"}`
        ));
      }
    });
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
          const fingerprint = data.type === "files"
            ? JSON.stringify(data.files || [])
            : `${data.type || "text"}:${data.content || ""}`;
          const expires = selfClipboardWrites.get(fingerprint);
          if (expires && expires > Date.now()) {
            selfClipboardWrites.delete(fingerprint);
            console.log("[SmartClip] Ignored SmartClip-originated clipboard update.");
            continue;
          }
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

async function createCompactWindow() {
  if (compactWindow && !compactWindow.isDestroyed()) {
    compactWindow.show();
    compactWindow.focus();
    return;
  }

  // Capture the application that was active before SmartClip takes focus.
  try {
    await sendNativeCommand("CAPTURE_TARGET", 3000);
  } catch (error) {
    console.error("[SmartClip] Could not capture the previous foreground window:", error.message);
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

ipcMain.handle("smartclip:rescan-files", async () => {
  if (!clipboardDatabase) return [];
  await scanHistory(clipboardDatabase);
  broadcastHistory();
  return getVisibleHistory(false);
});

ipcMain.handle("smartclip:get-history", (event) => {
  return getVisibleHistory(!!(compactWindow && event.sender === compactWindow.webContents));
});

ipcMain.handle("smartclip:delete-item", (_event, id) => {
  const itemId = Number(id);
  return deleteItemsByIds([itemId]);
});

ipcMain.handle("smartclip:toggle-pin", (_event, id) => {
  if (!clipboardDatabase) return null;
  const item = clipboardDatabase.togglePin(Number(id));
  if (!item) return null;
  broadcastHistory();
  return { ...item, pinned: Boolean(item.pinned), time: formatItemTime(item.updated_at) };
});

ipcMain.handle("smartclip:clear-history", () => {
  if (!clipboardDatabase) return false;
  const removed = clipboardDatabase.clearHistory();
  removed.forEach(removeImageFile);
  compactHiddenIds.clear();
  broadcastHistory();
  return true;
});

ipcMain.handle("smartclip:compact-delete-item", (_event, id) => {
  const itemId = Number(id);
  if (settings.dragDeleteBehavior === "delete") return deleteItemsByIds([itemId]);
  if (clipboardDatabase && clipboardDatabase.getItem(itemId)) compactHiddenIds.add(itemId);
  broadcastHistory();
  return true;
});

ipcMain.handle("smartclip:clear-compact-view", () => {
  if (settings.compactClearBehavior === "delete") {
    return deleteItemsByIds(clipboardDatabase ? clipboardDatabase.getHistory().map((item) => item.id) : []);
  }
  if (clipboardDatabase) clipboardDatabase.getHistory().forEach((item) => compactHiddenIds.add(item.id));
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

ipcMain.handle("smartclip:select-file-item", async (event, id) => {
  if (!clipboardDatabase) {
    throw new Error("Clipboard database is not ready.");
  }

  const item = clipboardDatabase.getItem(Number(id));
  if (!item || item.type !== "files") {
    throw new Error("File history item was not found.");
  }

  let filePaths;
  try {
    filePaths = JSON.parse(item.content);
  } catch {
    throw new Error("The saved file reference is invalid.");
  }

  if (
    !Array.isArray(filePaths) ||
    filePaths.length === 0 ||
    !filePaths.every((filePath) => typeof filePath === "string" && filePath.trim())
  ) {
    throw new Error("No valid file paths were saved for this item.");
  }

  const missing = filePaths.filter((filePath) => !fs.existsSync(filePath));
  if (missing.length > 0) {
    throw new Error(`File not found: ${missing.join(", ")}`);
  }

  const fingerprint = JSON.stringify(filePaths);
  selfClipboardWrites.set(fingerprint, Date.now() + 5000);

  try {
    await sendFilesToNativeClipboard(filePaths);
    if (compactWindow && event.sender === compactWindow.webContents) {
      await pasteIntoPreviousWindow();
    }
    return true;
  } catch (error) {
    selfClipboardWrites.delete(fingerprint);
    console.error("[SmartClip] Could not copy file references:", error);
    throw error;
  }
});

ipcMain.handle("smartclip:select-item", async (event, content) => {
  if (typeof content !== "string") throw new Error("Invalid clipboard content");
  selfClipboardWrites.set(`text:${content}`, Date.now() + 5000);
  clipboard.writeText(content);

  // Main-window Copy buttons only update the clipboard. Compact-window
  // selections restore the previously focused application and send Ctrl+V.
  if (compactWindow && event.sender === compactWindow.webContents) {
    await pasteIntoPreviousWindow();
  }
  return true;
});

// Clipboard-originated images are metadata-only. They cannot be restored/copied
// because SmartClip intentionally does not retain the image bytes or a source file.
ipcMain.handle("smartclip:copy-image", (_event, id) => {
  const item = clipboardDatabase ? clipboardDatabase.getItem(Number(id)) : null;
  if (!item || item.type !== "image") {
    throw new Error("Image history item was not found");
  }
  throw new Error("This image was saved as metadata only. The original image data is not stored, so it cannot be copied again from SmartClip.");
});

ipcMain.on("smartclip:close-compact", closeCompactWindow);

app.whenReady().then(() => {
  loadSettings();
  dataDirectory = path.join(app.getPath("appData"), "SmartClip");
  clipboardDatabase = new SmartClipDatabase(path.join(dataDirectory, "clipboard.db"));
  console.log("[SmartClip] SQLite database ready:", path.join(dataDirectory, "clipboard.db"));
  // Re-check paths periodically in the background. This does not copy file bytes.
  const fileScanTimer = setInterval(async () => {
    if (!clipboardDatabase) return;
    try {
      await scanHistory(clipboardDatabase);
      broadcastHistory();
    } catch (error) {
      console.warn("[SmartClip] Background file scan failed:", error.message);
    }
  }, 60000);
  fileScanTimer.unref();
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
  if (clipboardDatabase) {
    clipboardDatabase.close();
    clipboardDatabase = null;
  }
  if (pipeServer) {
    pipeServer.close();
    pipeServer = null;
  }
});

// Do not quit when all windows are closed. The app stays alive in the tray
// so the C++ clipboard monitor and named-pipe server keep running.
app.on("window-all-closed", () => {});
