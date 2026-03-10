"""
analyzer.py — Orchestrates the full repository analysis pipeline.

Steps:
  1. Parse owner/repo from the supplied GitHub URL.
  2. Fetch repository metadata via the GitHub API.
  3. Walk the file tree, compute per-file metrics (size, lines, complexity).
  4. Fetch & parse all recognised dependency manifests.
  5. Retrieve recent commits with file-change counts.
  6. Group files into logical modules (top-level directory).
  7. Sort results using custom merge sort.
  8. Return a fully assembled AnalysisResult dict.
"""
import os
import asyncio
from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime, timezone

from github_client import GitHubClient
from complexity import compute_complexity_score
from dependency_parser import parse_dependencies
from merge_sort import merge_sort
from config import settings

# Files we treat as dependency manifests
DEPENDENCY_FILES = {
    "package.json",
    "requirements.txt",
    "pyproject.toml",
    "go.mod",
    "pom.xml",
    "cargo.toml",
}

# Extensions that are worth analysing for complexity
CODE_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx", ".go", ".java", ".rs",
    ".rb", ".php", ".c", ".cpp", ".h", ".cs", ".swift", ".kt",
    ".sh", ".bash", ".r", ".scala", ".vue", ".svelte",
}


# ---------------------------------------------------------------------------
# URL helpers
# ---------------------------------------------------------------------------

def parse_github_url(url: str) -> Tuple[str, str]:
    """
    Extract (owner, repo) from a GitHub URL.

    Supports formats:
      - https://github.com/owner/repo
      - https://github.com/owner/repo.git
      - github.com/owner/repo

    Raises:
        ValueError: if the URL cannot be parsed.
    """
    url = url.strip().rstrip("/").removesuffix(".git")
    # Strip protocol/host
    for prefix in ("https://github.com/", "http://github.com/", "github.com/"):
        if url.startswith(prefix):
            url = url[len(prefix):]
            break

    parts = url.split("/")
    if len(parts) < 2:
        raise ValueError(f"Cannot parse owner/repo from URL: {url!r}")
    return parts[0], parts[1]


# ---------------------------------------------------------------------------
# Per-file helpers
# ---------------------------------------------------------------------------

def _extension(path: str) -> str:
    _, ext = os.path.splitext(path)
    return ext.lower()


def _language_from_path(path: str) -> str:
    ext_map = {
        ".py": "Python", ".js": "JavaScript", ".jsx": "JavaScript",
        ".ts": "TypeScript", ".tsx": "TypeScript", ".go": "Go",
        ".java": "Java", ".rs": "Rust", ".rb": "Ruby",
        ".php": "PHP", ".c": "C", ".cpp": "C++", ".h": "C/C++",
        ".cs": "C#", ".swift": "Swift", ".kt": "Kotlin",
        ".sh": "Shell", ".bash": "Shell", ".r": "R",
        ".scala": "Scala", ".vue": "Vue", ".svelte": "Svelte",
        ".md": "Markdown", ".json": "JSON", ".yaml": "YAML",
        ".yml": "YAML", ".toml": "TOML", ".xml": "XML",
        ".html": "HTML", ".css": "CSS",
    }
    return ext_map.get(_extension(path), "Unknown")


def _module_name(path: str) -> str:
    """Return the top-level directory from a relative path, or 'root'."""
    parts = path.split("/")
    return parts[0] if len(parts) > 1 else "root"


# ---------------------------------------------------------------------------
# Main analyser
# ---------------------------------------------------------------------------

