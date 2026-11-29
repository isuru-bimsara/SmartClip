
import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/CompactWindow.css";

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
  category: Category;
  content: string;
  time: string;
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

const mockItems: CompactItem[] = [
  {
    id: 1,
    category: "Text",
    content:
      "Welcome to SmartClip. Your clipboard history is always within reach.",
    time: "Just now",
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
  },
  {
    id: 3,
    category: "Links",
    content: "https://react.dev",
    time: "5 min ago",
  },
  {
    id: 4,
    category: "Text",
    content:
      "SmartClip is a modern clipboard manager for Windows. It helps you save, organize and quickly access your copied content.",
    time: "8 min ago",
  },
  {
    id: 5,
    category: "Files",
    content: "SmartClip_Project_Requirements.pdf",
    time: "12 min ago",
  },
  {
    id: 6,
    category: "Commands",
    content: "npm run electron:dev",
    time: "15 min ago",
  },
  {
    id: 7,
    category: "Email",
    content: "hello@example.com",
    time: "18 min ago",
  },
  {
    id: 8,
    category: "Phone",
    content: "+94 77 123 4567",
    time: "20 min ago",
  },
  {
    id: 9,
    category: "Documents",
    content: "SmartClip Software Requirements Specification",
    time: "25 min ago",
  },
  {
    id: 10,
    category: "Tables",
    content:
      "Name | Role | Status\nJohn | Admin | Active\nJane | User | Active",
    time: "30 min ago",
  },
  {
    id: 11,
    category: "Colors",
    content: "#2878D4",
    time: "35 min ago",
  },
  {
    id: 12,
    category: "Dates",
    content: "29 November 2026, 10:30 AM",
    time: "40 min ago",
  },
  {
    id: 13,
    category: "Images",
    content: "Clipboard image preview",
    time: "45 min ago",
  },
];

