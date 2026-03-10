"""
dependency_parser.py — Parse dependency manifests from various ecosystems.

Supported files:
  - package.json        → npm / Node.js
  - requirements.txt    → Python (pip)
  - pyproject.toml      → Python (PEP 517/518, Poetry, Flit)
  - go.mod              → Go modules
  - pom.xml             → Java Maven
  - Cargo.toml          → Rust (Cargo)
"""
import json
import re
from typing import List, Dict, Any

try:
    import toml  # type: ignore
except ImportError:
    toml = None  # type: ignore

try:
    import xmltodict  # type: ignore
except ImportError:
    xmltodict = None  # type: ignore


# ---------------------------------------------------------------------------
# Result type
# ---------------------------------------------------------------------------

def _dep(name: str, version: str, dep_type: str = "direct") -> Dict[str, str]:
    """Helper to create a dependency dict."""
    return {"name": name, "version": version or "unknown", "type": dep_type}


# ---------------------------------------------------------------------------
# Individual parsers
# ---------------------------------------------------------------------------

def _parse_package_json(content: str) -> List[Dict[str, str]]:
    """Parse npm dependencies from package.json."""
    deps: List[Dict[str, str]] = []
    try:
        data = json.loads(content)
    except json.JSONDecodeError:
        return deps

    for name, version in data.get("dependencies", {}).items():
        deps.append(_dep(name, version, "direct"))
    for name, version in data.get("devDependencies", {}).items():
        deps.append(_dep(name, version, "dev"))
    for name, version in data.get("peerDependencies", {}).items():
        deps.append(_dep(name, version, "direct"))
    return deps


def _parse_requirements_txt(content: str) -> List[Dict[str, str]]:
    """Parse Python pip requirements from requirements.txt."""
    deps: List[Dict[str, str]] = []
    for line in content.splitlines():
        line = line.strip()
        # Skip comments, blank lines, and option flags
        if not line or line.startswith("#") or line.startswith("-"):
            continue
        # Handle extras and version specifiers: package[extra]>=1.0
        match = re.match(r"^([A-Za-z0-9_.\-]+)(\[.*?\])?([><=!~^,\s].*)?$", line)
        if match:
            name = match.group(1)
            version_spec = (match.group(3) or "").strip()
            deps.append(_dep(name, version_spec, "direct"))
    return deps


def _parse_pyproject_toml(content: str) -> List[Dict[str, str]]:
    """Parse Python dependencies from pyproject.toml (Poetry / PEP 621)."""
    deps: List[Dict[str, str]] = []
    if toml is None:
        return deps
    try:
        data = toml.loads(content)
    except Exception:
        return deps

    # PEP 621 style: [project] dependencies
    project_deps = data.get("project", {}).get("dependencies", [])
    for dep in project_deps:
        match = re.match(r"^([A-Za-z0-9_.\-]+)(.*)", dep)
        if match:
            deps.append(_dep(match.group(1), match.group(2).strip(), "direct"))

    # Poetry style: [tool.poetry.dependencies]
    poetry = data.get("tool", {}).get("poetry", {})
    for name, spec in poetry.get("dependencies", {}).items():
        if name.lower() == "python":
            continue
        version = spec if isinstance(spec, str) else (spec.get("version", "") if isinstance(spec, dict) else "")
        deps.append(_dep(name, version, "direct"))
    for name, spec in poetry.get("dev-dependencies", {}).items():
        version = spec if isinstance(spec, str) else (spec.get("version", "") if isinstance(spec, dict) else "")
        deps.append(_dep(name, version, "dev"))

    return deps


def _parse_go_mod(content: str) -> List[Dict[str, str]]:
    """Parse Go module dependencies from go.mod."""
    deps: List[Dict[str, str]] = []
    in_require = False
    for line in content.splitlines():
        line = line.strip()
        if line.startswith("require ("):
            in_require = True
            continue
        if in_require:
            if line == ")":
                in_require = False
                continue
            parts = line.split()
            if len(parts) >= 2:
                name, version = parts[0], parts[1]
                dep_type = "indirect" if "// indirect" in line else "direct"
                deps.append(_dep(name, version, dep_type))
        elif line.startswith("require "):
            parts = line.split()
            if len(parts) >= 3:
                deps.append(_dep(parts[1], parts[2], "direct"))
    return deps


def _parse_pom_xml(content: str) -> List[Dict[str, str]]:
    """Parse Java Maven dependencies from pom.xml."""
    deps: List[Dict[str, str]] = []
    if xmltodict is None:
        # Fallback: regex-based extraction
        artifacts = re.findall(
            r"<artifactId>(.*?)</artifactId>.*?<version>(.*?)</version>",
            content,
            re.DOTALL,
        )
        for artifact, version in artifacts:
            deps.append(_dep(artifact.strip(), version.strip(), "direct"))
        return deps

    try:
        data = xmltodict.parse(content)
        dependencies = (
            data.get("project", {})
            .get("dependencies", {})
            .get("dependency", [])
        )
        if isinstance(dependencies, dict):
            dependencies = [dependencies]
        for dep in dependencies:
            name = dep.get("artifactId", "unknown")
            version = dep.get("version", "unknown")
            scope = dep.get("scope", "compile")
            dep_type = "dev" if scope in ("test", "provided") else "direct"
            deps.append(_dep(name, version, dep_type))
    except Exception:
        pass
    return deps


def _parse_cargo_toml(content: str) -> List[Dict[str, str]]:
    """Parse Rust Cargo dependencies from Cargo.toml."""
    deps: List[Dict[str, str]] = []
    if toml is None:
        return deps
    try:
        data = toml.loads(content)
    except Exception:
        return deps

    for name, spec in data.get("dependencies", {}).items():
        version = spec if isinstance(spec, str) else (spec.get("version", "") if isinstance(spec, dict) else "")
        deps.append(_dep(name, version, "direct"))
    for name, spec in data.get("dev-dependencies", {}).items():
        version = spec if isinstance(spec, str) else (spec.get("version", "") if isinstance(spec, dict) else "")
        deps.append(_dep(name, version, "dev"))
    return deps


# ---------------------------------------------------------------------------
# Dispatcher
# ---------------------------------------------------------------------------

# Map known filenames/patterns to parser functions
_PARSERS = {
    "package.json":       _parse_package_json,
    "requirements.txt":   _parse_requirements_txt,
    "pyproject.toml":     _parse_pyproject_toml,
    "go.mod":             _parse_go_mod,
    "pom.xml":            _parse_pom_xml,
    "cargo.toml":         _parse_cargo_toml,
}


def parse_dependencies(filename: str, content: str) -> List[Dict[str, str]]:
    """
    Dispatch to the appropriate parser based on *filename*.

    Args:
        filename: The basename of the dependency manifest (case-insensitive).
        content:  Full text content of the file.

    Returns:
        List of dependency dicts: [{name, version, type}, …]
    """
    key = filename.lower()
    parser = _PARSERS.get(key)
    if parser is None:
        return []
    try:
        return parser(content)
    except Exception:
        return []
