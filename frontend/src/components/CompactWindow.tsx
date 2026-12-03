// import {
//   useCallback,
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from "react";

// import "../styles/CompactWindow.css";

// type Category =
//   | "Text"
//   | "Images"
//   | "Files"
//   | "Links"
//   | "Code"
//   | "Email"
//   | "Phone"
//   | "Documents"
//   | "Tables"
//   | "Colors"
//   | "Dates"
//   | "Commands";

// type CompactItem = {
//   id: number;
//   type?: string;
//   category: Category;
//   content: string;
//   time: string;
//   pinned?: boolean;
//   imageUrl?: string;
// };

// type DragState = {
//   id: number;
//   startX: number;
//   startY: number;
//   offsetX: number;
//   dragging: boolean;
//   leftWindow: boolean;
// };

// const categories: Array<"All" | Category> = [
//   "All", "Text", "Images", "Files", "Links",
//   "Code", "Email", "Phone", "Documents",
//   "Tables", "Colors", "Dates", "Commands",
// ];

// const categoryClass: Record<Category, string> = {
//   Text: "compact-text",
//   Code: "compact-code",
//   Links: "compact-links",
//   Files: "compact-files",
//   Images: "compact-images",
//   Commands: "compact-commands",
//   Email: "compact-email",
//   Phone: "compact-phone",
//   Documents: "compact-documents",
//   Tables: "compact-tables",
//   Colors: "compact-colors",
//   Dates: "compact-dates",
// };

// const categoryTabClass: Record<Category, string> = {
//   Text: "tab-text",
//   Code: "tab-code",
//   Links: "tab-links",
//   Files: "tab-files",
//   Images: "tab-images",
//   Commands: "tab-commands",
//   Email: "tab-email",
//   Phone: "tab-phone",
//   Documents: "tab-documents",
//   Tables: "tab-tables",
//   Colors: "tab-colors",
//   Dates: "tab-dates",
// };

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

// function mergeItems(
//   currentItems: CompactItem[],
//   historyItems: CompactItem[]
// ): CompactItem[] {
//   const merged = new Map<number, CompactItem>();

//   currentItems.forEach((item) => merged.set(item.id, item));

//   historyItems.forEach((item) => {
//     if (!merged.has(item.id)) {
//       merged.set(item.id, item);
//     }
//   });

//   return Array.from(merged.values());
// }

// function CompactWindow() {
//   const [items, setItems] = useState<CompactItem[]>([]);
//   const [activeCategory, setActiveCategory] =
//     useState<"All" | Category>("All");

//   const [search, setSearch] = useState("");
//   const [selectedIndex, setSelectedIndex] = useState(0);

//   const [previewItem, setPreviewItem] =
//     useState<CompactItem | null>(null);

//   const [pendingDeleteId, setPendingDeleteId] =
//     useState<number | null>(null);

//   const [deleteDirection, setDeleteDirection] =
//     useState<"left" | "right">("right");

//   const [isSelecting, setIsSelecting] = useState(false);
//   const [isClearing, setIsClearing] = useState(false);
//   const [monitoringEnabled, setMonitoringEnabled] = useState(true);
//   const [isUpdatingMonitoring, setIsUpdatingMonitoring] = useState(false);

//   const dragRef = useRef<DragState | null>(null);

//   // ------------------------------------------------
//   // Load history and subscribe to updates
//   // ------------------------------------------------

//   useEffect(() => {
//     let mounted = true;

//     const unsubscribeClipboard =
//       window.smartClip.onClipboardUpdate((item) => {
//         if (!mounted) return;

//         const newItem: CompactItem = {
//           ...item,
//           category: item.category as Category,
//         };

//         setItems((current) => [
//           newItem,
//           ...current.filter(
//             (existing) => existing.id !== newItem.id
//           ),
//         ]);

//         setSelectedIndex(0);
//       });

//     const unsubscribeHistory =
//       window.smartClip.onHistoryChanged((history) => {
//         if (!mounted) return;

//         setItems(
//           history.map((item) => ({
//             ...item,
//             category: item.category as Category,
//           }))
//         );

//         setPendingDeleteId(null);
//       });

//     const unsubscribeSettings =
//       window.smartClip.onSettingsChanged((settings) => {
//         if (mounted) setMonitoringEnabled(settings.monitoringEnabled);
//       });

//     window.smartClip
//       .getSettings()
//       .then((settings) => {
//         if (mounted) setMonitoringEnabled(settings.monitoringEnabled);
//       })
//       .catch((error) => console.error("Unable to load monitoring setting:", error));

//     window.smartClip
//       .getClipboardHistory()
//       .then((history) => {
//         if (!mounted) return;

//         setItems((current) =>
//           mergeItems(
//             current,
//             history.map((item) => ({
//               ...item,
//               category: item.category as Category,
//             }))
//           )
//         );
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

//   // ------------------------------------------------
//   // Filter items
//   // ------------------------------------------------

//   const filteredItems = useMemo(() => {
//     return items.filter((item) => {
//       const matchesCategory =
//         activeCategory === "All" ||
//         item.category === activeCategory;

//       const searchableContent =
//         item.category === "Files"
//           ? getFileNames(item.content).join(" ")
//           : item.content;

//       const matchesSearch = searchableContent
//         .toLowerCase()
//         .includes(search.toLowerCase());