const categories: Array<"All" | Category> = [
  "All",
  "Text",
  "Images",
  "Files",
  "Links",
  "Code",
  "Email",
  "Phone",
  "Documents",
  "Tables",
  "Colors",
  "Dates",
  "Commands",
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

function CompactWindow() {
  const [items, setItems] = useState(mockItems);
  const [activeCategory, setActiveCategory] =
    useState<"All" | Category>("All");
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewItem, setPreviewItem] =
    useState<CompactItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteDirection, setDeleteDirection] =
    useState<"left" | "right">("right");
  const [isSelecting, setIsSelecting] = useState(false);

  const dragRef = useRef<DragState | null>(null);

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

  async function selectItem(item: CompactItem) {
    if (isSelecting) return;

    setIsSelecting(true);

    try {
      await window.smartClip.selectItem(item.content);
    } catch (error) {
      console.error("Unable to select clipboard item:", error);
      setIsSelecting(false);
    }
  }

  function closeWindow() {
    window.smartClip.closeCompact();
  }

  // Start a left-button drag
  function handlePointerDown(
    event: React.PointerEvent<HTMLButtonElement>,
    item: CompactItem
  ) {
    if (event.button !== 0 || isSelecting || deletingId !== null) {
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

  // Track movement and detect whether the pointer left the window
  function handlePointerMove(
    event: React.PointerEvent<HTMLButtonElement>,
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

      const element = event.currentTarget;

      element.style.transition = "none";
      element.style.transform = `translateX(${offsetX}px)`;
      element.style.opacity = String(
        Math.max(0.4, 1 - Math.abs(offsetX) / 350)
      );
    }
  }

  // Restore card to its original position
  function resetCard(element: HTMLButtonElement) {
    element.style.transition = "";
    element.style.transform = "";
    element.style.opacity = "";
  }

  // Finish drag
  function handlePointerUp(
    event: React.PointerEvent<HTMLButtonElement>,
    item: CompactItem
  ) {
    const drag = dragRef.current;

    if (!drag || drag.id !== item.id) return;

    const offsetX = drag.offsetX;
    const wasDragging = drag.dragging;
    const pointerLeftWindow = drag.leftWindow;

    dragRef.current = null;

    const element = event.currentTarget;

    // The pointer must finish inside the application window
    const pointerInsideWindow =
      event.clientX >= 0 &&
      event.clientY >= 0 &&
      event.clientX <= window.innerWidth &&
      event.clientY <= window.innerHeight;

    // If it left the window, restore the card and cancel deletion
    if (pointerLeftWindow || !pointerInsideWindow) {
      resetCard(element);
      return;
    }

    // A short drag is not enough to delete
    if (wasDragging && Math.abs(offsetX) < 75) {
      resetCard(element);
      return;
    }

    // Delete only after a horizontal drag inside the window
    if (wasDragging && Math.abs(offsetX) >= 75) {
      setDeleteDirection(offsetX < 0 ? "left" : "right");
      setDeletingId(item.id);

      window.setTimeout(() => {
        setItems((current) =>
          current.filter(
            (currentItem) => currentItem.id !== item.id
          )
        );

        setDeletingId(null);
      }, 520);

      return;
    }

    // A normal click copies the item
    if (!wasDragging) {
      resetCard(element);
      selectItem(item);
    }
  }

  function handlePointerCancel(
    event: React.PointerEvent<HTMLButtonElement>
  ) {
    dragRef.current = null;
    resetCard(event.currentTarget);
  }

  // Right-click opens full preview
  function handleContextMenu(
    event: React.MouseEvent<HTMLButtonElement>,
    item: CompactItem
  ) {
    event.preventDefault();
    setPreviewItem(item);
  }

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (previewItem) {
          setPreviewItem(null);
        } else {
          closeWindow();
        }
      }

      if (previewItem) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();

        setSelectedIndex((current) =>
          Math.min(current + 1, filteredItems.length - 1)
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
        selectItem(filteredItems[selectedIndex]);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [filteredItems, selectedIndex, previewItem]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [search, activeCategory]);

  function renderPreviewContent(item: CompactItem) {
    if (item.category === "Images") {
      return (
        <div className="preview-image-placeholder">
          <div className="preview-image-icon">▧</div>
          <h3>Clipboard Image</h3>
          <p>
            Actual image preview will be available when
            Windows image clipboard capture is connected.
          </p>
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

        <button
          className="compact-close"
          onClick={closeWindow}
          title="Close"
        >
          ×
        </button>
      </header>

      <div className="compact-search">
        <span>⌕</span>

        <input
          autoFocus
          type="text"
          placeholder="Search clipboard..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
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
              onClick={() => setActiveCategory(category)}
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

        <span>{filteredItems.length} items</span>
      </div>

      <div className="compact-items">
        {filteredItems.length > 0 ? (
          filteredItems.map((item, index) => {
            const colorClass =
              categoryClass[item.category] || "compact-text";

            const isDeleting = deletingId === item.id;

            return (
              <button
                key={item.id}
                className={[
                  "compact-item",
                  colorClass,
                  selectedIndex === index ? "selected" : "",
                  isDeleting
                    ? deleteDirection === "left"
                      ? "delete-left"
                      : "delete-right"
                    : "",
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
                disabled={isSelecting || isDeleting}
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
                    <div className="compact-image-placeholder">
                      <span>▧</span>
                      <span>Image preview</span>
                    </div>
                  ) : (
                    <p>{item.content}</p>
                  )}
                </div>

                <div className="compact-item-hint">
                  Left-click to copy · Drag to delete · Right-click to preview
                </div>

                {isDeleting && (
                  <span
                    className={`compact-trash ${
                      deleteDirection === "left"
                        ? "trash-left"
                        : "trash-right"
                    }`}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 48 48"
                      width="42"
                      height="42"
                      fill="none"
                    >
                      <path
                        d="M15 15h18l-2 25H17l-2-25Z"
                        fill="#e75b69"
                        stroke="#ffb0b7"
                        strokeWidth="2"
                      />
                      <path
                        d="M12 12h24M19 12V8h10v4"
                        stroke="#ffb0b7"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <path
                        d="M21 20v14M27 20v14"
                        stroke="#752d3a"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                )}
              </button>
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

              <button
                className="compact-preview-copy"
                onClick={() => selectItem(previewItem)}
              >
                ⧉ Copy Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompactWindow;
