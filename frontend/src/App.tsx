// import { useEffect, useMemo, useState } from "react";
// import "./App.css";
// import "./ImagePreview.css";
// import SettingsPage, { type SmartClipSettings } from "./components/SettingsPage";

// // Metadata is retained for display; the actual image pixels are stored in SQLite.
// function getImageMetadata(content: string) {
//   try {
//     const value = JSON.parse(content);
//     if (value?.kind === "clipboard-image" || value?.kind === "clipboard-image-metadata") return value;
//   } catch {}
//   return null;
// }


// type Category =
//   | "Text"
//   | "Images"
//   | "Files"
//   | "Links"
//   | "Code";

// type ClipItem = {
//   id: string;
//   electronId?: number;
//   type?: string;
//   category: Category;
//   content: string;
//   time: string;
//   pinned: boolean;
//   imageUrl?: string;
//   fileStatus?: string;
//   filePaths?: string[];
// };

// type ElectronClipItem = {
//   id: number;
//   type: string;
//   category: string;
//   content: string;
//   time: string;
//   pinned: boolean;
//   imageUrl?: string;
//   fileStatus?: string;
//   file_status?: string;
//   filePaths?: string[];
// };

// const initialItems: ClipItem[] = [];

// const categories = [
//   { name: "All", icon: "▦" },
//   { name: "Text", icon: "T" },
//   { name: "Images", icon: "▧" },
//   { name: "Files", icon: "▤" },
//   { name: "Links", icon: "↗" },
//   { name: "Code", icon: "</>" },
// ] as const;

// const categoryColors: Record<Category, string> = {
//   Text: "text-card",
//   Images: "image-card",
//   Files: "file-card",
//   Links: "link-card",
//   Code: "code-card",
// };

// function convertClipboardItem(item: ElectronClipItem): ClipItem {
//   const allowedCategories: Category[] = [
//     "Text",
//     "Images",
//     "Files",
//     "Links",
//     "Code",
//   ];

//   const category: Category = allowedCategories.includes(
//     item.category as Category
//   )
//     ? (item.category as Category)
//     : "Text";

//   return {
//     id: `real-${item.id}`,
//     electronId: item.id,
//     type: item.type,
//     category,
//     content: item.content,
//     time: item.time,
//     pinned: item.pinned ?? false,
//     imageUrl: item.imageUrl,
//     fileStatus: item.fileStatus || item.file_status || "available",
//     filePaths: item.filePaths || (item.type === "files" ? getFileNames(item.content) : []),
//   };
// }

// function getFileNames(content: string): string[] {
//   try {
//     const parsed = JSON.parse(content);

//     if (Array.isArray(parsed)) {
//       return parsed.map(String);
//     }
//   } catch {
//     // Not a file list.
//   }

//   return [content];
// }

// function App() {
//   const [items, setItems] = useState<ClipItem[]>(initialItems);
//   const [activeCategory, setActiveCategory] = useState("All");
//   const [search, setSearch] = useState("");
//   const [view, setView] = useState<"grid" | "list">("grid");
//   const [showSettings, setShowSettings] = useState(false);
//   const [isMaximized, setIsMaximized] = useState(false);
//   const [settings, setSettings] = useState<SmartClipSettings>({
//     compactClearBehavior: "hide",
//     dragDeleteBehavior: "delete",
//     launchAtStartup: true,
//     startMinimized: true,
//     monitoringEnabled: true,
//     retentionDays: 30,
//     compactItemLimit: 20,
//     shortcut: "Ctrl+Shift+V",
//     alwaysOnTop: true,
//     defaultView: "grid",
//     compactWidth: 380,
//     compactHeight: 520,
//     imageStorageLimitMb: 1024,
//     excludePrivateContent: true,
//     theme: "dark",
//   });
//   const [settingsSaving, setSettingsSaving] = useState(false);

//   const [selectedCode, setSelectedCode] =
//     useState<ClipItem | null>(null);

//   const [selectedImage, setSelectedImage] =
//     useState<ClipItem | null>(null);

//   // Load history and listen for updates.
//   useEffect(() => {
//     let mounted = true;

//     const unsubscribeClipboard =
//       window.smartClip.onClipboardUpdate((electronItem) => {
//         if (!mounted) return;

//         const newItem = convertClipboardItem(electronItem);

//         setItems((currentItems) => [
//           newItem,
//           ...currentItems.filter(
//             (item) => item.id !== newItem.id
//           ),
//         ]);
//       });

//     const unsubscribeHistory =
//       window.smartClip.onHistoryChanged((history) => {
//         if (!mounted) return;

//         setItems(history.map(convertClipboardItem));
//       });

//     const unsubscribeSettings =
//       window.smartClip.onSettingsChanged((savedSettings) => {
//         if (!mounted) return;
//         setSettings(savedSettings);
//         setView(savedSettings.defaultView);
//       });

//     window.smartClip
//       .getSettings()
//       .then((savedSettings) => {
//         if (mounted) {
//           setSettings(savedSettings);
//           setView(savedSettings.defaultView);
//         }
//       })
//       .catch((error) => console.error("Unable to load settings:", error));

//     window.smartClip
//       .getClipboardHistory()
//       .then((history) => {
//         if (mounted) {
//           setItems(history.map(convertClipboardItem));
//         }
//       })
//       .catch((error) => {
//         console.error("Unable to load history:", error);
//       });

//     return () => {
//       mounted = false;
//       unsubscribeClipboard();
//       unsubscribeHistory();
//       unsubscribeSettings();
//     };
//   }, []);

//   const pinnedItems = useMemo(
//     () => items.filter((item) => item.pinned),
//     [items]
//   );

//   const filteredItems = useMemo(() => {
//     return items.filter((item) => {
//       const matchesCategory =
//         activeCategory === "All" ||
//         item.category === activeCategory;

//       const matchesSearch = item.content
//         .toLowerCase()
//         .includes(search.toLowerCase());

//       return matchesCategory && matchesSearch;
//     });
//   }, [items, activeCategory, search]);