//       return matchesCategory && matchesSearch;
//     });
//   }, [items, activeCategory, search]);

//   // ------------------------------------------------
//   // Select item
//   // ------------------------------------------------

//   const selectItem = useCallback(
//     async (item: CompactItem) => {
//       if (isSelecting) return;

//       setIsSelecting(true);

//       try {
//         let copied = false;

//         if (item.type === "files" || item.category === "Files") {
//           copied = await window.smartClip.selectFileItem(item.id);
//         } else if (item.type === "image" || item.category === "Images") {
//           copied = await window.smartClip.copyImage(item.id);
//         } else {
//           copied = await window.smartClip.selectItem(item.content);
//         }

//         if (!copied) {
//           setIsSelecting(false);
//           window.alert(
//             "SmartClip copied the item unsuccessfully. Check the Electron main-process terminal for the exact error."
//           );
//         }
//       } catch (error) {
//         console.error("Unable to select clipboard item:", error);
//         window.alert(
//           error instanceof Error
//             ? error.message
//             : "Unable to copy this clipboard item."
//         );
//         setIsSelecting(false);
//       }
//     },
//     [isSelecting]
//   );

//   function closeWindow() {
//     window.smartClip.closeCompact();
//   }

//   async function toggleMonitoring() {
//     if (isUpdatingMonitoring) return;
//     setIsUpdatingMonitoring(true);
//     try {
//       const currentSettings = await window.smartClip.getSettings();
//       const savedSettings = await window.smartClip.updateSettings({
//         ...currentSettings,
//         monitoringEnabled: !monitoringEnabled,
//       });
//       setMonitoringEnabled(savedSettings.monitoringEnabled);
//     } catch (error) {
//       console.error("Unable to update clipboard monitoring:", error);
//       window.alert("Unable to change clipboard monitoring. Please try again.");
//     } finally {
//       setIsUpdatingMonitoring(false);
//     }
//   }

//   // ------------------------------------------------
//   // Clear all
//   // ------------------------------------------------

//   async function clearAllItems() {
//     if (items.length === 0 || isClearing) return;

//     const confirmed = window.confirm(
//       "Clear the items from the Compact Window? The action will follow your Settings preference."
//     );
//     if (!confirmed) return;

//     setIsClearing(true);
//     try {
//       await window.smartClip.clearCompactView();
//       setItems([]);
//       setPendingDeleteId(null);
//       setPreviewItem(null);
//       setSelectedIndex(0);
//     } catch (error) {
//       console.error("Unable to clear Compact Window:", error);
//     } finally {
//       setIsClearing(false);
//     }
//   }

//   // ------------------------------------------------
//   // Delete one item
//   // ------------------------------------------------

//   async function deleteItem(id: number) {
//     try {
//       await window.smartClip.compactDeleteItem(id);

//       setItems((current) =>
//         current.filter((item) => item.id !== id)
//       );

//       setPendingDeleteId(null);

//       if (previewItem?.id === id) {
//         setPreviewItem(null);
//       }
//     } catch (error) {
//       console.error("Unable to delete item:", error);
//     }
//   }

//   // ------------------------------------------------
//   // Drag handlers
//   // ------------------------------------------------

//   function handlePointerDown(
//     event: React.PointerEvent<HTMLDivElement>,
//     item: CompactItem
//   ) {
//     if (
//       event.button !== 0 ||
//       isSelecting ||
//       pendingDeleteId !== null
//     ) {
//       return;
//     }

//     dragRef.current = {
//       id: item.id,
//       startX: event.clientX,
//       startY: event.clientY,
//       offsetX: 0,
//       dragging: false,
//       leftWindow: false,
//     };

//     event.currentTarget.setPointerCapture(event.pointerId);
//   }

//   function handlePointerMove(
//     event: React.PointerEvent<HTMLDivElement>,
//     item: CompactItem
//   ) {
//     const drag = dragRef.current;

//     if (!drag || drag.id !== item.id) return;

//     const offsetX = event.clientX - drag.startX;
//     const offsetY = event.clientY - drag.startY;

//     if (Math.abs(offsetX) > 7 || Math.abs(offsetY) > 7) {
//       drag.dragging = true;
//     }

//     const pointerInsideWindow =
//       event.clientX >= 0 &&
//       event.clientY >= 0 &&
//       event.clientX <= window.innerWidth &&
//       event.clientY <= window.innerHeight;

//     if (!pointerInsideWindow) {
//       drag.leftWindow = true;
//     }

//     if (drag.dragging) {
//       drag.offsetX = offsetX;

//       event.currentTarget.style.transition = "none";
//       event.currentTarget.style.transform =
//         `translateX(${offsetX}px)`;

//       event.currentTarget.style.opacity = String(
//         Math.max(0.45, 1 - Math.abs(offsetX) / 350)
//       );
//     }
//   }

//   function resetCard(element: HTMLDivElement) {
//     element.style.transition = "";
//     element.style.transform = "";
//     element.style.opacity = "";
//   }

//   function handlePointerUp(
//     event: React.PointerEvent<HTMLDivElement>,
//     item: CompactItem
//   ) {
//     const drag = dragRef.current;

//     if (!drag || drag.id !== item.id) return;

//     dragRef.current = null;

//     const pointerInsideWindow =
//       event.clientX >= 0 &&
//       event.clientY >= 0 &&
//       event.clientX <= window.innerWidth &&
//       event.clientY <= window.innerHeight;

