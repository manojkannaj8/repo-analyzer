"""
main.py — FastAPI application entry point for the AI Code Repository Explorer.

Endpoints:
  POST /api/analyze   → Full repository analysis

Run locally:
  uvicorn main:app --reload --port 8000
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
import httpx

from analyzer import analyse_repository
from config import settings

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="AI Code Repository Explorer",
    description=(
        "Analyse any public GitHub repository and return structured metrics "
        "including file complexity, dependency graphs, commit history, and module breakdowns."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow the frontend dev server (and any localhost port) to call us
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------------

class AnalyzeRequest(BaseModel):
    """Request body for POST /api/analyze."""

    repo_url: str
    """Full GitHub URL, e.g. https://github.com/facebook/react"""

    github_token: str = ""
    """Optional personal access token — raises the API rate limit from 60 to 5 000 req/hr."""

    @field_validator("repo_url")
    @classmethod
    def validate_github_url(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("repo_url must not be empty.")
        if "github.com" not in v:
            raise ValueError("Only GitHub URLs are supported (must contain 'github.com').")
        return v


class RepoInfo(BaseModel):
    name: str
    description: str
    stars: int
    forks: int
    language: str
    created_at: str


class FileRecord(BaseModel):
    path: str
    size: int
    lines: int
    complexity_score: int
    language: str
    last_modified: str


class Dependency(BaseModel):
    name: str
    version: str
    type: str  # "direct" | "dev" | "indirect"


class CommitRecord(BaseModel):
    sha: str
    author: str
    date: str
    message: str
    files_changed: int


class Module(BaseModel):
    name: str
    file_count: int
    total_complexity: int
    dependency_weight: int


class AnalyzeResponse(BaseModel):
    repo_info: RepoInfo
    files: list[FileRecord]
    dependencies: list[Dependency]
    commits: list[CommitRecord]
    modules: list[Module]


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
async def root():
    """Health-check endpoint."""
    return {"status": "ok", "message": "AI Code Repository Explorer API is running."}


@app.post(
    "/api/analyze",
    response_model=AnalyzeResponse,
    summary="Analyse a GitHub repository",
    tags=["Analysis"],
)
async def analyze_repo(body: AnalyzeRequest) -> AnalyzeResponse:
    """
    Accept a GitHub repository URL and return a comprehensive analysis:

    - **repo_info**: Basic metadata (stars, forks, language, …)
    - **files**: Every source file with size, LOC, and a 1–100 complexity score,
      sorted by complexity descending (merge sort).
    - **dependencies**: Parsed from package.json / requirements.txt / go.mod /
      pom.xml / pyproject.toml / Cargo.toml.
    - **commits**: Recent commits with author, date, and files changed,
      sorted by date descending (merge sort).
    - **modules**: Top-level directories grouped with aggregate complexity and
      dependency weight, sorted by dependency weight descending (merge sort).
    """
    try:
        result = await analyse_repository(
            repo_url=body.repo_url,
            github_token=body.github_token or None,
        )
    except ValueError as exc:
        # URL parsing error
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status == 404:
            raise HTTPException(
                status_code=404,
                detail="Repository not found. Check the URL and ensure the repo is public (or supply a token).",
            ) from exc
        if status in (401, 403):
            raise HTTPException(
                status_code=403,
                detail="GitHub API access denied. Supply a valid github_token or check your rate limit.",
            ) from exc
        raise HTTPException(
            status_code=502,
            detail=f"GitHub API returned an error: HTTP {status}",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Could not reach GitHub API: {exc}",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Internal analysis error: {exc}",
        ) from exc

    return AnalyzeResponse(**result)


# ---------------------------------------------------------------------------
# Dev entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