//   async function updateSetting<K extends keyof SmartClipSettings>(
//     key: K,
//     value: SmartClipSettings[K]
//   ) {
//     const nextSettings = { ...settings, [key]: value };
//     setSettings(nextSettings);
//     setSettingsSaving(true);
//     try {
//       const saved = await window.smartClip.updateSettings(nextSettings);
//       setSettings(saved);
//     } catch (error) {
//       console.error("Unable to save settings:", error);
//       window.alert("Unable to save settings. Please try again.");
//       try {
//         setSettings(await window.smartClip.getSettings());
//       } catch {
//         // Keep the current UI state if settings cannot be reloaded.
//       }
//     } finally {
//       setSettingsSaving(false);
//     }
//   }

//   async function togglePin(id: string) {
//     const item = items.find((current) => current.id === id);
//     if (!item || item.electronId === undefined) return;

//     try {
//       await window.smartClip.togglePin(item.electronId);
//     } catch (error) {
//       console.error("Unable to update pinned item:", error);
//     }
//   }

//   async function deleteItem(item: ClipItem) {
//     if (item.electronId === undefined) {
//       setItems((current) =>
//         current.filter((currentItem) => currentItem.id !== item.id)
//       );
//       return;
//     }

//     try {
//       await window.smartClip.deleteItem(item.electronId);
//     } catch (error) {
//       console.error("Unable to delete item:", error);
//     }
//   }

//   async function copyItem(content: string) {
//     try {
//       await window.smartClip.selectItem(content);
//     } catch (error) {
//       console.error("Clipboard copy failed:", error);
//     }
//   }

//   async function pasteFileItem(item: ClipItem) {
//     if (item.electronId === undefined) return;
//     try {
//       await window.smartClip.selectFileItem(item.electronId);
//     } catch (error) {
//       console.error("File clipboard copy failed:", error);
//       window.alert(error instanceof Error ? error.message : "Unable to copy file reference.");
//     }
//   }

//   async function copyImageItem(item: ClipItem) {
//     if (item.electronId === undefined) {
//       console.error("Cannot copy image: missing clipboard item ID.");
//       return;
//     }

//     try {
//       const copied = await window.smartClip.copyImage(item.electronId);
//       if (!copied) {
//         console.error("Image copy was not completed.");
//       }
//     } catch (error) {
//       console.error("Image clipboard copy failed:", error);
//     }
//   }

//   function renderCard(item: ClipItem) {
//     return (
//       <article
//         className={`clip-card ${categoryColors[item.category]}`}
//         key={item.id}
//       >
//         <div className="card-top">
//           <span className="category-badge">
//             {item.category}
//           </span>

//           <button
//             className={`icon-button pin-button ${
//               item.pinned ? "pinned" : ""
//             }`}
//             title={item.pinned ? "Unpin item" : "Pin item"}
//             onClick={() => togglePin(item.id)}
//           >
//             {item.pinned ? "★" : "☆"}
//           </button>
//         </div>

//         <div className="card-content">
//           {item.category === "Images" ? (
//             <div className="main-image-card-content">
//               <button
//                 type="button"
//                 className="main-image-thumbnail-button"
//                 onClick={() => setSelectedImage(item)}
//                 title="Click to view full image"
//               >
//                 {item.imageUrl ? (
//                   <img
//                     src={item.imageUrl}
//                     alt="Clipboard image"
//                     className="main-image-thumbnail"
//                   />
//                 ) : (
//                   <div className="main-image-unavailable">
//                     <span>▧</span>
//                     <small>Preview unavailable for this older item</small>
//                     {getImageMetadata(item.content) && (
//                       <small>
//                         {getImageMetadata(item.content).width} × {getImageMetadata(item.content).height}
//                       </small>
//                     )}
//                   </div>
//                 )}
//               </button>

//               <div className="main-image-details">
//                 <strong>Clipboard image</strong>
//                 {getImageMetadata(item.content) ? (
//                   <p>
//                     {getImageMetadata(item.content).width} × {getImageMetadata(item.content).height}
//                     {" · "}{getImageMetadata(item.content).bitDepth}-bit
//                     {" · "}{getImageMetadata(item.content).format}
//                   </p>
//                 ) : (
//                   <p>Legacy image record — metadata unavailable</p>
//                 )}
//               </div>
//             </div>
//           ) : item.category === "Code" ? (
//             <button
//               type="button"
//               className="code-preview"
//               onClick={() => setSelectedCode(item)}
//               title="Click to view full code"
//             >
//               <pre>{item.content}</pre>
//               <span>View full code ↗</span>
//             </button>
//           ) : item.category === "Files" ? (
//             <div className="file-card-content">
//               {getFileNames(item.content).map((file, index) => (
//                 <p key={`${file}-${index}`} title={file}>
//                   <span>▤</span> {file.split(/[\\/]/).pop()}
//                 </p>
//               ))}
//               <small className={`file-status ${item.fileStatus || "available"}`}>
//                 {item.fileStatus === "moved" ? "Moved — location updated" :
//                  item.fileStatus === "not_found" ? "Location not found" :
//                  item.fileStatus === "drive_unavailable" ? "Drive unavailable" : "Available"}
//               </small>
//             </div>
//           ) : item.category === "Commands" ? (
//             <pre>{item.content}</pre>
//           ) : (
//             <p>{item.content}</p>
//           )}
//         </div>

//         <div className="card-footer">
//           <span className="item-time">{item.time}</span>

//           <div className="card-actions">
//             {item.category === "Files" ? (
//               <button
//                 type="button"
//                 className="icon-button"
//                 title="Copy file reference to Windows clipboard"
//                 aria-label="Copy files"
//                 onClick={() => void pasteFileItem(item)}
//               >
//                 ⧉
//               </button>
//             ) : item.category === "Images" ? (
//               <button
//                 type="button"
//                 className="icon-button"
//                 title="Copy image to Windows clipboard"
//                 aria-label="Copy image"
//                 onClick={() => void copyImageItem(item)}
//               >
//                 ⧉
//               </button>
//             ) : (
//               <button
//                 type="button"
//                 className="icon-button"
//                 title="Copy"
//                 aria-label="Copy"
//                 onClick={() => void copyItem(item.content)}
//               >
//                 ⧉
//               </button>
//             )}

