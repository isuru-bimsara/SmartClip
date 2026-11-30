
#include <windows.h>
#include <shellapi.h>

#include <iostream>
#include <string>
#include <vector>
#include <iomanip>
#include <fstream>
#include <cstring>
#include <cstdlib>
#include <sstream>

#include "ContentClassifier.h"

#define PIPE_NAME L"\\\\.\\pipe\\SmartClipPipe"

// BI_ALPHABITFIELDS is not available in some SDK headers.
// Windows defines its value as 6.
#ifndef BI_ALPHABITFIELDS
#define BI_ALPHABITFIELDS 6
#endif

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
// Create SmartClip image folder
// --------------------------------------------------

std::wstring GetImageFolder()
{
    const wchar_t* appData = _wgetenv(L"APPDATA");

    if (!appData)
        return L"";

    std::wstring root =
        std::wstring(appData) + L"\\SmartClip";

    std::wstring folder =
        root + L"\\images";

    CreateDirectoryW(root.c_str(), nullptr);
    CreateDirectoryW(folder.c_str(), nullptr);

    return folder;
}

// --------------------------------------------------
// Save clipboard image as BMP
// --------------------------------------------------

std::wstring SaveClipboardImage()
{
    UINT format = 0;

    if (IsClipboardFormatAvailable(CF_DIBV5))
    {
        format = CF_DIBV5;
    }
    else if (IsClipboardFormatAvailable(CF_DIB))
    {
        format = CF_DIB;
    }

    if (format == 0)
        return L"";

    HANDLE data = GetClipboardData(format);

    if (!data)
        return L"";

    SIZE_T dataSize = GlobalSize(data);

    if (dataSize < sizeof(BITMAPINFOHEADER))
        return L"";

    const BYTE* dibData =
        static_cast<const BYTE*>(GlobalLock(data));

    if (!dibData)
        return L"";

    BITMAPINFOHEADER header = {};

    memcpy(
        &header,
        dibData,
        sizeof(BITMAPINFOHEADER)
    );

    if (header.biSize < sizeof(BITMAPINFOHEADER) ||
        header.biSize > dataSize)
    {
        GlobalUnlock(data);
        return L"";
    }

    DWORD offset = header.biSize;

    if (header.biSize == sizeof(BITMAPINFOHEADER) &&
        (header.biCompression == BI_BITFIELDS ||
         header.biCompression == BI_ALPHABITFIELDS))
    {
        offset += (
            header.biCompression == BI_ALPHABITFIELDS
        ) ? 16 : 12;
    }

    if (header.biBitCount <= 8)
    {
        DWORD colors = header.biClrUsed;

        if (colors == 0)
            colors = 1 << header.biBitCount;

        offset += colors * sizeof(RGBQUAD);
    }
    else
    {
        offset += header.biClrUsed * sizeof(RGBQUAD);
    }

    if (offset >= dataSize)
    {
        GlobalUnlock(data);
        return L"";
    }

    BITMAPFILEHEADER fileHeader = {};

    fileHeader.bfType = 0x4D42;

    fileHeader.bfOffBits =
        sizeof(BITMAPFILEHEADER) + offset;

    fileHeader.bfSize =
        sizeof(BITMAPFILEHEADER) +
        static_cast<DWORD>(dataSize);

    std::wstring folder = GetImageFolder();

    if (folder.empty())
    {
        GlobalUnlock(data);
        return L"";
    }

    std::wstring filename =
        L"image_" +
        std::to_wstring(GetTickCount64()) +
        L".bmp";

    std::wstring path =
        folder + L"\\" + filename;

    std::ofstream file(path, std::ios::binary);

    if (!file.is_open())
    {
        GlobalUnlock(data);
        return L"";
    }

    file.write(
        reinterpret_cast<const char*>(&fileHeader),
        sizeof(fileHeader)
    );

    file.write(
        reinterpret_cast<const char*>(dibData),
        static_cast<std::streamsize>(dataSize)
    );

    bool saved = file.good();

    file.close();

    GlobalUnlock(data);

    if (!saved)
        return L"";

    return path;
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

    // 1. Images
    if (IsClipboardFormatAvailable(CF_DIBV5) ||
        IsClipboardFormatAvailable(CF_DIB))
    {
        std::wstring imagePath = SaveClipboardImage();

        if (!imagePath.empty())
        {
            std::string json =
                "{\"type\":\"image\","
                "\"category\":\"Images\","
                "\"content\":\"" +
                EscapeJSON(ToUTF8(imagePath)) +
                "\"}";

            CloseClipboard();

            std::wcout
                << L"[SmartClip] Image captured.\n";

            SendToElectron(json);

            return;
        }
    }

    // 2. Files and folders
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
            ReadClipboard();
            return 0;

        case WM_DESTROY:
            RemoveClipboardFormatListener(hwnd);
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

    if (!AddClipboardFormatListener(hwnd))
    {
        DestroyWindow(hwnd);
        return 1;
    }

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

    return 0;
}
