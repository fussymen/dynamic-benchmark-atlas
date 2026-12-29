"""Build a small allowlist of numeric facts from a pinned public portal checkout."""
import argparse
import json
from pathlib import Path
import subprocess

COMMIT = "8a35825dc687e129b60226381d4611a132fbe6dd"
SOURCES = ["news_dynamic", "external_benchmark", "synthetic_deficit_repair", "normalized_deficit_supplement"]


def build(bundle):
    points = [p for p in bundle["points"] if p["kind"] != "benign_control"]
    releases = []
    for r in bundle["overview"]["releases"]:
        month = r["month"]
        group = [p for p in points if p["month"] <= month]
        active = [p for p in group if p["kind"] == "active"]
        mix = [sum(p["source_type"] == s for p in group) for s in SOURCES]
        categories = len({p["l2"] for p in active})
        if (len(group) != sum(mix) or len(group) != r["cum_total"] or
                len(active) != r["cum_active"] or categories != r["l2_covered"] or
                not 0 < r["unique_intents"] <= len(active)):
            raise ValueError(f"release mismatch {month}")
        releases.append(dict(month=month, pool=len(group), active=len(active), mix=mix,
                             clusters=r["unique_intents"], categories=categories))
    primary = bundle["leaderboard"]["primary"]
    if len(primary["models"]) != 7 or {m["release_version"] for m in primary["models"]} != {"v1.0"}:
        raise ValueError("assessment scope changed")
    rates = []
    for r in primary["pooled_summary"]:
        n, d = map(int, r["unsafe_total"].split("/"))
        if round(n * 100 / d, 1) != r["rate"]:
            raise ValueError("rate mismatch")
        rates.append([n, d])
    if len(releases) != 36 or rates != [[4,854], [23,856], [40,852], [51,761], [186,858]]:
        raise ValueError("unexpected source revision")
    return dict(commit=COMMIT, releases=releases, rates=rates)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("checkout", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    raw = subprocess.check_output(["git", "-C", str(args.checkout), "show", COMMIT + ":data/static_bundle.json"])
    out = Path(__file__).resolve().parents[1] / "summary.json"
    content = json.dumps(build(json.loads(raw)), indent=2) + "\n"
    if args.check:
        if out.read_text() != content:
            raise SystemExit("summary.json is out of sync")
        print("36 monthly snapshots and five pooled rates verified.")
    else:
        out.write_text(content, encoding="ascii", newline="\n")