//             <button
//               className="icon-button delete-button"
//               title="Delete"
//               onClick={() => void deleteItem(item)}
//             >
//               ×
//             </button>
//           </div>
//         </div>
//       </article>
//     );
//   }

//   const recentItems = filteredItems.filter(
//     (item) => activeCategory !== "All" || !item.pinned
//   );

//   return (
//     <div className="app-shell">
//       <header className="topbar">
//         <div className="brand">
//           <div className="brand-icon">S</div>

//           <span>
//             Smart<span className="brand-accent">Clip</span>
//           </span>
//         </div>

//         <div
//           className={`monitor-control ${settings.monitoringEnabled ? "is-on" : "is-off"}`}
//           role="group"
//           aria-label="Clipboard monitoring control"
//           style={{
//             display: "flex", alignItems: "center", gap: 12,
//             padding: "8px 10px 8px 14px", borderRadius: 14,
//             border: settings.monitoringEnabled ? "1px solid rgba(52,211,153,.55)" : "1px solid rgba(248,113,113,.6)",
//             background: settings.monitoringEnabled
//               ? "linear-gradient(135deg, rgba(16,185,129,.20), rgba(15,23,42,.96))"
//               : "linear-gradient(135deg, rgba(239,68,68,.22), rgba(15,23,42,.96))",
//             boxShadow: settings.monitoringEnabled
//               ? "0 0 0 1px rgba(16,185,129,.08), 0 6px 22px rgba(16,185,129,.12)"
//               : "0 0 0 1px rgba(239,68,68,.08), 0 6px 22px rgba(239,68,68,.12)",
//           }}
//         >
//           <span style={{ fontSize: 20, lineHeight: 1 }} aria-hidden="true">
//             {settings.monitoringEnabled ? "◉" : "◌"}
//           </span>
//           <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 112 }}>
//             <strong style={{ fontSize: 12, letterSpacing: ".04em", color: settings.monitoringEnabled ? "#86efac" : "#fca5a5" }}>
//               {settings.monitoringEnabled ? "CLIPBOARD CAPTURE ON" : "CLIPBOARD CAPTURE OFF"}
//             </strong>
//             <span style={{ fontSize: 11, color: "#cbd5e1" }}>
//               {settings.monitoringEnabled ? "New copies are being saved" : "New copies are not being saved"}
//             </span>
//           </div>
//           <button
//             type="button"
//             disabled={settingsSaving}
//             onClick={() => void updateSetting("monitoringEnabled", !settings.monitoringEnabled)}
//             title={settings.monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
//             aria-label={settings.monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
//             style={{
//               border: 0, borderRadius: 10, padding: "10px 14px", minWidth: 94,
//               color: "#fff", fontWeight: 800, fontSize: 12, letterSpacing: ".02em",
//               background: settings.monitoringEnabled
//                 ? "linear-gradient(135deg, #dc5656, #b91c1c)"
//                 : "linear-gradient(135deg, #16a36a, #087f5b)",
//               boxShadow: settings.monitoringEnabled
//                 ? "0 4px 14px rgba(220,86,86,.28)"
//                 : "0 4px 14px rgba(22,163,106,.28)",
//               cursor: settingsSaving ? "wait" : "pointer", whiteSpace: "nowrap",
//               opacity: settingsSaving ? .7 : 1,
//             }}
//           >
//             {settingsSaving ? "SAVING…" : settings.monitoringEnabled ? "Ⅱ  STOP" : "▶  START"}
//           </button>
//         </div>

//         <div className="topbar-actions">
//           <button
//             className="icon-button header-button"
//             title="Settings"
//             onClick={() => setShowSettings(!showSettings)}
//           >
//             ⚙
//           </button>

//           <button
//             className="window-control"
//             title="Minimize"
//             aria-label="Minimize window"
//             onClick={() => void window.smartClip.minimizeMainWindow()}
//           >
//             −
//           </button>

//           <button
//             className="window-control"
//             title={isMaximized ? "Restore" : "Maximize"}
//             aria-label={isMaximized ? "Restore window" : "Maximize window"}
//             onClick={async () => {
//               try {
//                 const maximized = await window.smartClip.toggleMainWindowMaximize();
//                 setIsMaximized(maximized);
//               } catch (error) {
//                 console.error("Unable to toggle window size:", error);
//               }
//             }}
//           >
//             {isMaximized ? "❐" : "□"}
//           </button>

//           <button
//             className="window-control close-control"
//             title="Close"
//             aria-label="Close window"
//             onClick={() => void window.smartClip.closeMainWindow()}
//           >
//             ×
//           </button>
//         </div>
//       </header>

//       <main className="main-content">
//         <section className="welcome-section">
//           <div>
//             <p className="eyebrow">YOUR WORKSPACE</p>

//             <h1>
//               {showSettings ? "Settings" : "Clipboard History"}
//             </h1>

//             <p className="welcome-description">
//               {showSettings
//                 ? "Manage your SmartClip preferences."
//                 : "Everything you copy, organized in one place."}
//             </p>
//           </div>

//           <div className="history-count">
//             <span className="count-number">{items.length}</span>
//             <span className="count-label">Total items</span>
//           </div>
//         </section>

//         {showSettings ? (
//           <SettingsPage
//             settings={settings}
//             saving={settingsSaving}
//             onChange={updateSetting}
//             onBack={() => setShowSettings(false)}
//           />
//         ) : (
//           <>
//             <section className="toolbar">
//               <div className="search-box">
//                 <span className="search-icon">⌕</span>

//                 <input
//                   type="text"
//                   placeholder="Search your clipboard..."
//                   value={search}
//                   onChange={(event) =>
//                     setSearch(event.target.value)
//                   }
//                 />

