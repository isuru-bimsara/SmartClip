// #include <windows.h>
// #include <shellapi.h>
// #include <shlobj.h>  // Defines DROPFILES for CF_HDROP clipboard support.

// #include <iostream>
// #include <string>
// #include <vector>
// #include <iomanip>
// #include <fstream>
// #include <cstring>
// #include <cstdlib>
// #include <sstream>
// #include <atomic>
// #include <thread>
// #include <chrono>

// #include "ContentClassifier.h"

// #define PIPE_NAME L"\\\\.\\pipe\\SmartClipPipe"
// #define CONTROL_PIPE_NAME L"\\\\.\\pipe\\SmartClipControlPipe"
// #define PASTE_PIPE_NAME L"\\\\.\\pipe\\SmartClipPastePipe"
// #define WM_SMARTCLIP_MONITOR_CONTROL (WM_APP + 101)

// // BI_ALPHABITFIELDS is not available in some SDK headers.
// // Windows defines its value as 6.
// #ifndef BI_ALPHABITFIELDS
// #define BI_ALPHABITFIELDS 6
// #endif

// std::atomic<bool> g_controlServerRunning{ true };
// HWND g_monitorWindow = nullptr;
// HWND g_targetWindow = nullptr;
// bool g_monitoringEnabled = true;

// bool RestoreTargetAndPaste()
// {
//     HWND target = g_targetWindow;
//     if (!target || !IsWindow(target)) return false;

//     DWORD targetThread = GetWindowThreadProcessId(target, nullptr);
//     DWORD currentThread = GetCurrentThreadId();
//     bool attached = targetThread != 0 && targetThread != currentThread &&
//         AttachThreadInput(currentThread, targetThread, TRUE);

//     if (IsIconic(target)) ShowWindow(target, SW_RESTORE);
//     BringWindowToTop(target);
//     SetForegroundWindow(target);
//     SetFocus(target);

//     if (attached) AttachThreadInput(currentThread, targetThread, FALSE);
//     Sleep(120);

//     INPUT inputs[4] = {};
//     inputs[0].type = INPUT_KEYBOARD;
//     inputs[0].ki.wVk = VK_CONTROL;
//     inputs[1].type = INPUT_KEYBOARD;
//     inputs[1].ki.wVk = 'V';
//     inputs[2].type = INPUT_KEYBOARD;
//     inputs[2].ki.wVk = 'V';
//     inputs[2].ki.dwFlags = KEYEVENTF_KEYUP;
//     inputs[3].type = INPUT_KEYBOARD;
//     inputs[3].ki.wVk = VK_CONTROL;
//     inputs[3].ki.dwFlags = KEYEVENTF_KEYUP;

//     return SendInput(4, inputs, sizeof(INPUT)) == 4;
// }

// void ControlPipeServer()
// {
//     while (g_controlServerRunning.load())
//     {
//         HANDLE pipe = CreateNamedPipeW(
//             CONTROL_PIPE_NAME,
//             PIPE_ACCESS_DUPLEX,
//             PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT,
//             1, 256, 256, 0, nullptr
//         );
//         if (pipe == INVALID_HANDLE_VALUE)
//         {
//             std::this_thread::sleep_for(std::chrono::milliseconds(300));
//             continue;
//         }

//         BOOL connected = ConnectNamedPipe(pipe, nullptr);
//         if (!connected && GetLastError() == ERROR_PIPE_CONNECTED)
//             connected = TRUE;

//         if (connected && g_controlServerRunning.load())
//         {
//             char command[128] = {};
//             DWORD bytesRead = 0;
//             BOOL readOk = ReadFile(pipe, command, sizeof(command) - 1, &bytesRead, nullptr);
//             std::string value = readOk && bytesRead > 0
//                 ? std::string(command, bytesRead) : std::string();

//             bool success = false;
//             if (value.find("CAPTURE_TARGET") != std::string::npos)
//             {
//                 HWND foreground = GetForegroundWindow();
//                 if (foreground && foreground != g_monitorWindow)
//                 {
//                     g_targetWindow = foreground;
//                     success = true;
//                     std::wcout << L"[SmartClip] Previous application captured for paste.\n";
//                 }
//             }
//             else if (value.find("PASTE_TARGET") != std::string::npos)
//             {
//                 success = RestoreTargetAndPaste();
//                 if (success)
//                     std::wcout << L"[SmartClip] Pasted into previous application.\n";
//                 else
//                     std::wcerr << L"[SmartClip] Could not restore target application or send Ctrl+V.\n";
//             }
//             else if (value.find("PAUSE") != std::string::npos)
//             {
//                 if (g_monitorWindow)
//                     PostMessageW(g_monitorWindow, WM_SMARTCLIP_MONITOR_CONTROL, 0, 0);
//                 success = true;
//             }
//             else if (value.find("RESUME") != std::string::npos)
//             {
//                 if (g_monitorWindow)
//                     PostMessageW(g_monitorWindow, WM_SMARTCLIP_MONITOR_CONTROL, 1, 0);
//                 success = true;
//             }

//             const char* response = success ? "OK" : "ERROR";
//             DWORD bytesWritten = 0;
//             WriteFile(pipe, response, static_cast<DWORD>(strlen(response)), &bytesWritten, nullptr);
//             FlushFileBuffers(pipe);
//         }

//         DisconnectNamedPipe(pipe);
//         CloseHandle(pipe);
//     }
// }

// // Convert UTF-8 file paths received from Electron into Windows wide strings.
// std::wstring FromUTF8(const std::string& value)
// {
//     if (value.empty()) return L"";

//     int required = MultiByteToWideChar(
//         CP_UTF8, 0, value.data(), static_cast<int>(value.size()), nullptr, 0
//     );
//     if (required <= 0) return L"";

//     std::wstring result(static_cast<size_t>(required), L'\0');
//     int converted = MultiByteToWideChar(
//         CP_UTF8, 0, value.data(), static_cast<int>(value.size()), result.data(), required
//     );
//     if (converted <= 0) return L"";
//     return result;
// }