//     if (drag.leftWindow || !pointerInsideWindow) {
//       resetCard(event.currentTarget);
//       return;
//     }

//     if (!drag.dragging) {
//       resetCard(event.currentTarget);
//       void selectItem(item);
//       return;
//     }

//     if (Math.abs(drag.offsetX) < 75) {
//       resetCard(event.currentTarget);
//       return;
//     }

//     // Drag left => trash appears on right.
//     // Drag right => trash appears on left.
//     const direction = drag.offsetX < 0 ? "left" : "right";

//     setDeleteDirection(direction);
//     setPendingDeleteId(item.id);

//     // Keep the card slightly moved until user clicks trash.
//     event.currentTarget.style.transition =
//       "transform 180ms ease, opacity 180ms ease";

//     event.currentTarget.style.transform =
//       `translateX(${direction === "left" ? "-45px" : "45px"})`;

//     event.currentTarget.style.opacity = "0.8";
//   }

//   function handlePointerCancel(
//     event: React.PointerEvent<HTMLDivElement>
//   ) {
//     dragRef.current = null;
//     resetCard(event.currentTarget);
//   }

//   // ------------------------------------------------
//   // Right-click preview
//   // ------------------------------------------------

//   function handleContextMenu(
//     event: React.MouseEvent<HTMLDivElement>,
//     item: CompactItem
//   ) {
//     event.preventDefault();
//     setPreviewItem(item);
//   }

//   // ------------------------------------------------
//   // Keyboard navigation
//   // ------------------------------------------------

//   useEffect(() => {
//     function handleKeyDown(event: KeyboardEvent) {
//       if (event.key === "Escape") {
//         if (previewItem) {
//           setPreviewItem(null);
//         } else if (pendingDeleteId !== null) {
//           setPendingDeleteId(null);
//         } else {
//           closeWindow();
//         }
//       }

//       if (previewItem || pendingDeleteId !== null) return;

//       if (event.key === "ArrowDown") {
//         event.preventDefault();

//         setSelectedIndex((current) =>
//           Math.min(
//             current + 1,
//             Math.max(filteredItems.length - 1, 0)
//           )
//         );
//       }

//       if (event.key === "ArrowUp") {
//         event.preventDefault();

//         setSelectedIndex((current) =>
//           Math.max(current - 1, 0)
//         );
//       }

//       if (
//         event.key === "Enter" &&
//         filteredItems[selectedIndex]
//       ) {
//         event.preventDefault();
//         void selectItem(filteredItems[selectedIndex]);
//       }
//     }

//     window.addEventListener("keydown", handleKeyDown);

//     return () => {
//       window.removeEventListener("keydown", handleKeyDown);
//     };
//   }, [
//     filteredItems,
//     selectedIndex,
//     previewItem,
//     pendingDeleteId,
//     selectItem,
//   ]);

//   // ------------------------------------------------
//   // Preview content
//   // ------------------------------------------------

//   function renderPreviewContent(item: CompactItem) {
//     if (item.category === "Images") {
//       return (
//         <div className="compact-full-image-preview">
//           {item.imageUrl ? (
//             <img src={item.imageUrl} alt="Clipboard image" />
//           ) : (
//             <p>Image unavailable</p>
//           )}

//           <p className="compact-full-image-path">
//             Image saved in SmartClip
//           </p>
//         </div>
//       );
//     }

//     if (item.category === "Files") {
//       return (
//         <div className="preview-text">
//           {getFileNames(item.content).map((file, index) => (
//             <p key={`${file}-${index}`}>{file}</p>
//           ))}
//         </div>
//       );
//     }

//     if (
//       item.category === "Code" ||
//       item.category === "Commands"
//     ) {
//       return <pre>{item.content}</pre>;
//     }

//     return <div className="preview-text">{item.content}</div>;
//   }

//   // ------------------------------------------------
//   // UI
//   // ------------------------------------------------

//   return (
//     <div className="compact-shell">
//       <header className="compact-header">
//         <div className="compact-brand">
//           <div className="compact-logo">S</div>

//           <div>
//             <h1>
//               Smart<span>Clip</span>
//             </h1>
//             <p>Clipboard History</p>
//           </div>
//         </div>

//         <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
//           <button
//             type="button"
//             onClick={() => void toggleMonitoring()}
//             disabled={isUpdatingMonitoring}
//             title={monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
//             aria-label={monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
//             style={{
//               // The compact header is draggable; explicitly make this control clickable.
//               WebkitAppRegion: "no-drag",
//               display: "flex", alignItems: "center", gap: 7,
//               border: monitoringEnabled ? "1px solid rgba(52,211,153,.65)" : "1px solid rgba(248,113,113,.7)",
//               borderRadius: 10, padding: "8px 10px",
//               color: "#fff",
//               background: monitoringEnabled
//                 ? "linear-gradient(135deg, #0f9f6e, #087f5b)"
//                 : "linear-gradient(135deg, #dc5656, #b91c1c)",
//               boxShadow: monitoringEnabled
//                 ? "0 3px 12px rgba(16,185,129,.24)"
//                 : "0 3px 12px rgba(239,68,68,.24)",
//               cursor: isUpdatingMonitoring ? "wait" : "pointer",
//               fontSize: 11, fontWeight: 800, letterSpacing: ".02em",
//               whiteSpace: "nowrap", opacity: isUpdatingMonitoring ? .7 : 1,
//             }}
//           >
//             <span style={{ fontSize: 15, lineHeight: 1 }} aria-hidden="true">
//               {monitoringEnabled ? "Ⅱ" : "▶"}
//             </span>
//             {isUpdatingMonitoring ? "SAVING…" : monitoringEnabled ? "STOP CAPTURE" : "START CAPTURE"}
//           </button>
//           <button
//             className="compact-close"
//             onClick={closeWindow}
//             title="Close"
//           >
//             ×
//           </button>
//         </div>
//       </header>

