
import { useState } from "react";
import "../styles/SettingsPage.css";

export type SmartClipSettings = {
  compactClearBehavior: "hide" | "delete";
  dragDeleteBehavior: "delete" | "hide";
  launchAtStartup: boolean;
  startMinimized: boolean;
  monitoringEnabled: boolean;
  retentionDays: number;
  compactItemLimit: number;
  shortcut: string;
  alwaysOnTop: boolean;
  defaultView: "grid" | "list";
  compactWidth: number;
  compactHeight: number;
  imageStorageLimitMb: number;
  excludePrivateContent: boolean;
  theme: "dark";
};

export type UpdateStatus = {
  status: "idle" | "checking" | "available" | "not-available" | "downloading" | "downloaded" | "error";
  version?: string | null;
  percent?: number;
  message?: string;
};

type Props = {
  settings: SmartClipSettings;
  updateStatus: UpdateStatus;
  onCheckForUpdates: () => Promise<void>;
  onDownloadUpdate: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
  saving: boolean;
  onChange: <K extends keyof SmartClipSettings>(
    key: K,
    value: SmartClipSettings[K]
  ) => void;
  onBack: () => void;
};

const sections = [
  {
    id: "general",
    title: "General",
    icon: "⚙",
    description: "Startup and application behaviour",
  },
  {
    id: "clipboard",
    title: "Clipboard",
    icon: "▣",
    description: "Capture and history settings",
  },
  {
    id: "shortcuts",
    title: "Shortcuts",
    icon: "⌨",
    description: "Keyboard controls",
  },
  {
    id: "appearance",
    title: "Appearance",
    icon: "◐",
    description: "Layout and floating window",
  },
  {
    id: "storage",
    title: "Storage",
    icon: "▤",
    description: "Local data and database",
  },
  {
    id: "about",
    title: "About",
    icon: "ⓘ",
    description: "Application information",
  },
] as const;

type SectionId = (typeof sections)[number]["id"];