// // Place original file/folder paths on the Windows clipboard as CF_HDROP.
// // SmartClip does not read or duplicate the actual file contents.
// bool SetClipboardFiles(const std::vector<std::wstring>& files)
// {
//     if (files.empty()) return false;

//     std::wstring multiString;
//     for (const auto& file : files)
//     {
//         if (file.empty()) continue;
//         multiString.append(file);
//         multiString.push_back(L'\0');
//     }
//     if (multiString.empty()) return false;
//     multiString.push_back(L'\0');

//     const SIZE_T totalBytes = sizeof(DROPFILES) + multiString.size() * sizeof(wchar_t);
//     HGLOBAL memory = GlobalAlloc(GHND | GMEM_MOVEABLE, totalBytes);
//     if (!memory) return false;

//     auto* drop = static_cast<DROPFILES*>(GlobalLock(memory));
//     if (!drop)
//     {
//         GlobalFree(memory);
//         return false;
//     }

//     drop->pFiles = sizeof(DROPFILES);
//     drop->pt.x = 0;
//     drop->pt.y = 0;
//     drop->fNC = FALSE;
//     drop->fWide = TRUE;

//     memcpy(
//         reinterpret_cast<BYTE*>(drop) + sizeof(DROPFILES),
//         multiString.data(),
//         multiString.size() * sizeof(wchar_t)
//     );
//     GlobalUnlock(memory);

//     if (!OpenClipboard(nullptr))
//     {
//         GlobalFree(memory);
//         return false;
//     }

//     if (!EmptyClipboard())
//     {
//         CloseClipboard();
//         GlobalFree(memory);
//         return false;
//     }

//     if (!SetClipboardData(CF_HDROP, memory))
//     {
//         CloseClipboard();
//         GlobalFree(memory);
//         return false;
//     }

//     // Windows owns the HGLOBAL after SetClipboardData succeeds.
//     CloseClipboard();
//     return true;
// }

// // Electron sends: FILES\n<path>\n...\nEND\n
// // The END marker lets the native side reply before Electron closes the pipe.
// void PastePipeServer()
// {
//     while (g_controlServerRunning.load())
//     {
//         HANDLE pipe = CreateNamedPipeW(
//             PASTE_PIPE_NAME,
//             PIPE_ACCESS_DUPLEX,
//             PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT,
//             1,
//             64 * 1024,
//             64 * 1024,
//             0,
//             nullptr
//         );

//         if (pipe == INVALID_HANDLE_VALUE)
//         {
//             std::wcerr << L"[SmartClip] CreateNamedPipe for paste failed: "
//                        << GetLastError() << L"\n";
//             std::this_thread::sleep_for(std::chrono::milliseconds(300));
//             continue;
//         }

//         BOOL connected = ConnectNamedPipe(pipe, nullptr);
//         if (!connected && GetLastError() == ERROR_PIPE_CONNECTED)
//             connected = TRUE;

//         if (connected && g_controlServerRunning.load())
//         {
//             std::string payload;
//             char buffer[4096];
//             DWORD bytesRead = 0;
//             bool complete = false;

//             while (g_controlServerRunning.load() && !complete)
//             {
//                 BOOL readOk = ReadFile(pipe, buffer, sizeof(buffer), &bytesRead, nullptr);
//                 if (!readOk || bytesRead == 0)
//                 {
//                     DWORD error = GetLastError();
//                     if (!complete)
//                     {
//                         std::wcerr << L"[SmartClip] Paste pipe request ended before END marker. Win32 error: "
//                                    << error << L"\n";
//                     }
//                     break;
//                 }

//                 payload.append(buffer, bytesRead);

//                 if (payload.size() > 1024 * 1024)
//                 {
//                     std::wcerr << L"[SmartClip] Paste request exceeded 1 MB.\n";
//                     break;
//                 }

//                 if (payload.find("\nEND\n") != std::string::npos)
//                     complete = true;
//             }

//             bool success = false;

//             if (complete)
//             {
//                 std::istringstream input(payload);
//                 std::string command;
//                 std::getline(input, command);
//                 if (!command.empty() && command.back() == '\r')
//                     command.pop_back();

//                 if (command == "FILES")
//                 {
//                     std::vector<std::wstring> files;
//                     std::string line;

//                     while (std::getline(input, line))
//                     {
//                         if (line == "END" || line == "END\r")
//                             break;

//                         if (!line.empty() && line.back() == '\r')
//                             line.pop_back();

//                         if (!line.empty())
//                         {
//                             std::wstring filePath = FromUTF8(line);
//                             if (filePath.empty())
//                             {
//                                 files.clear();
//                                 break;
//                             }
//                             files.push_back(std::move(filePath));
//                         }
//                     }

//                     bool allExist = !files.empty();

//                     for (const auto& filePath : files)
//                     {
//                         if (GetFileAttributesW(filePath.c_str()) == INVALID_FILE_ATTRIBUTES)
//                         {
//                             std::wcerr << L"[SmartClip] File does not exist: "
//                                        << filePath << L"\n";
//                             allExist = false;
//                             break;
//                         }
//                     }

//                     if (allExist)
//                     {
//                         success = SetClipboardFiles(files);
//                         if (success)
//                             std::wcout << L"[SmartClip] Windows file clipboard updated. Files: "
//                                        << files.size() << L"\n";
//                         else
//                             std::wcerr << L"[SmartClip] SetClipboardFiles failed. Win32 error: "
//                                        << GetLastError() << L"\n";
//                     }
//                 }
//                 else
//                 {
//                     std::wcerr << L"[SmartClip] Unknown paste pipe command.\n";
//                 }
//             }

//             const char* response = success ? "OK" : "ERROR";
//             DWORD bytesWritten = 0;

//             if (!WriteFile(
//                     pipe,
//                     response,
//                     static_cast<DWORD>(strlen(response)),
//                     &bytesWritten,
//                     nullptr))
//             {
//                 std::wcerr << L"[SmartClip] Paste pipe response write failed. Win32 error: "
//                            << GetLastError() << L"\n";
//             }
//             else
//             {
//                 // Ensure the response reaches Electron before disconnecting the pipe.
//                 FlushFileBuffers(pipe);
//             }
//         }