//                 <span className="search-shortcut">LIVE</span>
//               </div>

//               <div className="view-switch">
//                 <button
//                   className={view === "grid" ? "active" : ""}
//                   onClick={() => setView("grid")}
//                   title="Card View"
//                 >
//                   ▦
//                 </button>

//                 <button
//                   className={view === "list" ? "active" : ""}
//                   onClick={() => setView("list")}
//                   title="List View"
//                 >
//                   ☰
//                 </button>
//               </div>
//             </section>

//             <nav className="category-tabs">
//               {categories.map((category) => (
//                 <button
//                   key={category.name}
//                   className={
//                     activeCategory === category.name
//                       ? "category-tab active"
//                       : "category-tab"
//                   }
//                   onClick={() =>
//                     setActiveCategory(category.name)
//                   }
//                 >
//                   <span>{category.icon}</span>
//                   {category.name}
//                 </button>
//               ))}
//             </nav>

//             {pinnedItems.length > 0 &&
//               activeCategory === "All" &&
//               !search && (
//                 <section className="history-section">
//                   <div className="section-heading">
//                     <div>
//                       <span className="section-icon pinned-icon">
//                         ★
//                       </span>
//                       <h2>Pinned items</h2>
//                     </div>

//                     <span className="section-count">
//                       {pinnedItems.length}
//                     </span>
//                   </div>

//                   <div className={`items-container ${view}`}>
//                     {pinnedItems.map(renderCard)}
//                   </div>
//                 </section>
//               )}

//             <section className="history-section recent-section">
//               <div className="section-heading">
//                 <div>
//                   <span className="section-icon recent-icon">
//                     ◷
//                   </span>

//                   <h2>
//                     {activeCategory === "All"
//                       ? "Recent clips"
//                       : `${activeCategory} clips`}
//                   </h2>
//                 </div>

//                 <span className="section-count">
//                   {recentItems.length}
//                 </span>
//               </div>

//               {recentItems.length > 0 ? (
//                 <div className={`items-container ${view}`}>
//                   {recentItems.map(renderCard)}
//                 </div>
//               ) : (
//                 <div className="empty-state">
//                   <div className="empty-icon">⌕</div>
//                   <h3>No clips found</h3>
//                   <p>Try another search or category.</p>
//                 </div>
//               )}
//             </section>
//           </>
//         )}
//       </main>

//       {selectedCode && (
//         <div
//           className="code-modal-overlay"
//           onClick={() => setSelectedCode(null)}
//         >
//           <div
//             className="code-modal"
//             role="dialog"
//             aria-modal="true"
//             aria-label="Full code preview"
//             onClick={(event) => event.stopPropagation()}
//           >
//             <div className="code-modal-header">
//               <div>
//                 <span className="code-modal-label">
//                   CODE SNIPPET
//                 </span>
//                 <h2>Full Code Preview</h2>
//               </div>

//               <button
//                 className="icon-button modal-close-button"
//                 onClick={() => setSelectedCode(null)}
//                 title="Close"
//               >
//                 ×
//               </button>
//             </div>

//             <div className="code-modal-content">
//               <pre>{selectedCode.content}</pre>
//             </div>

//             <div className="code-modal-footer">
//               <span>{selectedCode.time}</span>

//               <div>
//                 <button
//                   className="modal-secondary-button"
//                   onClick={() => setSelectedCode(null)}
//                 >
//                   Close
//                 </button>

//                 <button
//                   className="modal-copy-button"
//                   onClick={() => copyItem(selectedCode.content)}
//                 >
//                   ⧉ Copy Code
//                 </button>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {selectedImage && (
//         <div
//           className="image-preview-overlay"
//           onClick={() => setSelectedImage(null)}
//         >
//           <div
//             className="image-preview-modal"
//             role="dialog"
//             aria-modal="true"
//             aria-label="Image preview"
//             onClick={(event) => event.stopPropagation()}
//           >
//             <div className="image-preview-header">
//               <div>
//                 <span>IMAGE PREVIEW</span>
//                 <h2>Clipboard image</h2>
//               </div>

//               <button
//                 onClick={() => setSelectedImage(null)}
//                 title="Close"
//               >
//                 ×
//               </button>
//             </div>

//             <div className="image-preview-body">
//               {selectedImage.imageUrl ? (
//                 <img
//                   src={selectedImage.imageUrl}
//                   alt="Full clipboard preview"
//                 />
//               ) : (
//                 <div className="main-image-unavailable">
//                   <span>▧</span>
//                   <strong>Image preview is unavailable for this older item</strong>
//                   {getImageMetadata(selectedImage.content) && (
//                     <p>
//                       Dimensions: {getImageMetadata(selectedImage.content).width} × {getImageMetadata(selectedImage.content).height}<br />
//                       Bit depth: {getImageMetadata(selectedImage.content).bitDepth}<br />
//                       Format: {getImageMetadata(selectedImage.content).format}<br />
//                       Approx. clipboard size: {getImageMetadata(selectedImage.content).estimatedBytes} bytes
//                     </p>
//                   )}
//                 </div>
//               )}
//             </div>

//             <div className="image-preview-footer">
//               <span>Image preview</span>

//               <button
//                 onClick={() => setSelectedImage(null)}
//               >
//                 Close
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       <footer className="app-footer">
//         <div>
//           <span className="footer-dot" />
//           SmartClip is running
//         </div>

//         <span>Local storage · Private by design</span>
//       </footer>
//     </div>
//   );
// }

// export default App;


// // File tracking status helper. Use inside the file-history card when rendering file items:
// // <FileAvailabilityStatus status={item.fileStatus || item.file_status || "available"} />
// export function FileAvailabilityStatus({ status }: {
//   status: "available" | "moved" | "not_found" | "drive_unavailable";
// }) {
//   const labels = {
//     available: "Available",
//     moved: "Moved — location updated",
//     not_found: "Location Not Found",
//     drive_unavailable: "Drive Unavailable",
//   };
//   const styles = {
//     available: "text-emerald-400",
//     moved: "text-sky-400",
//     not_found: "text-red-400",
//     drive_unavailable: "text-amber-400",
//   };
//   return <span className={`text-xs font-medium ${styles[status]}`}>{labels[status]}</span>;
// }



