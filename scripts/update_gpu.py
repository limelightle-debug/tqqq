"""GPU rental prices for the SOX page's 半導体 view: soxl/data/gpu.json (H100, H200, B200, weekly).

Source: GetDeploying, GPU rental price history, https://getdeploying.com/gpus, CC BY 4.0 (an open dataset).
Weekly rows, on-demand, no reservation; the value is provider_median_price (each provider's own median, then the
median across providers, so every provider counts once). The newest week can change until its Sunday is captured,
so every run rewrites the file. Writes only when the data changed.
"""
import csv
import io
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

OUT = Path(__file__).resolve().parent.parent / "soxl" / "data" / "gpu.json"
URL = "https://getdeploying.com/dataset/gpu-prices/{}.csv"
GPUS = {"H100": "nvidia-h100", "H200": "nvidia-h200", "B200": "nvidia-b200"}
START = str(datetime.now(timezone.utc).date() - timedelta(days=745))  # the view shows two years


def weekly(slug):
    r = requests.get(URL.format(slug), timeout=30, headers={"User-Agent": "soxl-app (github.com/limelightle-debug/tqqq)"})
    r.raise_for_status()
    out = {}
    for row in csv.DictReader(io.StringIO(r.text)):
        if (row.get("billing_type") or "").upper() != "ON_DEMAND" or (row.get("reservation_months") or "0") not in ("", "0"):
            continue
        try:
            v = float(row["provider_median_price"])
        except (KeyError, ValueError):
            continue
        if (row.get("date") or "") >= START:
            out[row["date"]] = round(v, 3)
    return out


def main():
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    series = dict(old.get("series", {}))
    for name, slug in GPUS.items():
        try:
            w = weekly(slug)
        except Exception as e:  # noqa: BLE001 - keep the kept weeks when the dataset does not answer
            print(f"warning: {slug}: {e}"[:200], file=sys.stderr)
            continue
        if len(w) >= 4:
            series[name] = sorted([d, v] for d, v in w.items())
            print(f"{name}: {len(w)} weeks, last {series[name][-1]}")
    if not series or series == old.get("series"):
        print("gpu: no change")
        return
    OUT.write_text(json.dumps({"updatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                               "source": "GetDeploying, GPU rental price history, CC BY 4.0",
                               "series": series}, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