//         DisconnectNamedPipe(pipe);
//         CloseHandle(pipe);
//     }
// }

// LRESULT CALLBACK WindowProcedure(
//     HWND hwnd,
//     UINT message,
//     WPARAM wParam,
//     LPARAM lParam
// );

// // --------------------------------------------------
// // Convert Unicode string to UTF-8
// // --------------------------------------------------

// std::string ToUTF8(const std::wstring& value)
// {
//     if (value.empty())
//         return "";

//     int size = WideCharToMultiByte(
//         CP_UTF8,
//         0,
//         value.c_str(),
//         -1,
//         nullptr,
//         0,
//         nullptr,
//         nullptr
//     );

//     if (size <= 0)
//         return "";

//     std::string result(size, '\0');

//     WideCharToMultiByte(
//         CP_UTF8,
//         0,
//         value.c_str(),
//         -1,
//         result.data(),
//         size,
//         nullptr,
//         nullptr
//     );

//     result.resize(size - 1);

//     return result;
// }

// // --------------------------------------------------
// // Escape JSON strings
// // --------------------------------------------------

// std::string EscapeJSON(const std::string& value)
// {
//     std::ostringstream output;

//     for (unsigned char c : value)
//     {
//         switch (c)
//         {
//             case '"':
//                 output << "\\\"";
//                 break;

//             case '\\':
//                 output << "\\\\";
//                 break;

//             case '\n':
//                 output << "\\n";
//                 break;

//             case '\r':
//                 output << "\\r";
//                 break;

//             case '\t':
//                 output << "\\t";
//                 break;

//             default:
//                 if (c < 0x20)
//                 {
//                     output << "\\u"
//                            << std::hex
//                            << std::setw(4)
//                            << std::setfill('0')
//                            << static_cast<int>(c);
//                 }
//                 else
//                 {
//                     output << c;
//                 }
//                 break;
//         }
//     }

//     return output.str();
// }

// // --------------------------------------------------
// // Send JSON message to Electron
// // --------------------------------------------------

// void SendToElectron(const std::string& json)
// {
//     HANDLE pipe = CreateFileW(
//         PIPE_NAME,
//         GENERIC_WRITE,
//         0,
//         nullptr,
//         OPEN_EXISTING,
//         0,
//         nullptr
//     );

//     if (pipe == INVALID_HANDLE_VALUE)
//     {
//         std::wcout
//             << L"[SmartClip] Electron pipe unavailable.\n";

//         return;
//     }

//     std::string message = json + "\n";

//     DWORD bytesWritten = 0;

//     BOOL success = WriteFile(
//         pipe,
//         message.data(),
//         static_cast<DWORD>(message.size()),
//         &bytesWritten,
//         nullptr
//     );

//     if (!success)
//     {
//         std::wcout
//             << L"[SmartClip] Failed to send clipboard data.\n";
//     }

//     CloseHandle(pipe);
// }

// // --------------------------------------------------
// // Read copied files and folders
// // --------------------------------------------------

// std::vector<std::wstring> ReadClipboardFiles()
// {
//     std::vector<std::wstring> files;

//     if (!IsClipboardFormatAvailable(CF_HDROP))
//         return files;

//     HDROP drop = static_cast<HDROP>(
//         GetClipboardData(CF_HDROP)
//     );

//     if (!drop)
//         return files;

//     UINT count = DragQueryFileW(
//         drop,
//         0xFFFFFFFF,
//         nullptr,
//         0
//     );

//     for (UINT i = 0; i < count; i++)
//     {
//         UINT length = DragQueryFileW(
//             drop,
//             i,
//             nullptr,
//             0
//         );

//         std::vector<wchar_t> buffer(length + 1);

//         DragQueryFileW(
//             drop,
//             i,
//             buffer.data(),
//             length + 1
//         );

//         files.emplace_back(buffer.data());
//     }

//     return files;
// }

// // --------------------------------------------------
// // Read clipboard and identify content type
// // --------------------------------------------------

// void ReadClipboard()
// {
//     if (!OpenClipboard(nullptr))
//     {
//         std::wcout
//             << L"[SmartClip] Unable to open clipboard.\n";

//         return;
//     }

//     // 1. Files and folders take priority. If an image was copied from
//     // File Explorer, CF_HDROP preserves its original file path, so SmartClip
//     // stores only the path and file metadata.
//     if (IsClipboardFormatAvailable(CF_HDROP))
//     {
//         auto files = ReadClipboardFiles();

//         if (!files.empty())
//         {
//             std::ostringstream json;

//             json
//                 << "{\"type\":\"files\","
//                 << "\"category\":\"" << ToUTF8(SmartClip::ClassifyFiles(files)) << "\","
//                 << "\"files\":[";

//             for (size_t i = 0; i < files.size(); i++)
//             {
//                 if (i > 0)
//                     json << ",";

//                 json
//                     << "\""
//                     << EscapeJSON(ToUTF8(files[i]))
//                     << "\"";
//             }

//             json << "]}";

//             CloseClipboard();

//             std::wcout
//                 << L"[SmartClip] Files captured: "
//                 << files.size()
//                 << L"\n";

//             SendToElectron(json.str());

//             return;
//         }
//     }

