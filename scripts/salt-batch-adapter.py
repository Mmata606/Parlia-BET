#!/usr/bin/env python3
"""
Optional offline SALT v2.0.0 batch adapter for ParliaBet.

Contract version: 1.0.0
Pinned SALT release: v2.0.0
Wheel: khoding_salt_runtime-2.0.0-py3-none-any.whl
SHA-256: b94266ebfbb5f9e1b72fea85777a859c6fbd2e8f90287854f2e08b15d70f0a25

Usage (offline, local machine only — never required for public web serving):
    python scripts/salt-batch-adapter.py --input request.json --workdir ./var/salt-parliabet --output response.json

If khoding-salt-runtime is not installed locally, exits with status 2 and a clear
JSON error so the caller falls back cleanly to the native TypeScript engine.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import sys
import time
from pathlib import Path

CONTRACT_VERSION = "1.0.0"


def main() -> int:
    parser = argparse.ArgumentParser(description="ParliaBet optional SALT v2.0.0 batch adapter")
    parser.add_argument("--input", required=True, help="Path to versioned JSON SaltBatchRequest")
    parser.add_argument("--workdir", required=True, help="Local writable directory for SALT SQLite state")
    parser.add_argument("--output", required=True, help="Path to write SaltBatchResponse JSON")
    args = parser.parse_args()

    try:
        from salt_runtime import SALT  # type: ignore[import-not-found]
    except ImportError:
        payload = {
            "contractVersion": CONTRACT_VERSION,
            "error": "khoding-salt-runtime==2.0.0 is not installed. Use the native TypeScript fallback.",
        }
        print(json.dumps(payload), file=sys.stderr)
        return 2

    t0 = time.perf_counter()
    req = json.loads(Path(args.input).read_text(encoding="utf-8"))
    if req.get("contractVersion") != CONTRACT_VERSION:
        print(json.dumps({"error": f"Unsupported contractVersion: {req.get('contractVersion')}"}), file=sys.stderr)
        return 1

    dataset = str(req.get("dataset") or "parliabet_matches")
    matches = req.get("matches") or []

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "league", "season", "home_goals", "away_goals", "total_goals"])
    for row in matches:
        writer.writerow([
            row.get("id", ""),
            row.get("league", ""),
            row.get("season", 0),
            row.get("home_goals", 0),
            row.get("away_goals", 0),
            row.get("total_goals", 0),
        ])

    Path(args.workdir).mkdir(parents=True, exist_ok=True)
    salt = SALT(args.workdir)
    schema = {
        "id": "text",
        "league": "text",
        "season": "uint",
        "home_goals": "uint",
        "away_goals": "uint",
        "total_goals": "uint",
    }

    report = salt.data.import_csv(dataset, buf.getvalue(), key="id", schema=schema, batch_size=250)
    summary = salt.compute.summarize(
        dataset,
        columns=["home_goals", "away_goals", "total_goals"],
        group_by="league",
        use_cache=True,
    )

    league_summary: dict[str, dict[str, float | int]] = {}
    for col_entry in summary.get("results") or []:
        col = col_entry.get("column")
        for g in col_entry.get("groups") or []:
            league = str(g.get("group", ""))
            if not league:
                continue
            bucket = league_summary.setdefault(
                league,
                {"count": int(g.get("count", 0)), "avgHomeGoals": 0.0, "avgAwayGoals": 0.0, "avgTotalGoals": 0.0},
            )
            bucket["count"] = int(g.get("count", bucket["count"]))
            if col == "home_goals":
                bucket["avgHomeGoals"] = float(g.get("mean", 0))
            elif col == "away_goals":
                bucket["avgAwayGoals"] = float(g.get("mean", 0))
            elif col == "total_goals":
                bucket["avgTotalGoals"] = float(g.get("mean", 0))

    response = {
        "contractVersion": CONTRACT_VERSION,
        "engineUsed": "salt-v2.0.0",
        "jobId": req.get("jobId", ""),
        "inserted": report.get("inserted", 0),
        "duplicates": report.get("duplicates", 0),
        "rejected": report.get("rejected", 0),
        "leagueSummary": league_summary,
        "durationMs": round((time.perf_counter() - t0) * 1000, 3),
        "cacheStatus": summary.get("cache"),
    }

    Path(args.output).write_text(json.dumps(response, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