//       <div className="compact-search">
//         <span>⌕</span>

//         <input
//           autoFocus
//           type="text"
//           placeholder="Search clipboard..."
//           value={search}
//           onChange={(event) => {
//             setSearch(event.target.value);
//             setSelectedIndex(0);
//           }}
//         />

//         <span className="compact-search-shortcut">ESC</span>
//       </div>

//       <nav className="compact-categories">
//         {categories.map((category) => {
//           const tabClass =
//             category === "All"
//               ? "tab-all"
//               : categoryTabClass[category];

//           return (
//             <button
//               key={category}
//               className={[
//                 "compact-category-tab",
//                 tabClass,
//                 activeCategory === category ? "active" : "",
//               ].join(" ")}
//               onClick={() => {
//                 setActiveCategory(category);
//                 setSelectedIndex(0);
//                 setPendingDeleteId(null);
//               }}
//             >
//               {category}
//             </button>
//           );
//         })}
//       </nav>

//       <div className="compact-section-title">
//         <span>
//           {activeCategory === "All"
//             ? "RECENT CLIPS"
//             : `${activeCategory.toUpperCase()} CLIPS`}
//         </span>

//         <div className="compact-section-actions">
//           <span>{filteredItems.length} items</span>

//           <button
//             className="compact-clear-button"
//             onClick={() => void clearAllItems()}
//             disabled={items.length === 0 || isClearing}
//             title="Clear Compact Window items"
//           >
//             {isClearing ? "Clearing..." : "Clear"}
//           </button>
//         </div>
//       </div>

//       <div className="compact-items">
//         {filteredItems.length > 0 ? (
//           filteredItems.map((item, index) => {
//             const colorClass =
//               categoryClass[item.category] || "compact-text";

//             const isPendingDelete =
//               pendingDeleteId === item.id;

//             return (
//               <div
//                 key={item.id}
//                 className={[
//                   "compact-item",
//                   colorClass,
//                   selectedIndex === index ? "selected" : "",
//                   isPendingDelete ? "compact-item-pending-delete" : "",
//                 ].join(" ")}
//                 onPointerDown={(event) =>
//                   handlePointerDown(event, item)
//                 }
//                 onPointerMove={(event) =>
//                   handlePointerMove(event, item)
//                 }
//                 onPointerUp={(event) =>
//                   handlePointerUp(event, item)
//                 }
//                 onPointerCancel={handlePointerCancel}
//                 onContextMenu={(event) =>
//                   handleContextMenu(event, item)
//                 }
//               >
//                 <div className="compact-item-top">
//                   <span className="compact-category">
//                     {item.category}
//                   </span>

//                   <span className="compact-item-time">
//                     {item.time}
//                   </span>
//                 </div>

//                 <div className="compact-item-content">
//                   {item.category === "Code" ||
//                   item.category === "Commands" ? (
//                     <pre>{item.content}</pre>
//                   ) : item.category === "Images" ? (
//                     <div className="compact-image-row">
//                       <div className="compact-image-thumbnail">
//                         {item.imageUrl ? (
//                           <img
//                             src={item.imageUrl}
//                             alt="Clipboard thumbnail"
//                             draggable={false}
//                           />
//                         ) : (
//                           <span>▧</span>
//                         )}
//                       </div>

//                       <div className="compact-image-path">
//                         <strong>Clipboard image</strong>
//                         <span>Saved in local database</span>
//                       </div>
//                     </div>
//                   ) : item.category === "Files" ? (
//                     <div className="compact-file-list">
//                       {getFileNames(item.content).map((file, i) => (
//                         <p key={`${file}-${i}`} title={file}>
//                           <span>▤</span> {file}
//                         </p>
//                       ))}
//                     </div>
//                   ) : (
//                     <p>{item.content}</p>
//                   )}
//                 </div>

//                 <div className="compact-item-hint">
//                   Left-click to paste · Drag to reveal delete · Right-click to preview
//                 </div>

//                 {isPendingDelete && (
//                   <>
//                     <button
//                       className={`compact-trash-action ${
//                         deleteDirection === "left"
//                           ? "trash-action-right"
//                           : "trash-action-left"
//                       }`}
//                       title="Delete this item"
//                       aria-label="Delete this item"
//                       onPointerDown={(event) => event.stopPropagation()}
//                       onPointerMove={(event) => event.stopPropagation()}
//                       onPointerUp={(event) => event.stopPropagation()}
//                       onClick={(event) => {
//                         event.stopPropagation();
//                         void deleteItem(item.id);
//                       }}
//                     >
//                       <svg
//                         viewBox="0 0 24 24"
//                         width="23"
//                         height="23"
//                         fill="none"
//                         stroke="currentColor"
//                         strokeWidth="1.8"
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                       >
//                         <path d="M3 6h18" />
//                         <path d="M8 6V4h8v2" />
//                         <path d="m19 6-1 14H6L5 6" />
//                         <path d="M10 11v5M14 11v5" />
//                       </svg>
//                     </button>