//     // 2. Clipboard image without a source file: capture metadata only.
//     // No bitmap bytes are written to disk or sent through the named pipe.
//     if (IsClipboardFormatAvailable(CF_DIBV5) ||
//         IsClipboardFormatAvailable(CF_DIB))
//     {
//         UINT format = IsClipboardFormatAvailable(CF_DIBV5) ? CF_DIBV5 : CF_DIB;
//         HANDLE data = GetClipboardData(format);
//         if (data)
//         {
//             SIZE_T dataSize = GlobalSize(data);
//             const BYTE* dibData = static_cast<const BYTE*>(GlobalLock(data));
//             if (dibData && dataSize >= sizeof(BITMAPINFOHEADER))
//             {
//                 BITMAPINFOHEADER header = {};
//                 memcpy(&header, dibData, sizeof(BITMAPINFOHEADER));
//                 if (header.biSize >= sizeof(BITMAPINFOHEADER) && header.biSize <= dataSize)
//                 {
//                     const long long width = header.biWidth < 0 ? -static_cast<long long>(header.biWidth) : header.biWidth;
//                     const long long height = header.biHeight < 0 ? -static_cast<long long>(header.biHeight) : header.biHeight;
//                     std::ostringstream json;
//                     json << "{\"type\":\"image\",\"category\":\"Images\",\"content\":\""
//                          << EscapeJSON("{\\\"kind\\\":\\\"clipboard-image-metadata\\\","
//                                        "\\\"width\\\":" + std::to_string(width) +
//                                        ",\\\"height\\\":" + std::to_string(height) +
//                                        ",\\\"bitDepth\\\":" + std::to_string(header.biBitCount) +
//                                        ",\\\"format\\\":\\\"" + (format == CF_DIBV5 ? "DIBV5" : "DIB") +
//                                        "\\\",\\\"estimatedBytes\\\":" + std::to_string(dataSize) + "}")
//                          << "\"}";
//                     GlobalUnlock(data);
//                     CloseClipboard();
//                     std::wcout << L"[SmartClip] Image metadata captured (image bytes not stored).\\n";
//                     SendToElectron(json.str());
//                     return;
//                 }
//             }
//             if (dibData) GlobalUnlock(data);
//         }
//     }

//     // 3. Text
//     if (IsClipboardFormatAvailable(CF_UNICODETEXT))
//     {
//         HANDLE data =
//             GetClipboardData(CF_UNICODETEXT);

//         if (data)
//         {
//             const wchar_t* clipboardText =
//                 static_cast<const wchar_t*>(
//                     GlobalLock(data)
//                 );

//             if (clipboardText)
//             {
//                 std::wstring text(clipboardText);

//                 GlobalUnlock(data);

//                 CloseClipboard();

//                 if (!text.empty())
//                 {
//                     std::string json =
//                         "{\"type\":\"text\","
//                         "\"category\":\"" +
//                         ToUTF8(SmartClip::ClassifyText(text)) +
//                         "\","
//                         "\"content\":\"" +
//                         EscapeJSON(ToUTF8(text)) +
//                         "\"}";

//                     std::wcout
//                         << L"[SmartClip] Text captured.\n";

//                     SendToElectron(json);

//                     return;
//                 }

//                 return;
//             }
//         }
//     }

//     CloseClipboard();
// }

// // --------------------------------------------------
// // Windows message handler
// // --------------------------------------------------

// LRESULT CALLBACK WindowProcedure(
//     HWND hwnd,
//     UINT message,
//     WPARAM wParam,
//     LPARAM lParam
// )
// {
//     switch (message)
//     {
//         case WM_CLIPBOARDUPDATE:
//             if (g_monitoringEnabled) ReadClipboard();
//             return 0;

//         case WM_SMARTCLIP_MONITOR_CONTROL:
//             if (wParam != 0 && !g_monitoringEnabled)
//             {
//                 if (AddClipboardFormatListener(hwnd))
//                 {
//                     g_monitoringEnabled = true;
//                     std::wcout << L"[SmartClip] Clipboard monitoring resumed.\n";
//                 }
//             }
//             else if (wParam == 0 && g_monitoringEnabled)
//             {
//                 RemoveClipboardFormatListener(hwnd);
//                 g_monitoringEnabled = false;
//                 std::wcout << L"[SmartClip] Clipboard monitoring paused.\n";
//             }
//             return 0;

//         case WM_DESTROY:
//             g_controlServerRunning.store(false);
//             if (g_monitoringEnabled) RemoveClipboardFormatListener(hwnd);
//             PostQuitMessage(0);
//             return 0;

//         default:
//             return DefWindowProcW(
//                 hwnd,
//                 message,
//                 wParam,
//                 lParam
//             );
//     }
// }

// // --------------------------------------------------
// // Main
// // --------------------------------------------------

// int main()
// {
//     const wchar_t CLASS_NAME[] =
//         L"SmartClipClipboardWindow";

//     WNDCLASSW windowClass = {};

//     windowClass.lpfnWndProc = WindowProcedure;
//     windowClass.hInstance = GetModuleHandleW(nullptr);
//     windowClass.lpszClassName = CLASS_NAME;

//     if (!RegisterClassW(&windowClass))
//         return 1;

//     HWND hwnd = CreateWindowExW(
//         0,
//         CLASS_NAME,
//         L"SmartClip Clipboard Monitor",
//         0,
//         0, 0, 0, 0,
//         HWND_MESSAGE,
//         nullptr,
//         GetModuleHandleW(nullptr),
//         nullptr
//     );

//     if (!hwnd)
//         return 1;

//     g_monitorWindow = hwnd;

//     if (!AddClipboardFormatListener(hwnd))
//     {
//         DestroyWindow(hwnd);
//         return 1;
//     }

//     std::thread controlThread(ControlPipeServer);
//     std::thread pasteThread(PastePipeServer);

//     std::wcout
//         << L"SmartClip Clipboard Monitor Started\n"
//         << L"Monitoring and classifying clipboard content...\n";

//     MSG message = {};

//     while (GetMessageW(
//         &message,
//         nullptr,
//         0,
//         0
//     ) > 0)
//     {
//         TranslateMessage(&message);
//         DispatchMessageW(&message);
//     }

//     g_controlServerRunning.store(false);

//     // Connect once to wake any server thread blocked in ConnectNamedPipe/ReadFile.
//     HANDLE wakeControl = CreateFileW(
//         CONTROL_PIPE_NAME, GENERIC_WRITE, 0, nullptr, OPEN_EXISTING, 0, nullptr
//     );
//     if (wakeControl != INVALID_HANDLE_VALUE)
//         CloseHandle(wakeControl);

//     HANDLE wakePaste = CreateFileW(
//         PASTE_PIPE_NAME, GENERIC_WRITE, 0, nullptr, OPEN_EXISTING, 0, nullptr
//     );
//     if (wakePaste != INVALID_HANDLE_VALUE)
//         CloseHandle(wakePaste);

