// // const Database = require("better-sqlite3");
// // const fs = require("fs");
// // const path = require("path");

// // class SmartClipDatabase {
// //   constructor(databasePath) {
// //     fs.mkdirSync(path.dirname(databasePath), { recursive: true });
// //     this.db = new Database(databasePath);
// //     this.db.pragma("journal_mode = WAL");
// //     this.db.pragma("foreign_keys = ON");
// //     this.initialize();
// //   }

// //   initialize() {
// //     this.db.exec(`
// //       CREATE TABLE IF NOT EXISTS clipboard_items (
// //         id INTEGER PRIMARY KEY AUTOINCREMENT,
// //         type TEXT NOT NULL,
// //         category TEXT NOT NULL,
// //         content TEXT NOT NULL,
// //         pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
// //         created_at TEXT NOT NULL,
// //         updated_at TEXT NOT NULL
// //       );

// //       CREATE INDEX IF NOT EXISTS idx_clipboard_items_created
// //       ON clipboard_items(created_at DESC);

// //       CREATE INDEX IF NOT EXISTS idx_clipboard_items_category
// //       ON clipboard_items(category);

// //       CREATE TABLE IF NOT EXISTS app_settings (
// //         key TEXT PRIMARY KEY,
// //         value TEXT NOT NULL
// //       );
// //     `);

// //     this.insertItem = this.db.prepare(`
// //       INSERT INTO clipboard_items (type, category, content, pinned, created_at, updated_at)
// //       VALUES (@type, @category, @content, @pinned, @createdAt, @updatedAt)
// //     `);

// //     this.findDuplicate = this.db.prepare(`
// //       SELECT id, pinned FROM clipboard_items
// //       WHERE type = ? AND content = ?
// //       LIMIT 1
// //     `);

// //     this.moveDuplicateToTop = this.db.prepare(`
// //       UPDATE clipboard_items
// //       SET category = ?, updated_at = ?
// //       WHERE id = ?
// //     `);

// //     this.getAllItems = this.db.prepare(`
// //       SELECT id, type, category, content, pinned, created_at, updated_at
// //       FROM clipboard_items
// //       ORDER BY updated_at DESC, id DESC
// //     `);

// //     this.getItemById = this.db.prepare(`
// //       SELECT id, type, category, content, pinned, created_at, updated_at
// //       FROM clipboard_items WHERE id = ?
// //     `);

// //     this.updatePinStatement = this.db.prepare(`
// //       UPDATE clipboard_items SET pinned = ?, updated_at = ?
// //       WHERE id = ?
// //     `);

// //     this.deleteItemStatement = this.db.prepare(
// //       "DELETE FROM clipboard_items WHERE id = ?"
// //     );
// //   }

// //   addItem(data) {
// //     if (!data || !data.type) return null;

// //     let content = data.content || "";
// //     if (data.type === "files") {
// //       if (!Array.isArray(data.files) || data.files.length === 0) return null;
// //       content = JSON.stringify(data.files);
// //     }
// //     if (data.type === "image" && !content) return null;
// //     if (data.type === "text" && !content.trim()) return null;

// //     const category = data.category || "Text";
// //     const now = new Date().toISOString();
// //     const duplicate = this.findDuplicate.get(data.type, content);

// //     if (duplicate) {
// //       this.moveDuplicateToTop.run(category, now, duplicate.id);
// //       return this.getItemById.get(duplicate.id);
// //     }

// //     const result = this.insertItem.run({
// //       type: data.type,
// //       category,
// //       content,
// //       pinned: 0,
// //       createdAt: now,
// //       updatedAt: now,
// //     });

// //     return this.getItemById.get(Number(result.lastInsertRowid));
// //   }

// //   getHistory() {
// //     return this.getAllItems.all();
// //   }

// //   getItem(id) {
// //     return this.getItemById.get(Number(id));
// //   }

// //   togglePin(id) {
// //     const item = this.getItem(id);
// //     if (!item) return null;

// //     const pinned = item.pinned ? 0 : 1;
// //     this.updatePinStatement.run(pinned, new Date().toISOString(), Number(id));
// //     return this.getItem(id);
// //   }

// //   deleteItem(id) {
// //     const item = this.getItem(id);
// //     if (!item) return null;
// //     this.deleteItemStatement.run(Number(id));
// //     return item;
// //   }

// //   deleteItems(ids) {
// //     const remove = this.db.transaction((itemIds) => {
// //       const removed = [];
// //       for (const id of itemIds) {
// //         const item = this.getItem(id);
// //         if (item) {
// //           this.deleteItemStatement.run(Number(id));
// //           removed.push(item);
// //         }
// //       }
// //       return removed;
// //     });
// //     return remove(ids);
// //   }