async def analyse_repository(
    repo_url: str,
    github_token: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Full repository analysis pipeline.

    Args:
        repo_url:     GitHub repository URL.
        github_token: Optional personal access token (overrides .env).

    Returns:
        Dict matching the AnalysisResult schema.
    """
    owner, repo_name = parse_github_url(repo_url)

    async with GitHubClient(token=github_token) as client:
        # ----------------------------------------------------------------
        # 1. Repo metadata
        # ----------------------------------------------------------------
        raw_info = await client.get_repo_info(owner, repo_name)
        repo_info = {
            "name":        raw_info.get("name", repo_name),
            "description": raw_info.get("description") or "",
            "stars":       raw_info.get("stargazers_count", 0),
            "forks":       raw_info.get("forks_count", 0),
            "language":    raw_info.get("language") or "Unknown",
            "created_at":  raw_info.get("created_at", ""),
        }
        default_branch = raw_info.get("default_branch", "main")

        # ----------------------------------------------------------------
        # 2. File tree
        # ----------------------------------------------------------------
        tree_items = await client.get_file_tree(owner, repo_name, default_branch)

        # Respect file limit
        tree_items = tree_items[: settings.MAX_FILES]

        # ----------------------------------------------------------------
        # 3. Fetch file contents (code files + manifests) concurrently
        # ----------------------------------------------------------------
        # Separate the paths we want to fetch
        code_paths = [
            item["path"]
            for item in tree_items
            if _extension(item["path"]) in CODE_EXTENSIONS
        ]
        manifest_paths = [
            item["path"]
            for item in tree_items
            if os.path.basename(item["path"]).lower() in DEPENDENCY_FILES
        ]

        # Build a combined fetch list (de-duplicated)
        all_fetch_paths = list(dict.fromkeys(code_paths + manifest_paths))

        async def fetch(path: str) -> Tuple[str, Optional[str]]:
            content = await client.get_file_content(owner, repo_name, path)
            return path, content

        # Fetch up to MAX_FILES concurrently (semaphore prevents flooding)
        sem = asyncio.Semaphore(10)

        async def fetch_guarded(path: str) -> Tuple[str, Optional[str]]:
            async with sem:
                return await fetch(path)

        file_contents: Dict[str, Optional[str]] = dict(
            await asyncio.gather(*[fetch_guarded(p) for p in all_fetch_paths])
        )

        # ----------------------------------------------------------------
        # 4. Build file records
        # ----------------------------------------------------------------
        # Build a size lookup from the tree
        size_lookup = {item["path"]: item.get("size", 0) for item in tree_items}

        files = []
        for path in code_paths:
            content = file_contents.get(path, "")
            lines = len((content or "").splitlines())
            size = size_lookup.get(path, 0)

            score = compute_complexity_score(path, content or "") if content else 1

            # last_modified: we don't have per-file dates from the tree API;
            # set to empty string — a follow-up call would be too expensive.
            files.append({
                "path":             path,
                "size":             size,
                "lines":            lines,
                "complexity_score": score,
                "language":         _language_from_path(path),
                "last_modified":    "",
            })

        # Sort files by complexity_score descending using custom merge sort
        files = merge_sort(files, key=lambda f: f["complexity_score"], reverse=True)

        # ----------------------------------------------------------------
        # 5. Dependencies
        # ----------------------------------------------------------------
        dependencies: List[Dict[str, str]] = []
        for path in manifest_paths:
            content = file_contents.get(path)
            if content:
                basename = os.path.basename(path).lower()
                deps = parse_dependencies(basename, content)
                dependencies.extend(deps)

        # De-duplicate by (name, type)
        seen_deps = set()
        unique_deps = []
        for dep in dependencies:
            key = (dep["name"], dep["type"])
            if key not in seen_deps:
                seen_deps.add(key)
                unique_deps.append(dep)
        dependencies = unique_deps

        # ----------------------------------------------------------------
        # 6. Commits
        # ----------------------------------------------------------------
        raw_commits = await client.get_commits(
            owner, repo_name, per_page=settings.MAX_COMMITS
        )

        # Fetch commit details concurrently (files_changed count)
        async def enrich_commit(raw: Dict[str, Any]) -> Dict[str, Any]:
            sha = raw.get("sha", "")[:7]
            commit_data = raw.get("commit", {})
            author_info = commit_data.get("author", {})
            return {
                "sha":           sha,
                "author":        author_info.get("name", "Unknown"),
                "date":          author_info.get("date", ""),
                "message":       commit_data.get("message", "").splitlines()[0],
                "files_changed": len(raw.get("files", [])),
            }

        async def enrich_guarded(raw: Dict[str, Any]) -> Dict[str, Any]:
            async with sem:
                sha = raw.get("sha", "")
                try:
                    detail = await client.get_commit_detail(owner, repo_name, sha)
                    files_changed = len(detail.get("files", []))
                except Exception:
                    files_changed = 0
                commit_data = raw.get("commit", {})
                author_info = commit_data.get("author", {})
                return {
                    "sha":           sha[:7],
                    "author":        author_info.get("name", "Unknown"),
                    "date":          author_info.get("date", ""),
                    "message":       commit_data.get("message", "").splitlines()[0],
                    "files_changed": files_changed,
                }

        commits = await asyncio.gather(*[enrich_guarded(r) for r in raw_commits])
        commits = list(commits)

        # Sort commits by date descending using merge sort
        def _parse_date(date_str: str) -> datetime:
            try:
                return datetime.fromisoformat(date_str.replace("Z", "+00:00"))
            except Exception:
                return datetime.min.replace(tzinfo=timezone.utc)

        commits = merge_sort(commits, key=lambda c: _parse_date(c["date"]), reverse=True)

        # ----------------------------------------------------------------
        # 7. Modules (group files by top-level directory)
        # ----------------------------------------------------------------
        module_map: Dict[str, Dict[str, Any]] = {}
        for f in files:
            mod_name = _module_name(f["path"])
            if mod_name not in module_map:
                module_map[mod_name] = {
                    "name":              mod_name,
                    "file_count":        0,
                    "total_complexity":  0,
                    "dependency_weight": 0,
                }
            module_map[mod_name]["file_count"] += 1
            module_map[mod_name]["total_complexity"] += f["complexity_score"]

        # Compute dependency_weight: number of dependency files (manifests) in module
        for path in manifest_paths:
            mod_name = _module_name(path)
            if mod_name in module_map:
                module_map[mod_name]["dependency_weight"] += len(
                    parse_dependencies(
                        os.path.basename(path).lower(),
                        file_contents.get(path, "") or "",
                    )
                )

        modules = list(module_map.values())
        # Sort modules by dependency_weight descending using merge sort
        modules = merge_sort(modules, key=lambda m: m["dependency_weight"], reverse=True)

        # ----------------------------------------------------------------
        # 8. Assemble result
        # ----------------------------------------------------------------
        return {
            "repo_info":    repo_info,
            "files":        files,
            "dependencies": dependencies,
            "commits":      commits,
            "modules":      modules,
        }