//     if (controlThread.joinable()) controlThread.join();
//     if (pasteThread.joinable()) pasteThread.join();
//     g_monitorWindow = nullptr;
//     return 0;
// }





#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>  // Defines DROPFILES for CF_HDROP clipboard support.

#include <iostream>
#include <string>
#include <vector>
#include <iomanip>
#include <fstream>
#include <cstring>
#include <cstdlib>
#include <sstream>
#include <atomic>
#include <thread>
#include <chrono>

#include "ContentClassifier.h"

#define PIPE_NAME L"\\\\.\\pipe\\SmartClipPipe"
#define CONTROL_PIPE_NAME L"\\\\.\\pipe\\SmartClipControlPipe"
#define PASTE_PIPE_NAME L"\\\\.\\pipe\\SmartClipPastePipe"
#define WM_SMARTCLIP_MONITOR_CONTROL (WM_APP + 101)

// BI_ALPHABITFIELDS is not available in some SDK headers.
// Windows defines its value as 6.
#ifndef BI_ALPHABITFIELDS
#define BI_ALPHABITFIELDS 6
#endif

std::atomic<bool> g_controlServerRunning{ true };
HWND g_monitorWindow = nullptr;
HWND g_targetWindow = nullptr;
HWND g_targetFocusWindow = nullptr;
bool g_monitoringEnabled = true;

bool RestoreTargetAndPaste()
{
    HWND target = g_targetWindow;
    if (!target || !IsWindow(target))
    {
        std::wcerr << L"[SmartClip] Previous target window is no longer valid.\n";
        return false;
    }

    DWORD targetThread = GetWindowThreadProcessId(target, nullptr);
    DWORD currentThread = GetCurrentThreadId();
    bool attached = targetThread != 0 && targetThread != currentThread &&
        AttachThreadInput(currentThread, targetThread, TRUE);

    if (IsIconic(target))
        ShowWindow(target, SW_RESTORE);

    BringWindowToTop(target);
    SetForegroundWindow(target);
    Sleep(100);

    // Restore the child control that had focus when the Compact Window opened.
    // File Explorer needs focus in its folder view, not merely its top-level window.
    HWND focusTarget = g_targetFocusWindow;
    if (!focusTarget || !IsWindow(focusTarget) ||
        (focusTarget != target && !IsChild(target, focusTarget)))
    {
        focusTarget = target;
    }

    SetFocus(focusTarget);

    if (attached)
        AttachThreadInput(currentThread, targetThread, FALSE);

    Sleep(150);

    INPUT inputs[4] = {};
    inputs[0].type = INPUT_KEYBOARD;
    inputs[0].ki.wVk = VK_CONTROL;
    inputs[1].type = INPUT_KEYBOARD;
    inputs[1].ki.wVk = 'V';
    inputs[2].type = INPUT_KEYBOARD;
    inputs[2].ki.wVk = 'V';
    inputs[2].ki.dwFlags = KEYEVENTF_KEYUP;
    inputs[3].type = INPUT_KEYBOARD;
    inputs[3].ki.wVk = VK_CONTROL;
    inputs[3].ki.dwFlags = KEYEVENTF_KEYUP;

    UINT sent = SendInput(4, inputs, sizeof(INPUT));
    if (sent != 4)
    {
        std::wcerr << L"[SmartClip] SendInput failed. Events sent: "
                   << sent << L", Win32 error: " << GetLastError() << L"\n";
        return false;
    }

    return true;
}
void ControlPipeServer()
{
    while (g_controlServerRunning.load())
    {
        HANDLE pipe = CreateNamedPipeW(
            CONTROL_PIPE_NAME,
            PIPE_ACCESS_DUPLEX,
            PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT,
            1, 256, 256, 0, nullptr
        );
        if (pipe == INVALID_HANDLE_VALUE)
        {
            std::this_thread::sleep_for(std::chrono::milliseconds(300));
            continue;
        }

        BOOL connected = ConnectNamedPipe(pipe, nullptr);
        if (!connected && GetLastError() == ERROR_PIPE_CONNECTED)
            connected = TRUE;

        if (connected && g_controlServerRunning.load())
        {
            char command[128] = {};
            DWORD bytesRead = 0;
            BOOL readOk = ReadFile(pipe, command, sizeof(command) - 1, &bytesRead, nullptr);
            std::string value = readOk && bytesRead > 0
                ? std::string(command, bytesRead) : std::string();

            bool success = false;
            if (value.find("CAPTURE_TARGET") != std::string::npos)
            {
                HWND foreground = GetForegroundWindow();
                if (foreground && foreground != g_monitorWindow)
                {
                    g_targetWindow = foreground;
                    g_targetFocusWindow = nullptr;

                    DWORD foregroundThread =
                        GetWindowThreadProcessId(foreground, nullptr);
                    GUITHREADINFO threadInfo = {};
                    threadInfo.cbSize = sizeof(GUITHREADINFO);

                    if (foregroundThread != 0 &&
                        GetGUIThreadInfo(foregroundThread, &threadInfo))
                    {
                        HWND focused = threadInfo.hwndFocus;
                        if (focused && IsWindow(focused) &&
                            (focused == foreground || IsChild(foreground, focused)))
                        {
                            g_targetFocusWindow = focused;
                        }
                    }

                    success = true;
                    std::wcout << L"[SmartClip] Previous application captured for paste.\n";
                    if (g_targetFocusWindow)
                        std::wcout << L"[SmartClip] Previous keyboard-focus control captured.\n";
                }
            }
            else if (value.find("PASTE_TARGET") != std::string::npos)
            {
                success = RestoreTargetAndPaste();
                if (success)
                    std::wcout << L"[SmartClip] Pasted into previous application.\n";
                else
                    std::wcerr << L"[SmartClip] Could not restore target application or send Ctrl+V.\n";
            }
            else if (value.find("PAUSE") != std::string::npos)
            {
                if (g_monitorWindow)
                    PostMessageW(g_monitorWindow, WM_SMARTCLIP_MONITOR_CONTROL, 0, 0);
                success = true;
            }
            else if (value.find("RESUME") != std::string::npos)
            {
                if (g_monitorWindow)
                    PostMessageW(g_monitorWindow, WM_SMARTCLIP_MONITOR_CONTROL, 1, 0);
                success = true;
            }

            const char* response = success ? "OK" : "ERROR";
            DWORD bytesWritten = 0;
            WriteFile(pipe, response, static_cast<DWORD>(strlen(response)), &bytesWritten, nullptr);
            FlushFileBuffers(pipe);
        }

        DisconnectNamedPipe(pipe);
        CloseHandle(pipe);
    }
}