import { useEffect, useMemo, useState } from "react";
import "./App.css";
import "./ImagePreview.css";
import SettingsPage, { type SmartClipSettings } from "./components/SettingsPage";

// Metadata is retained for display; the actual image pixels are stored in SQLite.
function getImageMetadata(content: string) {
  try {
    const value = JSON.parse(content);
    if (value?.kind === "clipboard-image" || value?.kind === "clipboard-image-metadata") return value;
  } catch {}
  return null;
}


type Category =
  | "Text"
  | "Images"
  | "Files"
  | "Links"
  | "Code";

type ClipItem = {
  id: string;
  electronId?: number;
  type?: string;
  category: Category;
  content: string;
  time: string;
  dateKey: string;
  pinned: boolean;
  imageUrl?: string;
  fileStatus?: string;
  filePaths?: string[];
};

type ElectronClipItem = {
  id: number;
  type: string;
  category: string;
  content: string;
  time: string;
  updated_at?: string;
  pinned: boolean;
  imageUrl?: string;
  fileStatus?: string;
  file_status?: string;
  filePaths?: string[];
};

const initialItems: ClipItem[] = [];

const categories = [
  { name: "All", icon: "▦" },
  { name: "Text", icon: "T" },
  { name: "Images", icon: "▧" },
  { name: "Files", icon: "▤" },
  { name: "Links", icon: "↗" },
  { name: "Code", icon: "</>" },
] as const;

const categoryColors: Record<Category, string> = {
  Text: "text-card",
  Images: "image-card",
  Files: "file-card",
  Links: "link-card",
  Code: "code-card",
};

