#pragma once

#include <algorithm>
#include <cwctype>
#include <regex>
#include <sstream>
#include <string>
#include <vector>

namespace SmartClip
{
    inline std::wstring ToLower(std::wstring value)
    {
        std::transform(value.begin(), value.end(), value.begin(),
            [](wchar_t c) { return static_cast<wchar_t>(std::towlower(c)); });
        return value;
    }

    inline std::wstring Trim(const std::wstring& value)
    {
        const auto first = value.find_first_not_of(L" \t\r\n");
        if (first == std::wstring::npos) return L"";
        const auto last = value.find_last_not_of(L" \t\r\n");
        return value.substr(first, last - first + 1);
    }

    inline int CountMatches(const std::wstring& value, const std::wregex& pattern)
    {
        return static_cast<int>(std::distance(
            std::wsregex_iterator(value.begin(), value.end(), pattern),
            std::wsregex_iterator()));
    }

    // Categories: Text, Images, Files, Links, Code, Email.
    // Images are detected separately from Windows clipboard bitmap formats.
    inline std::wstring ClassifyText(const std::wstring& original)
    {
        const std::wstring text = Trim(original);
        if (text.empty()) return L"Text";

        // Links: classify as Links when the copied content is mainly URL(s).
        static const std::wregex urlPattern(
            LR"((https?://|ftp://|www\.)[^\s<>()]+)",
            std::regex_constants::icase);
        const int urlCount = CountMatches(text, urlPattern);
        if (urlCount > 0)
        {
            const std::wstring remainder = Trim(std::regex_replace(text, urlPattern, L""));
            if (remainder.empty() || remainder.size() < 30 || urlCount >= 2)
                return L"Links";
        }

        // Email addresses.
        static const std::wregex emailPattern(
            LR"([A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,})",
            std::regex_constants::icase);
        if (CountMatches(text, emailPattern) > 0)
        {
            const std::wstring remainder = Trim(std::regex_replace(text, emailPattern, L""));
            if (remainder.empty() || remainder.size() < 40)
                return L"Email";
        }

        // Code detection uses multiple syntax signals, not a language-specific label.
        std::vector<std::wstring> lines;
        std::wistringstream stream(text);
        std::wstring line;
        while (std::getline(stream, line))
            if (!Trim(line).empty()) lines.push_back(line);

        int codeScore = 0;
        static const std::wregex codeKeywords(
            LR"(\b(function|class|return|const|let|var|if|else|for|while|switch|case|import|export|def|lambda|try|catch|public|private|static|void|int|string|async|await|new|this|interface|enum|struct|namespace|include|using)\b)",
            std::regex_constants::icase);
        static const std::wregex operatorsPattern(LR"(=>|->|::|===|!==|\+=|&&|\|\|)");
        static const std::wregex declarationPattern(
            LR"(\b(const|let|var|function|class|def|public|private|static|void|int|string|interface|enum|struct)\s+[A-Za-z_$])",
            std::regex_constants::icase);

        const int keywordHits = CountMatches(text, codeKeywords);
        const int operatorHits = CountMatches(text, operatorsPattern);
        const int declarationHits = CountMatches(text, declarationPattern);

        if (keywordHits >= 2) codeScore += 3;
        else if (keywordHits == 1) codeScore += 1;
        if (operatorHits >= 1) codeScore += 2;
        if (declarationHits >= 1) codeScore += 2;
        if (text.find(L'{') != std::wstring::npos && text.find(L'}') != std::wstring::npos) codeScore += 2;
        if (text.find(L';') != std::wstring::npos) codeScore += 1;
        if (text.find(L"//") != std::wstring::npos || text.find(L"/*") != std::wstring::npos) codeScore += 1;
        if (lines.size() >= 3 && keywordHits >= 1) codeScore += 1;

        if (codeScore >= 4) return L"Code";

        return L"Text";
    }

    // All copied files use the single Files category; no Documents subcategory.
    inline std::wstring ClassifyFiles(const std::vector<std::wstring>& files)
    {
        (void)files;
        return L"Files";
    }
}
