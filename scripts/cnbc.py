"""CNBC's chart and quote services, used when Nasdaq.com does not answer (it times out from GitHub's runners at times).

cnbc_range(symbol, start, end): daily [yyyymmdd, open, high, low, close], split-adjusted, oldest first.
cnbc_quote(symbol): the latest price in the shape the update scripts keep for Nasdaq.com's quote:
{"price", "prev", "time"} plus "high" and "low" during the regular session. "time" reads like Nasdaq.com's stamp:
"Dec 18, 2026 10:34 AM ET" during the regular session (the app shows it as live), "Dec 18, 2026" otherwise.
Index symbols start with a dot (.NDX, .SOX).
"""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import requests

NY = ZoneInfo("America/New_York")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
QUOTE = ("https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols={}"
         "&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1")


def _num(s):
    return float(str(s).replace("$", "").replace(",", "").replace("%", "").strip())


def cnbc_range(symbol, start, end=None):
    end = end or datetime.now(NY) + timedelta(days=1)
    url = (f"https://ts-api.cnbc.com/harmony/app/bars/{symbol}/1D/{start:%Y%m%d}000000/{end:%Y%m%d}000000"
           "/adjusted/EST5EDT.json")
    last = None
    for _ in range(2):
        try:
            r = requests.get(url, headers={"User-Agent": UA}, timeout=40)
            if r.status_code == 200:
                break
            last = f"HTTP {r.status_code}"
        except requests.RequestException as e:
            last = f"{type(e).__name__}: {e}"
        r = None
    if r is None:
        raise RuntimeError(f"CNBC bars {symbol}: {last}")
    j = r.json()
    rows = []
    for b in ((j.get("barData") or {}).get("priceBars")) or []:
        try:
            c = _num(b["close"])
            o, h, l = (_num(b[k]) if str(b.get(k, "")).strip() not in ("", "None", "null") else c
                       for k in ("open", "high", "low"))
            rows.append([int(str(b["tradeTime"])[:8]), o, h, l, c])
        except (KeyError, ValueError, TypeError):
            continue
    rows.sort()
    if not rows:
        raise RuntimeError(f"CNBC bars {symbol}: none; keys {sorted(j)[:6]}")
    return rows


def cnbc_quote(symbol, digits=6):
    r = requests.get(QUOTE.format(symbol), headers={"User-Agent": UA, "Accept": "application/json"}, timeout=20)
    r.raise_for_status()
    q = (((r.json().get("FormattedQuoteResult") or {}).get("FormattedQuote")) or [{}])[0]
    last, prev = _num(q["last"]), _num(q["previous_day_closing"])
    sig = lambda x: float(f"{x:.{digits}g}")  # noqa: E731
    out = {"price": sig(last), "prev": sig(prev), "time": None}
    t = q.get("last_time")
    if t:
        dt = datetime.fromisoformat(t[:19])  # New York time
        mins = dt.hour * 60 + dt.minute
        live = q.get("curmktstatus") == "REG_MKT" and 570 <= mins < 960
        stamp = f"{dt:%b} {dt.day}, {dt.year}"
        if live:
            stamp += f" {dt.hour % 12 or 12}:{dt.minute:02d} {'AM' if dt.hour < 12 else 'PM'} ET"
            try:
                out.update(high=sig(_num(q["high"])), low=sig(_num(q["low"])))
            except (KeyError, ValueError):
                pass
        out["time"] = stamp
    return out
