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

type Props = {
  settings: SmartClipSettings;
  saving: boolean;
  onChange: <K extends keyof SmartClipSettings>(key: K, value: SmartClipSettings[K]) => void;
  onBack: () => void;
};

const sections = [
  { id: "general", title: "General", icon: "⚙", description: "Startup and application behaviour" },
  { id: "clipboard", title: "Clipboard", icon: "▣", description: "Capture and history settings" },
  { id: "shortcuts", title: "Shortcuts", icon: "⌨", description: "Keyboard controls" },
  { id: "appearance", title: "Appearance", icon: "◐", description: "Layout and floating window" },
  { id: "storage", title: "Storage", icon: "▤", description: "Local data and image storage" },
  { id: "privacy", title: "Privacy", icon: "♢", description: "Control what gets captured" },
  { id: "performance", title: "Performance", icon: "◷", description: "Resource usage information" },
  { id: "about", title: "About", icon: "ⓘ", description: "App information and updates" },
] as const;

type SectionId = (typeof sections)[number]["id"];

export default function SettingsPage({ settings, saving, onChange, onBack }: Props) {
  const [active, setActive] = useState<SectionId>("general");
  const [shortcutDraft, setShortcutDraft] = useState(settings.shortcut);
  const activeSection = sections.find((section) => section.id === active)!;

  function saveShortcut() {
    const normalized = shortcutDraft.trim();
    if (!normalized) return;
    onChange("shortcut", normalized);
  }

  function toggle<K extends keyof SmartClipSettings>(key: K, value: SmartClipSettings[K]) {
    onChange(key, value);
  }

  return (
    <div className="settings-layout">
      <aside className="settings-sidebar">
        <div className="settings-sidebar-heading">
          <span className="settings-kicker">PREFERENCES</span>
          <h2>Settings</h2>
          <p>Configure how SmartClip works on this PC.</p>
        </div>
        <nav className="settings-nav" aria-label="Settings sections">
          {sections.map((section) => (
            <button key={section.id} className={`settings-nav-item ${active === section.id ? "active" : ""}`} onClick={() => setActive(section.id)}>
              <span className="settings-nav-icon">{section.icon}</span>
              <span className="settings-nav-copy"><strong>{section.title}</strong><small>{section.description}</small></span>
              <span className="settings-nav-chevron">›</span>
            </button>
          ))}
        </nav>
        <button className="settings-back-button" onClick={onBack}>← Back to History</button>
      </aside>

      <section className="settings-content">
        <div className="settings-page-header">
          <div><span className="settings-kicker">SMARTCLIP PREFERENCES</span><h1>{activeSection.title}</h1><p>{activeSection.description}</p></div>
          <span className="settings-save-status">{saving ? "Saving changes…" : "● Settings saved locally"}</span>
        </div>

        {active === "general" && <>
          <SettingsGroup title="Windows startup" description="Choose how SmartClip behaves when you sign in to Windows.">
            <SettingRow title="Launch SmartClip at startup" description="Start SmartClip automatically when you sign in to Windows."><Switch checked={settings.launchAtStartup} onChange={(v) => toggle("launchAtStartup", v)} /></SettingRow>
            <SettingRow title="Start minimized to the system tray" description="Keep the main history window closed when SmartClip starts. Clipboard monitoring can run in the background."><Switch checked={settings.startMinimized} onChange={(v) => toggle("startMinimized", v)} /></SettingRow>
          </SettingsGroup>
          <SettingsGroup title="Compact window actions" description="Choose how Clear and drag-to-delete behave in the floating window.">
            <SettingRow title="Clear button" description="Choose whether Clear hides items only in Compact or removes them from the complete history."><Select value={settings.compactClearBehavior} onChange={(v) => toggle("compactClearBehavior", v as SmartClipSettings["compactClearBehavior"])} options={[{ value: "hide", label: "Hide only in Compact" }, { value: "delete", label: "Delete everywhere" }]} /></SettingRow>
            <SettingRow title="Drag to delete" description="Choose whether dragging an item to the trash deletes it globally or hides it only in Compact."><Select value={settings.dragDeleteBehavior} onChange={(v) => toggle("dragDeleteBehavior", v as SmartClipSettings["dragDeleteBehavior"])} options={[{ value: "delete", label: "Delete everywhere" }, { value: "hide", label: "Hide only in Compact" }]} /></SettingRow>
          </SettingsGroup>
        </>}

        {active === "clipboard" && <>
          <SettingsGroup title="Clipboard monitoring" description="SmartClip records eligible clipboard changes separately from the normal Windows clipboard.">
            <SettingRow title="Enable clipboard monitoring" description="When disabled, new copies will not be added to SmartClip history. Normal Ctrl+C and Ctrl+V remain Windows functions."><Switch checked={settings.monitoringEnabled} onChange={(v) => toggle("monitoringEnabled", v)} /></SettingRow>
            <SettingRow title="History retention" description="Automatically remove unpinned items older than this number of days."><NumberInput value={settings.retentionDays} min={1} max={3650} suffix="days" onChange={(v) => toggle("retentionDays", v)} /></SettingRow>
            <SettingRow title="Compact window item count" description="Number of newest clipboard items shown when the floating window opens. Older items remain accessible by scrolling."><NumberInput value={settings.compactItemLimit} min={1} max={100} suffix="items" onChange={(v) => toggle("compactItemLimit", v)} /></SettingRow>
          </SettingsGroup>
          <div className="settings-info-card"><span>ⓘ</span><p><strong>Pinned items are protected.</strong> Automatic retention cleanup does not remove pinned items.</p></div>
          <div className="settings-warning-card"><span>!</span><p>The retention value is saved as a preference. Automatic daily expiry requires the persistent SQLite history and cleanup service, which is not yet connected in the current backend.</p></div>
        </>}

        {active === "shortcuts" && <>
          <SettingsGroup title="Compact history shortcut" description="Open the floating clipboard history beside your mouse cursor.">
            <div className="shortcut-editor"><div><strong>Open Compact Window</strong><small>Default shortcut: Ctrl + Shift + V</small></div><div className="shortcut-input-wrap"><input value={shortcutDraft} onChange={(e) => setShortcutDraft(e.target.value)} aria-label="Keyboard shortcut"/><button onClick={saveShortcut} disabled={saving || shortcutDraft.trim() === settings.shortcut}>Apply</button></div></div>
            <p className="settings-helper">Use Electron accelerator format, for example: Ctrl+Shift+V, Alt+V, or CommandOrControl+Shift+V. If another application already uses the shortcut, SmartClip should warn you instead of silently replacing it.</p>
          </SettingsGroup>
          <div className="settings-info-card"><span>⌨</span><p>Inside the Compact Window: <strong>↑ / ↓</strong> moves between items, <strong>Enter</strong> selects an item, and <strong>Esc</strong> closes the window.</p></div>
        </>}

        {active === "appearance" && <>
          <SettingsGroup title="History layout" description="Choose the default layout for the full history window.">
            <SettingRow title="Default view" description="You can still switch between Card View and List View from the history toolbar."><Select value={settings.defaultView} onChange={(v) => toggle("defaultView", v as SmartClipSettings["defaultView"])} options={[{ value: "grid", label: "Card View" }, { value: "list", label: "List View" }]} /></SettingRow>
            <SettingRow title="Theme" description="The current confirmed SmartClip design uses a dark navy and blue theme."><Select value={settings.theme} disabled options={[{ value: "dark", label: "Dark navy (current)" }]} /></SettingRow>
          </SettingsGroup>
          <SettingsGroup title="Compact window" description="Configure the floating clipboard window.">
            <SettingRow title="Always on top" description="Keep the Compact Window above other application windows while it is open."><Switch checked={settings.alwaysOnTop} onChange={(v) => toggle("alwaysOnTop", v)} /></SettingRow>
            <SettingRow title="Window width" description="Initial width in pixels. The window can be resized when resizing is supported."><NumberInput value={settings.compactWidth} min={320} max={800} suffix="px" onChange={(v) => toggle("compactWidth", v)} /></SettingRow>
            <SettingRow title="Window height" description="Initial height in pixels. The window can be resized when resizing is supported."><NumberInput value={settings.compactHeight} min={360} max={1000} suffix="px" onChange={(v) => toggle("compactHeight", v)} /></SettingRow>
          </SettingsGroup>
        </>}

        {active === "storage" && <>
          <SettingsGroup title="Local storage" description="Clipboard data stays on this Windows PC. SmartClip does not use cloud synchronization in this release.">
            <SettingRow title="Image storage limit" description="Maximum disk space reserved for copied image data. Oldest unpinned images are intended to be removed first when the limit is reached."><NumberInput value={settings.imageStorageLimitMb} min={100} max={102400} suffix="MB" onChange={(v) => toggle("imageStorageLimitMb", v)} /></SettingRow>
            <SettingRow title="Data location" description="SmartClip's local application data folder."><code>%APPDATA%\SmartClip\</code></SettingRow>
            <SettingRow title="Database" description="Embedded SQLite database; no separate database server is required."><span className="settings-readonly-pill">SQLite · Local</span></SettingRow>
          </SettingsGroup>
          <div className="settings-warning-card"><span>!</span><p>Image quota enforcement and persistent SQLite history must be connected to the storage engine before changing this preference can control actual disk usage. The current app build may not yet apply this limit.</p></div>
        </>}

        {active === "privacy" && <>
          <SettingsGroup title="Private content" description="Choose whether SmartClip should attempt to avoid capturing content copied from private browsing sessions.">
            <SettingRow title="Exclude private / incognito content" description="Use available Windows and application privacy signals to skip private-window clipboard content."><Switch checked={settings.excludePrivateContent} onChange={(v) => toggle("excludePrivateContent", v)} /></SettingRow>
          </SettingsGroup>
          <div className="settings-info-card"><span>♢</span><p><strong>Best-effort protection.</strong> Windows does not reliably identify every private browser clipboard operation. SmartClip cannot guarantee exclusion in every application. Normal browser windows and ordinary apps remain eligible for capture.</p></div>
          <div className="settings-warning-card"><span>!</span><p>The privacy preference is stored, but browser-specific private-window detection still needs native Windows integration and testing. It should not be treated as active protection yet.</p></div>
          <SettingsGroup title="Data handling" description="Your clipboard history is intended to remain on this device."><SettingRow title="Cloud synchronization" description="Not included in the initial SmartClip release."><span className="settings-readonly-pill">Not enabled</span></SettingRow></SettingsGroup>
        </>}

        {active === "performance" && <>
          <SettingsGroup title="Background performance" description="SmartClip is designed to remain lightweight while monitoring the clipboard.">
            <SettingRow title="Clipboard monitoring method" description="Windows clipboard change notifications are preferred over continuous polling."><span className="settings-readonly-pill">Event-driven design</span></SettingRow>
            <SettingRow title="Image previews" description="Thumbnails are intended to keep history lists responsive without loading full-size images unnecessarily."><span className="settings-readonly-pill">Thumbnail-based</span></SettingRow>
            <SettingRow title="Clipboard notifications" description="SmartClip does not show a notification for every copied item. Notifications are reserved for important events."><span className="settings-readonly-pill">Important events only</span></SettingRow>
          </SettingsGroup>
        </>}

        {active === "about" && <>
          <div className="about-card"><div className="about-logo">S</div><div><h2>SmartClip</h2><p>Windows Clipboard Manager</p><span className="settings-readonly-pill">Version information pending release build</span></div></div>
          <SettingsGroup title="Application" description="Project information.">
            <SettingRow title="Supported platforms" description="Windows 10 and Windows 11." />
            <SettingRow title="Technology" description="React · Electron · C++ · Embedded SQLite" />
            <SettingRow title="Updates" description="SmartClip will notify you when an update is available. Download and installation remain under your control."><span className="settings-readonly-pill">Manual approval</span></SettingRow>
          </SettingsGroup>
        </>}

        <div className="settings-bottom-row"><span>{saving ? "Applying your changes…" : "Changes are saved on this PC."}</span><button onClick={onBack}>Done</button></div>
      </section>
    </div>
  );
}

function SettingsGroup({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section className="settings-group"><div className="settings-group-heading"><h3>{title}</h3><p>{description}</p></div><div className="settings-group-body">{children}</div></section>;
}
function SettingRow({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return <div className="settings-row"><div className="settings-row-copy"><strong>{title}</strong>{description && <p>{description}</p>}</div>{children && <div className="settings-row-control">{children}</div>}</div>;
}
function Switch({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={checked} className={`settings-switch ${checked ? "on" : ""}`} onClick={() => onChange(!checked)}><span /></button>;
}
function Select({ value, onChange, options, disabled = false }: { value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; disabled?: boolean }) {
  return <select className="settings-select" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>;
}
function NumberInput({ value, min, max, suffix, onChange }: { value: number; min: number; max: number; suffix: string; onChange: (value: number) => void }) {
  return <label className="settings-number"><input type="number" min={min} max={max} value={value} onChange={(e) => { const next = Number(e.target.value); if (Number.isFinite(next) && next >= min && next <= max) onChange(next); }} /><span>{suffix}</span></label>;
}
