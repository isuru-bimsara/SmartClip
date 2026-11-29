
import { useMemo, useState } from "react";
import "./App.css";

type Category =
  | "Text"
  | "Images"
  | "Files"
  | "Links"
  | "Code"
  | "Commands";

type ClipItem = {
  id: number;
  category: Category;
  content: string;
  time: string;
  pinned: boolean;
};

const initialItems: ClipItem[] = [
  {
    id: 1,
    category: "Text",
    content:
      "Welcome to SmartClip. Your clipboard history is always within reach.",
    time: "Just now",
    pinned: true,
  },
  {
    id: 2,
    category: "Code",
    content: `const express = require("express");
const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SmartClip API"
  });
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});`,
    time: "2 min ago",
    pinned: false,
  },
  {
    id: 3,
    category: "Links",
    content: "https://react.dev",
    time: "5 min ago",
    pinned: false,
  },
  {
    id: 4,
    category: "Text",
    content: "SmartClip is a modern clipboard manager for Windows.",
    time: "8 min ago",
    pinned: false,
  },
  {
    id: 5,
    category: "Files",
    content: "SmartClip_Project_Requirements.pdf",
    time: "12 min ago",
    pinned: false,
  },
  {
    id: 6,
    category: "Commands",
    content: "npm run electron:dev",
    time: "15 min ago",
    pinned: false,
  },
  {
    id: 7,
    category: "Text",
    content:
      "Remember to commit your changes after completing the feature.",
    time: "20 min ago",
    pinned: true,
  },
];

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

function App() {
  const [items, setItems] = useState(initialItems);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showSettings, setShowSettings] = useState(false);
  const [selectedCode, setSelectedCode] =
    useState<ClipItem | null>(null);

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

  function togglePin(id: number) {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, pinned: !item.pinned }
          : item
      )
    );
  }

  function deleteItem(id: number) {
    setItems((current) =>
      current.filter((item) => item.id !== id)
    );

    if (selectedCode?.id === id) {
      setSelectedCode(null);
    }
  }

  async function copyItem(content: string) {
    try {
      await navigator.clipboard.writeText(content);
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
          {item.category === "Code" ? (
            <button
              type="button"
              className="code-preview"
              onClick={() => setSelectedCode(item)}
              title="Click to view full code"
            >
              <pre>{item.content}</pre>
              <span>View full code ↗</span>
            </button>
          ) : item.category === "Commands" ? (
            <pre>{item.content}</pre>
          ) : (
            <p>{item.content}</p>
          )}
        </div>

        <div className="card-footer">
          <span className="item-time">{item.time}</span>

          <div className="card-actions">
            <button
              className="icon-button"
              title="Copy"
              onClick={() => copyItem(item.content)}
            >
              ⧉
            </button>

            <button
              className="icon-button delete-button"
              title="Delete"
              onClick={() => deleteItem(item.id)}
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
              {showSettings
                ? "Settings"
                : "Clipboard History"}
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
            <h2>Settings</h2>
            <p>
              Application settings will be implemented in a later step.
            </p>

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