// Convert UTF-8 file paths received from Electron into Windows wide strings.
std::wstring FromUTF8(const std::string& value)
{
    if (value.empty()) return L"";

    int required = MultiByteToWideChar(
        CP_UTF8, 0, value.data(), static_cast<int>(value.size()), nullptr, 0
    );
    if (required <= 0) return L"";

    std::wstring result(static_cast<size_t>(required), L'\0');
    int converted = MultiByteToWideChar(
        CP_UTF8, 0, value.data(), static_cast<int>(value.size()), result.data(), required
    );
    if (converted <= 0) return L"";
    return result;
}

// Place original file/folder paths on the Windows clipboard as CF_HDROP.
// SmartClip does not read or duplicate the actual file contents.
bool SetClipboardFiles(const std::vector<std::wstring>& files)
{
    if (files.empty()) return false;

    std::wstring multiString;
    for (const auto& file : files)
    {
        if (file.empty()) continue;
        multiString.append(file);
        multiString.push_back(L'\0');
    }
    if (multiString.empty()) return false;
    multiString.push_back(L'\0');

    const SIZE_T totalBytes = sizeof(DROPFILES) + multiString.size() * sizeof(wchar_t);
    HGLOBAL memory = GlobalAlloc(GHND | GMEM_MOVEABLE, totalBytes);
    if (!memory) return false;

    auto* drop = static_cast<DROPFILES*>(GlobalLock(memory));
    if (!drop)
    {
        GlobalFree(memory);
        return false;
    }

    drop->pFiles = sizeof(DROPFILES);
    drop->pt.x = 0;
    drop->pt.y = 0;
    drop->fNC = FALSE;
    drop->fWide = TRUE;

    memcpy(
        reinterpret_cast<BYTE*>(drop) + sizeof(DROPFILES),
        multiString.data(),
        multiString.size() * sizeof(wchar_t)
    );
    GlobalUnlock(memory);

    if (!OpenClipboard(nullptr))
    {
        GlobalFree(memory);
        return false;
    }

    if (!EmptyClipboard())
    {
        CloseClipboard();
        GlobalFree(memory);
        return false;
    }

    if (!SetClipboardData(CF_HDROP, memory))
    {
        CloseClipboard();
        GlobalFree(memory);
        return false;
    }

    // Windows owns the HGLOBAL after SetClipboardData succeeds.
    CloseClipboard();
    return true;
}

// Electron sends: FILES\n<path>\n...\nEND\n
// The END marker lets the native side reply before Electron closes the pipe.
void PastePipeServer()
{
    while (g_controlServerRunning.load())
    {
        HANDLE pipe = CreateNamedPipeW(
            PASTE_PIPE_NAME,
            PIPE_ACCESS_DUPLEX,
            PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT,
            1,
            64 * 1024,
            64 * 1024,
            0,
            nullptr
        );

        if (pipe == INVALID_HANDLE_VALUE)
        {
            std::wcerr << L"[SmartClip] CreateNamedPipe for paste failed: "
                       << GetLastError() << L"\n";
            std::this_thread::sleep_for(std::chrono::milliseconds(300));
            continue;
        }

        BOOL connected = ConnectNamedPipe(pipe, nullptr);
        if (!connected && GetLastError() == ERROR_PIPE_CONNECTED)
            connected = TRUE;

        if (connected && g_controlServerRunning.load())
        {
            std::string payload;
            char buffer[4096];
            DWORD bytesRead = 0;
            bool complete = false;

            while (g_controlServerRunning.load() && !complete)
            {
                BOOL readOk = ReadFile(pipe, buffer, sizeof(buffer), &bytesRead, nullptr);
                if (!readOk || bytesRead == 0)
                {
                    DWORD error = GetLastError();
                    if (!complete)
                    {
                        std::wcerr << L"[SmartClip] Paste pipe request ended before END marker. Win32 error: "
                                   << error << L"\n";
                    }
                    break;
                }

                payload.append(buffer, bytesRead);

                if (payload.size() > 1024 * 1024)
                {
                    std::wcerr << L"[SmartClip] Paste request exceeded 1 MB.\n";
                    break;
                }

                if (payload.find("\nEND\n") != std::string::npos)
                    complete = true;
            }

            bool success = false;

            if (complete)
            {
                std::istringstream input(payload);
                std::string command;
                std::getline(input, command);
                if (!command.empty() && command.back() == '\r')
                    command.pop_back();

                if (command == "FILES")
                {
                    std::vector<std::wstring> files;
                    std::string line;

                    while (std::getline(input, line))
                    {
                        if (line == "END" || line == "END\r")
                            break;

                        if (!line.empty() && line.back() == '\r')
                            line.pop_back();

                        if (!line.empty())
                        {
                            std::wstring filePath = FromUTF8(line);
                            if (filePath.empty())
                            {
                                files.clear();
                                break;
                            }
                            files.push_back(std::move(filePath));
                        }
                    }

                    bool allExist = !files.empty();

                    for (const auto& filePath : files)
                    {
                        if (GetFileAttributesW(filePath.c_str()) == INVALID_FILE_ATTRIBUTES)
                        {
                            std::wcerr << L"[SmartClip] File does not exist: "
                                       << filePath << L"\n";
                            allExist = false;
                            break;
                        }
                    }

                    if (allExist)
                    {
                        success = SetClipboardFiles(files);
                        if (success)
                            std::wcout << L"[SmartClip] Windows file clipboard updated. Files: "
                                       << files.size() << L"\n";
                        else
                            std::wcerr << L"[SmartClip] SetClipboardFiles failed. Win32 error: "
                                       << GetLastError() << L"\n";
                    }
                }
                else
                {
                    std::wcerr << L"[SmartClip] Unknown paste pipe command.\n";
                }
            }

            const char* response = success ? "OK" : "ERROR";
            DWORD bytesWritten = 0;

            if (!WriteFile(
                    pipe,
                    response,
                    static_cast<DWORD>(strlen(response)),
                    &bytesWritten,
                    nullptr))
            {
                std::wcerr << L"[SmartClip] Paste pipe response write failed. Win32 error: "
                           << GetLastError() << L"\n";
            }
            else
            {
                // Ensure the response reaches Electron before disconnecting the pipe.
                FlushFileBuffers(pipe);
            }
        }

        DisconnectNamedPipe(pipe);
        CloseHandle(pipe);
    }
}