// //   clearHistory() {
// //     const items = this.getHistory();
// //     this.db.prepare("DELETE FROM clipboard_items").run();
// //     return items;
// //   }

// //   close() {
// //     if (this.db && this.db.open) this.db.close();
// //   }
// // }

// // module.exports = SmartClipDatabase;

// const Database = require("better-sqlite3");
// const fs = require("fs");
// const path = require("path");

// class SmartClipDatabase {
//   constructor(databasePath) {
//     fs.mkdirSync(path.dirname(databasePath), { recursive: true });
//     this.db = new Database(databasePath);
//     this.db.pragma("journal_mode = WAL");
//     this.db.pragma("foreign_keys = ON");
//     this.initialize();
//   }

//   initialize() {
//     this.db.exec(`
//       CREATE TABLE IF NOT EXISTS clipboard_items (
//         id INTEGER PRIMARY KEY AUTOINCREMENT,
//         type TEXT NOT NULL,
//         category TEXT NOT NULL,
//         content TEXT NOT NULL,
//         pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
//         created_at TEXT NOT NULL,
//         updated_at TEXT NOT NULL
//       );
//       CREATE INDEX IF NOT EXISTS idx_clipboard_items_created ON clipboard_items(created_at DESC);
//       CREATE INDEX IF NOT EXISTS idx_clipboard_items_category ON clipboard_items(category);
//       CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
//     `);

//     // Safe schema migration for databases created by the earlier SmartClip build.
//     const columns = this.db.prepare("PRAGMA table_info(clipboard_items)").all().map(c => c.name);
//     const migrations = {
//       file_status: "TEXT NOT NULL DEFAULT 'available'",
//       file_identity: "TEXT",
//       file_size: "INTEGER",
//       file_modified: "INTEGER",
//       file_name: "TEXT",
//       last_checked_at: "TEXT"
//     };
//     for (const [name, definition] of Object.entries(migrations)) {
//       if (!columns.includes(name)) this.db.exec(`ALTER TABLE clipboard_items ADD COLUMN ${name} ${definition}`);
//     }

//     this.insertItem = this.db.prepare(`
//       INSERT INTO clipboard_items
//       (type, category, content, pinned, created_at, updated_at, file_status, file_identity, file_size, file_modified, file_name, last_checked_at)
//       VALUES (@type, @category, @content, @pinned, @createdAt, @updatedAt, @fileStatus, @fileIdentity, @fileSize, @fileModified, @fileName, @lastCheckedAt)
//     `);
//     this.findDuplicate = this.db.prepare("SELECT id, pinned FROM clipboard_items WHERE type = ? AND content = ? LIMIT 1");
//     this.moveDuplicateToTop = this.db.prepare("UPDATE clipboard_items SET category = ?, updated_at = ? WHERE id = ?");
//     this.getAllItems = this.db.prepare("SELECT * FROM clipboard_items ORDER BY updated_at DESC, id DESC");
//     this.getItemById = this.db.prepare("SELECT * FROM clipboard_items WHERE id = ?");
//     this.updatePinStatement = this.db.prepare("UPDATE clipboard_items SET pinned = ?, updated_at = ? WHERE id = ?");
//     this.deleteItemStatement = this.db.prepare("DELETE FROM clipboard_items WHERE id = ?");
//     this.updateFileStateStatement = this.db.prepare(`
//       UPDATE clipboard_items SET content = @content, file_status = @status,
//       file_identity = COALESCE(@identity, file_identity),
//       file_size = COALESCE(@size, file_size),
//       file_modified = COALESCE(@modified, file_modified),
//       file_name = COALESCE(@name, file_name),
//       last_checked_at = @checkedAt WHERE id = @id
//     `);
//   }

//   addItem(data) {
//     if (!data || !data.type) return null;
//     let content = data.content || "";
//     let fileMeta = {};
//     if (data.type === "files") {
//       if (!Array.isArray(data.files) || !data.files.length) return null;
//       const paths = data.files.filter(f => typeof f === "string");
//       if (!paths.length) return null;
//       content = JSON.stringify(paths);
//       // File references are stored; the actual file bytes are never copied into SQLite.
//       const first = paths[0];
//       try {
//         const stat = fs.statSync(first);
//         fileMeta = {
//           fileStatus: "available",
//           fileIdentity: `${stat.dev}:${stat.ino}`,
//           fileSize: stat.size,
//           fileModified: Math.trunc(stat.mtimeMs),
//           fileName: path.basename(first),
//         };
//       } catch {
//         fileMeta = { fileStatus: "missing", fileName: path.basename(first) };
//       }
//     }
//     if (data.type === "image") {
//       // Store metadata only. The native C++ monitor sends a small JSON object;
//       // no bitmap bytes or generated image file are stored by SmartClip.
//       if (typeof content !== "string" || !content.trim()) return null;
//       try {
//         const metadata = JSON.parse(content);
//         if (metadata.kind !== "clipboard-image-metadata") return null;
//         content = JSON.stringify({
//           kind: metadata.kind,
//           width: Number(metadata.width) || null,
//           height: Number(metadata.height) || null,
//           bitDepth: Number(metadata.bitDepth) || null,
//           format: metadata.format || "DIB",
//           estimatedBytes: Number(metadata.estimatedBytes) || null
//         });
//       } catch {
//         return null;
//       }
//     }
//     if (data.type === "text" && !content.trim()) return null;