export default function SettingsPage({
  settings,
  saving,
  onChange,
  onBack,
  updateStatus,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
}: Props) {
  const [active, setActive] = useState<SectionId>("general");
  const [shortcutDraft, setShortcutDraft] = useState(settings.shortcut);

  const activeSection = sections.find(
    (section) => section.id === active
  )!;

  function saveShortcut() {
    const normalized = shortcutDraft.trim();

    if (!normalized) return;

    onChange("shortcut", normalized);
  }

  function updateSetting<K extends keyof SmartClipSettings>(
    key: K,
    value: SmartClipSettings[K]
  ) {
    onChange(key, value);
  }

  return (
    <div className="settings-layout">
      {/* Sidebar */}
      <aside className="settings-sidebar">
        <div className="settings-sidebar-heading">
          <span className="settings-kicker">PREFERENCES</span>

          <h2>Settings</h2>

          <p>Configure how SmartClip works on this PC.</p>
        </div>

        <nav className="settings-nav" aria-label="Settings sections">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`settings-nav-item ${
                active === section.id ? "active" : ""
              }`}
              onClick={() => setActive(section.id)}
            >
              <span className="settings-nav-icon">
                {section.icon}
              </span>

              <span className="settings-nav-copy">
                <strong>{section.title}</strong>
                <small>{section.description}</small>
              </span>

              <span className="settings-nav-chevron">›</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="settings-back-button"
          onClick={onBack}
        >
          ← Back to History
        </button>
      </aside>

      {/* Main Settings Content */}
      <section className="settings-content">
        <div className="settings-page-header">
          <div>
            <span className="settings-kicker">
              SMARTCLIP PREFERENCES
            </span>

            <h1>{activeSection.title}</h1>

            <p>{activeSection.description}</p>
          </div>

          <span className="settings-save-status">
            {saving
              ? "Saving changes…"
              : "● Settings saved locally"}
          </span>
        </div>

        {/* GENERAL */}
        {active === "general" && (
          <>
            <SettingsGroup
              title="Windows startup"
              description="Choose how SmartClip behaves when you sign in to Windows."
            >
              <SettingRow
                title="Launch SmartClip at startup"
                description="Start SmartClip automatically when you sign in to Windows."
              >
                <Switch
                  checked={settings.launchAtStartup}
                  onChange={(value) =>
                    updateSetting("launchAtStartup", value)
                  }
                />
              </SettingRow>

              <SettingRow
                title="Start minimized to the system tray"
                description="Keep the main history window hidden when SmartClip starts. Clipboard monitoring can continue in the background."
              >
                <Switch
                  checked={settings.startMinimized}
                  onChange={(value) =>
                    updateSetting("startMinimized", value)
                  }
                />
              </SettingRow>
            </SettingsGroup>

            <SettingsGroup
              title="Compact window actions"
              description="Choose how Clear and drag-to-delete behave in the floating window."
            >
              <SettingRow
                title="Clear button"
                description="Choose whether Clear hides items only in Compact or removes them from the complete history."
              >
                <Select
                  value={settings.compactClearBehavior}
                  onChange={(value) =>
                    updateSetting(
                      "compactClearBehavior",
                      value as SmartClipSettings["compactClearBehavior"]
                    )
                  }
                  options={[
                    {
                      value: "hide",
                      label: "Hide only in Compact",
                    },
                    {
                      value: "delete",
                      label: "Delete everywhere",
                    },
                  ]}
                />
              </SettingRow>

              <SettingRow
                title="Drag to delete"
                description="Choose whether dragging an item to the trash deletes it globally or hides it only in Compact."
              >
                <Select
                  value={settings.dragDeleteBehavior}
                  onChange={(value) =>
                    updateSetting(
                      "dragDeleteBehavior",
                      value as SmartClipSettings["dragDeleteBehavior"]
                    )
                  }
                  options={[
                    {
                      value: "delete",
                      label: "Delete everywhere",
                    },
                    {
                      value: "hide",
                      label: "Hide only in Compact",
                    },
                  ]}
                />
              </SettingRow>
            </SettingsGroup>
          </>
        )}

        {/* CLIPBOARD */}
        {active === "clipboard" && (
          <>
            <SettingsGroup
              title="Clipboard monitoring"
              description="Control how SmartClip captures clipboard changes."
            >
              <SettingRow
                title="Enable clipboard monitoring"
                description="When disabled, new copies will not be added to SmartClip history. Normal Windows Ctrl+C and Ctrl+V continue working."
              >
                <Switch
                  checked={settings.monitoringEnabled}
                  onChange={(value) =>
                    updateSetting("monitoringEnabled", value)
                  }
                />
              </SettingRow>

              <SettingRow
                title="Compact window item count"
                description="Number of newest clipboard items shown when the floating window opens. Older items remain available in full history."
              >
                <NumberInput
                  value={settings.compactItemLimit}
                  min={1}
                  max={100}
                  suffix="items"
                  onChange={(value) =>
                    updateSetting("compactItemLimit", value)
                  }
                />
              </SettingRow>
            </SettingsGroup>

            <div className="settings-info-card">
              <span>ⓘ</span>

              <p>
                <strong>Clipboard information.</strong>
                {" "}SmartClip monitors clipboard changes separately from
                the normal Windows clipboard. Disabling monitoring does
                not disable normal copy and paste operations.
              </p>
            </div>
          </>
        )}

        {/* SHORTCUTS */}
        {active === "shortcuts" && (
          <>
            <SettingsGroup
              title="Compact history shortcut"
              description="Open the floating clipboard history beside your mouse cursor."
            >
              <div className="shortcut-editor">
                <div>
                  <strong>Open Compact Window</strong>
                  <small>
                    Current shortcut: {settings.shortcut}
                  </small>
                </div>

                <div className="shortcut-input-wrap">
                  <input
                    value={shortcutDraft}
                    onChange={(event) =>
                      setShortcutDraft(event.target.value)
                    }
                    aria-label="Keyboard shortcut"
                    placeholder="Ctrl+Shift+V"
                  />

                  <button
                    type="button"
                    onClick={saveShortcut}
                    disabled={
                      saving ||
                      !shortcutDraft.trim() ||
                      shortcutDraft.trim() === settings.shortcut
                    }
                  >
                    Apply
                  </button>
                </div>
              </div>

              <p className="settings-helper">
                Use Electron accelerator format, for example:
                Ctrl+Shift+V, Alt+V, or
                CommandOrControl+Shift+V.
              </p>
            </SettingsGroup>

            <div className="settings-info-card">
              <span>⌨</span>

              <p>
                Inside the Compact Window:
                {" "}
                <strong>↑ / ↓</strong> moves between items,
                {" "}
                <strong>Enter</strong> selects an item, and
                {" "}
                <strong>Esc</strong> closes the window.
              </p>
            </div>
          </>
        )}

        {/* APPEARANCE */}
        {active === "appearance" && (
          <>
            <SettingsGroup
              title="History layout"
              description="Choose the default layout for the full history window."
            >
              <SettingRow
                title="Default view"
                description="Choose how clipboard history is displayed when the main window opens."
              >
                <Select
                  value={settings.defaultView}
                  onChange={(value) =>
                    updateSetting(
                      "defaultView",
                      value as SmartClipSettings["defaultView"]
                    )
                  }
                  options={[
                    {
                      value: "grid",
                      label: "Card View",
                    },
                    {
                      value: "list",
                      label: "List View",
                    },
                  ]}
                />
              </SettingRow>
            </SettingsGroup>

            <SettingsGroup
              title="Compact window"
              description="Configure the floating clipboard window."
            >
              <SettingRow
                title="Always on top"
                description="Keep the Compact Window above other application windows while it is open."
              >
                <Switch
                  checked={settings.alwaysOnTop}
                  onChange={(value) =>
                    updateSetting("alwaysOnTop", value)
                  }
                />
              </SettingRow>

              <SettingRow
                title="Window width"
                description="Initial width of the Compact Window in pixels."
              >
                <NumberInput
                  value={settings.compactWidth}
                  min={320}
                  max={800}
                  suffix="px"
                  onChange={(value) =>
                    updateSetting("compactWidth", value)
                  }
                />
              </SettingRow>

              <SettingRow
                title="Window height"
                description="Initial height of the Compact Window in pixels."
              >
                <NumberInput
                  value={settings.compactHeight}
                  min={360}
                  max={1000}
                  suffix="px"
                  onChange={(value) =>
                    updateSetting("compactHeight", value)
                  }
                />
              </SettingRow>
            </SettingsGroup>
          </>
        )}

        {/* STORAGE */}
        {active === "storage" && (
          <>
            <SettingsGroup
              title="Local storage"
              description="Your clipboard history is stored locally on this Windows PC."
            >
              <SettingRow
                title="Data location"
                description="SmartClip application data directory."
              >
                <code>%APPDATA%\SmartClip\</code>
              </SettingRow>

              <SettingRow
                title="Database"
                description="Embedded SQLite database. No separate database server is required."
              >
                <span className="settings-readonly-pill">
                  SQLite · Local
                </span>
              </SettingRow>

              <SettingRow
                title="Cloud synchronization"
                description="Clipboard history is not synchronized to a cloud service."
              >
                <span className="settings-readonly-pill">
                  Not enabled
                </span>
              </SettingRow>
            </SettingsGroup>

            <div className="settings-info-card">
              <span>ⓘ</span>

              <p>
                <strong>Local data.</strong>
                {" "}Your clipboard history and application settings
                are stored on this computer. Reinstalling or updating
                SmartClip should preserve this data when the application
                data folder is left untouched.
              </p>
            </div>
          </>
        )}

        {/* ABOUT */}
        {active === "about" && (
          <>
            <div className="about-card">
              <div className="about-logo">S</div>

              <div>
                <h2>SmartClip</h2>
                <p>Windows Clipboard Manager</p>

                <span className="settings-readonly-pill">
                  Desktop Application
                </span>
              </div>
            </div>

            <SettingsGroup
              title="Application"
              description="Information about SmartClip."
            >
              <SettingRow
                title="Supported platforms"
                description="Windows 10 and Windows 11."
              />

              <SettingRow
                title="Technology"
                description="React · Electron · C++ · Embedded SQLite"
              />

              <SettingRow
                title="Storage"
                description="Local SQLite database and application settings."
              />

              <SettingRow
                title="Application updates"
                description="Check GitHub for a newer SmartClip version. Updates are downloaded only when you choose."
              >
                <div className="update-actions">
                  {updateStatus.status === "available" && (
                    <button type="button" className="update-button" onClick={() => void onDownloadUpdate()}>
                      Download {updateStatus.version ? `v${updateStatus.version}` : "Update"}
                    </button>
                  )}
                  {updateStatus.status === "downloaded" && (
                    <button type="button" className="update-button" onClick={() => void onInstallUpdate()}>
                      Restart & Install
                    </button>
                  )}
                  <button
                    type="button"
                    className="update-button secondary"
                    onClick={() => void onCheckForUpdates()}
                    disabled={["checking", "downloading"].includes(updateStatus.status)}
                  >
                    {updateStatus.status === "checking" ? "Checking…" :
                     updateStatus.status === "downloading" ? "Downloading…" : "Check for Updates"}
                  </button>
                </div>
              </SettingRow>
              <div className={`settings-update-message ${updateStatus.status === "error" ? "error" : ""}`}>
                {updateStatus.status === "idle" && "Current version will be checked against the latest GitHub release."}
                {updateStatus.status === "checking" && "Checking for updates…"}
                {updateStatus.status === "available" && `Version ${updateStatus.version || "new"} is available.`}
                {updateStatus.status === "not-available" && `SmartClip is up to date${updateStatus.version ? ` (v${updateStatus.version})` : ""}.`}
                {updateStatus.status === "downloading" && `Downloading update… ${Math.round(updateStatus.percent || 0)}%`}
                {updateStatus.status === "downloaded" && `Version ${updateStatus.version || "new"} is ready to install.`}
                {updateStatus.status === "error" && (updateStatus.message || "Unable to check or download updates.")}
              </div>
            </SettingsGroup>
          </>
        )}

        {/* Footer */}
        <div className="settings-bottom-row">
          <span>
            {saving
              ? "Applying your changes…"
              : "Changes are saved on this PC."}
          </span>

          <button type="button" onClick={onBack}>
            Done
          </button>
        </div>
      </section>
    </div>
  );
}

/* Reusable components */

function SettingsGroup({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="settings-group">
      <div className="settings-group-heading">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

      <div className="settings-group-body">
        {children}
      </div>
    </section>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="settings-row">
      <div className="settings-row-copy">
        <strong>{title}</strong>

        {description && <p>{description}</p>}
      </div>

      {children && (
        <div className="settings-row-control">
          {children}
        </div>
      )}
    </div>
  );
}

function Switch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`settings-switch ${checked ? "on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

function Select({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: {
    value: string;
    label: string;
  }[];
}) {
  return (
    <select
      className="settings-select"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function NumberInput({
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="settings-number">
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);

          if (
            Number.isFinite(next) &&
            next >= min &&
            next <= max
          ) {
            onChange(next);
          }
        }}
      />

      <span>{suffix}</span>
    </label>
  );
}