//                     <button
//                       className="compact-delete-cancel"
//                       onPointerDown={(event) => event.stopPropagation()}
//                       onClick={(event) => {
//                         event.stopPropagation();
//                         setPendingDeleteId(null);
//                       }}
//                       title="Cancel delete"
//                     >
//                       ×
//                     </button>
//                   </>
//                 )}
//               </div>
//             );
//           })
//         ) : (
//           <div className="compact-empty">
//             <span>⌕</span>
//             <p>No clipboard items found</p>
//           </div>
//         )}
//       </div>

//       <footer className="compact-footer">
//         <span>
//           <i />
//           SmartClip is running
//         </span>

//         <span>↑ ↓ Navigate · Enter Select · Esc Close</span>
//       </footer>

//       {previewItem && (
//         <div
//           className="compact-preview-overlay"
//           onClick={() => setPreviewItem(null)}
//         >
//           <div
//             className={`compact-preview-modal ${
//               categoryClass[previewItem.category] || ""
//             }`}
//             role="dialog"
//             aria-modal="true"
//             onClick={(event) => event.stopPropagation()}
//           >
//             <div className="compact-preview-header">
//               <div>
//                 <span className="compact-preview-label">
//                   {previewItem.category.toUpperCase()}
//                 </span>

//                 <h2>Full Preview</h2>
//               </div>

//               <button
//                 className="compact-preview-close"
//                 onClick={() => setPreviewItem(null)}
//               >
//                 ×
//               </button>
//             </div>

//             <div className="compact-preview-content">
//               {renderPreviewContent(previewItem)}
//             </div>

//             <div className="compact-preview-footer">
//               <span>{previewItem.time}</span>

//               {previewItem.category !== "Images" && (
//                 <button
//                   className="compact-preview-copy"
//                   onClick={() => void selectItem(previewItem)}
//                 >
//                   ⧉ Copy Item
//                 </button>
//               )}
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// export default CompactWindow;


import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import "../styles/CompactWindow.css";

type ElectronCSSProperties = React.CSSProperties & {
  WebkitAppRegion?: "drag" | "no-drag";
};

type Category =
  | "Text"
  | "Images"
  | "Files"
  | "Links"
  | "Code"
  | "Email"
  | "Phone"
  | "Documents"
  | "Tables"
  | "Colors"
  | "Dates"
  | "Commands";

type CompactItem = {
  id: number;
  type?: string;
  category: Category;
  content: string;
  time: string;
  pinned?: boolean;
  imageUrl?: string;
};

type DragState = {
  id: number;
  startX: number;
  startY: number;
  offsetX: number;
  dragging: boolean;
  leftWindow: boolean;
};

const categories: Array<"All" | Category> = [
  "All", "Text", "Images", "Files", "Links",
  "Code", "Email", "Phone", "Documents",
  "Tables", "Colors", "Dates", "Commands",
];

const categoryClass: Record<Category, string> = {
  Text: "compact-text",
  Code: "compact-code",
  Links: "compact-links",
  Files: "compact-files",
  Images: "compact-images",
  Commands: "compact-commands",
  Email: "compact-email",
  Phone: "compact-phone",
  Documents: "compact-documents",
  Tables: "compact-tables",
  Colors: "compact-colors",
  Dates: "compact-dates",
};

const categoryTabClass: Record<Category, string> = {
  Text: "tab-text",
  Code: "tab-code",
  Links: "tab-links",
  Files: "tab-files",
  Images: "tab-images",
  Commands: "tab-commands",
  Email: "tab-email",
  Phone: "tab-phone",
  Documents: "tab-documents",
  Tables: "tab-tables",
  Colors: "tab-colors",
  Dates: "tab-dates",
};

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

function mergeItems(
  currentItems: CompactItem[],
  historyItems: CompactItem[]
): CompactItem[] {
  const merged = new Map<number, CompactItem>();

  currentItems.forEach((item) => merged.set(item.id, item));

  historyItems.forEach((item) => {
    if (!merged.has(item.id)) {
      merged.set(item.id, item);
    }
  });

  return Array.from(merged.values());
}