//     const now = new Date().toISOString();
//     const category = data.category || "Text";
//     const duplicate = this.findDuplicate.get(data.type, content);
//     if (duplicate) {
//       this.moveDuplicateToTop.run(category, now, duplicate.id);
//       return this.getItemById.get(duplicate.id);
//     }

//     const result = this.insertItem.run({
//       type: data.type, category, content, pinned: 0,
//       createdAt: now, updatedAt: now,
//       fileStatus: fileMeta.fileStatus || "available",
//       fileIdentity: fileMeta.fileIdentity || null,
//       fileSize: fileMeta.fileSize ?? null,
//       fileModified: fileMeta.fileModified ?? null,
//       fileName: fileMeta.fileName || null,
//       lastCheckedAt: data.type === "files" ? now : null,
//     });
//     return this.getItemById.get(Number(result.lastInsertRowid));
//   }

//   getHistory() { return this.getAllItems.all(); }
//   getItem(id) { return this.getItemById.get(Number(id)); }

//   updateFileState(id, values) {
//     this.updateFileStateStatement.run({
//       id: Number(id), content: values.content, status: values.status,
//       identity: values.identity || null, size: values.size ?? null,
//       modified: values.modified ?? null, name: values.name || null,
//       checkedAt: new Date().toISOString()
//     });
//     return this.getItem(id);
//   }

//   togglePin(id) {
//     const item = this.getItem(id);
//     if (!item) return null;
//     this.updatePinStatement.run(item.pinned ? 0 : 1, new Date().toISOString(), Number(id));
//     return this.getItem(id);
//   }
//   deleteItem(id) {
//     const item = this.getItem(id);
//     if (!item) return null;
//     this.deleteItemStatement.run(Number(id));
//     return item;
//   }
//   deleteItems(ids) {
//     return this.db.transaction((itemIds) => {
//       const removed = [];
//       for (const id of itemIds) {
//         const item = this.getItem(id);
//         if (item) { this.deleteItemStatement.run(Number(id)); removed.push(item); }
//       }
//       return removed;
//     })(ids);
//   }
//   clearHistory() {
//     const items = this.getHistory();
//     this.db.prepare("DELETE FROM clipboard_items").run();
//     return items;
//   }
//   close() { if (this.db?.open) this.db.close(); }
// }
// module.exports = SmartClipDatabase;


const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

class SmartClipDatabase {
  constructor(databasePath) {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    this.db = new Database(databasePath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.initialize();
  }

  initialize() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS clipboard_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        category TEXT NOT NULL,
        content TEXT NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_clipboard_items_created ON clipboard_items(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_clipboard_items_category ON clipboard_items(category);
      CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);

    // Safe schema migration for databases created by the earlier SmartClip build.
    const columns = this.db.prepare("PRAGMA table_info(clipboard_items)").all().map(c => c.name);
    const migrations = {
      file_status: "TEXT NOT NULL DEFAULT 'available'",
      file_identity: "TEXT",
      file_size: "INTEGER",
      file_modified: "INTEGER",
      file_name: "TEXT",
      last_checked_at: "TEXT"
    };
    for (const [name, definition] of Object.entries(migrations)) {
      if (!columns.includes(name)) this.db.exec(`ALTER TABLE clipboard_items ADD COLUMN ${name} ${definition}`);
    }

    this.insertItem = this.db.prepare(`
      INSERT INTO clipboard_items
      (type, category, content, pinned, created_at, updated_at, file_status, file_identity, file_size, file_modified, file_name, last_checked_at)
      VALUES (@type, @category, @content, @pinned, @createdAt, @updatedAt, @fileStatus, @fileIdentity, @fileSize, @fileModified, @fileName, @lastCheckedAt)
    `);
    this.findDuplicate = this.db.prepare("SELECT id, pinned FROM clipboard_items WHERE type = ? AND content = ? LIMIT 1");
    this.moveDuplicateToTop = this.db.prepare("UPDATE clipboard_items SET category = ?, updated_at = ? WHERE id = ?");
    this.getAllItems = this.db.prepare("SELECT * FROM clipboard_items ORDER BY updated_at DESC, id DESC");
    this.getItemById = this.db.prepare("SELECT * FROM clipboard_items WHERE id = ?");
    this.updatePinStatement = this.db.prepare("UPDATE clipboard_items SET pinned = ?, updated_at = ? WHERE id = ?");
    this.deleteItemStatement = this.db.prepare("DELETE FROM clipboard_items WHERE id = ?");
    this.updateFileStateStatement = this.db.prepare(`
      UPDATE clipboard_items SET content = @content, file_status = @status,
      file_identity = COALESCE(@identity, file_identity),
      file_size = COALESCE(@size, file_size),
      file_modified = COALESCE(@modified, file_modified),
      file_name = COALESCE(@name, file_name),
      last_checked_at = @checkedAt WHERE id = @id
    `);
  }

