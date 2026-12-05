
# 🚀 SmartClip – Windows Clipboard Manager

<p align="center">
   <img src="https://github.com/user-attachments/assets/833e7e94-8611-466f-930b-df5bfa3b8731" width="100%" alt="SmartClip Clipboard History"/>
</p>

<p align="center">
  <strong>A smarter way to manage your clipboard history.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-blue?logo=windows" alt="Windows"/>
  <img src="https://img.shields.io/badge/Version-1.0.1-success" alt="Version 1.0.1"/>
  <img src="https://img.shields.io/badge/Status-Released-brightgreen" alt="Released"/>
</p>

SmartClip is a Windows desktop clipboard manager designed to help users capture, organize, search, and reuse copied content efficiently.

This is a personal project developed as part of my undergraduate Information Technology learning journey.

> Keep everything you copy organized in one place.

---

## ✨ Features

- **Clipboard History** – Keep track of copied items in one place.
- **Multiple Content Types** – Supports text, images, files, links, code snippets, emails, phone numbers, documents, tables, colors, dates, times, and commands.
- **Search & Filter** – Quickly find previously copied content.
- **Pinned Items** – Keep important clipboard items easily accessible.
- **Keyboard Shortcuts** – Access clipboard history using configurable shortcuts.
- **Local Storage** – Store clipboard history and settings locally using SQLite.
- **History Retention** – Configure how long clipboard items are stored.
- **Automatic Cleanup** – Automatically clean up expired clipboard history.
- **System Tray Integration** – Access application controls from the Windows system tray.
- **Auto Updates** – Check for and download new application versions through GitHub Releases.

---

## 🖥️ Screenshots

### Clipboard History

<p align="center">
  <img width="1909" height="1010" alt="Screenshot 2026-12-05 202933" src="https://github.com/user-attachments/assets/f174e576-12c0-4849-a0e2-a315e00ca973" />
</p>

### All images

<p align="center">
  <img src="https://github.com/user-attachments/assets/d6326b26-5781-4341-ace4-06c4fa238131" width="100%" alt="SmartClip Main Application"/>
</p>

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | User Interface |
| TypeScript | Frontend Development |
| Electron | Desktop Application Framework |
| C++ | Native Windows Clipboard Integration |
| SQLite | Local Database |
| Node.js | Backend Runtime |
| electron-builder | Windows Application Packaging |
| electron-updater | Application Updates |

---

## 🏗️ Architecture

SmartClip uses a desktop application architecture with the following components:

- **React Renderer:** Handles the user interface and user interactions.
- **Electron Main Process:** Manages application windows, system tray, keyboard shortcuts, settings, and SQLite database operations.
- **C++ Backend:** Handles native Windows clipboard monitoring and clipboard operations.
- **SQLite Database:** Stores clipboard history locally.

Communication between Electron and the C++ backend is handled through Windows Named Pipes.

---

## 💻 Supported Platforms

- Windows 10
- Windows 11

---

## 📦 Installation

### Download

Download the latest Windows installer from:

<p align="center">
  <a href="https://github.com/isuru-bimsara/SmartClip/releases/latest">
    <img src="https://img.shields.io/badge/Download-SmartClip%20v1.0.1-blue?style=for-the-badge&logo=windows" alt="Download SmartClip"/>
  </a>
</p>

1. Download `SmartClip-Setup-1.0.1.exe`.
2. Run the installer.
3. Follow the installation instructions.
4. Launch SmartClip and start managing your clipboard history.

---

## 🚀 Development Setup

### Prerequisites

- Windows 10 or Windows 11
- Node.js and npm
- CMake
- C++ build tools
- Git

### 1. Clone the repository

```bash
git clone https://github.com/isuru-bimsara/SmartClip.git
cd SmartClip
```

### 2. Install dependencies

```powershell
cd frontend
npm install
```

### 3. Build the C++ backend

From the project root:

```powershell
cd cpp-backend
cmake --build build --config Release
```

If the CMake build directory does not exist, configure the project first using its `CMakeLists.txt`.

### 4. Rebuild native dependencies

From the frontend directory:

```powershell
npx electron-rebuild -f -w better-sqlite3
```

### 5. Build the frontend

```powershell
npm run build
```

Use the development script configured in `frontend/package.json` to launch the application during development.

---

## 📦 Build Windows Installer

From the frontend directory:

```powershell
npm run dist:win
```

The Windows installer and related build artifacts are generated inside:

```text
frontend/release/
```

The project uses electron-builder with an NSIS target for Windows x64.

---

## 🔄 Application Updates

SmartClip includes a GitHub-based application update system.

Users can:

- Check for available updates.
- Download updates when they choose.
- Install newer versions of SmartClip.

Updates are distributed through GitHub Releases.

**[View All Releases](https://github.com/isuru-bimsara/SmartClip/releases)**

---

## 🔒 Data & Privacy

- Clipboard history is stored locally on the user's computer.
- Application data is stored under `%APPDATA%\SmartClip`.
- SQLite is used for local database storage.
- Application settings are stored locally.
- Cloud synchronization is not included in the current design.

Clipboard contents may include sensitive information. Use SmartClip on a device you trust and review your retention and cleanup settings.

---

## 📌 Project Information

| Detail | Information |
|---|---|
| Project Name | SmartClip |
| Project Type | Windows Desktop Application |
| Current Version | 1.0.1 |
| Architecture | x64 |
| Platform | Windows 10 & 11 |
| Developer | Isuru B Suraweera |
| Status | Released |

---

## 👨‍💻 Developer

**Isuru B Suraweera**

Undergraduate Information Technology Student

- GitHub: [@isuru-bimsara](https://github.com/isuru-bimsara)

