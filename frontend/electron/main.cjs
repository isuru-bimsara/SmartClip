
const {
  app,
  BrowserWindow,
  globalShortcut,
  screen,
  clipboard,
  ipcMain,
} = require("electron");

const path = require("path");

let mainWindow = null;
let compactWindow = null;

const isDev = !app.isPackaged;
const DEV_URL = "http://127.0.0.1:5173";

function loadPage(window, page = "") {
  if (isDev) {
    const url = page
      ? `${DEV_URL}/#${page}`
      : DEV_URL;

    window.loadURL(url);
  } else {
    window.loadFile(
      path.join(__dirname, "../dist/index.html"),
      page ? { hash: page } : undefined
    );
  }
}

// Main Software Window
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

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// Compact Floating Window
function createCompactWindow() {
  if (compactWindow && !compactWindow.isDestroyed()) {
    compactWindow.show();
    compactWindow.focus();
    return;
  }

  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const workArea = display.workArea;

  const width = 380;
  const height = 520;
  const margin = 12;

  let x = cursor.x + 12;
  let y = cursor.y + 12;

  if (x + width > workArea.x + workArea.width) {
    x = cursor.x - width - 12;
  }

  if (y + height > workArea.y + workArea.height) {
    y = workArea.y + workArea.height - height - margin;
  }

  x = Math.max(workArea.x + margin, x);
  y = Math.max(workArea.y + margin, y);

  compactWindow = new BrowserWindow({
    width,
    height,
    x,
    y,

    minWidth: width,
    maxWidth: width,
    minHeight: height,
    maxHeight: height,

    title: "SmartClip Clipboard",
    show: false,
    frame: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    autoHideMenuBar: true,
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
  });
}

function closeCompactWindow() {
  if (compactWindow && !compactWindow.isDestroyed()) {
    compactWindow.close();
  }
}

// Global Shortcut
function registerShortcuts() {
  const registered = globalShortcut.register(
    "CommandOrControl+Shift+V",
    () => {
      createCompactWindow();
    }
  );

  if (!registered) {
    console.error(
      "Unable to register Ctrl+Shift+V shortcut."
    );
  }
}

// Select Clipboard Item
ipcMain.handle("smartclip:select-item", (_event, content) => {
  if (typeof content !== "string") {
    throw new Error("Invalid clipboard content");
  }

  clipboard.writeText(content);
  closeCompactWindow();

  return true;
});

// Close Compact Window
ipcMain.on("smartclip:close-compact", () => {
  closeCompactWindow();
});

// Application Startup
app.whenReady().then(() => {
  createMainWindow();
  registerShortcuts();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

// Cleanup
app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
