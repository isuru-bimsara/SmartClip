

import { useEffect, useMemo, useState } from "react";
import "./App.css";
import "./ImagePreview.css";

type Category =
  | "Text"
  | "Images"
  | "Files"
  | "Links"
  | "Code"
  | "Commands";

type ClipItem = {
  id: string;
  electronId?: number;
  type?: string;
  category: Category;
  content: string;
  time: string;
  pinned: boolean;
  imageUrl?: string;
};

type SmartClipSettings = {
  compactClearBehavior: "hide" | "delete";
  dragDeleteBehavior: "delete" | "hide";
};

type ElectronClipItem = {
  id: number;
  type: string;
  category: string;
  content: string;
  time: string;
  pinned: boolean;
  imageUrl?: string;
};

const initialItems: ClipItem[] = [];

const categories = [
  { name: "All", icon: "▦" },
  { name: "Text", icon: "T" },
  { name: "Images", icon: "▧" },
  { name: "Files", icon: "▤" },
  { name: "Links", icon: "↗" },
  { name: "Code", icon: "</>" },
  { name: "Commands", icon: ">_" },
] as const;

const categoryColors: Record<Category, string> = {
  Text: "text-card",
  Images: "image-card",
  Files: "file-card",
  Links: "link-card",
  Code: "code-card",
  Commands: "command-card",
};

function convertClipboardItem(item: ElectronClipItem): ClipItem {
  const allowedCategories: Category[] = [
    "Text",
    "Images",
    "Files",
    "Links",
    "Code",
    "Commands",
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
    pinned: item.pinned ?? false,
    imageUrl: item.imageUrl,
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
  const [settings, setSettings] = useState<SmartClipSettings>({
    compactClearBehavior: "hide",
    dragDeleteBehavior: "delete",
  });
  const [settingsSaving, setSettingsSaving] = useState(false);

  const [selectedCode, setSelectedCode] =
    useState<ClipItem | null>(null);

  const [selectedImage, setSelectedImage] =
    useState<ClipItem | null>(null);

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

    window.smartClip
      .getSettings()
      .then((savedSettings) => {
        if (mounted) setSettings(savedSettings);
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

  function togglePin(id: string) {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, pinned: !item.pinned }
          : item
      )
    );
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

  async function copyItem(content: string) {
    try {
      await window.smartClip.selectItem(content);
    } catch (error) {
      console.error("Clipboard copy failed:", error);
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
                    <small>Image unavailable</small>
                  </div>
                )}
              </button>

              <div className="main-image-details">
                <strong>
                  {item.content.split(/[\\/]/).pop()}
                </strong>

                <p title={item.content}>
                  {item.content}
                </p>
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
                  <span>▤</span> {file}
                </p>
              ))}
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
            {item.category !== "Images" && (
              <button
                className="icon-button"
                title="Copy"
                onClick={() => copyItem(item.content)}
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

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">S</div>

          <span>
            Smart<span className="brand-accent">Clip</span>
          </span>
        </div>

        <div className="topbar-center">
          <span className="status-dot" />
          <span>Clipboard monitoring active</span>
        </div>

        <div className="topbar-actions">
          <button
            className="icon-button header-button"
            title="Settings"
            onClick={() => setShowSettings(!showSettings)}
          >
            ⚙
          </button>

          <button className="window-control" title="Minimize">
            −
          </button>

          <button
            className="window-control close-control"
            title="Close"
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
          <section className="settings-placeholder">
            <div className="empty-icon">⚙</div>
            <h2>Clipboard Actions</h2>
            <p>Choose what happens when you clear or drag-delete items.</p>

            <div className="smartclip-setting-row">
              <div>
                <h3>Compact Window – Clear</h3>
                <p>Choose whether Clear only hides items in the Compact Window or deletes them everywhere.</p>
              </div>
              <select
                value={settings.compactClearBehavior}
                disabled={settingsSaving}
                onChange={(event) =>
                  void updateSetting("compactClearBehavior", event.target.value as SmartClipSettings["compactClearBehavior"])
                }
              >
                <option value="hide">Hide only in Compact</option>
                <option value="delete">Delete everywhere</option>
              </select>
            </div>

            <div className="smartclip-setting-row">
              <div>
                <h3>Compact Window – Drag Delete</h3>
                <p>Choose whether dragging an item to the trash deletes it globally or only hides it in Compact.</p>
              </div>
              <select
                value={settings.dragDeleteBehavior}
                disabled={settingsSaving}
                onChange={(event) =>
                  void updateSetting("dragDeleteBehavior", event.target.value as SmartClipSettings["dragDeleteBehavior"])
                }
              >
                <option value="delete">Delete everywhere</option>
                <option value="hide">Hide only in Compact</option>
              </select>
            </div>

            <p>{settingsSaving ? "Saving settings..." : "Settings are saved automatically on this PC."}</p>
            <button
              className="primary-button"
              onClick={() => setShowSettings(false)}
            >
              Back to History
            </button>
          </section>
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

              {recentItems.length > 0 ? (
                <div className={`items-container ${view}`}>
                  {recentItems.map(renderCard)}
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
                <h2>
                  {selectedImage.content.split(/[\\/]/).pop()}
                </h2>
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
                <p>Image is unavailable.</p>
              )}
            </div>

            <div className="image-preview-footer">
              <span title={selectedImage.content}>
                {selectedImage.content}
              </span>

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
