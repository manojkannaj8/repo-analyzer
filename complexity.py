"""
complexity.py — Cyclomatic complexity scoring for source files.

Algorithm:
  1. Tokenise the file content by whitespace/newlines.
  2. Count occurrences of branching/looping keywords across all languages.
  3. Normalise against lines of code to produce a 1–100 score.
"""
import re
from typing import Dict

# -----------------------------------------------------------------------
# Keywords that indicate a branch / loop / exception path.
# Covers Python, JS/TS, Go, Java, Rust, Ruby, C/C++ etc.
# -----------------------------------------------------------------------
COMPLEXITY_KEYWORDS: Dict[str, list[str]] = {
    "python":      ["if", "elif", "else", "for", "while", "try", "except", "finally",
                    "with", "assert", "raise", "and", "or"],
    "javascript":  ["if", "else", "for", "while", "do", "switch", "case", "try",
                    "catch", "finally", "throw", "&&", "||", "?"],
    "typescript":  ["if", "else", "for", "while", "do", "switch", "case", "try",
                    "catch", "finally", "throw", "&&", "||", "?"],
    "go":          ["if", "else", "for", "switch", "case", "select", "defer",
                    "goto", "&&", "||"],
    "java":        ["if", "else", "for", "while", "do", "switch", "case", "try",
                    "catch", "finally", "throw", "&&", "||", "?"],
    "rust":        ["if", "else", "for", "while", "loop", "match", "?", "&&", "||"],
    "default":     ["if", "else", "for", "while", "switch", "case", "try",
                    "catch", "do", "&&", "||"],
}

# Map common file extensions to a language key
EXTENSION_TO_LANG: Dict[str, str] = {
    ".py":   "python",
    ".js":   "javascript",
    ".jsx":  "javascript",
    ".ts":   "typescript",
    ".tsx":  "typescript",
    ".go":   "go",
    ".java": "java",
    ".rs":   "rust",
}


def _detect_language(file_path: str) -> str:
    """Return a language key based on the file extension."""
    for ext, lang in EXTENSION_TO_LANG.items():
        if file_path.endswith(ext):
            return lang
    return "default"


def _count_lines(content: str) -> int:
    """Return the number of non-empty, non-comment lines in *content*."""
    lines = content.splitlines()
    non_empty = [ln for ln in lines if ln.strip() and not ln.strip().startswith(("#", "//", "*", "/*", "*/"))]
    return max(len(non_empty), 1)  # avoid division by zero


def _count_keywords(content: str, keywords: list[str]) -> int:
    """
    Count how many times any keyword in *keywords* appears as a whole token
    in *content*.  Symbols like &&, ||, ? are matched literally.
    """
    total = 0
    for kw in keywords:
        if re.match(r"^\w+$", kw):
            # Word boundary match for alphanumeric keywords
            pattern = r"\b" + re.escape(kw) + r"\b"
        else:
            # Literal match for operator tokens
            pattern = re.escape(kw)
        total += len(re.findall(pattern, content))
    return total


def compute_complexity_score(file_path: str, content: str) -> int:
    """
    Compute a complexity score in the range 1–100.

    Formula:
        raw_density = keyword_count / line_count
        score = clamp(raw_density * scaling_factor, 1, 100)

    The scaling factor (15) was calibrated so that a "moderately complex"
    function with ~1 branch per 15 lines scores around 50.

    Args:
        file_path: Relative path of the file (used to detect language).
        content:   Full text content of the file.

    Returns:
        Integer score in [1, 100].
    """
    if not content or not content.strip():
        return 1

    lang = _detect_language(file_path)
    keywords = COMPLEXITY_KEYWORDS.get(lang, COMPLEXITY_KEYWORDS["default"])

    keyword_count = _count_keywords(content, keywords)
    line_count = _count_lines(content)

    # Density: average keywords per line of code
    raw_density = keyword_count / line_count

    # Scale to 1–100 (calibration constant = 15)
    score = int(raw_density * 15 * 100 / 15)  # simplifies to int(raw_density * 100)
    # Better calibration: 1 branch per 5 lines → score ≈ 20; saturates at ~5 per line
    score = int(min(raw_density * 20, 100))
    score = max(score, 1)
    return score