function getLocalDateKey(value?: string): string {
  if (!value) return "unknown";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "unknown";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function convertClipboardItem(item: ElectronClipItem): ClipItem {
  const allowedCategories: Category[] = [
    "Text",
    "Images",
    "Files",
    "Links",
    "Code",
  ];

  const category: Category = allowedCategories.includes(
    item.category as Category
  )
    ? (item.category as Category)
    : "Text";

  return {
    id: `real-${item.id}`,
    electronId: item.id,
    type: item.type,
    category,
    content: item.content,
    time: item.time,
    dateKey: getLocalDateKey(item.updated_at),
    pinned: item.pinned ?? false,
    imageUrl: item.imageUrl,
    fileStatus: item.fileStatus || item.file_status || "available",
    filePaths: item.filePaths || (item.type === "files" ? getFileNames(item.content) : []),
  };
}

function getFileNames(content: string): string[] {
  try {
    const parsed = JSON.parse(content);

    if (Array.isArray(parsed)) {
      return parsed.map(String);
    }
  } catch {
    // Not a file list.
  }

  return [content];
}

function App() {
  const [items, setItems] = useState<ClipItem[]>(initialItems);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showSettings, setShowSettings] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [settings, setSettings] = useState<SmartClipSettings>({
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
  });
  const [settingsSaving, setSettingsSaving] = useState(false);

  const [selectedCode, setSelectedCode] =
    useState<ClipItem | null>(null);

  const [selectedImage, setSelectedImage] =
    useState<ClipItem | null>(null);

  // Each date shows up to 9 clips initially. Users can expand a date to see all clips.
  const [expandedDates, setExpandedDates] = useState<string[]>([]);

  function toggleDateExpanded(dateKey: string) {
    setExpandedDates((current) =>
      current.includes(dateKey)
        ? current.filter((key) => key !== dateKey)
        : [...current, dateKey]
    );
  }

  // Load history and listen for updates.
  useEffect(() => {
    let mounted = true;

    const unsubscribeClipboard =
      window.smartClip.onClipboardUpdate((electronItem) => {
        if (!mounted) return;

        const newItem = convertClipboardItem(electronItem);

        setItems((currentItems) => [
          newItem,
          ...currentItems.filter(
            (item) => item.id !== newItem.id
          ),
        ]);
      });

    const unsubscribeHistory =
      window.smartClip.onHistoryChanged((history) => {
        if (!mounted) return;

        setItems(history.map(convertClipboardItem));
      });

    const unsubscribeSettings =
      window.smartClip.onSettingsChanged((savedSettings) => {
        if (!mounted) return;
        setSettings(savedSettings);
        setView(savedSettings.defaultView);
      });

    window.smartClip
      .getSettings()
      .then((savedSettings) => {
        if (mounted) {
          setSettings(savedSettings);
          setView(savedSettings.defaultView);
        }
      })
      .catch((error) => console.error("Unable to load settings:", error));

    window.smartClip
      .getClipboardHistory()
      .then((history) => {
        if (mounted) {
          setItems(history.map(convertClipboardItem));
        }
      })
      .catch((error) => {
        console.error("Unable to load history:", error);
      });

    return () => {
      mounted = false;
      unsubscribeClipboard();
      unsubscribeHistory();
      unsubscribeSettings();
    };
  }, []);

  const pinnedItems = useMemo(
    () => items.filter((item) => item.pinned),
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "All" ||
        item.category === activeCategory;

      const matchesSearch = item.content
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [items, activeCategory, search]);

  async function updateSetting<K extends keyof SmartClipSettings>(
    key: K,
    value: SmartClipSettings[K]
  ) {
    const nextSettings = { ...settings, [key]: value };
    setSettings(nextSettings);
    setSettingsSaving(true);
    try {
      const saved = await window.smartClip.updateSettings(nextSettings);
      setSettings(saved);
    } catch (error) {
      console.error("Unable to save settings:", error);
      window.alert("Unable to save settings. Please try again.");
      try {
        setSettings(await window.smartClip.getSettings());
      } catch {
        // Keep the current UI state if settings cannot be reloaded.
      }
    } finally {
      setSettingsSaving(false);
    }
  }

  async function togglePin(id: string) {
    const item = items.find((current) => current.id === id);
    if (!item || item.electronId === undefined) return;

    try {
      await window.smartClip.togglePin(item.electronId);
    } catch (error) {
      console.error("Unable to update pinned item:", error);
    }
  }

  async function deleteItem(item: ClipItem) {
    if (item.electronId === undefined) {
      setItems((current) =>
        current.filter((currentItem) => currentItem.id !== item.id)
      );
      return;
    }

    try {
      await window.smartClip.deleteItem(item.electronId);
    } catch (error) {
      console.error("Unable to delete item:", error);
    }
  }

  async function deleteDateItems(dateKey: string) {
    const dateItems = items.filter((item) => item.dateKey === dateKey);
    if (dateItems.length === 0) return;

    const dateLabel =
      dateKey === "unknown"
        ? "Unknown Date"
        : new Date(`${dateKey}T12:00:00`).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
          });

    const confirmed = window.confirm(
      `Delete all ${dateItems.length} clipboard items from ${dateLabel}?\n\nThis includes pinned items. This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const ids = dateItems
        .filter((item) => item.electronId !== undefined)
        .map((item) => item.electronId as number);

      await Promise.all(ids.map((id) => window.smartClip.deleteItem(id)));
    } catch (error) {
      console.error("Unable to delete date history:", error);
      window.alert("Unable to delete all items for this date. Please try again.");
    }
  }

  async function copyItem(content: string) {
    try {
      await window.smartClip.selectItem(content);
    } catch (error) {
      console.error("Clipboard copy failed:", error);
    }
  }

  async function pasteFileItem(item: ClipItem) {
    if (item.electronId === undefined) return;
    try {
      await window.smartClip.selectFileItem(item.electronId);
    } catch (error) {
      console.error("File clipboard copy failed:", error);
      window.alert(error instanceof Error ? error.message : "Unable to copy file reference.");
    }
  }

  async function copyImageItem(item: ClipItem) {
    if (item.electronId === undefined) {
      console.error("Cannot copy image: missing clipboard item ID.");
      return;
    }

    try {
      const copied = await window.smartClip.copyImage(item.electronId);
      if (!copied) {
        console.error("Image copy was not completed.");
      }
    } catch (error) {
      console.error("Image clipboard copy failed:", error);
    }
  }

  function renderCard(item: ClipItem) {
    return (
      <article
        className={`clip-card ${categoryColors[item.category]}`}
        key={item.id}
      >
        <div className="card-top">
          <span className="category-badge">
            {item.category}
          </span>

          <button
            className={`icon-button pin-button ${
              item.pinned ? "pinned" : ""
            }`}
            title={item.pinned ? "Unpin item" : "Pin item"}
            onClick={() => togglePin(item.id)}
          >
            {item.pinned ? "★" : "☆"}
          </button>
        </div>

        <div className="card-content">
          {item.category === "Images" ? (
            <div className="main-image-card-content">
              <button
                type="button"
                className="main-image-thumbnail-button"
                onClick={() => setSelectedImage(item)}
                title="Click to view full image"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt="Clipboard image"
                    className="main-image-thumbnail"
                  />
                ) : (
                  <div className="main-image-unavailable">
                    <span>▧</span>
                    <small>Preview unavailable for this older item</small>
                    {getImageMetadata(item.content) && (
                      <small>
                        {getImageMetadata(item.content).width} × {getImageMetadata(item.content).height}
                      </small>
                    )}
                  </div>
                )}
              </button>

              <div className="main-image-details">
                <strong>Clipboard image</strong>
                {getImageMetadata(item.content) ? (
                  <p>
                    {getImageMetadata(item.content).width} × {getImageMetadata(item.content).height}
                    {" · "}{getImageMetadata(item.content).bitDepth}-bit
                    {" · "}{getImageMetadata(item.content).format}
                  </p>
                ) : (
                  <p>Legacy image record — metadata unavailable</p>
                )}
              </div>
            </div>
          ) : item.category === "Code" ? (
            <button
              type="button"
              className="code-preview"
              onClick={() => setSelectedCode(item)}
              title="Click to view full code"
            >
              <pre>{item.content}</pre>
              <span>View full code ↗</span>
            </button>
          ) : item.category === "Files" ? (
            <div className="file-card-content">
              {getFileNames(item.content).map((file, index) => (
                <p key={`${file}-${index}`} title={file}>
                  <span>▤</span> {file.split(/[\\/]/).pop()}
                </p>
              ))}
              <small className={`file-status ${item.fileStatus || "available"}`}>
                {item.fileStatus === "moved" ? "Moved — location updated" :
                 item.fileStatus === "not_found" ? "Location not found" :
                 item.fileStatus === "drive_unavailable" ? "Drive unavailable" : "Available"}
              </small>
            </div>
          ) : item.category === "Commands" ? (
            <pre>{item.content}</pre>
          ) : (
            <p>{item.content}</p>
          )}
        </div>

        <div className="card-footer">
          <span className="item-time">{item.time}</span>

          <div className="card-actions">
            {item.category === "Files" ? (
              <button
                type="button"
                className="icon-button"
                title="Copy file reference to Windows clipboard"
                aria-label="Copy files"
                onClick={() => void pasteFileItem(item)}
              >
                ⧉
              </button>
            ) : item.category === "Images" ? (
              <button
                type="button"
                className="icon-button"
                title="Copy image to Windows clipboard"
                aria-label="Copy image"
                onClick={() => void copyImageItem(item)}
              >
                ⧉
              </button>
            ) : (
              <button
                type="button"
                className="icon-button"
                title="Copy"
                aria-label="Copy"
                onClick={() => void copyItem(item.content)}
              >
                ⧉
              </button>
            )}

            <button
              className="icon-button delete-button"
              title="Delete"
              onClick={() => void deleteItem(item)}
            >
              ×
            </button>
          </div>
        </div>
      </article>
    );
  }

  const recentItems = filteredItems.filter(
    (item) => activeCategory !== "All" || !item.pinned
  );

  const groupedRecentItems = useMemo(() => {
    const groups = new Map<string, ClipItem[]>();

    for (const item of recentItems) {
      const group = groups.get(item.dateKey) || [];
      group.push(item);
      groups.set(item.dateKey, group);
    }

    return Array.from(groups.entries()).map(([dateKey, dateItems]) => {
      let label = "Unknown Date";

      if (dateKey !== "unknown") {
        const date = new Date(`${dateKey}T12:00:00`);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        const todayKey = getLocalDateKey(today.toISOString());
        const yesterdayKey = getLocalDateKey(yesterday.toISOString());

        if (dateKey === todayKey) {
          label = "Today";
        } else if (dateKey === yesterdayKey) {
          label = "Yesterday";
        } else {
          label = date.toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          });
        }
      }

      return { dateKey, label, items: dateItems };
    });
  }, [recentItems]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">S</div>

          <span>
            Smart<span className="brand-accent">Clip</span>
          </span>
        </div>

        <div
          className={`monitor-control ${settings.monitoringEnabled ? "is-on" : "is-off"}`}
          role="group"
          aria-label="Clipboard monitoring control"
          style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "8px 10px 8px 14px", borderRadius: 14,
            border: settings.monitoringEnabled ? "1px solid rgba(52,211,153,.55)" : "1px solid rgba(248,113,113,.6)",
            background: settings.monitoringEnabled
              ? "linear-gradient(135deg, rgba(16,185,129,.20), rgba(15,23,42,.96))"
              : "linear-gradient(135deg, rgba(239,68,68,.22), rgba(15,23,42,.96))",
            boxShadow: settings.monitoringEnabled
              ? "0 0 0 1px rgba(16,185,129,.08), 0 6px 22px rgba(16,185,129,.12)"
              : "0 0 0 1px rgba(239,68,68,.08), 0 6px 22px rgba(239,68,68,.12)",
          }}
        >
          <span style={{ fontSize: 20, lineHeight: 1 }} aria-hidden="true">
            {settings.monitoringEnabled ? "◉" : "◌"}
          </span>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 112 }}>
            <strong style={{ fontSize: 12, letterSpacing: ".04em", color: settings.monitoringEnabled ? "#86efac" : "#fca5a5" }}>
              {settings.monitoringEnabled ? "CLIPBOARD CAPTURE ON" : "CLIPBOARD CAPTURE OFF"}
            </strong>
            <span style={{ fontSize: 11, color: "#cbd5e1" }}>
              {settings.monitoringEnabled ? "New copies are being saved" : "New copies are not being saved"}
            </span>
          </div>
          <button
            type="button"
            disabled={settingsSaving}
            onClick={() => void updateSetting("monitoringEnabled", !settings.monitoringEnabled)}
            title={settings.monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
            aria-label={settings.monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
            style={{
              border: 0, borderRadius: 10, padding: "10px 14px", minWidth: 94,
              color: "#fff", fontWeight: 800, fontSize: 12, letterSpacing: ".02em",
              background: settings.monitoringEnabled
                ? "linear-gradient(135deg, #dc5656, #b91c1c)"
                : "linear-gradient(135deg, #16a36a, #087f5b)",
              boxShadow: settings.monitoringEnabled
                ? "0 4px 14px rgba(220,86,86,.28)"
                : "0 4px 14px rgba(22,163,106,.28)",
              cursor: settingsSaving ? "wait" : "pointer", whiteSpace: "nowrap",
              opacity: settingsSaving ? .7 : 1,
            }}
          >
            {settingsSaving ? "SAVING…" : settings.monitoringEnabled ? "Ⅱ  STOP" : "▶  START"}
          </button>
        </div>

        <div className="topbar-actions">
          <button
            className="icon-button header-button"
            title="Settings"
            onClick={() => setShowSettings(!showSettings)}
          >
            ⚙
          </button>

          <button
            className="window-control"
            title="Minimize"
            aria-label="Minimize window"
            onClick={() => void window.smartClip.minimizeMainWindow()}
          >
            −
          </button>

          <button
            className="window-control"
            title={isMaximized ? "Restore" : "Maximize"}
            aria-label={isMaximized ? "Restore window" : "Maximize window"}
            onClick={async () => {
              try {
                const maximized = await window.smartClip.toggleMainWindowMaximize();
                setIsMaximized(maximized);
              } catch (error) {
                console.error("Unable to toggle window size:", error);
              }
            }}
          >
            {isMaximized ? "❐" : "□"}
          </button>

          <button
            className="window-control close-control"
            title="Close"
            aria-label="Close window"
            onClick={() => void window.smartClip.closeMainWindow()}
          >
            ×
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR WORKSPACE</p>

            <h1>
              {showSettings ? "Settings" : "Clipboard History"}
            </h1>

            <p className="welcome-description">
              {showSettings
                ? "Manage your SmartClip preferences."
                : "Everything you copy, organized in one place."}
            </p>
          </div>

          <div className="history-count">
            <span className="count-number">{items.length}</span>
            <span className="count-label">Total items</span>
          </div>
        </section>

        {showSettings ? (
          <SettingsPage
            settings={settings}
            saving={settingsSaving}
            onChange={updateSetting}
            onBack={() => setShowSettings(false)}
          />
        ) : (
          <>
            <section className="toolbar">
              <div className="search-box">
                <span className="search-icon">⌕</span>

                <input
                  type="text"
                  placeholder="Search your clipboard..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />

                <span className="search-shortcut">LIVE</span>
              </div>

              <div className="view-switch">
                <button
                  className={view === "grid" ? "active" : ""}
                  onClick={() => setView("grid")}
                  title="Card View"
                >
                  ▦
                </button>

                <button
                  className={view === "list" ? "active" : ""}
                  onClick={() => setView("list")}
                  title="List View"
                >
                  ☰
                </button>
              </div>
            </section>

            <nav className="category-tabs">
              {categories.map((category) => (
                <button
                  key={category.name}
                  className={
                    activeCategory === category.name
                      ? "category-tab active"
                      : "category-tab"
                  }
                  onClick={() =>
                    setActiveCategory(category.name)
                  }
                >
                  <span>{category.icon}</span>
                  {category.name}
                </button>
              ))}
            </nav>

            {pinnedItems.length > 0 &&
              activeCategory === "All" &&
              !search && (
                <section className="history-section">
                  <div className="section-heading">
                    <div>
                      <span className="section-icon pinned-icon">
                        ★
                      </span>
                      <h2>Pinned items</h2>
                    </div>

                    <span className="section-count">
                      {pinnedItems.length}
                    </span>
                  </div>

                  <div className={`items-container ${view}`}>
                    {pinnedItems.map(renderCard)}
                  </div>
                </section>
              )}

            <section className="history-section recent-section">
              <div className="section-heading">
                <div>
                  <span className="section-icon recent-icon">
                    ◷
                  </span>

                  <h2>
                    {activeCategory === "All"
                      ? "Recent clips"
                      : `${activeCategory} clips`}
                  </h2>
                </div>

                <span className="section-count">
                  {recentItems.length}
                </span>
              </div>

              {groupedRecentItems.length > 0 ? (
                <div className="date-groups">
                  {groupedRecentItems.map((group) => {
                    const isExpanded = expandedDates.includes(group.dateKey);
                    const visibleItems = isExpanded
                      ? group.items
                      : group.items.slice(0, 9);
                    const hiddenCount = group.items.length - visibleItems.length;

                    return (
                      <section className="date-group" key={group.dateKey}>
                        <div className="date-group-heading">
                          <div>
                            <span className="date-group-icon">▦</span>
                            <h3>{group.label}</h3>
                            <span className="section-count">
                              {group.items.length}
                            </span>
                          </div>

                          <button
                            type="button"
                            className="date-delete-button"
                            onClick={() => void deleteDateItems(group.dateKey)}
                            title={`Delete all clips from ${group.label}`}
                          >
                            <span>×</span> Delete day
                          </button>
                        </div>

                        <div className={`items-container ${view}`}>
                          {visibleItems.map(renderCard)}
                        </div>

                        {group.items.length > 9 && (
                          <button
                            type="button"
                            className="date-expand-button"
                            onClick={() => toggleDateExpanded(group.dateKey)}
                            aria-expanded={isExpanded}
                            title={isExpanded ? "Show only 9 clips" : "Show all clips for this date"}
                          >
                            <span className={`date-expand-arrow ${isExpanded ? "expanded" : ""}`}>
                              ▾
                            </span>
                            {isExpanded
                              ? "Show less"
                              : `Show all ${group.items.length} clips (${hiddenCount} more)`}
                          </button>
                        )}
                      </section>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">⌕</div>
                  <h3>No clips found</h3>
                  <p>Try another search or category.</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {selectedCode && (
        <div
          className="code-modal-overlay"
          onClick={() => setSelectedCode(null)}
        >
          <div
            className="code-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Full code preview"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="code-modal-header">
              <div>
                <span className="code-modal-label">
                  CODE SNIPPET
                </span>
                <h2>Full Code Preview</h2>
              </div>

              <button
                className="icon-button modal-close-button"
                onClick={() => setSelectedCode(null)}
                title="Close"
              >
                ×
              </button>
            </div>

            <div className="code-modal-content">
              <pre>{selectedCode.content}</pre>
            </div>

            <div className="code-modal-footer">
              <span>{selectedCode.time}</span>

              <div>
                <button
                  className="modal-secondary-button"
                  onClick={() => setSelectedCode(null)}
                >
                  Close
                </button>

                <button
                  className="modal-copy-button"
                  onClick={() => copyItem(selectedCode.content)}
                >
                  ⧉ Copy Code
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedImage && (
        <div
          className="image-preview-overlay"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="image-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Image preview"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="image-preview-header">
              <div>
                <span>IMAGE PREVIEW</span>
                <h2>Clipboard image</h2>
              </div>

              <button
                onClick={() => setSelectedImage(null)}
                title="Close"
              >
                ×
              </button>
            </div>

            <div className="image-preview-body">
              {selectedImage.imageUrl ? (
                <img
                  src={selectedImage.imageUrl}
                  alt="Full clipboard preview"
                />
              ) : (
                <div className="main-image-unavailable">
                  <span>▧</span>
                  <strong>Image preview is unavailable for this older item</strong>
                  {getImageMetadata(selectedImage.content) && (
                    <p>
                      Dimensions: {getImageMetadata(selectedImage.content).width} × {getImageMetadata(selectedImage.content).height}<br />
                      Bit depth: {getImageMetadata(selectedImage.content).bitDepth}<br />
                      Format: {getImageMetadata(selectedImage.content).format}<br />
                      Approx. clipboard size: {getImageMetadata(selectedImage.content).estimatedBytes} bytes
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="image-preview-footer">
              <span>Image preview</span>

              <button
                onClick={() => setSelectedImage(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="app-footer">
        <div>
          <span className="footer-dot" />
          SmartClip is running
        </div>

        <span>Local storage · Private by design</span>
      </footer>
    </div>
  );
}

export default App;


// File tracking status helper. Use inside the file-history card when rendering file items:
// <FileAvailabilityStatus status={item.fileStatus || item.file_status || "available"} />
export function FileAvailabilityStatus({ status }: {
  status: "available" | "moved" | "not_found" | "drive_unavailable";
}) {
  const labels = {
    available: "Available",
    moved: "Moved — location updated",
    not_found: "Location Not Found",
    drive_unavailable: "Drive Unavailable",
  };
  const styles = {
    available: "text-emerald-400",
    moved: "text-sky-400",
    not_found: "text-red-400",
    drive_unavailable: "text-amber-400",
  };
  return <span className={`text-xs font-medium ${styles[status]}`}>{labels[status]}</span>;
}