LRESULT CALLBACK WindowProcedure(
    HWND hwnd,
    UINT message,
    WPARAM wParam,
    LPARAM lParam
);

// --------------------------------------------------
// Convert Unicode string to UTF-8
// --------------------------------------------------

std::string ToUTF8(const std::wstring& value)
{
    if (value.empty())
        return "";

    int size = WideCharToMultiByte(
        CP_UTF8,
        0,
        value.c_str(),
        -1,
        nullptr,
        0,
        nullptr,
        nullptr
    );

    if (size <= 0)
        return "";

    std::string result(size, '\0');

    WideCharToMultiByte(
        CP_UTF8,
        0,
        value.c_str(),
        -1,
        result.data(),
        size,
        nullptr,
        nullptr
    );

    result.resize(size - 1);

    return result;
}

// --------------------------------------------------
// Escape JSON strings
// --------------------------------------------------

std::string EscapeJSON(const std::string& value)
{
    std::ostringstream output;

    for (unsigned char c : value)
    {
        switch (c)
        {
            case '"':
                output << "\\\"";
                break;

            case '\\':
                output << "\\\\";
                break;

            case '\n':
                output << "\\n";
                break;

            case '\r':
                output << "\\r";
                break;

            case '\t':
                output << "\\t";
                break;

            default:
                if (c < 0x20)
                {
                    output << "\\u"
                           << std::hex
                           << std::setw(4)
                           << std::setfill('0')
                           << static_cast<int>(c);
                }
                else
                {
                    output << c;
                }
                break;
        }
    }

    return output.str();
}

// --------------------------------------------------
// Send JSON message to Electron
// --------------------------------------------------

void SendToElectron(const std::string& json)
{
    HANDLE pipe = CreateFileW(
        PIPE_NAME,
        GENERIC_WRITE,
        0,
        nullptr,
        OPEN_EXISTING,
        0,
        nullptr
    );

    if (pipe == INVALID_HANDLE_VALUE)
    {
        std::wcout
            << L"[SmartClip] Electron pipe unavailable.\n";

        return;
    }

    std::string message = json + "\n";

    DWORD bytesWritten = 0;

    BOOL success = WriteFile(
        pipe,
        message.data(),
        static_cast<DWORD>(message.size()),
        &bytesWritten,
        nullptr
    );

    if (!success)
    {
        std::wcout
            << L"[SmartClip] Failed to send clipboard data.\n";
    }

    CloseHandle(pipe);
}

// --------------------------------------------------
// Read copied files and folders
// --------------------------------------------------

std::vector<std::wstring> ReadClipboardFiles()
{
    std::vector<std::wstring> files;

    if (!IsClipboardFormatAvailable(CF_HDROP))
        return files;

    HDROP drop = static_cast<HDROP>(
        GetClipboardData(CF_HDROP)
    );

    if (!drop)
        return files;

    UINT count = DragQueryFileW(
        drop,
        0xFFFFFFFF,
        nullptr,
        0
    );

    for (UINT i = 0; i < count; i++)
    {
        UINT length = DragQueryFileW(
            drop,
            i,
            nullptr,
            0
        );

        std::vector<wchar_t> buffer(length + 1);

        DragQueryFileW(
            drop,
            i,
            buffer.data(),
            length + 1
        );

        files.emplace_back(buffer.data());
    }

    return files;
}

// --------------------------------------------------
// Read clipboard and identify content type
// --------------------------------------------------

