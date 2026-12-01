const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");
const execFileAsync = promisify(execFile);

const SKIP_DIRS = new Set([
  "$Recycle.Bin", "System Volume Information", "Windows", "Program Files",
  "Program Files (x86)", "ProgramData", "node_modules", ".git"
]);

function fileIdentity(stat) {
  // On Windows, Node's dev/ino generally expose volume/file-index information.
  return `${stat.dev}:${stat.ino}`;
}

async function getLocalDrives() {
  if (process.platform !== "win32") return [path.parse(process.cwd()).root];
  try {
    const { stdout } = await execFileAsync("powershell.exe", [
      "-NoProfile", "-Command",
      "Get-CimInstance Win32_LogicalDisk -Filter \"DriveType=3\" | Select-Object -ExpandProperty DeviceID"
    ], { windowsHide: true, timeout: 12000, maxBuffer: 1024 * 1024 });
    return stdout.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(d => `${d}\\`);
  } catch (error) {
    console.warn("[SmartClip] Could not list local drives:", error.message);
    return [];
  }
}

async function findByIdentity(identity, expectedName, expectedSize) {
  if (!identity) return null;
  const drives = await getLocalDrives();
  for (const drive of drives) {
    const stack = [drive];
    while (stack.length) {
      const current = stack.pop();
      let entries;
      try { entries = await fs.promises.readdir(current, { withFileTypes: true }); }
      catch { continue; }
      for (const entry of entries) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          if (!SKIP_DIRS.has(entry.name)) stack.push(full);
          continue;
        }
        if (!entry.isFile()) continue;
        if (expectedName && entry.name.toLowerCase() !== expectedName.toLowerCase()) continue;
        try {
          const stat = await fs.promises.stat(full);
          if (fileIdentity(stat) === identity && (expectedSize == null || stat.size === expectedSize)) return full;
        } catch {}
      }
    }
  }
  return null;
}

async function checkFileItem(item, database) {
  let paths;
  try { paths = JSON.parse(item.content); } catch { return item; }
  if (!Array.isArray(paths) || !paths.length) return item;
  const oldPath = paths[0];

  // First check the original path.
  try {
    const stat = await fs.promises.stat(oldPath);
    if (stat.isFile()) {
      const id = fileIdentity(stat);
      database.updateFileState(item.id, {
        content: item.content, status: "available", identity: id,
        size: stat.size, modified: Math.trunc(stat.mtimeMs), name: path.basename(oldPath)
      });
      return database.getItem(item.id);
    }
  } catch {}

  // The original path is unavailable. Search local fixed drives for the same file identity.
  const found = await findByIdentity(item.file_identity, item.file_name || path.basename(oldPath), item.file_size);
  if (found) {
    const stat = await fs.promises.stat(found);
    database.updateFileState(item.id, {
      content: JSON.stringify([found]), status: "moved",
      identity: fileIdentity(stat), size: stat.size,
      modified: Math.trunc(stat.mtimeMs), name: path.basename(found)
    });
    return database.getItem(item.id);
  }

  // Distinguish an unavailable drive from a file that could not be found.
  const driveRoot = path.parse(oldPath).root;
  const driveAvailable = !driveRoot || fs.existsSync(driveRoot);
  database.updateFileState(item.id, {
    content: item.content,
    status: driveAvailable ? "not_found" : "drive_unavailable",
    identity: item.file_identity, size: item.file_size,
    modified: item.file_modified, name: item.file_name || path.basename(oldPath)
  });
  return database.getItem(item.id);
}

async function scanHistory(database) {
  const items = database.getHistory().filter(item => item.type === "files");
  for (const item of items) {
    try { await checkFileItem(item, database); }
    catch (error) { console.warn("[SmartClip] File tracking failed:", error.message); }
  }
  return database.getHistory();
}

module.exports = { scanHistory, checkFileItem };
