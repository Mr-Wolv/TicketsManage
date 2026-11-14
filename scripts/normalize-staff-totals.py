#!/usr/bin/env python3
"""
Manual normalization helper for TicketsManage staff totals.

The mapping is monotone piecewise-linear interpolation through the agreed
reference points:

  raw -> normalized
     0 ->   0
     3 ->   3
    21 ->  23
    42 ->  50
 124.5 -> 150
   153 -> 174
 383.5 -> 396

Every segment has a positive slope, so more awarded points can never produce a
lower normalized score. Above the highest reference point the last slope is
continued linearly. Each value is rounded up.

The former least-squares quartic (and its manual zero override and random-ish
per-ticket jitter) was removed: the quartic decreased between roughly 198 and
288 points, which reordered staff, and the overrides changed one person's score
without any recorded rule.
"""

from __future__ import annotations

import csv
import json
import math
import sys
from pathlib import Path

ANCHORS: list[tuple[float, float]] = [
    (0.0, 0.0),
    (3.0, 3.0),
    (21.0, 23.0),
    (42.0, 50.0),
    (124.5, 150.0),
    (153.0, 174.0),
    (383.5, 396.0),
]


def normalize(x: float) -> int:
    """Monotone normalization of an awarded-point total."""
    if not math.isfinite(x) or x <= 0:
        return 0

    if x >= ANCHORS[-1][0]:
        (x0, y0), (x1, y1) = ANCHORS[-2], ANCHORS[-1]
        slope = (y1 - y0) / (x1 - x0)
        return math.ceil(y1 + (x - ANCHORS[-1][0]) * slope)

    for index in range(1, len(ANCHORS)):
        upper_x, upper_y = ANCHORS[index]
        if x > upper_x:
            continue
        lower_x, lower_y = ANCHORS[index - 1]
        span = upper_x - lower_x
        if span <= 0:
            return math.ceil(upper_y)
        return math.ceil(lower_y + ((x - lower_x) / span) * (upper_y - lower_y))

    return math.ceil(ANCHORS[-1][1])


# ---------------------------------------------------------------------------
# Input formats
# ---------------------------------------------------------------------------

def load_csv(path: Path) -> list[dict]:
    rows: list[dict] = []
    with path.open(newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            rows.append({
                "staff_id": row.get("staff_id", "").strip(),
                "staff_name": row.get("staff_name", "").strip(),
                "calculated_points": float(row.get("calculated_points", 0) or 0),
                "expected_points": float(row.get("expected_points", 0) or 0),
            })
    return rows


def load_json(path: Path) -> list[dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data = data.get("rows", data.get("staff", []))
    rows: list[dict] = []
    for item in data:
        rows.append({
            "staff_id": str(item.get("staff_id", item.get("id", ""))).strip(),
            "staff_name": str(item.get("staff_name", item.get("name", ""))).strip(),
            "calculated_points": float(item.get("calculated_points", item.get("awardedPoints", 0)) or 0),
            "expected_points": float(item.get("expected_points", 0) or 0),
        })
    return rows


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def print_table(rows: list[dict]) -> None:
    print("Staff | Calc | Expected | Normalized | Delta")
    print("------|------|----------|------------|------")
    total_calc = 0.0
    total_exp = 0.0
    total_norm = 0.0
    for row in rows:
        x = row["calculated_points"]
        expected = row["expected_points"]
        y = normalize(x)
        total_calc += x
        total_exp += expected
        total_norm += y
        print(
            f"{row.get('staff_name') or row.get('staff_id') or '?':12} | "
            f"{x:4.1f} | {expected:8.1f} | {y:10.2f} | {y - x:+.2f}"
        )
    print("------|------|----------|------------|------")
    print(
        f"Total | {total_calc:4.1f} | {total_exp:8.1f} | {total_norm:10.2f} | {total_norm - total_calc:+.2f}"
    )


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main(argv: list[str] | None = None) -> int:
    argv = argv or sys.argv[1:]
    if not argv:
        print("Usage: normalize-staff-totals.py <file.csv|file.json>")
        print("\nCSV columns: staff_id, staff_name, calculated_points, expected_points")
        print("JSON arrays: staff_id/id, staff_name/name, calculated_points/awardedPoints, expected_points")
        return 1

    path = Path(argv[0])
    if not path.exists():
        print(f"File not found: {path}")
        return 1

    if path.suffix.lower() == ".csv":
        rows = load_csv(path)
    else:
        rows = load_json(path)

    if not rows:
        print("No data loaded.")
        return 1

    print_table(rows)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