void ReadClipboard()
{
    if (!OpenClipboard(nullptr))
    {
        std::wcout
            << L"[SmartClip] Unable to open clipboard.\n";

        return;
    }

    // 1. Files and folders take priority. If an image was copied from
    // File Explorer, CF_HDROP preserves its original file path, so SmartClip
    // stores only the path and file metadata.
    if (IsClipboardFormatAvailable(CF_HDROP))
    {
        auto files = ReadClipboardFiles();

        if (!files.empty())
        {
            std::ostringstream json;

            json
                << "{\"type\":\"files\","
                << "\"category\":\"" << ToUTF8(SmartClip::ClassifyFiles(files)) << "\","
                << "\"files\":[";

            for (size_t i = 0; i < files.size(); i++)
            {
                if (i > 0)
                    json << ",";

                json
                    << "\""
                    << EscapeJSON(ToUTF8(files[i]))
                    << "\"";
            }

            json << "]}";

            CloseClipboard();

            std::wcout
                << L"[SmartClip] Files captured: "
                << files.size()
                << L"\n";

            SendToElectron(json.str());

            return;
        }
    }

    // 2. Clipboard image without a source file: capture metadata only.
    // No bitmap bytes are written to disk or sent through the named pipe.
    if (IsClipboardFormatAvailable(CF_DIBV5) ||
        IsClipboardFormatAvailable(CF_DIB))
    {
        UINT format = IsClipboardFormatAvailable(CF_DIBV5) ? CF_DIBV5 : CF_DIB;
        HANDLE data = GetClipboardData(format);
        if (data)
        {
            SIZE_T dataSize = GlobalSize(data);
            const BYTE* dibData = static_cast<const BYTE*>(GlobalLock(data));
            if (dibData && dataSize >= sizeof(BITMAPINFOHEADER))
            {
                BITMAPINFOHEADER header = {};
                memcpy(&header, dibData, sizeof(BITMAPINFOHEADER));
                if (header.biSize >= sizeof(BITMAPINFOHEADER) && header.biSize <= dataSize)
                {
                    const long long width = header.biWidth < 0 ? -static_cast<long long>(header.biWidth) : header.biWidth;
                    const long long height = header.biHeight < 0 ? -static_cast<long long>(header.biHeight) : header.biHeight;
                    std::ostringstream json;
                    json << "{\"type\":\"image\",\"category\":\"Images\",\"content\":\""
                         << EscapeJSON("{\\\"kind\\\":\\\"clipboard-image-metadata\\\","
                                       "\\\"width\\\":" + std::to_string(width) +
                                       ",\\\"height\\\":" + std::to_string(height) +
                                       ",\\\"bitDepth\\\":" + std::to_string(header.biBitCount) +
                                       ",\\\"format\\\":\\\"" + (format == CF_DIBV5 ? "DIBV5" : "DIB") +
                                       "\\\",\\\"estimatedBytes\\\":" + std::to_string(dataSize) + "}")
                         << "\"}";
                    GlobalUnlock(data);
                    CloseClipboard();
                    std::wcout << L"[SmartClip] Image metadata captured (image bytes not stored).\\n";
                    SendToElectron(json.str());
                    return;
                }
            }
            if (dibData) GlobalUnlock(data);
        }
    }

    // 3. Text
    if (IsClipboardFormatAvailable(CF_UNICODETEXT))
    {
        HANDLE data =
            GetClipboardData(CF_UNICODETEXT);

        if (data)
        {
            const wchar_t* clipboardText =
                static_cast<const wchar_t*>(
                    GlobalLock(data)
                );

            if (clipboardText)
            {
                std::wstring text(clipboardText);

                GlobalUnlock(data);

                CloseClipboard();

                if (!text.empty())
                {
                    std::string json =
                        "{\"type\":\"text\","
                        "\"category\":\"" +
                        ToUTF8(SmartClip::ClassifyText(text)) +
                        "\","
                        "\"content\":\"" +
                        EscapeJSON(ToUTF8(text)) +
                        "\"}";

                    std::wcout
                        << L"[SmartClip] Text captured.\n";

                    SendToElectron(json);

                    return;
                }

                return;
            }
        }
    }

    CloseClipboard();
}

// --------------------------------------------------
// Windows message handler
// --------------------------------------------------

LRESULT CALLBACK WindowProcedure(
    HWND hwnd,
    UINT message,
    WPARAM wParam,
    LPARAM lParam
)
{
    switch (message)
    {
        case WM_CLIPBOARDUPDATE:
            if (g_monitoringEnabled) ReadClipboard();
            return 0;

        case WM_SMARTCLIP_MONITOR_CONTROL:
            if (wParam != 0 && !g_monitoringEnabled)
            {
                if (AddClipboardFormatListener(hwnd))
                {
                    g_monitoringEnabled = true;
                    std::wcout << L"[SmartClip] Clipboard monitoring resumed.\n";
                }
            }
            else if (wParam == 0 && g_monitoringEnabled)
            {
                RemoveClipboardFormatListener(hwnd);
                g_monitoringEnabled = false;
                std::wcout << L"[SmartClip] Clipboard monitoring paused.\n";
            }
            return 0;

        case WM_DESTROY:
            g_controlServerRunning.store(false);
            if (g_monitoringEnabled) RemoveClipboardFormatListener(hwnd);
            PostQuitMessage(0);
            return 0;

        default:
            return DefWindowProcW(
                hwnd,
                message,
                wParam,
                lParam
            );
    }
}

// --------------------------------------------------
// Main
// --------------------------------------------------

int main()
{
    const wchar_t CLASS_NAME[] =
        L"SmartClipClipboardWindow";

    WNDCLASSW windowClass = {};

    windowClass.lpfnWndProc = WindowProcedure;
    windowClass.hInstance = GetModuleHandleW(nullptr);
    windowClass.lpszClassName = CLASS_NAME;

    if (!RegisterClassW(&windowClass))
        return 1;

    HWND hwnd = CreateWindowExW(
        0,
        CLASS_NAME,
        L"SmartClip Clipboard Monitor",
        0,
        0, 0, 0, 0,
        HWND_MESSAGE,
        nullptr,
        GetModuleHandleW(nullptr),
        nullptr
    );

    if (!hwnd)
        return 1;

    g_monitorWindow = hwnd;

    if (!AddClipboardFormatListener(hwnd))
    {
        DestroyWindow(hwnd);
        return 1;
    }

    std::thread controlThread(ControlPipeServer);
    std::thread pasteThread(PastePipeServer);

    std::wcout
        << L"SmartClip Clipboard Monitor Started\n"
        << L"Monitoring and classifying clipboard content...\n";

    MSG message = {};

    while (GetMessageW(
        &message,
        nullptr,
        0,
        0
    ) > 0)
    {
        TranslateMessage(&message);
        DispatchMessageW(&message);
    }

    g_controlServerRunning.store(false);

    // Connect once to wake any server thread blocked in ConnectNamedPipe/ReadFile.
    HANDLE wakeControl = CreateFileW(
        CONTROL_PIPE_NAME, GENERIC_WRITE, 0, nullptr, OPEN_EXISTING, 0, nullptr
    );
    if (wakeControl != INVALID_HANDLE_VALUE)
        CloseHandle(wakeControl);

    HANDLE wakePaste = CreateFileW(
        PASTE_PIPE_NAME, GENERIC_WRITE, 0, nullptr, OPEN_EXISTING, 0, nullptr
    );
    if (wakePaste != INVALID_HANDLE_VALUE)
        CloseHandle(wakePaste);

    if (controlThread.joinable()) controlThread.join();
    if (pasteThread.joinable()) pasteThread.join();
    g_monitorWindow = nullptr;
    return 0;
}




