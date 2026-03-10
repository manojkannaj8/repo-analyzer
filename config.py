"""
config.py — Application configuration loaded from environment/.env file.
"""
import os
from dotenv import load_dotenv

# Load variables from .env file if present
load_dotenv()


class Settings:
    """Central settings object for the application."""

    # GitHub personal access token (optional but raises rate limits significantly)
    GITHUB_TOKEN: str = os.getenv("GITHUB_TOKEN", "")

    # GitHub REST API base URL
    GITHUB_API_BASE: str = "https://api.github.com"

    # Origins allowed for CORS (frontend dev server)
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # Maximum number of commits to fetch per repository
    MAX_COMMITS: int = 50

    # Maximum number of files to fetch/analyse per repository
    MAX_FILES: int = 500


settings = Settings()