function CompactWindow() {
  const [items, setItems] = useState<CompactItem[]>([]);
  const [activeCategory, setActiveCategory] =
    useState<"All" | Category>("All");

  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [previewItem, setPreviewItem] =
    useState<CompactItem | null>(null);

  const [pendingDeleteId, setPendingDeleteId] =
    useState<number | null>(null);

  const [deleteDirection, setDeleteDirection] =
    useState<"left" | "right">("right");

  const [isSelecting, setIsSelecting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [monitoringEnabled, setMonitoringEnabled] = useState(true);
  const [isUpdatingMonitoring, setIsUpdatingMonitoring] = useState(false);

  const dragRef = useRef<DragState | null>(null);

  // ------------------------------------------------
  // Load history and subscribe to updates
  // ------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const unsubscribeClipboard =
      window.smartClip.onClipboardUpdate((item) => {
        if (!mounted) return;

        const newItem: CompactItem = {
          ...item,
          category: item.category as Category,
        };

        setItems((current) => [
          newItem,
          ...current.filter(
            (existing) => existing.id !== newItem.id
          ),
        ]);

        setSelectedIndex(0);
      });

    const unsubscribeHistory =
      window.smartClip.onHistoryChanged((history) => {
        if (!mounted) return;

        setItems(
          history.map((item) => ({
            ...item,
            category: item.category as Category,
          }))
        );

        setPendingDeleteId(null);
      });

    const unsubscribeSettings =
      window.smartClip.onSettingsChanged((settings) => {
        if (mounted) setMonitoringEnabled(settings.monitoringEnabled);
      });

    window.smartClip
      .getSettings()
      .then((settings) => {
        if (mounted) setMonitoringEnabled(settings.monitoringEnabled);
      })
      .catch((error) => console.error("Unable to load monitoring setting:", error));

    window.smartClip
      .getClipboardHistory()
      .then((history) => {
        if (!mounted) return;

        setItems((current) =>
          mergeItems(
            current,
            history.map((item) => ({
              ...item,
              category: item.category as Category,
            }))
          )
        );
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

  // ------------------------------------------------
  // Filter items
  // ------------------------------------------------

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "All" ||
        item.category === activeCategory;

      const searchableContent =
        item.category === "Files"
          ? getFileNames(item.content).join(" ")
          : item.content;

      const matchesSearch = searchableContent
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [items, activeCategory, search]);

  // ------------------------------------------------
  // Select item
  // ------------------------------------------------

  const selectItem = useCallback(
    async (item: CompactItem) => {
      if (isSelecting) return;

      setIsSelecting(true);

      try {
        let copied = false;

        if (item.type === "files" || item.category === "Files") {
          copied = await window.smartClip.selectFileItem(item.id);
        } else if (item.type === "image" || item.category === "Images") {
          copied = await window.smartClip.copyImage(item.id);
        } else {
          copied = await window.smartClip.selectItem(item.content);
        }

        if (!copied) {
          setIsSelecting(false);
          window.alert(
            "SmartClip copied the item unsuccessfully. Check the Electron main-process terminal for the exact error."
          );
        }
      } catch (error) {
        console.error("Unable to select clipboard item:", error);
        window.alert(
          error instanceof Error
            ? error.message
            : "Unable to copy this clipboard item."
        );
        setIsSelecting(false);
      }
    },
    [isSelecting]
  );

  function closeWindow() {
    window.smartClip.closeCompact();
  }

  async function toggleMonitoring() {
    if (isUpdatingMonitoring) return;
    setIsUpdatingMonitoring(true);
    try {
      const currentSettings = await window.smartClip.getSettings();
      const savedSettings = await window.smartClip.updateSettings({
        ...currentSettings,
        monitoringEnabled: !monitoringEnabled,
      });
      setMonitoringEnabled(savedSettings.monitoringEnabled);
    } catch (error) {
      console.error("Unable to update clipboard monitoring:", error);
      window.alert("Unable to change clipboard monitoring. Please try again.");
    } finally {
      setIsUpdatingMonitoring(false);
    }
  }

  // ------------------------------------------------
  // Clear all
  // ------------------------------------------------

  async function clearAllItems() {
    if (items.length === 0 || isClearing) return;

    const confirmed = window.confirm(
      "Clear the items from the Compact Window? The action will follow your Settings preference."
    );
    if (!confirmed) return;

    setIsClearing(true);
    try {
      await window.smartClip.clearCompactView();
      setItems([]);
      setPendingDeleteId(null);
      setPreviewItem(null);
      setSelectedIndex(0);
    } catch (error) {
      console.error("Unable to clear Compact Window:", error);
    } finally {
      setIsClearing(false);
    }
  }

  // ------------------------------------------------
  // Delete one item
  // ------------------------------------------------

  async function deleteItem(id: number) {
    try {
      await window.smartClip.compactDeleteItem(id);

      setItems((current) =>
        current.filter((item) => item.id !== id)
      );

      setPendingDeleteId(null);

      if (previewItem?.id === id) {
        setPreviewItem(null);
      }
    } catch (error) {
      console.error("Unable to delete item:", error);
    }
  }

  // ------------------------------------------------
  // Drag handlers
  // ------------------------------------------------

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    item: CompactItem
  ) {
    if (
      event.button !== 0 ||
      isSelecting ||
      pendingDeleteId !== null
    ) {
      return;
    }

    dragRef.current = {
      id: item.id,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: 0,
      dragging: false,
      leftWindow: false,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLDivElement>,
    item: CompactItem
  ) {
    const drag = dragRef.current;

    if (!drag || drag.id !== item.id) return;

    const offsetX = event.clientX - drag.startX;
    const offsetY = event.clientY - drag.startY;

    if (Math.abs(offsetX) > 7 || Math.abs(offsetY) > 7) {
      drag.dragging = true;
    }

    const pointerInsideWindow =
      event.clientX >= 0 &&
      event.clientY >= 0 &&
      event.clientX <= window.innerWidth &&
      event.clientY <= window.innerHeight;

    if (!pointerInsideWindow) {
      drag.leftWindow = true;
    }

    if (drag.dragging) {
      drag.offsetX = offsetX;

      event.currentTarget.style.transition = "none";
      event.currentTarget.style.transform =
        `translateX(${offsetX}px)`;

      event.currentTarget.style.opacity = String(
        Math.max(0.45, 1 - Math.abs(offsetX) / 350)
      );
    }
  }

  function resetCard(element: HTMLDivElement) {
    element.style.transition = "";
    element.style.transform = "";
    element.style.opacity = "";
  }

  function handlePointerUp(
    event: React.PointerEvent<HTMLDivElement>,
    item: CompactItem
  ) {
    const drag = dragRef.current;

    if (!drag || drag.id !== item.id) return;

    dragRef.current = null;

    const pointerInsideWindow =
      event.clientX >= 0 &&
      event.clientY >= 0 &&
      event.clientX <= window.innerWidth &&
      event.clientY <= window.innerHeight;

    if (drag.leftWindow || !pointerInsideWindow) {
      resetCard(event.currentTarget);
      return;
    }

    if (!drag.dragging) {
      resetCard(event.currentTarget);
      void selectItem(item);
      return;
    }

    if (Math.abs(drag.offsetX) < 75) {
      resetCard(event.currentTarget);
      return;
    }

    // Drag left => trash appears on right.
    // Drag right => trash appears on left.
    const direction = drag.offsetX < 0 ? "left" : "right";

    setDeleteDirection(direction);
    setPendingDeleteId(item.id);

    // Keep the card slightly moved until user clicks trash.
    event.currentTarget.style.transition =
      "transform 180ms ease, opacity 180ms ease";

    event.currentTarget.style.transform =
      `translateX(${direction === "left" ? "-45px" : "45px"})`;

    event.currentTarget.style.opacity = "0.8";
  }

  function handlePointerCancel(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    dragRef.current = null;
    resetCard(event.currentTarget);
  }

  // ------------------------------------------------
  // Right-click preview
  // ------------------------------------------------

  function handleContextMenu(
    event: React.MouseEvent<HTMLDivElement>,
    item: CompactItem
  ) {
    event.preventDefault();
    setPreviewItem(item);
  }

  // ------------------------------------------------
  // Keyboard navigation
  // ------------------------------------------------

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (previewItem) {
          setPreviewItem(null);
        } else if (pendingDeleteId !== null) {
          setPendingDeleteId(null);
        } else {
          closeWindow();
        }
      }

      if (previewItem || pendingDeleteId !== null) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();

        setSelectedIndex((current) =>
          Math.min(
            current + 1,
            Math.max(filteredItems.length - 1, 0)
          )
        );
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();

        setSelectedIndex((current) =>
          Math.max(current - 1, 0)
        );
      }

      if (
        event.key === "Enter" &&
        filteredItems[selectedIndex]
      ) {
        event.preventDefault();
        void selectItem(filteredItems[selectedIndex]);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    filteredItems,
    selectedIndex,
    previewItem,
    pendingDeleteId,
    selectItem,
  ]);

  // ------------------------------------------------
  // Preview content
  // ------------------------------------------------

  function renderPreviewContent(item: CompactItem) {
    if (item.category === "Images") {
      return (
        <div className="compact-full-image-preview">
          {item.imageUrl ? (
            <img src={item.imageUrl} alt="Clipboard image" />
          ) : (
            <p>Image unavailable</p>
          )}

          <p className="compact-full-image-path">
            Image saved in SmartClip
          </p>
        </div>
      );
    }

    if (item.category === "Files") {
      return (
        <div className="preview-text">
          {getFileNames(item.content).map((file, index) => (
            <p key={`${file}-${index}`}>{file}</p>
          ))}
        </div>
      );
    }

    if (
      item.category === "Code" ||
      item.category === "Commands"
    ) {
      return <pre>{item.content}</pre>;
    }

    return <div className="preview-text">{item.content}</div>;
  }

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (
    <div className="compact-shell">
      <header className="compact-header">
        <div className="compact-brand">
          <div className="compact-logo">S</div>

          <div>
            <h1>
              Smart<span>Clip</span>
            </h1>
            <p>Clipboard History</p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => void toggleMonitoring()}
            disabled={isUpdatingMonitoring}
            title={monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
            aria-label={monitoringEnabled ? "Stop clipboard monitoring" : "Start clipboard monitoring"}
            style={{
              // The compact header is draggable; explicitly make this control clickable.
              WebkitAppRegion: "no-drag",
              display: "flex", alignItems: "center", gap: 7,
              border: monitoringEnabled ? "1px solid rgba(52,211,153,.65)" : "1px solid rgba(248,113,113,.7)",
              borderRadius: 10, padding: "8px 10px",
              color: "#fff",
              background: monitoringEnabled
                ? "linear-gradient(135deg, #0f9f6e, #087f5b)"
                : "linear-gradient(135deg, #dc5656, #b91c1c)",
              boxShadow: monitoringEnabled
                ? "0 3px 12px rgba(16,185,129,.24)"
                : "0 3px 12px rgba(239,68,68,.24)",
              cursor: isUpdatingMonitoring ? "wait" : "pointer",
              fontSize: 11, fontWeight: 800, letterSpacing: ".02em",
              whiteSpace: "nowrap", opacity: isUpdatingMonitoring ? .7 : 1,
            } as ElectronCSSProperties}
          >
            <span style={{ fontSize: 15, lineHeight: 1 }} aria-hidden="true">
              {monitoringEnabled ? "Ⅱ" : "▶"}
            </span>
            {isUpdatingMonitoring ? "SAVING…" : monitoringEnabled ? "STOP CAPTURE" : "START CAPTURE"}
          </button>
          <button
            className="compact-close"
            onClick={closeWindow}
            title="Close"
          >
            ×
          </button>
        </div>
      </header>

      <div className="compact-search">
        <span>⌕</span>

        <input
          autoFocus
          type="text"
          placeholder="Search clipboard..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setSelectedIndex(0);
          }}
        />

        <span className="compact-search-shortcut">ESC</span>
      </div>

      <nav className="compact-categories">
        {categories.map((category) => {
          const tabClass =
            category === "All"
              ? "tab-all"
              : categoryTabClass[category];

          return (
            <button
              key={category}
              className={[
                "compact-category-tab",
                tabClass,
                activeCategory === category ? "active" : "",
              ].join(" ")}
              onClick={() => {
                setActiveCategory(category);
                setSelectedIndex(0);
                setPendingDeleteId(null);
              }}
            >
              {category}
            </button>
          );
        })}
      </nav>

      <div className="compact-section-title">
        <span>
          {activeCategory === "All"
            ? "RECENT CLIPS"
            : `${activeCategory.toUpperCase()} CLIPS`}
        </span>

        <div className="compact-section-actions">
          <span>{filteredItems.length} items</span>

          <button
            className="compact-clear-button"
            onClick={() => void clearAllItems()}
            disabled={items.length === 0 || isClearing}
            title="Clear Compact Window items"
          >
            {isClearing ? "Clearing..." : "Clear"}
          </button>
        </div>
      </div>

      <div className="compact-items">
        {filteredItems.length > 0 ? (
          filteredItems.map((item, index) => {
            const colorClass =
              categoryClass[item.category] || "compact-text";

            const isPendingDelete =
              pendingDeleteId === item.id;

            return (
              <div
                key={item.id}
                className={[
                  "compact-item",
                  colorClass,
                  selectedIndex === index ? "selected" : "",
                  isPendingDelete ? "compact-item-pending-delete" : "",
                ].join(" ")}
                onPointerDown={(event) =>
                  handlePointerDown(event, item)
                }
                onPointerMove={(event) =>
                  handlePointerMove(event, item)
                }
                onPointerUp={(event) =>
                  handlePointerUp(event, item)
                }
                onPointerCancel={handlePointerCancel}
                onContextMenu={(event) =>
                  handleContextMenu(event, item)
                }
              >
                <div className="compact-item-top">
                  <span className="compact-category">
                    {item.category}
                  </span>

                  <span className="compact-item-time">
                    {item.time}
                  </span>
                </div>

                <div className="compact-item-content">
                  {item.category === "Code" ||
                  item.category === "Commands" ? (
                    <pre>{item.content}</pre>
                  ) : item.category === "Images" ? (
                    <div className="compact-image-row">
                      <div className="compact-image-thumbnail">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt="Clipboard thumbnail"
                            draggable={false}
                          />
                        ) : (
                          <span>▧</span>
                        )}
                      </div>

                      <div className="compact-image-path">
                        <strong>Clipboard image</strong>
                        <span>Saved in local database</span>
                      </div>
                    </div>
                  ) : item.category === "Files" ? (
                    <div className="compact-file-list">
                      {getFileNames(item.content).map((file, i) => (
                        <p key={`${file}-${i}`} title={file}>
                          <span>▤</span> {file}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p>{item.content}</p>
                  )}
                </div>

                <div className="compact-item-hint">
                  Left-click to paste · Drag to reveal delete · Right-click to preview
                </div>

                {isPendingDelete && (
                  <>
                    <button
                      className={`compact-trash-action ${
                        deleteDirection === "left"
                          ? "trash-action-right"
                          : "trash-action-left"
                      }`}
                      title="Delete this item"
                      aria-label="Delete this item"
                      onPointerDown={(event) => event.stopPropagation()}
                      onPointerMove={(event) => event.stopPropagation()}
                      onPointerUp={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        void deleteItem(item.id);
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="23"
                        height="23"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="m19 6-1 14H6L5 6" />
                        <path d="M10 11v5M14 11v5" />
                      </svg>
                    </button>

                    <button
                      className="compact-delete-cancel"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        setPendingDeleteId(null);
                      }}
                      title="Cancel delete"
                    >
                      ×
                    </button>
                  </>
                )}
              </div>
            );
          })
        ) : (
          <div className="compact-empty">
            <span>⌕</span>
            <p>No clipboard items found</p>
          </div>
        )}
      </div>

      <footer className="compact-footer">
        <span>
          <i />
          SmartClip is running
        </span>

        <span>↑ ↓ Navigate · Enter Select · Esc Close</span>
      </footer>

      {previewItem && (
        <div
          className="compact-preview-overlay"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className={`compact-preview-modal ${
              categoryClass[previewItem.category] || ""
            }`}
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="compact-preview-header">
              <div>
                <span className="compact-preview-label">
                  {previewItem.category.toUpperCase()}
                </span>

                <h2>Full Preview</h2>
              </div>

              <button
                className="compact-preview-close"
                onClick={() => setPreviewItem(null)}
              >
                ×
              </button>
            </div>

            <div className="compact-preview-content">
              {renderPreviewContent(previewItem)}
            </div>

            <div className="compact-preview-footer">
              <span>{previewItem.time}</span>

              {previewItem.category !== "Images" && (
                <button
                  className="compact-preview-copy"
                  onClick={() => void selectItem(previewItem)}
                >
                  ⧉ Copy Item
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompactWindow;