  addItem(data) {
    if (!data || !data.type) return null;
    let content = data.content || "";
    let fileMeta = {};
    if (data.type === "files") {
      if (!Array.isArray(data.files) || !data.files.length) return null;
      const paths = data.files.filter(f => typeof f === "string");
      if (!paths.length) return null;
      content = JSON.stringify(paths);
      // File references are stored; the actual file bytes are never copied into SQLite.
      const first = paths[0];
      try {
        const stat = fs.statSync(first);
        fileMeta = {
          fileStatus: "available",
          fileIdentity: `${stat.dev}:${stat.ino}`,
          fileSize: stat.size,
          fileModified: Math.trunc(stat.mtimeMs),
          fileName: path.basename(first),
        };
      } catch {
        fileMeta = { fileStatus: "missing", fileName: path.basename(first) };
      }
    }
    if (data.type === "image") {
      // Store metadata only. The native C++ monitor sends a small JSON object;
      // no bitmap bytes or generated image file are stored by SmartClip.
      if (typeof content !== "string" || !content.trim()) return null;
      try {
        const metadata = JSON.parse(content);
        if (metadata.kind !== "clipboard-image-metadata") return null;
        content = JSON.stringify({
          kind: metadata.kind,
          width: Number(metadata.width) || null,
          height: Number(metadata.height) || null,
          bitDepth: Number(metadata.bitDepth) || null,
          format: metadata.format || "DIB",
          estimatedBytes: Number(metadata.estimatedBytes) || null
        });
      } catch {
        return null;
      }
    }
    if (data.type === "text" && !content.trim()) return null;

    const now = new Date().toISOString();
    const category = data.category || "Text";
    const duplicate = this.findDuplicate.get(data.type, content);
    if (duplicate) {
      this.moveDuplicateToTop.run(category, now, duplicate.id);
      return this.getItemById.get(duplicate.id);
    }

    const result = this.insertItem.run({
      type: data.type, category, content, pinned: 0,
      createdAt: now, updatedAt: now,
      fileStatus: fileMeta.fileStatus || "available",
      fileIdentity: fileMeta.fileIdentity || null,
      fileSize: fileMeta.fileSize ?? null,
      fileModified: fileMeta.fileModified ?? null,
      fileName: fileMeta.fileName || null,
      lastCheckedAt: data.type === "files" ? now : null,
    });
    return this.getItemById.get(Number(result.lastInsertRowid));
  }

  getHistory() { return this.getAllItems.all(); }
  getItem(id) { return this.getItemById.get(Number(id)); }

  updateFileState(id, values) {
    this.updateFileStateStatement.run({
      id: Number(id), content: values.content, status: values.status,
      identity: values.identity || null, size: values.size ?? null,
      modified: values.modified ?? null, name: values.name || null,
      checkedAt: new Date().toISOString()
    });
    return this.getItem(id);
  }

  togglePin(id) {
    const item = this.getItem(id);
    if (!item) return null;
    this.updatePinStatement.run(item.pinned ? 0 : 1, new Date().toISOString(), Number(id));
    return this.getItem(id);
  }
  deleteItem(id) {
    const item = this.getItem(id);
    if (!item) return null;
    this.deleteItemStatement.run(Number(id));
    return item;
  }
  deleteItems(ids) {
    return this.db.transaction((itemIds) => {
      const removed = [];
      for (const id of itemIds) {
        const item = this.getItem(id);
        if (item) { this.deleteItemStatement.run(Number(id)); removed.push(item); }
      }
      return removed;
    })(ids);
  }
  clearHistory() {
    const items = this.getHistory();
    this.db.prepare("DELETE FROM clipboard_items").run();
    return items;
  }
  close() { if (this.db?.open) this.db.close(); }
}
module.exports = SmartClipDatabase;
