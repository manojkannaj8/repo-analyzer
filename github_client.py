"""
github_client.py — Async GitHub REST API client built on httpx.

Handles:
  - Repository metadata
  - Recursive file tree traversal
  - File content fetching (base64 decoded)
  - Recent commits listing
"""
import base64
from typing import Any, Dict, List, Optional

import httpx

from config import settings


class GitHubClient:
    """
    Thin async wrapper around the GitHub REST API v3.

    Usage::

        async with GitHubClient(token="ghp_...") as client:
            info = await client.get_repo_info("octocat", "Hello-World")
    """

    BASE_URL = settings.GITHUB_API_BASE

    def __init__(self, token: Optional[str] = None):
        # Prefer an explicit token, then fall back to the env-configured one
        self._token = token or settings.GITHUB_TOKEN
        self._headers = self._build_headers()

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def _build_headers(self) -> Dict[str, str]:
        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"
        return headers

    async def __aenter__(self) -> "GitHubClient":
        self._http = httpx.AsyncClient(
            base_url=self.BASE_URL,
            headers=self._headers,
            timeout=30.0,
            follow_redirects=True,
        )
        return self

    async def __aexit__(self, *args) -> None:
        await self._http.aclose()

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    async def _get(self, path: str, params: Optional[Dict] = None) -> Any:
        """
        Issue a GET request and return the parsed JSON body.
        Raises httpx.HTTPStatusError on 4xx/5xx responses.
        """
        response = await self._http.get(path, params=params)
        response.raise_for_status()
        return response.json()

    # ------------------------------------------------------------------
    # Public API methods
    # ------------------------------------------------------------------

    async def get_repo_info(self, owner: str, repo: str) -> Dict[str, Any]:
        """
        Fetch repository metadata.

        Returns a dict with at least:
            name, description, stargazers_count, forks_count,
            language, created_at, default_branch
        """
        return await self._get(f"/repos/{owner}/{repo}")

    async def get_file_tree(self, owner: str, repo: str, branch: str) -> List[Dict[str, Any]]:
        """
        Recursively retrieve the entire file tree for *branch*.

        Returns a flat list of tree entries, each with:
            path, type ("blob"|"tree"), size, sha
        """
        data = await self._get(
            f"/repos/{owner}/{repo}/git/trees/{branch}",
            params={"recursive": "1"},
        )
        # Filter to blobs only (actual files, not directories)
        return [item for item in data.get("tree", []) if item.get("type") == "blob"]

    async def get_file_content(self, owner: str, repo: str, path: str) -> Optional[str]:
        """
        Fetch and decode the content of a single file.

        Returns:
            Decoded UTF-8 string, or None if the file is binary / too large.
        """
        try:
            data = await self._get(f"/repos/{owner}/{repo}/contents/{path}")
            encoding = data.get("encoding", "")
            content_b64 = data.get("content", "")
            if encoding == "base64" and content_b64:
                raw_bytes = base64.b64decode(content_b64)
                return raw_bytes.decode("utf-8", errors="replace")
        except (httpx.HTTPStatusError, UnicodeDecodeError):
            pass
        return None

    async def get_commits(
        self,
        owner: str,
        repo: str,
        per_page: int = 50,
    ) -> List[Dict[str, Any]]:
        """
        Fetch the most recent commits from the default branch.

        Args:
            per_page: Maximum number of commits to retrieve (max 100).

        Returns:
            List of commit objects from the GitHub API.
        """
        return await self._get(
            f"/repos/{owner}/{repo}/commits",
            params={"per_page": min(per_page, 100)},
        )

    async def get_commit_detail(self, owner: str, repo: str, sha: str) -> Dict[str, Any]:
        """
        Fetch detailed information for a single commit, including changed files.
        """
        return await self._get(f"/repos/{owner}/{repo}/commits/{sha}")
