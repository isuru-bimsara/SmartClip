
#include <windows.h>
#include <iostream>
#include <string>

LRESULT CALLBACK WindowProcedure(
    HWND hwnd,
    UINT message,
    WPARAM wParam,
    LPARAM lParam
);

bool ReadClipboardText()
{
    if (!OpenClipboard(nullptr))
    {
        return false;
    }

    HANDLE clipboardData = GetClipboardData(CF_UNICODETEXT);

    if (clipboardData == nullptr)
    {
        CloseClipboard();
        return false;
    }

    const wchar_t* clipboardText =
        static_cast<const wchar_t*>(GlobalLock(clipboardData));

    if (clipboardText == nullptr)
    {
        CloseClipboard();
        return false;
    }

    std::wcout << L"\n[SmartClip] Clipboard Updated:\n";
    std::wcout << clipboardText << L"\n";

    GlobalUnlock(clipboardData);
    CloseClipboard();

    return true;
}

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
        {
            ReadClipboardText();
            return 0;
        }

        case WM_DESTROY:
        {
            RemoveClipboardFormatListener(hwnd);
            PostQuitMessage(0);
            return 0;
        }

        default:
            return DefWindowProcW(
                hwnd,
                message,
                wParam,
                lParam
            );
    }
}

int main()
{
    SetConsoleOutputCP(CP_UTF8);

    const wchar_t CLASS_NAME[] = L"SmartClipClipboardWindow";

    WNDCLASSW windowClass = {};

    windowClass.lpfnWndProc = WindowProcedure;
    windowClass.hInstance = GetModuleHandleW(nullptr);
    windowClass.lpszClassName = CLASS_NAME;

    if (!RegisterClassW(&windowClass))
    {
        std::wcerr << L"Window registration failed.\n";
        return 1;
    }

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
    {
        std::wcerr << L"Window creation failed.\n";
        return 1;
    }

    if (!AddClipboardFormatListener(hwnd))
    {
        std::wcerr << L"Clipboard listener registration failed.\n";
        DestroyWindow(hwnd);
        return 1;
    }

    std::wcout << L"====================================\n";
    std::wcout << L" SmartClip Clipboard Monitor Started\n";
    std::wcout << L" Press Ctrl+C to copy something.\n";
    std::wcout << L" Press Ctrl+C in this terminal to stop.\n";
    std::wcout << L"====================================\n";

    MSG message = {};

    while (GetMessageW(&message, nullptr, 0, 0) > 0)
    {
        TranslateMessage(&message);
        DispatchMessageW(&message);
    }

    return 0;
}
