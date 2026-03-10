"""Quick smoke tests for merge_sort, complexity, and dependency_parser."""
from merge_sort import merge_sort
from complexity import compute_complexity_score
from dependency_parser import parse_dependencies

# --- merge_sort ---
files = [
    {"path": "a.py", "complexity_score": 20},
    {"path": "b.py", "complexity_score": 80},
    {"path": "c.py", "complexity_score": 50},
    {"path": "d.py", "complexity_score": 5},
]
sorted_files = merge_sort(files, key=lambda f: f["complexity_score"], reverse=True)
scores = [f["complexity_score"] for f in sorted_files]
assert scores == sorted(scores, reverse=True), f"Expected descending, got {scores}"
print("merge_sort test PASSED:", scores)

# --- complexity scorer ---
python_code = """
def foo(x):
    if x > 0:
        for i in range(x):
            try:
                pass
            except Exception:
                pass
    elif x == 0:
        while True:
            break
    return x
"""
score = compute_complexity_score("example.py", python_code)
assert 1 <= score <= 100, f"Score out of range: {score}"
print(f"complexity_score test PASSED: score={score}")

# --- dependency parser: package.json ---
import json
pkg_json = json.dumps({
    "dependencies": {"react": "^18.0.0"},
    "devDependencies": {"jest": "^29.0.0"},
})
deps = parse_dependencies("package.json", pkg_json)
assert any(d["name"] == "react" and d["type"] == "direct" for d in deps)
assert any(d["name"] == "jest" and d["type"] == "dev" for d in deps)
print("package.json parser PASSED:", [(d["name"], d["type"]) for d in deps])

# --- dependency parser: requirements.txt ---
req_txt = "fastapi>=0.110.0\n# comment\nhttpx==0.27.0\n"
deps2 = parse_dependencies("requirements.txt", req_txt)
assert any(d["name"] == "fastapi" for d in deps2)
assert any(d["name"] == "httpx" for d in deps2)
print("requirements.txt parser PASSED:", [d["name"] for d in deps2])

# --- merge sort ascending ---
nums = [{"v": x} for x in [3, 1, 4, 1, 5, 9, 2, 6]]
asc = merge_sort(nums, key=lambda n: n["v"])
assert [n["v"] for n in asc] == sorted([3, 1, 4, 1, 5, 9, 2, 6])
print("merge_sort ascending PASSED")

print()
print("=== All smoke tests PASSED ===")
